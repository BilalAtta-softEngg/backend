const mongoose = require("mongoose");

const shopSchema = new mongoose.Schema(
  {
    shop: { type: String, required: true, unique: true },
    accessToken: { type: String, required: true },
    scope: String,
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

const Shop = mongoose.models.Shop || mongoose.model("Shop", shopSchema);
module.exports = Shop;