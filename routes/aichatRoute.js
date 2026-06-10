const express = require("express");
const router = express.Router();

const { aiChatBot } = require("../controllers/aiChatController");

router.post("/chat", aiChatBot);

module.exports = router;