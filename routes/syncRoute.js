const express = require("express");
const {
  getSyncHistory,
  retrySyncItem,
} = require("../controllers/syncController");

const router = express.Router();

router.get("/history", getSyncHistory);
router.put("/retry/:id", retrySyncItem);

module.exports = router;
