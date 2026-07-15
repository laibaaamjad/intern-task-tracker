const Task = require("../models/Task");
const Notification = require("../models/Notification");
const User = require("../models/User");
const sendEmail = require("../utils/sendEmail");

// @desc Create + assign a task (admin only)
// @route POST /api/tasks
const createTask = async (req, res) => {
  try {
    const { title, description, assignedTo, priority, dueDate } = req.body;

    if (!title || !assignedTo || !dueDate) {
      return res.status(400).json({ message: "title, assignedTo and dueDate are required" });
    }

    const intern = await User.findById(assignedTo);
    if (!intern) return res.status(404).json({ message: "Assigned intern not found" });

    const task = await Task.create({
      title,
      description,
      assignedTo,
      assignedBy: req.user._id,
      priority: priority || "medium",
      dueDate,
    });

    await Notification.create({
      user: assignedTo,
      task: task._id,
      type: "assigned",
      message: `New task assigned: "${title}" (due ${new Date(dueDate).toLocaleDateString()})`,
    });

    sendEmail({
      to: intern.email,
      subject: `New task assigned: ${title}`,
      html: `<p>Hi ${intern.name},</p>
             <p>You've been assigned a new task by ${req.user.name}:</p>
             <h3>${title}</h3>
             <p>${description || ""}</p>
             <p><b>Priority:</b> ${task.priority}<br/>
             <b>Due:</b> ${new Date(dueDate).toLocaleString()}</p>
             <p>Log in to the Intern Task Tracker to view details.</p>`,
    });

    const populated = await task.populate([
      { path: "assignedTo", select: "name email department" },
      { path: "assignedBy", select: "name email" },
    ]);

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Get tasks - admin sees all (optionally filtered), intern sees only their own
// @route GET /api/tasks
const getTasks = async (req, res) => {
  const filter = {};

  if (req.user.role === "intern") {
    filter.assignedTo = req.user._id;
  } else if (req.query.assignedTo) {
    filter.assignedTo = req.query.assignedTo;
  }

  if (req.query.status) filter.status = req.query.status;

  const tasks = await Task.find(filter)
    .sort({ dueDate: 1 })
    .populate("assignedTo", "name email department")
    .populate("assignedBy", "name email");

  res.json(tasks);
};

// @desc Update a task's status (intern updates own task; admin can update any field)
// @route PATCH /api/tasks/:id
const updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    const isOwner = task.assignedTo.toString() === req.user._id.toString();
    if (req.user.role !== "admin" && !isOwner) {
      return res.status(403).json({ message: "Not authorized to update this task" });
    }

    if (req.user.role === "intern") {
      // interns can only change status
      if (req.body.status) task.status = req.body.status;
    } else {
      ["title", "description", "priority", "status", "dueDate", "assignedTo"].forEach((field) => {
        if (req.body[field] !== undefined) task[field] = req.body[field];
      });
    }

    if (task.status === "completed" && !task.completedAt) {
      task.completedAt = new Date();
      await Notification.create({
        user: task.assignedBy,
        task: task._id,
        type: "completed",
        message: `Task "${task.title}" was marked completed.`,
      });
    }

    await task.save();
    const populated = await task.populate([
      { path: "assignedTo", select: "name email department" },
      { path: "assignedBy", select: "name email" },
    ]);

    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Delete a task (admin only)
// @route DELETE /api/tasks/:id
const deleteTask = async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) return res.status(404).json({ message: "Task not found" });
  res.json({ message: "Task deleted" });
};

// @desc Progress/analytics summary (admin dashboard)
// @route GET /api/tasks/stats/overview
const getStats = async (req, res) => {
  const tasks = await Task.find().populate("assignedTo", "name email department");

  const byStatus = { pending: 0, "in-progress": 0, completed: 0, overdue: 0 };
  const byIntern = {};

  const now = new Date();

  tasks.forEach((t) => {
    const effectiveStatus = t.status !== "completed" && t.dueDate < now ? "overdue" : t.status;
    byStatus[effectiveStatus] = (byStatus[effectiveStatus] || 0) + 1;

    const key = t.assignedTo?._id?.toString() || "unassigned";
    if (!byIntern[key]) {
      byIntern[key] = {
        name: t.assignedTo?.name || "Unknown",
        total: 0,
        completed: 0,
        overdue: 0,
      };
    }
    byIntern[key].total += 1;
    if (effectiveStatus === "completed") byIntern[key].completed += 1;
    if (effectiveStatus === "overdue") byIntern[key].overdue += 1;
  });

  const internStats = Object.values(byIntern).map((i) => ({
    ...i,
    completionRate: i.total ? Math.round((i.completed / i.total) * 100) : 0,
  }));

  res.json({ totalTasks: tasks.length, byStatus, internStats });
};

module.exports = { createTask, getTasks, updateTask, deleteTask, getStats };
