const mongoose = require("mongoose");

const stockAdjustmentSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },

    type: {
      type: String,
      enum: ["INCREASE", "DECREASE"],
      required: true
    },

    quantity: {
      type: Number,
      required: true,
      min: 1
    },

    previousStock: {
      type: Number,
      required: true
    },

    newStock: {
      type: Number,
      required: true
    },

    reason: {
      type: String,
      required: true
    },

    adjustedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  { timestamps: true }
);

const StockAdjustment = mongoose.model("StockAdjustment", stockAdjustmentSchema);
module.exports = StockAdjustment;