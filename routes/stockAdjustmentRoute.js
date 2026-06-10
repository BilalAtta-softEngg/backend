const express = require("express");
const {
  createStockAdjustment,
  getStockAdjustments
} = require("../controllers/stockAdjustmentController");

const { authMiddleWare } = require("../middleware/authMiddleware");
const { adminOrManager } = require("../middleware/roleMiddleware");

const router = express.Router();

router.post("/", authMiddleWare, adminOrManager, createStockAdjustment);
router.get("/", authMiddleWare, adminOrManager, getStockAdjustments);

module.exports = router;