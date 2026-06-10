const express = require("express");
const {createCustomer,getCustomers,getCustomerById,updateCustomer,updateCustomerStatus,deleteCustomer} = require("../controllers/customerController");

const { authMiddleWare } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/roleMiddleware");

const router = express.Router();

router.post("/", authMiddleWare, createCustomer);
router.get("/", authMiddleWare, getCustomers);
router.get("/:id", authMiddleWare, getCustomerById);
router.put("/:id", authMiddleWare, updateCustomer);
router.put("/:id/status", authMiddleWare, adminOnly, updateCustomerStatus);
router.delete("/:id", authMiddleWare, adminOnly, deleteCustomer);

module.exports = router;