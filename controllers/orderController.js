const Order = require("../models/order");

const getOrders = async (req, res) => {
  const { shop } = req.query;
  const orders = await Order.find(shop ? { shop } : {}).sort({ createdAt: -1 });
  res.json(orders);
};

module.exports = { getOrders };
