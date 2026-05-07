const express = require("express");
const { stripeWebhook } = require("../controllers/stripeController");

const router = express.Router();

router.post("/", stripeWebhook);

module.exports = router;