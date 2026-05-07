const crypto = require("crypto");

const verifyWebhookHmac = (rawBody, hmacHeader) => {
  if (!rawBody || !hmacHeader) return false;

  const digest = crypto
    .createHmac("sha256", process.env.SHOPIFY_API_SECRET)
    .update(rawBody)
    .digest("base64");

  try {
    return crypto.timingSafeEqual(
      Buffer.from(digest, "utf8"),
      Buffer.from(hmacHeader, "utf8")
    );
  } catch {
    return false;
  }
};

module.exports = { verifyWebhookHmac };