const ActivityLog = require("../models/activeLog");

const getActivityLogs = async (req, res) => {
  try {
    const { module, action, startDate, endDate } = req.query;

    let filter = {};

    if (module) {
      filter.module = module;
    }

    if (action) {
      filter.action = action;
    }

    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      filter.createdAt = {
        $gte: start,
        $lte: end
      };
    }

    const logs = await ActivityLog.find(filter)
      .populate("user", "name email role")
      .sort({ createdAt: -1 })
      .limit(200);

    res.json({
      success: true,
      count: logs.length,
      logs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Activity logs fetch failed",
      error: error.message
    });
  }
};

module.exports = {
  getActivityLogs
};