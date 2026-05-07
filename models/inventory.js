const mongoose = require("mongoose");

const inventorySchema = new mongoose.Schema(
  {
    shop: String,
    productId: String,
    variantId: String,
    inventoryItemId: String,
    inventoryLevelId: String,
    locationId: String,
    title: String,
    sku: String,
    quantity: Number,
    rawData: Object
  },
  { timestamps: true }
);

const Inventory = mongoose.models.Inventory || mongoose.model("Inventory", inventorySchema);
module.exports = Inventory;
