const Product = require("../models/productModel");
const Sale = require("../models/saleModel");
const Customer = require("../models/customerModel");
const Supplier = require("../models/supplierModel");
const Purchase = require("../models/purchaseModel");
const Expense = require("../models/expenseModel");

const getDashboardStats = async (req, res) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const totalProducts = await Product.countDocuments();
    const totalCustomers = await Customer.countDocuments();
    const totalSuppliers = await Supplier.countDocuments();
    const totalPurchases = await Purchase.countDocuments();

    const lowStockProducts = await Product.find({
      $expr: {
        $lte: ["$stock", "$lowStockLimit"]
      }
    }).select("name sku stock lowStockLimit");

    const totalSalesData = await Sale.aggregate([
      { $match: { status: "Completed" } },
      {
        $group: {
          _id: null,
          totalSales: { $sum: "$grandTotal" },
          totalProfit: { $sum: "$totalProfit" },
          totalOrders: { $sum: 1 }
        }
      }
    ]);

    const todaySalesData = await Sale.aggregate([
      {
        $match: {
          status: "Completed",
          createdAt: {
            $gte: todayStart,
            $lte: todayEnd
          }
        }
      },
      {
        $group: {
          _id: null,
          todaySales: { $sum: "$grandTotal" },
          todayProfit: { $sum: "$totalProfit" },
          todayOrders: { $sum: 1 }
        }
      }
    ]);

    const recentSales = await Sale.find()
      .populate("cashier", "name")
      .populate("customer", "name phone")
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      success: true,
      stats: {
        totalProducts,
        totalCustomers,
        totalSuppliers,
        totalPurchases,

        totalSales: totalSalesData[0]?.totalSales || 0,
        totalProfit: totalSalesData[0]?.totalProfit || 0,
        totalOrders: totalSalesData[0]?.totalOrders || 0,

        todaySales: todaySalesData[0]?.todaySales || 0,
        todayProfit: todaySalesData[0]?.todayProfit || 0,
        todayOrders: todaySalesData[0]?.todayOrders || 0,

        lowStockCount: lowStockProducts.length,
        lowStockProducts
      },
      recentSales
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Dashboard stats fetch failed",
      error: error.message
    });
  }
};

const getSalesReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let match = {
      status: "Completed"
    };

    if (startDate && endDate) {
      match.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const report = await Sale.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt"
            }
          },
          totalSales: { $sum: "$grandTotal" },
          totalProfit: { $sum: "$totalProfit" },
          totalOrders: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    let expenseMatch = {};

    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      expenseMatch.expenseDate = {
        $gte: start,
        $lte: end
      };
    }

    const expenseData = await Expense.aggregate([
      { $match: expenseMatch },
      {
        $group: {
          _id: null,
          totalExpense: { $sum: "$amount" }
        }
      }
    ]);

    const totalSalesData = await Sale.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalSales: { $sum: "$grandTotal" },
          totalProfit: { $sum: "$totalProfit" },
          totalOrders: { $sum: 1 }
        }
      }
    ]);

    const totalExpense = expenseData[0]?.totalExpense || 0;
    const totalProfit = totalSalesData[0]?.totalProfit || 0;
    const netProfit = totalProfit - totalExpense;

    res.json({
      success: true,
      report,
      summary: {
        totalSales: totalSalesData[0]?.totalSales || 0,
        totalProfit,
        totalOrders: totalSalesData[0]?.totalOrders || 0,
        totalExpense,
        netProfit
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Sales report fetch failed",
      error: error.message
    });
  }
};

const getDashboardCharts = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let match = {
      status: "Completed"
    };

    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      match.createdAt = {
        $gte: start,
        $lte: end
      };
    }

    // Date-wise sales/profit chart
    const salesChart = await Sale.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt"
            }
          },
          totalSales: { $sum: "$grandTotal" },
          totalProfit: { $sum: "$totalProfit" },
          totalOrders: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Payment method summary
    const paymentSummary = await Sale.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$paymentMethod",
          totalAmount: { $sum: "$grandTotal" },
          totalOrders: { $sum: 1 }
        }
      },
      { $sort: { totalAmount: -1 } }
    ]);

    // Top selling products
    const topProducts = await Sale.aggregate([
      { $match: match },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.product",
          productName: { $first: "$items.name" },
          totalQty: { $sum: "$items.quantity" },
          totalSales: { $sum: "$items.subtotal" }
        }
      },
      { $sort: { totalQty: -1 } },
      { $limit: 10 }
    ]);

    res.json({
      success: true,
      charts: {
        salesChart,
        paymentSummary,
        topProducts
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Dashboard charts fetch failed",
      error: error.message
    });
  }
};

module.exports = {
  getDashboardStats,
  getSalesReport,
  getDashboardCharts,
};