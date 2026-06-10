const mongoose = require("mongoose");

const saleItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },

    name: {
      type: String,
      required: true
    },

    quantity: {
      type: Number,
      required: true,
      min: 1
    },

    price: {
      type: Number,
      required: true
    },

    purchasePrice: {
      type: Number,
      required: true,
      default: 0
    },

    subtotal: {
      type: Number,
      required: true
    },

    profit: {
      type: Number,
      required: true,
      default: 0
    }
  },
  { _id: false }
);

const saleSchema = new mongoose.Schema(
  {
    invoiceNo: {
      type: String,
      required: true,
      unique: true
    },

    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      default: null
    },

    customerName: {
      type: String,
      default: "Walk-in Customer"
    },

    items: [saleItemSchema],

    subtotal: {
      type: Number,
      required: true,
      default: 0
    },

    discount: {
      type: Number,
      default: 0
    },

    tax: {
      type: Number,
      default: 0
    },

    grandTotal: {
      type: Number,
      required: true,
      default: 0
    },

    totalProfit: {
      type: Number,
      required: true,
      default: 0
    },

    paymentMethod: {
      type: String,
      enum: ["Cash", "Card", "JazzCash", "EasyPaisa", "Bank Transfer"],
      default: "Cash",
    },

    paymentBreakdown: [
  {
    method: {
      type: String,
      enum: [
        "Cash",
        "Card",
        "JazzCash",
        "EasyPaisa",
        "Bank Transfer"
      ]
    },

    amount: {
      type: Number,
      required: true,
      min: 0
    }
  }
],

    paidAmount: {
      type: Number,
      default: 0
    },

    changeAmount: {
      type: Number,
      default: 0
    },

    cashier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    invoicePdf: {
      type: String,
      default: ""
    },

    refundReason: {
      type: String,
      default: ""
    },

    refundedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    refundedAt: {
      type: Date,
      default: null
    },

    status: {
      type: String,
      enum: ["Completed", "Refunded", "Cancelled"],
      default: "Completed"
    }
  },
  { timestamps: true }
);

const Sale = mongoose.model("Sale", saleSchema);
module.exports = Sale;