const express = require("express");

const {
  createExpense,
  getExpenses,
  updateExpense,
  deleteExpense,
  getExpenseSummary
} = require("../controllers/expenseController");

const { authMiddleWare } = require("../middleware/authMiddleware");
const { adminOnly, adminOrManager } = require("../middleware/roleMiddleware");

const router = express.Router();

router.get("/", authMiddleWare, adminOrManager, getExpenses);
router.post("/", authMiddleWare, adminOrManager, createExpense);

router.get("/summary", authMiddleWare, adminOrManager, getExpenseSummary);

router.put("/:id", authMiddleWare, adminOrManager, updateExpense);
router.delete("/:id", authMiddleWare, adminOnly, deleteExpense);

module.exports = router;