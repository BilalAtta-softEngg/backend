const express = require("express");
const {
  startStripeCheckout,
  getStripeBillingStatus,
  openStripePortal,
} = require("../controllers/stripeController");

const router = express.Router();

router.get("/checkout", startStripeCheckout);
router.get("/status", getStripeBillingStatus);
router.get("/portal", openStripePortal);

module.exports = router;