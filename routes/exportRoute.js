const express = require("express");

const {
  exportProducts,
  exportSales,
  exportPurchases,
  exportCustomers,
  exportSuppliers,
  exportActivityLogs
} = require("../controllers/exportController");

const { authMiddleWare } = require("../middleware/authMiddleware");
const { adminOnly, adminOrManager } = require("../middleware/roleMiddleware");

const router = express.Router();

router.get("/products", authMiddleWare, adminOrManager, exportProducts);
router.get("/sales", authMiddleWare, adminOrManager, exportSales);
router.get("/purchases", authMiddleWare, adminOrManager, exportPurchases);
router.get("/customers", authMiddleWare, adminOrManager, exportCustomers);
router.get("/suppliers", authMiddleWare, adminOrManager, exportSuppliers);
router.get("/activity-logs", authMiddleWare, adminOnly, exportActivityLogs);

module.exports = router;