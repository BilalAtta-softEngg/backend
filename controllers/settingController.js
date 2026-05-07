const Setting = require("../models/setting");

const getSettings = async (req, res) => {
  try {
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ message: "shop is required" });
    }

    let settings = await Setting.findOne({ shop });

    if (!settings) {
      settings = await Setting.create({
        shop,
        lowStockLimit: 5,
        alertEmail: "",
        alertsEnabled: true,
        autoSyncEnabled: true,
      });
    }

    res.json(settings);
  } catch (error) {
    console.error("Get settings error:", error.message);
    res.status(500).json({
      message: "Get settings failed",
      error: error.message,
    });
  }
};

const updateSettings = async (req, res) => {
  try {
    const { shop } = req.query;
    const {
      lowStockLimit,
      alertEmail,
      alertsEnabled,
      autoSyncEnabled,
    } = req.body;

    if (!shop) {
      return res.status(400).json({ message: "shop is required" });
    }

    const settings = await Setting.findOneAndUpdate(
      { shop },
      {
        lowStockLimit: Number(lowStockLimit),
        alertEmail,
        alertsEnabled,
        autoSyncEnabled,
      },
      { upsert: true, new: true }
    );

    res.json({
      message: "Settings updated successfully",
      settings,
    });
  } catch (error) {
    console.error("Update settings error:", error.message);
    res.status(500).json({
      message: "Update settings failed",
      error: error.message,
    });
  }
};

module.exports = {
  getSettings,
  updateSettings,
};
