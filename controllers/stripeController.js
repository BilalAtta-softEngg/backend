const StripeBilling = require("../models/stripe");
const {
  stripe,
  createCheckoutSession,
  createPortalSession,
  syncBillingFromStripe,
} = require("../services/stripeService");

const startStripeCheckout = async (req, res) => {
  try {
    const { shop, plan } = req.query;

    if (!shop) {
      return res.status(400).json({ message: "shop is required" });
    }

    const session = await createCheckoutSession(shop, plan || "STARTER");

    res.json({
      checkoutUrl: session.url,
    });
  } catch (error) {
    console.error("Stripe checkout error:", error.message);
    res.status(500).json({
      message: "Stripe checkout failed",
      error: error.message,
    });
  }
};

const getStripeBillingStatus = async (req, res) => {
  try {
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ message: "shop is required" });
    }

    let billing = await StripeBilling.findOne({ shop });

    if (billing && ["PENDING", "incomplete", "incomplete_expired"].includes(billing.status)) {
      billing = await syncBillingFromStripe(shop);
    }

    res.json({
      active: ["active", "trialing"].includes(billing?.status),
      billing,
    });
    console.log("Billing status for shop", shop, billing);
  } catch (error) {
    res.status(500).json({
      message: "Stripe billing status failed",
      error: error.message,
    });
  }
};

const openStripePortal = async (req, res) => {
  try {
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ message: "shop is required" });
    }

    const session = await createPortalSession(shop);

    res.json({
      portalUrl: session.url,
    });
  } catch (error) {
    res.status(500).json({
      message: "Stripe portal failed",
      error: error.message,
    });
  }
};


const stripeWebhook = async (req, res) => {
  let event;

  try {
    const signature = req.headers["stripe-signature"];

    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (error) {
    console.error("Stripe webhook signature failed:", error.message);
    return res.status(400).send(`Webhook Error: ${error.message}`);
  }

  try {
    console.log("Stripe webhook received:", event.type);

    if (event.type === "checkout.session.completed") {
  const session = event.data.object;
console.log("Checkout session completed:", session);
 
  await StripeBilling.findOneAndUpdate(
    { shop: session.metadata.shop },
    {
      shop: session.metadata.shop,
      stripeCustomerId: session.customer,
      stripeSubscriptionId: session.subscription, // IMPORTANT
      plan: session.metadata.plan,
      status: "active",
    },
    { upsert: true, new: true }
  );

  console.log("Billing activated for:", session.metadata.shop);
}

    // SUBSCRIPTION CREATED / UPDATED
   
    if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated"
    ) {
      const subscription = event.data.object;

      console.log("Subscription updated:", subscription.id);

      await StripeBilling.findOneAndUpdate(
        { stripeSubscriptionId: subscription.id },
      {
        status: subscription.status,
        stripeCustomerId: subscription.customer,
        currentPeriodEnd: subscription.current_period_end
          ? new Date(subscription.current_period_end * 1000)
          : null,
        },
        { new: true }
      );
    }
    

  
    // SUBSCRIPTION CANCELLED
   
    if (event.type === "customer.subscription.deleted") {
      const subscription = event.data.object;

      console.log("Subscription deleted:", subscription.id);

      await StripeBilling.findOneAndUpdate(
        { stripeSubscriptionId: subscription.id },
        {
          status: "canceled",
        },
        { new: true }
      );
    }

  
    // INVOICE PAID
   
    if (event.type === "invoice.paid") {
      const invoice = event.data.object;

      console.log("Invoice paid:", invoice.id);

      await StripeBilling.findOneAndUpdate(
        { stripeCustomerId: invoice.customer },
        {
          status: "active",
        },
        { new: true }
      );
    }

   
    if (event.type === "invoice.payment_failed") {
      const invoice = event.data.object;

      console.log("Invoice payment failed:", invoice.id);

      await StripeBilling.findOneAndUpdate(
        { stripeCustomerId: invoice.customer },
        {
          status: "past_due",
        },
        { new: true }
      );
    }

    return res.json({ received: true });
  } catch (error) {
    console.error("Stripe webhook handling failed:", error.message);

    return res.status(500).json({
      message: "Webhook handling failed",
      error: error.message,
    });
  }
};

module.exports = {
  startStripeCheckout,
  getStripeBillingStatus,
  openStripePortal,
  stripeWebhook,
};
