const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    shop: String,
    shopifyOrderId: String,
    name: String,
    email: String,
    financialStatus: String,
    fulfillmentStatus: String,
    totalPrice: String,
    currencyCode: String,
    rawData: Object
  },
  { timestamps: true }
);

const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);
module.exports = Order;