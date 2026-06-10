const PurchaseReturn = require("../models/purchaseReturnModel");
const Product = require("../models/productModel");
const Purchase = require("../models/purchaseModel");

const createPurchaseReturn = async (req, res) => {
  try {
    const { purchaseId, supplier, items, reason } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Return items required"
      });
    }

    let totalAmount = 0;

    // calculate total + update stock
    for (let item of items) {
      item.total = item.quantity * item.price;
      totalAmount += item.total;

      // 🔥 IMPORTANT: stock adjust (return = stock increase)
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity }
      });
    }

    const returnDoc = await PurchaseReturn.create({
      purchase: purchaseId,
      supplier,
      items,
      reason,
      totalAmount
    });

    // optional: mark purchase partially returned
    await Purchase.findByIdAndUpdate(purchaseId, {
      $set: { isReturned: true }
    });

    return res.status(201).json({
      success: true,
      message: "Purchase return created successfully",
      data: returnDoc
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};