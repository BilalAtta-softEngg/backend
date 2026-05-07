const mongoose = require("mongoose");

const stripeBillingSchema = new mongoose.Schema(
  {
    shop: { type: String, required: true, unique: true },
    stripeCustomerId: String,
    stripeCheckoutSessionId: String,
    stripeSubscriptionId: String,
    plan: String,
    status: {
      type: String,
      default: "INACTIVE",
    },
    currentPeriodEnd: Date,
  },
  { timestamps: true }
);

 const Stripe =  mongoose.models.StripeBilling || mongoose.model("StripeBilling", stripeBillingSchema);
 module.exports = Stripe;
