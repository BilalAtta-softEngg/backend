const mongoose = require("mongoose");

const activityLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    action: {
      type: String,
      required: true
    },

    module: {
      type: String,
      required: true
    },

    description: {
      type: String,
      required: true
    },

    metadata: {
      type: Object,
      default: {}
    }
  },
  { timestamps: true }
);

const ActiveLog = mongoose.model("ActivityLog", activityLogSchema);
module.exports = ActiveLog;