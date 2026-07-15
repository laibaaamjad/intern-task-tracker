const express = require("express");
const { register, login, getMe, listInterns } = require("../controllers/authController");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, getMe);
router.get("/interns", protect, adminOnly, listInterns);

module.exports = router;
