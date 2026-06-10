const Product = require("../models/productModel");
const StockAdjustment = require("../models/stockAdjustmentModel");
const logActivity = require("../utils/activeLogger"); 


const createStockAdjustment = async (req, res) => {
  try {
    const { productId, type, quantity, reason } = req.body;

    if (!productId || !type || !quantity || !reason) {
      return res.status(400).json({
        success: false,
        message: "Product, type, quantity and reason are required"
      });
    }

    if (!["INCREASE", "DECREASE"].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Type must be INCREASE or DECREASE"
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    const adjustQty = Number(quantity);

    if (adjustQty <= 0) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be greater than 0"
      });
    }

    const previousStock = product.stock;
    let newStock = previousStock;

    if (type === "INCREASE") {
      newStock = previousStock + adjustQty;
    }

    if (type === "DECREASE") {
      if (previousStock < adjustQty) {
        return res.status(400).json({
          success: false,
          message: `Only ${previousStock} stock available`
        });
      }

      newStock = previousStock - adjustQty;
    }

    product.stock = newStock;
    await product.save();

    const adjustment = await StockAdjustment.create({
      product: product._id,
      type,
      quantity: adjustQty,
      previousStock,
      newStock,
      reason,
      adjustedBy: req.user._id
    });

    await logActivity({
      user: req.user,
      action: type,
      module: "STOCK_ADJUSTMENT",
      description: `${type} stock for ${product.name}. Previous: ${previousStock}, New: ${newStock}`,
      metadata: {
        productId: product._id,
        productName: product.name,
        sku: product.sku,
        type,
        quantity: adjustQty,
        previousStock,
        newStock,
        reason
      }
    });

    const populatedAdjustment = await StockAdjustment.findById(adjustment._id)
      .populate("product", "name sku barcode stock")
      .populate("adjustedBy", "name email role");

    res.status(201).json({
      success: true,
      message: "Stock adjusted successfully",
      adjustment: populatedAdjustment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Stock adjustment failed",
      error: error.message
    });
  }
};

const getStockAdjustments = async (req, res) => {
  try {
    const { type, productId, startDate, endDate } = req.query;

    let filter = {};

    if (type) {
      filter.type = type;
    }

    if (productId) {
      filter.product = productId;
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

    const adjustments = await StockAdjustment.find(filter)
      .populate("product", "name sku barcode stock")
      .populate("adjustedBy", "name email role")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: adjustments.length,
      adjustments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Stock adjustments fetch failed",
      error: error.message
    });
  }
};

module.exports = {
  createStockAdjustment,
  getStockAdjustments
};