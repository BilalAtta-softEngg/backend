const express = require("express");
const { getOrders } = require("../controllers/orderController");
const checkBilling = require("../middleware/checkBilling");
const { requireOrdersSync } = require("../middleware/checkBilling");
const router = express.Router();

router.get("/", checkBilling, requireOrdersSync, getOrders);

module.exports = router;
