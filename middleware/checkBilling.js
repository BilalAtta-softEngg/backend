const StripeBilling = require("../models/stripe");

const PLAN_LIMITS = {
  STARTER: {
    maxProducts: 50,
    maxInventory: 50,
    ordersSync: false,
    emailAlerts: false,
  },
  PRO: {
    maxProducts: 500,
    maxInventory: 500,
    ordersSync: true,
    emailAlerts: true,
  },
  PREMIUM: {
    maxProducts: Infinity,
    maxInventory: Infinity,
    ordersSync: true,
    emailAlerts: true,
  },
};

const getPlanLimits = (plan) => PLAN_LIMITS[plan] || PLAN_LIMITS.STARTER;

const getShopFromRequest = (req) => req.query.shop || req.body.shop;

const getBillingForShop = async (shop) => {
  if (!shop) {
    return null;
  }

  return StripeBilling.findOne({ shop });
};

const getActiveBillingForShop = async (shop) => {
  const billing = await getBillingForShop(shop);

  if (!billing || !["active", "trialing"].includes(billing.status)) {
    return null;
  }

  return billing;
};

const getPlanLimitsForShop = async (shop) => {
  const billing = await getActiveBillingForShop(shop);

  return {
    billing,
    planLimits: getPlanLimits(billing?.plan),
  };
};

const checkBilling = async (req, res, next) => {
  try {
    const shop = getShopFromRequest(req);

    if (!shop) {
      return res.status(400).json({ message: "shop is required" });
    }

    const billing = await getBillingForShop(shop);

    if (!billing || !["active", "trialing"].includes(billing.status)) {
      return res.status(403).json({
        message: "Active subscription required",
      });
    }

    req.shop = shop;
    req.billing = billing;
    req.planLimits = getPlanLimits(billing.plan);

    next();
  } catch (error) {
    res.status(500).json({
      message: "Billing verification failed",
      error: error.message,
    });
  }
};

const requireOrdersSync = (req, res, next) => {
  if (!req.planLimits?.ordersSync) {
    return res.status(403).json({
      message: "Order sync is available on PRO plan and above",
    });
  }

  next();
};

module.exports = checkBilling;
module.exports.PLAN_LIMITS = PLAN_LIMITS;
module.exports.getPlanLimits = getPlanLimits;
module.exports.getBillingForShop = getBillingForShop;
module.exports.getActiveBillingForShop = getActiveBillingForShop;
module.exports.getPlanLimitsForShop = getPlanLimitsForShop;
module.exports.requireOrdersSync = requireOrdersSync;
