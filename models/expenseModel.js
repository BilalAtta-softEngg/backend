const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },

    category: {
      type: String,
      enum: [
        "Rent",
        "Electricity",
        "Internet",
        "Salary",
        "Transport",
        "Maintenance",
        "Supplies",
        "Miscellaneous"
      ],
      required: true
    },

    amount: {
      type: Number,
      required: true,
      min: 0
    },

    expenseDate: {
      type: Date,
      default: Date.now
    },

    note: {
      type: String,
      default: ""
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  { timestamps: true }
);

const Expense = mongoose.model("Expense", expenseSchema);
module.exports = Expense;