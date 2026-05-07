const express = require("express");
const { getSettings,updateSettings } = require("../controllers/settingController");
const checkBilling = require("../middleware/checkBilling");

const router = express.Router();

router.get("/",checkBilling, getSettings);
router.put("/", checkBilling, updateSettings);

module.exports = router;