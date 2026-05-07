const express = require("express");
const {getInventory,updateInventory,getLowStockInventory} = require("../controllers/inventoryController");
const checkBilling = require("../middleware/checkBilling");
const router = express.Router();

router.get("/", checkBilling, getInventory);
router.put("/:id", checkBilling, updateInventory);
router.get("/low-stock", checkBilling, getLowStockInventory);


module.exports = router;
