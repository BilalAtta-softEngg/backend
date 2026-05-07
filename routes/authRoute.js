const express = require("express");
const {
  installShopify,
  shopifyCallback,
  // getStoreStatus
} = require("../controllers/authController");

const router = express.Router();

router.get("/install", installShopify);
router.get("/callback", shopifyCallback);


module.exports = router;