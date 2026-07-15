const Notification = require("../models/Notification");

// @desc Get logged-in user's notifications (most recent first)
// @route GET /api/notifications
const getMyNotifications = async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate("task", "title dueDate status");

  const unreadCount = await Notification.countDocuments({ user: req.user._id, read: false });

  res.json({ notifications, unreadCount });
};

// @desc Mark a single notification as read
// @route PATCH /api/notifications/:id/read
const markAsRead = async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { read: true },
    { new: true }
  );
  if (!notification) return res.status(404).json({ message: "Notification not found" });
  res.json(notification);
};

// @desc Mark all of the logged-in user's notifications as read
// @route PATCH /api/notifications/read-all
const markAllAsRead = async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ message: "All notifications marked as read" });
};

module.exports = { getMyNotifications, markAsRead, markAllAsRead };
