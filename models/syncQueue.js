const mongoose = require("mongoose");

const syncQueueSchema = new mongoose.Schema(
  {
    shop: String,
    type: {
      type: String,
      enum: ["PRODUCT_UPDATE", "INVENTORY_UPDATE"],
      required: true,
    },
    payload: Object,
    status: {
      type: String,
      enum: ["PENDING", "SUCCESS", "FAILED"],
      default: "PENDING",
    },
    error: String,
    attempts: {
      type: Number,
      default: 0,
    },
    lastTriedAt: Date,
    completedAt: Date,
  },
  { timestamps: true }
);

const SyncQueue =
  mongoose.models.SyncQueue || mongoose.model("SyncQueue", syncQueueSchema);

module.exports = SyncQueue;