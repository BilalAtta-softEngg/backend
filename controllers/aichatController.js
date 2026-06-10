const genAI = require("../utils/geminiClient");

const aiChatBot = async (req, res) => {
  try {
    const { message, shop } = req.body;
    console.log("User Message:", message);

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
    });

    const result = await model.generateContent(`
You are an AI assistant for a Shopify Inventory Management SaaS.

Shop: ${shop || "Unknown"}

User question:
${message}


Reply short and practical.
    `);

    const reply = result.response.text();
    console.log("Gemini Reply:", reply);

    res.json({
      success: true,
      reply,
    });
  } catch (error) {
    console.error("Gemini Error:", error.message);

    res.status(500).json({
      success: false,
      message: "AI chat failed",
      error: error.message,
    });
  }
};

module.exports = { aiChatBot };