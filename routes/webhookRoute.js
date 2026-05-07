const express = require("express");
const { handleShopifyWebhook } = require("../controllers/webhookController");

const router = express.Router();

router.post("/shopify", handleShopifyWebhook);

module.exports = router;