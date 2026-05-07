const Product = require("../models/product");
const Order = require("../models/order");
const Shop = require("../models/shop");
const { getPlanLimitsForShop } = require("../middleware/checkBilling");
const { verifyWebhookHmac } = require("../utils/webhookHmac");

const handleShopifyWebhook = async (req, res) => {
  try {
    const hmac = req.headers["x-shopify-hmac-sha256"];
    const topic = req.headers["x-shopify-topic"];
    const shop = req.headers["x-shopify-shop-domain"];

    const isValid = verifyWebhookHmac(req.body, hmac);

    if (!isValid) {
      return res.status(401).send("Invalid webhook HMAC");
    }

    const data = JSON.parse(req.body.toString("utf8"));

    console.log("Webhook received:", topic, shop);

    const { planLimits } = await getPlanLimitsForShop(shop);

    if (topic === "products/create" || topic === "products/update") {
      const shopifyProductId = `gid://shopify/Product/${data.id}`;
      const existingProduct = await Product.exists({
        shop,
        shopifyProductId,
      });

      if (existingProduct || (await Product.countDocuments({ shop })) < planLimits.maxProducts) {
        await Product.findOneAndUpdate(
          {
            shop,
            shopifyProductId,
          },
          {
            shop,
            shopifyProductId,
            title: data.title,
            status: data.status?.toUpperCase(),
            vendor: data.vendor,
            productType: data.product_type,
            variants: data.variants || [],
            rawData: data,
          },
          { upsert: true, new: true }
        );
      }
    }

    if (topic === "products/delete") {
      await Product.findOneAndDelete({
        shop,
        shopifyProductId: `gid://shopify/Product/${data.id}`,
      });
    }

    if (topic === "orders/create" || topic === "orders/updated") {
      if (planLimits.ordersSync) {
        await Order.findOneAndUpdate(
          {
            shop,
            shopifyOrderId: `gid://shopify/Order/${data.id}`,
          },
          {
            shop,
            shopifyOrderId: `gid://shopify/Order/${data.id}`,
            name: data.name,
            email: data.email,
            financialStatus: data.financial_status,
            fulfillmentStatus: data.fulfillment_status,
            totalPrice: data.total_price,
            currencyCode: data.currency,
            rawData: data,
          },
          { upsert: true, new: true }
        );
      }
    }

    if (topic === "app/uninstalled") {
      await Shop.findOneAndUpdate(
        { shop },
        {
          isActive: false,
          accessToken: "",
        }
      );
    }

    return res.status(200).send("Webhook processed");
  } catch (error) {
    console.error("Webhook error:", error.message);
    return res.status(500).send("Webhook failed");
  }
};

module.exports = { handleShopifyWebhook };
