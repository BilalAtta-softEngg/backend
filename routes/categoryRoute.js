const express = require("express");
const {
  createCategory,
  getCategories,
  updateCategory,
  deleteCategory
} = require("../controllers/categoryController");

const { authMiddleWare } = require("../middleware/authMiddleware");
const { adminOrManager } = require("../middleware/roleMiddleware");

const router = express.Router();

router.get("/", authMiddleWare, getCategories);
router.post("/", authMiddleWare, adminOrManager, createCategory);
router.put("/:id", authMiddleWare, adminOrManager, updateCategory);
router.delete("/:id", authMiddleWare, adminOrManager, deleteCategory);

module.exports = router;