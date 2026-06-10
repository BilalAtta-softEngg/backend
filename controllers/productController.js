const Product = require("../models/productModel");
const logActivity = require("../utils/activeLogger")

const createProduct = async (req, res) => {
  try {
    const { name, sku, barcode, category, purchasePrice, sellingPrice, stock, lowStockLimit } = req.body;

    const image = req.file ? `/uploads/${req.file.filename}` : "";

    const product = await Product.create({
      name,
      sku,
      barcode,
      category,
      purchasePrice,
      sellingPrice,
      stock,
      lowStockLimit,
      image
    });

    // Log activity
    await logActivity({
      user: req.user,
      action: "CREATE",
      module: "PRODUCT",
      description: `Created product ${product.name}`,
      metadata: {
        productId: product._id,
        sku: product.sku,
        stock: product.stock
      }
    })

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      product
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Product create failed",
      error: error.message
    });
  }
};

const getProducts = async (req, res) => {
  try {
    const { search, category, lowStock } = req.query;

    let filter = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { sku: { $regex: search, $options: "i" } },
        { barcode: { $regex: search, $options: "i" } }
      ];
    }

    if (category) {
      filter.category = category;
    }

    let products = await Product.find(filter)
      .populate("category", "name")
      .sort({ createdAt: -1 });

    if (lowStock === "true") {
      products = products.filter(
        (product) => product.stock <= product.lowStockLimit
      );
    }

    res.json({
      success: true,
      products
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Products fetch failed",
      error: error.message
    });
  }
};

const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate(
      "category",
      "name"
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.json({
      success: true,
      product
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Product fetch failed",
      error: error.message
    });
  }
};

const getProductByBarcode = async (req, res) => {
  try {
    const product = await Product.findOne({
      barcode: req.params.barcode,
      isActive: true
    }).populate("category", "name");

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found with this barcode"
      });
    }

    res.json({
      success: true,
      product
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Barcode product fetch failed",
      error: error.message
    });
  }
};

const updateProduct = async (req, res) => {
  try {
    const updateData = { ...req.body };

    if (req.file) {
      updateData.image = `/uploads/${req.file.filename}`;
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    // Log activity
    await logActivity({
      user: req.user,
      action: "UPDATE",
      module: "PRODUCT",
      description: `Updated product ${product.name}`,
      metadata: {
        productId: product._id,
        sku: product.sku
      }
    })

    res.json({
      success: true,
      message: "Product updated successfully",
      product
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Product update failed",
      error: error.message
    });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    // Log activity
    await logActivity({
      user: req.user,
      action: "DELETE",
      module: "PRODUCT",
      description: `Deleted product ${product.name}`,
      metadata: {
        productId: product._id,
        sku: product.sku
      }
    });

    res.json({
      success: true,
      message: "Product deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Product delete failed",
      error: error.message
    });
  }
};

const posProductSearch = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q) {
      return res.status(400).json({
        success: false,
        message: "Search query is required"
      });
    }

    const products = await Product.find({
      isActive: true,
      $or: [
        { barcode: q },
        { sku: q },
        { name: { $regex: q, $options: "i" } },
        { sku: { $regex: q, $options: "i" } },
        { barcode: { $regex: q, $options: "i" } }
      ]
    })
      .populate("category", "name")
      .limit(20);

    res.json({
      success: true,
      count: products.length,
      products
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "POS product search failed",
      error: error.message
    });
  }
};

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  getProductByBarcode,
  updateProduct,
  deleteProduct,
  posProductSearch
};