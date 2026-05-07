const mongoose = require("mongoose");

const settingSchema = new mongoose.Schema(
  {
    shop: {
      type: String,
      required: true,
      unique: true,
    },

    lowStockLimit: {
      type: Number,
      default: 5,
    },

    alertEmail: {
      type: String,
      default: "",
    },

    alertsEnabled: {
      type: Boolean,
      default: true,
    },

    autoSyncEnabled: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Setting = mongoose.models.Settings || mongoose.model("Settings", settingSchema);
module.exports = Setting;
