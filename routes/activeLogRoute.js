const express = require("express");
const { getActivityLogs } = require("../controllers/activeLogController");

const { authMiddleWare } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/roleMiddleware");

const router = express.Router();

router.get("/", authMiddleWare, adminOnly, getActivityLogs);

module.exports = router;