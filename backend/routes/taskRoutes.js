const express = require("express");
const {
  createTask,
  getTasks,
  updateTask,
  deleteTask,
  getStats,
} = require("../controllers/taskController");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

router.use(protect);

router.get("/stats/overview", adminOnly, getStats);
router.route("/").get(getTasks).post(adminOnly, createTask);
router.route("/:id").patch(updateTask).delete(adminOnly, deleteTask);

module.exports = router;
