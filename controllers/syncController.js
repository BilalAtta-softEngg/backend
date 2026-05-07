const SyncQueue = require("../models/syncQueue");

const getSyncHistory = async (req, res) => {
  try {
    const { status, type } = req.query;
    const shop = req.shop || req.query.shop;

    if (!shop) {
      return res.status(400).json({ message: "shop is required" });
    }

    const filter = { shop };

    if (status) {
      filter.status = status;
    }

    if (type) {
      filter.type = type;
    }

    const syncHistory = await SyncQueue.find(filter)
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({
      shop,
      total: syncHistory.length,
      syncHistory,
    });
  } catch (error) {
    console.error("Sync history error:", error.message);
    res.status(500).json({
      message: "Sync history failed",
      error: error.message,
    });
  }
};

const retrySyncItem = async (req, res) => {
  try {
    const { id } = req.params;
    const shop = req.shop || req.query.shop;

    if (!shop) {
      return res.status(400).json({ message: "shop is required" });
    }

    const syncItem = await SyncQueue.findOneAndUpdate(
      { _id: id, shop },
      {
        status: "PENDING",
        error: "",
        completedAt: null,
      },
      { new: true }
    );

    if (!syncItem) {
      return res.status(404).json({ message: "Sync item not found" });
    }

    res.json({
      message: "Sync item added back to pending queue",
      syncItem,
    });
  } catch (error) {
    console.error("Retry sync error:", error.message);
    res.status(500).json({
      message: "Retry sync failed",
      error: error.message,
    });
  }
};

module.exports = {
  getSyncHistory,
  retrySyncItem,
};
