const Purchase = require("../models/purchaseModel");
const Product = require("../models/productModel");
const Supplier = require("../models/supplierModel");
const logActivity = require("../utils/activeLogger");

const createPurchase = async (req, res) => {
  try {
    const { supplier, items, paidAmount = 0 } = req.body;

    if (!supplier) {
      return res.status(400).json({
        success: false,
        message: "Supplier is required"
      });
    }

    const supplierExists = await Supplier.findById(supplier);

    if (!supplierExists) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found"
      });
    }

    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Purchase items are required"
      });
    }

    let purchaseItems = [];
    let totalAmount = 0;

    for (const item of items) {
      const product = await Product.findById(item.product);

      if (!product) {
        return res.status(404).json({
          success: false,
          message: `Product not found: ${item.product}`
        });
      }

      const quantity = Number(item.quantity);
      const purchasePrice = Number(item.purchasePrice);
      const itemSubtotal = quantity * purchasePrice;

      purchaseItems.push({
        product: product._id,
        name: product.name,
        quantity,
        purchasePrice,
        subtotal: itemSubtotal
      });

      totalAmount += itemSubtotal;

      product.stock += quantity;
      product.purchasePrice = purchasePrice;

      await product.save();
    }

    const dueAmount = totalAmount - Number(paidAmount);

    let paymentStatus = "Unpaid";

    if (Number(paidAmount) >= totalAmount) {
      paymentStatus = "Paid";
    } else if (Number(paidAmount) > 0) {
      paymentStatus = "Partial";
    }

    const purchase = await Purchase.create({
      supplier,
      items: purchaseItems,
      totalAmount,
      paidAmount,
      dueAmount,
      paymentStatus,
      createdBy: req.user._id
    });

// Activity log for Purchase creation
      await logActivity({
      user: req.user,
      action: "CREATE",
      module: "PURCHASE",
      description: `Created purchase with total amount ${totalAmount}`,
      metadata: {
        purchaseId: purchase._id,
        supplier,
        totalAmount,
        paidAmount,
        dueAmount
      }
    });

    const populatedPurchase = await Purchase.findById(purchase._id)
      .populate("supplier", "name phone companyName")
      .populate("createdBy", "name email role");

    res.status(201).json({
      success: true,
      message: "Purchase created and stock updated successfully",
      purchase: populatedPurchase
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Purchase create failed",
      error: error.message
    });
  }
};

const getPurchases = async (req, res) => {
  try {
    const purchases = await Purchase.find()
      .populate("supplier", "name phone companyName")
      .populate("createdBy", "name email role")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: purchases.length,
      purchases
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Purchases fetch failed",
      error: error.message
    });
  }
};

const getPurchaseById = async (req, res) => {
  try {
    const purchase = await Purchase.findById(req.params.id)
      .populate("supplier", "name phone email address companyName")
      .populate("createdBy", "name email role");

    if (!purchase) {
      return res.status(404).json({
        success: false,
        message: "Purchase not found"
      });
    }

    res.json({
      success: true,
      purchase
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Purchase fetch failed",
      error: error.message
    });
  }
};

module.exports = {
  createPurchase,
  getPurchases,
  getPurchaseById
};