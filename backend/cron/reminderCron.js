const cron = require("node-cron");
const Task = require("../models/Task");
const Notification = require("../models/Notification");
const sendEmail = require("../utils/sendEmail");

// Windows (in hours) before a due date at which we nudge the intern.
const REMINDER_WINDOWS_HOURS = [24, 2];

const buildReminderEmail = (task) => `
  <p>Hi ${task.assignedTo.name},</p>
  <p>This is a reminder that your task is due soon:</p>
  <h3>${task.title}</h3>
  <p>${task.description || ""}</p>
  <p><b>Priority:</b> ${task.priority}<br/>
  <b>Due:</b> ${new Date(task.dueDate).toLocaleString()}</p>
  <p>Current status: <b>${task.status}</b>. Log in to update it.</p>
`;

const buildOverdueEmail = (task) => `
  <p>Hi ${task.assignedTo.name},</p>
  <p>The following task is now <b>overdue</b>:</p>
  <h3>${task.title}</h3>
  <p><b>Was due:</b> ${new Date(task.dueDate).toLocaleString()}</p>
  <p>Please update its status or reach out to ${task.assignedBy.name} if you're blocked.</p>
`;

// Core sweep: find tasks approaching their due date or past it, notify + email once per stage.
const runReminderSweep = async () => {
  const now = new Date();
  const tasks = await Task.find({ status: { $in: ["pending", "in-progress"] } })
    .populate("assignedTo", "name email")
    .populate("assignedBy", "name email");

  let remindersSent = 0;
  let overdueFlagged = 0;

  for (const task of tasks) {
    const hoursUntilDue = (task.dueDate - now) / (1000 * 60 * 60);

    // Task just went overdue
    if (hoursUntilDue < 0 && task.status !== "overdue") {
      task.status = "overdue";
      await task.save();
      await Notification.create({
        user: task.assignedTo._id,
        task: task._id,
        type: "overdue",
        message: `Task "${task.title}" is overdue.`,
      });
      await Notification.create({
        user: task.assignedBy._id,
        task: task._id,
        type: "overdue",
        message: `${task.assignedTo.name}'s task "${task.title}" is overdue.`,
      });
      await sendEmail({
        to: task.assignedTo.email,
        subject: `Overdue: ${task.title}`,
        html: buildOverdueEmail(task),
      });
      overdueFlagged += 1;
      continue;
    }

    // Approaching-deadline reminder windows (send once per window)
    for (const windowHours of REMINDER_WINDOWS_HOURS) {
      const alreadySentForThisWindow =
        task.lastReminderAt && (task.lastReminderAt - now) / (1000 * 60 * 60) > -windowHours;

      if (hoursUntilDue <= windowHours && hoursUntilDue > 0 && !alreadySentForThisWindow) {
        await Notification.create({
          user: task.assignedTo._id,
          task: task._id,
          type: "reminder",
          message: `Reminder: "${task.title}" is due in less than ${windowHours}h.`,
        });
        await sendEmail({
          to: task.assignedTo.email,
          subject: `Reminder: ${task.title} due soon`,
          html: buildReminderEmail(task),
        });

        task.remindersSent += 1;
        task.lastReminderAt = now;
        await task.save();
        remindersSent += 1;
        break;
      }
    }
  }

  console.log(
    `[reminder-cron] sweep complete @ ${now.toISOString()} — reminders sent: ${remindersSent}, newly overdue: ${overdueFlagged}`
  );
};

// Registers the recurring job. Schedule is configurable via REMINDER_CRON_SCHEDULE
// (defaults to hourly). Also exports runReminderSweep so it can be triggered
// manually (e.g. from a Vercel Cron HTTP route) instead of relying on setInterval.
const startReminderCron = () => {
  const schedule = process.env.REMINDER_CRON_SCHEDULE || "0 * * * *";

  if (!cron.validate(schedule)) {
    console.error(`Invalid REMINDER_CRON_SCHEDULE "${schedule}" - falling back to hourly.`);
  }

  cron.schedule(cron.validate(schedule) ? schedule : "0 * * * *", () => {
    runReminderSweep().catch((err) => console.error("[reminder-cron] sweep failed:", err));
  });

  console.log(`Reminder cron scheduled: "${schedule}"`);
};

module.exports = { startReminderCron, runReminderSweep };
