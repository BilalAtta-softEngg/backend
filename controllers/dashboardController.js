const Product = require("../models/product");
const Order = require("../models/order");
const Inventory = require("../models/inventory");
const SyncQueue = require("../models/syncQueue");

const getDashboardSummary = async (req, res) => {
  try {
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ message: "shop is required" });
    }

    const lowStockLimit = Number(req.query.lowStockLimit) || 5;

    const [
      totalProducts,
      totalOrders,
      totalInventoryItems,
      lowStockItems,
      outOfStockItems,
      pendingSync,
      failedSync,
    ] = await Promise.all([
      Product.countDocuments({ shop }),
      Order.countDocuments({ shop }),
      Inventory.countDocuments({ shop }),
      Inventory.countDocuments({
        shop,
        quantity: { $gt: 0, $lte: lowStockLimit },
      }),
      Inventory.countDocuments({
        shop,
        quantity: { $lte: 0 },
      }),
      SyncQueue.countDocuments({
        shop,
        status: "PENDING",
      }),
      SyncQueue.countDocuments({
        shop,
        status: "FAILED",
      }),
    ]);

    res.json({
      shop,
      lowStockLimit,
      totalProducts,
      totalOrders,
      totalInventoryItems,
      lowStockItems,
      outOfStockItems,
      pendingSync,
      failedSync,
    });
  } catch (error) {
    console.error("Dashboard summary error:", error.message);
    res.status(500).json({
      message: "Dashboard summary failed",
      error: error.message,
    });
  }
};

module.exports = { getDashboardSummary };
