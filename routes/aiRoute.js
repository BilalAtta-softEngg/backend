const express = require("express");
const router = express.Router();

const {
  generateInventorySuggestion,
} = require("../controllers/aiController");

router.post("/inventory-suggestion", generateInventorySuggestion);

module.exports = router;