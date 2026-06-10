const express = require("express");
const {createSale,getSales,getSaleById, cancelSale,downloadInvoicePDF,getReceiptData,refundSale} = require("../controllers/saleController");

const { authMiddleWare } = require("../middleware/authMiddleware");
const { adminOrManager } = require("../middleware/roleMiddleware");

const router = express.Router();

router.post("/", authMiddleWare, createSale);
router.get("/", authMiddleWare, getSales);
router.get("/:id", authMiddleWare, getSaleById);

router.get("/:id/receipt", authMiddleWare, getReceiptData);
router.get("/:id/invoice-pdf", authMiddleWare, downloadInvoicePDF);

router.put("/:id/cancel", authMiddleWare, adminOrManager, cancelSale);
router.put("/:id/refund", authMiddleWare, adminOrManager, refundSale);

module.exports = router;