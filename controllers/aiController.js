const openai = require("../utils/openaiClient");
const mongoose = require("mongoose");
const Product = require("../models/product");
const Inventory = require("../models/inventory");
const Setting = require("../models/setting");

const escapeRegex = (value = "") =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const findProductContext = async ({ shop, productId, shopifyProductId, productName }) => {
  let product = null;

  if (productId || shopifyProductId) {
    const productFilters = [];

    if (productId) {
      if (mongoose.isValidObjectId(productId)) {
        productFilters.push({ _id: productId });
      }
      productFilters.push({ shopifyProductId: productId });
    }

    if (shopifyProductId) {
      productFilters.push({ shopifyProductId });
    }

    product = await Product.findOne({
      shop,
      $or: productFilters,
    });
  }

  if (!product && productName) {
    product = await Product.findOne({
      shop,
      title: { $regex: escapeRegex(productName), $options: "i" },
    });
  }

  const resolvedShopifyProductId =
    product?.shopifyProductId || shopifyProductId || productId || null;

  const inventoryItems = resolvedShopifyProductId
    ? await Inventory.find({
      shop,
      productId: resolvedShopifyProductId,
    }).sort({ createdAt: -1 })
    : [];

  return { product, inventoryItems, resolvedShopifyProductId };
};

const generateInventorySuggestion = async (req, res) => {
  try {
    const {
      shop,
      productId,
      shopifyProductId,
      productName,
      quantity,
      salesCount,
    } = req.body;

    if (!shop) {
      return res.status(400).json({
        success: false,
        message: "shop is required",
      });
    }

    const { product, inventoryItems, resolvedShopifyProductId } =
      await findProductContext({
        shop,
        productId,
        shopifyProductId,
        productName,
      });

    const fallbackQuantity =
      quantity === undefined || quantity === null || quantity === ""
        ? null
        : Number(quantity);

    const totalQuantityFromDb = inventoryItems.reduce(
      (sum, item) => sum + (Number(item.quantity) || 0),
      0
    );

    const currentQuantity =
      inventoryItems.length > 0
        ? totalQuantityFromDb
        : Number.isFinite(fallbackQuantity)
          ? fallbackQuantity
          : null;

    if (!product && inventoryItems.length === 0 && currentQuantity === null) {
      return res.status(404).json({
        success: false,
        message:
          "Product data not found in DB. Send a valid shop with productId, shopifyProductId, or productName.",
      });
    }

    const setting = await Setting.findOne({ shop });
    const lowStockLimit = setting?.lowStockLimit ?? 5;
    const resolvedProductName =
      product?.title || productName || inventoryItems[0]?.title || "Unknown Product";
    const resolvedSalesCount =
      salesCount === undefined || salesCount === null || salesCount === ""
        ? "not available"
        : salesCount;

    const variantSummary =
      inventoryItems.length > 0
        ? inventoryItems
          .map(
            (item) =>
              `${item.title || "Variant"} (SKU: ${item.sku || "N/A"}, Qty: ${Number(item.quantity) || 0
              })`
          )
          .join("\n")
        : "No variant inventory records found in DB.";

    const response = await openai.responses.create({
      model: "gpt-5.4-mini",
      input: `
You are an inventory assistant for a Shopify store.
Use only the product and inventory data provided below.
Do not mention or suggest any product that is not in this data.
Keep the answer short, practical, and in simple English.

Shop: ${shop}
Product Name: ${resolvedProductName}
Shopify Product ID: ${resolvedShopifyProductId || "not available"}
Product Status: ${product?.status || "not available"}
Vendor: ${product?.vendor || "not available"}
Product Type: ${product?.productType || "not available"}
Current Total Quantity: ${currentQuantity === null ? "not available" : currentQuantity
        }
Low Stock Limit: ${lowStockLimit}
Recent Sales Count: ${resolvedSalesCount}
Variant Count: ${inventoryItems.length}
Variant Inventory:${variantSummary}

Give one short stock suggestion for this product only.
If stock looks low, say restock soon.
If stock looks healthy, say no urgent restock needed.
      `,
    });
    // console.log("OpenAI Raw Response:", response);

    const data = res.json({
      success: true,
      suggestion: response.output_text?.trim(),
      context: {
        shop,
        productId: product?._id || null,
        shopifyProductId: resolvedShopifyProductId,
        productName: resolvedProductName,
        quantity: currentQuantity,
        lowStockLimit,
        inventoryCount: inventoryItems.length,
      },
    });
    // console.log("AI Suggestion Response:", data);
  } catch (error) {
    console.error("OpenAI Error:", error);

    res.status(500).json({
      success: false,
      message: "AI suggestion failed",
      error: error.message,
    });
  }
};

module.exports = {
  generateInventorySuggestion,
};
