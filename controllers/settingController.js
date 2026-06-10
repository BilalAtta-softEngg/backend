const Setting = require("../models/settingModel");
const logActivity = require("../utils/activeLogger");

const getSettings = async (req, res) => {
  try {
    let settings = await Setting.findOne();

    if (!settings) {
      settings = await Setting.create({});
    }

    res.json({
      success: true,
      settings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Settings fetch failed",
      error: error.message
    });
  }
};

const updateSettings = async (req, res) => {
  try {
    let settings = await Setting.findOne();

    if (!settings) {
      settings = await Setting.create(req.body);

      await logActivity({
        user: req.user,
        action: "CREATE",
        module: "SETTINGS",
        description: "Created application settings",
        metadata: {
          settingsId: settings._id,
          settings: req.body
        }
      });
    } else {
      settings = await Setting.findByIdAndUpdate(settings._id, req.body, {
        new: true
      });

      await logActivity({
        user: req.user,
        action: "UPDATE",
        module: "SETTINGS",
        description: "Updated application settings",
        metadata: {
          settingsId: settings._id,
          settings: req.body
        }
      });
    }

    res.json({
      success: true,
      message: "Settings updated successfully",
      settings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Settings update failed",
      error: error.message
    });
  }
};

module.exports = {
  getSettings,
  updateSettings
};