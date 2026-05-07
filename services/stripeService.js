const Stripe = require("stripe");
const StripeBilling = require("../models/stripe");

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const PRICE_MAP = {
  STARTER: process.env.STRIPE_STARTER_PRICE_ID,
  PRO: process.env.STRIPE_PRO_PRICE_ID,
  PREMIUM: process.env.STRIPE_PREMIUM_PRICE_ID,
};

const createCheckoutSession = async (shop, plan = "STARTER") => {
  const priceId = PRICE_MAP[plan];

  if (!priceId) {
    throw new Error("Invalid plan or missing Stripe price id");
  }

  let billing = await StripeBilling.findOne({ shop });

  const customer = billing?.stripeCustomerId
    ? { id: billing.stripeCustomerId }
    : await stripe.customers.create({
        metadata: { shop },
      });

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customer.id,
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    success_url: `${process.env.FRONTEND_URL}/dashboard?shop=${shop}&stripe=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.FRONTEND_URL}/dashboard/billing?shop=${shop}&stripe=cancel`,
    metadata: {
      shop,
      plan,
    },
    subscription_data: {
      metadata: {
        shop,
        plan,
      },
    },
  });

  billing = await StripeBilling.findOneAndUpdate(
    { shop },
    {
      shop,
      stripeCustomerId: customer.id,
      stripeCheckoutSessionId: session.id,
      plan,
      status: "PENDING",
    },
    { upsert: true, new: true }
  );

  return session;
};

const syncBillingFromStripe = async (shop) => {
  const billing = await StripeBilling.findOne({ shop });

  if (!billing) {
    return null;
  }

  if (billing.stripeSubscriptionId) {
    const subscription = await stripe.subscriptions.retrieve(
      billing.stripeSubscriptionId
    );

    return StripeBilling.findOneAndUpdate(
      { shop },
      {
        stripeCustomerId: subscription.customer,
        stripeSubscriptionId: subscription.id,
        plan: billing.plan || subscription.metadata?.plan,
        status: subscription.status,
        currentPeriodEnd: subscription.current_period_end
          ? new Date(subscription.current_period_end * 1000)
          : null,
      },
      { new: true }
    );
  }

  if (!billing.stripeCheckoutSessionId) {
    return billing;
  }

  const session = await stripe.checkout.sessions.retrieve(
    billing.stripeCheckoutSessionId,
    {
      expand: ["subscription"],
    }
  );

  const subscription = session.subscription;
  const sessionCompleted =
    session.status === "complete" &&
    ["paid", "no_payment_required"].includes(session.payment_status);

  if (!sessionCompleted || !subscription || typeof subscription === "string") {
    return billing;
  }

  return StripeBilling.findOneAndUpdate(
    { shop },
    {
      stripeCustomerId: session.customer,
      stripeCheckoutSessionId: session.id,
      stripeSubscriptionId: subscription.id,
      plan: session.metadata?.plan || billing.plan,
      status: subscription.status || "active",
      currentPeriodEnd: subscription.current_period_end
        ? new Date(subscription.current_period_end * 1000)
        : null,
    },
    { new: true }
  );
};

const createPortalSession = async (shop) => {
  const billing = await StripeBilling.findOne({ shop });

  if (!billing?.stripeCustomerId) {
    throw new Error("Stripe customer not found");
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: billing.stripeCustomerId,
    return_url: `${process.env.FRONTEND_URL}/dashboard/settings?shop=${shop}`,
  });

  return session;
};

module.exports = {
  stripe,
  createCheckoutSession,
  createPortalSession,
  syncBillingFromStripe,
};
