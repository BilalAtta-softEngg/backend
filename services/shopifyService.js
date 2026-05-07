const axios = require("axios");
const crypto = require("crypto");

const callShopifyGraphQL = async (shop, accessToken, query, variables = {}) => {
  const response = await axios.post(
    `https://${shop}/admin/api/${process.env.SHOPIFY_API_VERSION}/graphql.json`,
    { query, variables },
    {
      headers: {
        "X-Shopify-Access-Token": accessToken,
        "Content-Type": "application/json"
      }
    }
  );

  if (response.data.errors) {
    throw new Error(JSON.stringify(response.data.errors));
  }

  return response.data.data;
};


const fetchAllProducts = async (shop, accessToken) => {
  let products = [];
  let cursor = null;
  let hasNextPage = true;

  const query = `
    query GetProducts($first: Int!, $after: String) {
      products(first: $first, after: $after) {
        edges {
          cursor

          node {
            id
            title
            status
            vendor
            productType

            variants(first: 50) {
              edges {
                node {
                  id
                  title
                  sku
                  inventoryQuantity

                  inventoryItem {
                    id

                    inventoryLevels(first: 10) {
                      edges {
                        node {
                          id

                          location {
                            id
                          
                          }

                          quantities(names: ["available"]) {
                            name
                            quantity
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }

        pageInfo {
          hasNextPage
        }
      }
    }
  `;

  while (hasNextPage) {
    const data = await callShopifyGraphQL(
      shop,
      accessToken,
      query,
      {
        first: 50,
        after: cursor
      }
    );

    const edges = data.products.edges;

    products.push(...edges.map((edge) => edge.node));

    hasNextPage = data.products.pageInfo.hasNextPage;

    cursor =
      edges.length > 0
        ? edges[edges.length - 1].cursor
        : null;
  }

  return products;
};

const fetchAllOrders = async (shop, accessToken) => {
  let orders = [];
  let cursor = null;
  let hasNextPage = true;

  const query = `
    query GetOrders($first: Int!, $after: String) {
      orders(first: $first, after: $after, sortKey: CREATED_AT, reverse: true) {
        edges {
          cursor
          node {
            id
            name
            email
            displayFinancialStatus
            displayFulfillmentStatus
            totalPriceSet {
              shopMoney {
                amount
                currencyCode
              }
            }
          }
        }
        pageInfo {
          hasNextPage
        }
      }
    }
  `;

  while (hasNextPage) {
    const data = await callShopifyGraphQL(shop, accessToken, query, {
      first: 50,
      after: cursor
    });

    const edges = data.orders.edges;
    orders.push(...edges.map((edge) => edge.node));

    hasNextPage = data.orders.pageInfo.hasNextPage;
    cursor = edges.length ? edges[edges.length - 1].cursor : null;
  }

  return orders;
};

const updateShopifyProduct = async (shop, accessToken, productId, title) => {
  const mutation = `
    mutation ProductUpdate($input: ProductInput!) {
      productUpdate(input: $input) {
        product {
          id
          title
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  return callShopifyGraphQL(shop, accessToken, mutation, {
    input: {
      id: productId,
      title
    }
  });
};


const updateShopifyInventory = async (
  shop,
  accessToken,
  inventoryItemId,
  locationId,
  quantity
) => {
  if (!locationId) {
    throw new Error("locationId is required for inventory update");
  }

  const mutation = `
    mutation InventorySetQuantities($input: InventorySetQuantitiesInput!, $key: String!) {
      inventorySetQuantities(input: $input) @idempotent(key: $key) {
        inventoryAdjustmentGroup {
          createdAt
          reason
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  return callShopifyGraphQL(shop, accessToken, mutation, {
    key: crypto.randomUUID(),
    input: {
      name: "available",
      reason: "correction",
      quantities: [
        {
          inventoryItemId,
          locationId,
          quantity: Number(quantity),
          changeFromQuantity: null
        }
      ]
    }
  });
};

const registerWebhooks = async (shop, accessToken) => {
  const baseUrl = String(process.env.BACKEND_URL || "").replace(/\/+$/, "");
  const webhookUrl = `${baseUrl}/api/webhooks/shopify`;

  const topics = [
    "PRODUCTS_CREATE",
    "PRODUCTS_UPDATE",
    "PRODUCTS_DELETE",
    "ORDERS_CREATE",
    "ORDERS_UPDATED",
    "APP_UNINSTALLED",
  ];

  const existingWebhookQuery = `
    query webhookSubscriptions($first: Int!) {
      webhookSubscriptions(first: $first) {
        edges {
          node {
            id
            topic
            endpoint {
              __typename
              ... on WebhookHttpEndpoint {
                callbackUrl
              }
            }
          }
        }
      }
    }
  `;

  const mutation = `
    mutation webhookSubscriptionCreate(
      $topic: WebhookSubscriptionTopic!,
      $webhookSubscription: WebhookSubscriptionInput!
    ) {
      webhookSubscriptionCreate(
        topic: $topic,
        webhookSubscription: $webhookSubscription
      ) {
        webhookSubscription {
          id
          topic
          endpoint {
            __typename
          }
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  const existingResult = await callShopifyGraphQL(
    shop,
    accessToken,
    existingWebhookQuery,
    { first: 50 }
  );

  const existingWebhookMap = new Set(
    (existingResult?.webhookSubscriptions?.edges || [])
      .map((edge) => edge.node)
      .filter((node) => node?.endpoint?.__typename === "WebhookHttpEndpoint")
      .map((node) => `${node.topic}::${node.endpoint.callbackUrl}`)
  );

  for (const topic of topics) {
    try {
      const webhookKey = `${topic}::${webhookUrl}`;

      if (existingWebhookMap.has(webhookKey)) {
        console.log(`Webhook already registered: ${topic}`);
        continue;
      }

      const result = await callShopifyGraphQL(shop, accessToken, mutation, {
        topic,
        webhookSubscription: {
          callbackUrl: webhookUrl,
          format: "JSON",
        },
      });

      const errors = result.webhookSubscriptionCreate?.userErrors || [];

      if (errors.length > 0) {
        const errorMessage = errors.map((e) => e.message).join(", ");

        if (errorMessage.toLowerCase().includes("already been taken")) {
          console.log(`Webhook already registered: ${topic}`);
          existingWebhookMap.add(webhookKey);
          continue;
        }

        console.log(
          `Webhook register failed: ${topic}`,
          errorMessage
        );
        continue;
      }

      console.log(`Webhook registered: ${topic}`);
      existingWebhookMap.add(webhookKey);
    } catch (error) {
      console.error(`Webhook error: ${topic}`, error.message);
    }
  }
};

module.exports = {
  callShopifyGraphQL,
  fetchAllProducts,
  fetchAllOrders,
  updateShopifyProduct,
  registerWebhooks,
  updateShopifyInventory
};
