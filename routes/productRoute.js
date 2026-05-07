const express = require("express");
const { getProducts, updateProduct } = require("../controllers/productController");
const checkBilling = require("../middleware/checkBilling");

const router = express.Router();

router.get("/", checkBilling, getProducts);
router.put("/:id", checkBilling, updateProduct);

module.exports = router;
