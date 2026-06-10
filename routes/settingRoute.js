const express = require("express");
const {getSettings,updateSettings} = require("../controllers/settingController");

const {authMiddleWare } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/roleMiddleware");

const router = express.Router();

router.get("/", authMiddleWare, getSettings);
router.put("/", authMiddleWare, adminOnly, updateSettings);

module.exports = router;