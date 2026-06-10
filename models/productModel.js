const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    sku: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    barcode: {
      type: String,
      trim: true
    },

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true
    },

    purchasePrice: {
      type: Number,
      required: true,
      default: 0
    },

    sellingPrice: {
      type: Number,
      required: true,
      default: 0
    },

    stock: {
      type: Number,
      required: true,
      default: 0
    },

    lowStockLimit: {
      type: Number,
      default: 5
    },

    image: {
      type: String,
      default: ""
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

const Product = mongoose.model("Product", productSchema);
module.exports = Product;