const mongoose = require("mongoose");

const settingSchema = new mongoose.Schema(
  {
    storeName: {
      type: String,
      default: "Smart POS System"
    },

    storePhone: {
      type: String,
      default: "0300-1234567"
    },

    storeAddress: {
      type: String,
      default: "Karachi, Pakistan"
    },

    currency: {
      type: String,
      default: "Rs."
    },

    taxPercentage: {
      type: Number,
      default: 0
    },

    receiptFooter: {
      type: String,
      default: "Thank you for shopping with us!"
    },

    defaultLowStockLimit: {
      type: Number,
      default: 5
    }
  },
  { timestamps: true }
);

const Setting = mongoose.model("Setting", settingSchema);
module.exports = Setting;