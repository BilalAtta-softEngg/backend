const express = require("express");
const {getDashboardStats, getSalesReport,getDashboardCharts} = require("../controllers/dashboardController");

const { authMiddleWare } = require("../middleware/authMiddleware");
const { adminOrManager } = require("../middleware/roleMiddleware");

const router = express.Router();

router.get("/stats", authMiddleWare, getDashboardStats);
router.get("/sales-report", authMiddleWare, adminOrManager, getSalesReport);
router.get("/charts", authMiddleWare, adminOrManager, getDashboardCharts);

module.exports = router;