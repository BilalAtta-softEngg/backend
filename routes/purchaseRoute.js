const express = require("express");
const {createPurchase,getPurchases,getPurchaseById} = require("../controllers/purchaseController");

const { authMiddleWare } = require("../middleware/authMiddleware");
const { adminOrManager } = require("../middleware/roleMiddleware");

const router = express.Router();

router.post("/", authMiddleWare, adminOrManager, createPurchase);
router.get("/", authMiddleWare, getPurchases);
router.get("/:id", authMiddleWare, getPurchaseById);

module.exports = router;