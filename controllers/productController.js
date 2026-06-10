const Product = require("../models/product");
const SyncQueue = require("../models/syncQueue");

const getProducts = async (req, res) => {
  const { shop } = req.query;
  const products = await Product.find(shop ? { shop } : {}).sort({ createdAt: -1 });
  // console.log("PRODUCTS :", products)
  res.json(products);
};

const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { title } = req.body;

    if (!title) {
      return res.status(400).json({ message: "title is required" });
    }

    const product = await Product.findByIdAndUpdate(
      id,
      { title },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    await SyncQueue.create({
      shop: product.shop,
      type: "PRODUCT_UPDATE",
      payload: {
        productId: product.shopifyProductId,
        title,
      },
      status: "PENDING",
    });
console.log("Product updated locally, queued for Shopify sync:", product);
    return res.json({
      message: "Product updated locally. Shopify will update by cron.",
      product,
    });
  } catch (error) {
    console.error("Update product error:", error.message);
    return res.status(500).json({
      message: "Product update failed",
      error: error.message,
    });
  }
};



module.exports = { getProducts, updateProduct };
