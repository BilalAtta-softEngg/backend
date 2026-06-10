const Expense = require("../models/expenseModel");
const logActivity = require("../utils/activeLogger"); 


const createExpense = async (req, res) => {
  try {
    const { title, category, amount, expenseDate, note } = req.body;

    if (!title || !category || !amount) {
      return res.status(400).json({
        success: false,
        message: "Title, category and amount are required"
      });
    }

    const expense = await Expense.create({
      title,
      category,
      amount: Number(amount),
      expenseDate: expenseDate || Date.now(),
      note,
      createdBy: req.user._id
    });

    await logActivity({
      user: req.user,
      action: "CREATE",
      module: "EXPENSE",
      description: `Created expense ${title} of amount ${amount}`,
      metadata: {
        expenseId: expense._id,
        title,
        category,
        amount
      }
    });

    const populatedExpense = await Expense.findById(expense._id).populate(
      "createdBy",
      "name email role"
    );

    res.status(201).json({
      success: true,
      message: "Expense created successfully",
      expense: populatedExpense
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Expense create failed",
      error: error.message
    });
  }
};

const getExpenses = async (req, res) => {
  try {
    const { category, startDate, endDate } = req.query;

    let filter = {};

    if (category) {
      filter.category = category;
    }

    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      filter.expenseDate = {
        $gte: start,
        $lte: end
      };
    }

    const expenses = await Expense.find(filter)
      .populate("createdBy", "name email role")
      .sort({ expenseDate: -1 });

    const totalExpense = expenses.reduce(
      (total, expense) => total + expense.amount,
      0
    );

    res.json({
      success: true,
      count: expenses.length,
      totalExpense,
      expenses
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Expenses fetch failed",
      error: error.message
    });
  }
};

const updateExpense = async (req, res) => {
  try {
    const { title, category, amount, expenseDate, note } = req.body;

    const expense = await Expense.findById(req.params.id);

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found"
      });
    }

    expense.title = title || expense.title;
    expense.category = category || expense.category;
    expense.amount = amount !== undefined ? Number(amount) : expense.amount;
    expense.expenseDate = expenseDate || expense.expenseDate;
    expense.note = note !== undefined ? note : expense.note;

    await expense.save();

    await logActivity({
      user: req.user,
      action: "UPDATE",
      module: "EXPENSE",
      description: `Updated expense ${expense.title}`,
      metadata: {
        expenseId: expense._id,
        title: expense.title,
        category: expense.category,
        amount: expense.amount
      }
    });

    res.json({
      success: true,
      message: "Expense updated successfully",
      expense
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Expense update failed",
      error: error.message
    });
  }
};

const deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findByIdAndDelete(req.params.id);

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found"
      });
    }

    await logActivity({
      user: req.user,
      action: "DELETE",
      module: "EXPENSE",
      description: `Deleted expense ${expense.title}`,
      metadata: {
        expenseId: expense._id,
        title: expense.title,
        category: expense.category,
        amount: expense.amount
      }
    });

    res.json({
      success: true,
      message: "Expense deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Expense delete failed",
      error: error.message
    });
  }
};

const getExpenseSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let match = {};

    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      match.expenseDate = {
        $gte: start,
        $lte: end
      };
    }

    const categorySummary = await Expense.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$category",
          totalAmount: { $sum: "$amount" },
          totalRecords: { $sum: 1 }
        }
      },
      { $sort: { totalAmount: -1 } }
    ]);

    const totalData = await Expense.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalExpense: { $sum: "$amount" },
          totalRecords: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      totalExpense: totalData[0]?.totalExpense || 0,
      totalRecords: totalData[0]?.totalRecords || 0,
      categorySummary
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Expense summary failed",
      error: error.message
    });
  }
};

module.exports = {
  createExpense,
  getExpenses,
  updateExpense,
  deleteExpense,
  getExpenseSummary
};