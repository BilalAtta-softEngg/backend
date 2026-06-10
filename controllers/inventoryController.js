const Inventory = require("../models/inventory");
const SyncQueue = require("../models/syncQueue");
const Setting = require("../models/setting");

const getInventory = async (req, res) => {
  try {
    const shop = req.shop || req.query.shop || req.body.shop;

    if (!shop) {
      return res.status(400).json({ message: "shop is required" });
    }

    const inventory = await Inventory.find({ shop }).sort({ createdAt: -1 });
    res.json(inventory);
  } catch (error) {
    console.error("Get inventory error:", error.message);
    res.status(500).json({
      message: "Get inventory failed",
      error: error.message,
    });
  }
};


const updateInventory = async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity } = req.body;
    const shop = req.shop || req.query.shop || req.body.shop;

    if (!shop) {
      return res.status(400).json({ message: "shop is required" });
    }

    if (quantity === undefined || quantity === null || quantity === "") {
      return res.status(400).json({ message: "quantity is required" });
    }

    const parsedQuantity = Number(quantity);

    if (!Number.isFinite(parsedQuantity) || parsedQuantity < 0) {
      return res.status(400).json({ message: "quantity must be a valid non-negative number" });
    }

    const inventory = await Inventory.findOne({ _id: id, shop });

    if (!inventory) {
      return res.status(404).json({ message: "Inventory not found" });
    }

    if (!inventory.locationId) {
      return res.status(400).json({
        message: "locationId missing. Please run Shopify sync again before updating inventory.",
      });
    }

    const setting = await Setting.findOne({ shop });

    if (setting && setting.autoSyncEnabled === false) {
      return res.status(409).json({
        message: "Auto sync is disabled for this shop. Enable it before updating Shopify data.",
      });
    }

    inventory.quantity = parsedQuantity;
    await inventory.save();

    await SyncQueue.create({
      shop: inventory.shop,
      type: "INVENTORY_UPDATE",
      payload: {
        inventoryItemId: inventory.inventoryItemId,
        locationId: inventory.locationId,
        quantity: parsedQuantity,
      },
      status: "PENDING",
    });


    res.json({
      message: "Inventory updated locally. Shopify will update by cron.",
      inventory,
    });
  } catch (error) {
    console.error("Update inventory error:", error.message);
    res.status(500).json({
      message: "Inventory update failed",
      error: error.message,
    });
  }
};

const getLowStockInventory = async (req, res) => {
 try {
    const shop = req.shop || req.query.shop || req.body.shop;

    if (!shop) {
      return res.status(400).json({ message: "shop is required" });
    }

    // Get user setting
    const setting = await Setting.findOne({ shop });

    const lowStockLimit = setting?.lowStockLimit || 5;
    console.log("Low stock limit for shop", shop, "is", lowStockLimit);

    const items = await Inventory.find({
      shop,
      quantity: { $lte: lowStockLimit },
    }).sort({ quantity: 1 });

   return res.json({
      shop,
      lowStockLimit,
      total: items.length,
      items,
    });
  } catch (error) {
    console.error("Low stock error:", error.message);
    res.status(500).json({
      message: "Low stock inventory failed",
      error: error.message,
    });
  }
};

module.exports = { getInventory, updateInventory, getLowStockInventory };
