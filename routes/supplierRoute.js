const express = require("express");
const {createSupplier,getSuppliers,getSupplierById,updateSupplier,updateSupplierStatus,deleteSupplier} = require("../controllers/supplierController");

const { authMiddleWare } = require("../middleware/authMiddleware");
const { adminOnly, adminOrManager } = require("../middleware/roleMiddleware");

const router = express.Router();

router.post("/", authMiddleWare, adminOrManager, createSupplier);
router.get("/", authMiddleWare, getSuppliers);
router.get("/:id", authMiddleWare, getSupplierById);
router.put("/:id", authMiddleWare, adminOrManager, updateSupplier);
router.put("/:id/status", authMiddleWare, adminOrManager, updateSupplierStatus);
router.delete("/:id", authMiddleWare, adminOnly, deleteSupplier);

module.exports = router;