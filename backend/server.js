require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const { startReminderCron, runReminderSweep } = require("./cron/reminderCron");

const authRoutes = require("./routes/authRoutes");
const taskRoutes = require("./routes/taskRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || "*" }));
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ status: "ok", time: new Date() }));

app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/notifications", notificationRoutes);

// Manual trigger for the reminder sweep - handy for testing, and this is also
// the route a Vercel Cron Job (or any external scheduler) would hit if you
// deploy the backend somewhere serverless instead of running node-cron in-process.
app.post("/api/cron/run-reminders", async (req, res) => {
  try {
    await runReminderSweep();
    res.json({ message: "Reminder sweep executed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.use((req, res) => res.status(404).json({ message: "Route not found" }));

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    startReminderCron();
  });
});
