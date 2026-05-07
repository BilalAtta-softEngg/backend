const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    shop: String,
    shopifyProductId: String,
    title: String,
    status: String,
    vendor: String,
    productType: String,
    variants: Array,
    rawData: Object
  },
  { timestamps: true }
);

const Product = mongoose.models.Product || mongoose.model("Product", productSchema);
module.exports = Product;