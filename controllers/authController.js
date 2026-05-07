const axios = require("axios");
const Shop = require("../models/shop");
const { verifyShopifyHmac } = require("../utils/hmac");
const { registerWebhooks } = require("../services/shopifyService");

const installShopify = (req, res) => {
  const { shop } = req.query;
  console.log("Install request for shop:", shop);

  if (!shop) {
    return res.status(400).json({ message: "shop is required" });
  }

  const redirectUri = process.env.SHOPIFY_REDIRECT_URI;
  console.log("Redirect URI:", redirectUri);

  const installUrl =
    `https://${shop}/admin/oauth/authorize?` +
    `client_id=${process.env.SHOPIFY_API_KEY}` +
    `&scope=${process.env.SHOPIFY_SCOPES}` +
    `&redirect_uri=${redirectUri}`;
    // `&state=${state}`;
console.log("Redirecting to:", installUrl);
  return res.redirect(installUrl);
};

const shopifyCallback = async (req, res) => {
  try {
    const { shop, code } = req.query;

    if (!verifyShopifyHmac(req.query)) {
      return res.status(400).json({ message: "Invalid HMAC" });
    }

    const response = await axios.post(`https://${shop}/admin/oauth/access_token`, {
      client_id: process.env.SHOPIFY_API_KEY,
      client_secret: process.env.SHOPIFY_API_SECRET,
      code
    });
console.log("OAuth response:", response.data);
    await Shop.findOneAndUpdate(
      { shop },
      {
        shop,
        accessToken: response.data.access_token,
        scope: response.data.scope,
        isActive: true
      },
      { upsert: true, new: true }
    );
    await registerWebhooks(shop, response.data.access_token);

    return res.redirect(`${process.env.FRONTEND_URL}/dashboard?shop=${shop}`);
  } catch (error) {
    console.log(error.response?.data || error.message);
    return res.status(500).json({ message: "OAuth callback failed" });
  }
};



module.exports = {
  installShopify,
  shopifyCallback,
};
