const cron = require("node-cron");
const Shop = require("../models/shop");
const Product = require("../models/product");
const Order = require("../models/order");
const Inventory = require("../models/inventory");
const SyncQueue = require("../models/syncQueue");
const { getPlanLimitsForShop } = require("../middleware/checkBilling");
const { sendLowStockAlerts } = require("../services/alertService");

const {
  fetchAllProducts,
  fetchAllOrders,
  updateShopifyProduct,
  updateShopifyInventory
} = require("../services/shopifyService");



const syncFromShopify = async () => {
  try {
    const shops = await Shop.find({ isActive: true });

    for (const shopData of shops) {
      try {
        console.log(`Starting sync for: ${shopData.shop}`);
        const { planLimits } = await getPlanLimitsForShop(shopData.shop);

        // PRODUCTS SYNC
        const products = await fetchAllProducts(
          shopData.shop,
          shopData.accessToken
        );

        for (const product of products) {
          const existingProduct = await Product.exists({
            shop: shopData.shop,
            shopifyProductId: product.id,
          });

          if (
            existingProduct ||
            (await Product.countDocuments({ shop: shopData.shop })) <
              planLimits.maxProducts
          ) {
            await Product.findOneAndUpdate(
              {
                shop: shopData.shop,
                shopifyProductId: product.id,
              },
              {
                shop: shopData.shop,
                shopifyProductId: product.id,
                title: product.title,
                status: product.status,
                vendor: product.vendor,
                productType: product.productType,
                variants: product.variants.edges.map((v) => v.node),
                rawData: product,
              },
              { upsert: true, new: true }
            );
          }

     
          // INVENTORY SYNC
          for (const variantEdge of product.variants.edges) {
            try {
              const variant = variantEdge.node;
              const existingInventory = await Inventory.exists({
                shop: shopData.shop,
                variantId: variant.id,
              });

              const inventoryLevel =
                variant.inventoryItem?.inventoryLevels?.edges?.[0]?.node;

              if (
                existingInventory ||
                (await Inventory.countDocuments({ shop: shopData.shop })) <
                  planLimits.maxInventory
              ) {
                await Inventory.findOneAndUpdate(
                  {
                    shop: shopData.shop,
                    variantId: variant.id,
                  },
                  {
                    shop: shopData.shop,
                    productId: product.id,
                    variantId: variant.id,
                    inventoryItemId: variant.inventoryItem?.id,

                    locationId: inventoryLevel?.location?.id || null,
                    locationName: "Default Location",

                    title: `${product.title} - ${variant.title}`,
                    sku: variant.sku,

                    quantity: variant.inventoryQuantity || 0,

                    rawData: variant,
                  },
                  { upsert: true, new: true }
                );
              }
            } catch (inventoryError) {
              console.error(
                `Inventory sync failed for variant ${variantEdge.node.id}:`,
                inventoryError.message
              );
            }
          }
        }

    // ORDER SYNC
        if (planLimits.ordersSync) {
          const orders = await fetchAllOrders(
            shopData.shop,
            shopData.accessToken
          );

          for (const order of orders) {
            await Order.findOneAndUpdate(
              {
                shop: shopData.shop,
                shopifyOrderId: order.id,
              },
              {
                shop: shopData.shop,
                shopifyOrderId: order.id,
                name: order.name,
                email: order.email,
                financialStatus: order.displayFinancialStatus,
                fulfillmentStatus: order.displayFulfillmentStatus,
                totalPrice: order.totalPriceSet?.shopMoney?.amount,
                currencyCode:
                  order.totalPriceSet?.shopMoney?.currencyCode,
                rawData: order,
              },
              { upsert: true, new: true }
            );
          }
        }

        console.log(`Synced successfully: ${shopData.shop}`);
      } catch (shopError) {
        console.error(
          `Sync failed for shop ${shopData.shop}:`,
          shopError.response?.data || shopError.message
        );
      }
    }
  } catch (error) {
    console.error(
      "Global Shopify sync error:",
      error.response?.data || error.message
    );
  }
};



const syncPendingUpdatesToShopify = async () => {
  const pending = await SyncQueue.find({ status: "PENDING" });

  for (const item of pending) {
    try {
      const shopData = await Shop.findOne({ shop: item.shop });

      if (!shopData) {
        throw new Error("Shop not found");
      }

      // PRODUCT UPDATE
      if (item.type === "PRODUCT_UPDATE") {
        const result = await updateShopifyProduct(
          shopData.shop,
          shopData.accessToken,
          item.payload.productId,
          item.payload.title
        );

        const userErrors =
          result?.productUpdate?.userErrors || [];

        if (userErrors.length > 0) {
          throw new Error(
            userErrors.map((e) => e.message).join(", ")
          );
        }
      }

      // INVENTORY UPDATE
      if (item.type === "INVENTORY_UPDATE") {
        const result = await updateShopifyInventory(
          shopData.shop,
          shopData.accessToken,
          item.payload.inventoryItemId,
          item.payload.locationId,
          item.payload.quantity
        );

        const userErrors =
          result?.inventorySetQuantities?.userErrors || [];

        if (userErrors.length > 0) {
          throw new Error(
            userErrors.map((e) => e.message).join(", ")
          );
        }
      }

      // SUCCESS
      item.status = "SUCCESS";
      item.error = "";
      item.completedAt = new Date();
      item.lastTriedAt = new Date();

      await item.save();

      console.log(
        `Sync success: ${item.type} | ${item.shop}`
      );

    } catch (error) {
      // FAILED
      item.status = "FAILED";
      item.error =
        error.response?.data?.message ||
        error.message ||
        "Unknown sync error";

      item.attempts = (item.attempts || 0) + 1;
      item.lastTriedAt = new Date();

      await item.save();

      console.error(
        `Sync failed: ${item.type} | ${item.shop}`,
        error.message
      );
    }
  }
};

cron.schedule("*/5 * * * *", async () => {
  console.log("Cron running every 5 minutes...");
  try {
    await syncFromShopify();
  } catch (error) {
    console.error("syncFromShopify failed:", error.message);
  }

  try {
    await syncPendingUpdatesToShopify();
  } catch (error) {
    console.error("syncPendingUpdatesToShopify failed:", error.message);
  }

  try {
    await sendLowStockAlerts();
  } catch (error) {
    console.error("sendLowStockAlerts failed:", error.message);
  }
});
