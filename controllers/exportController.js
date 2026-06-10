const { Parser } = require("json2csv");

const Product = require("../models/productModel");
const Sale = require("../models/saleModel");
const Purchase = require("../models/purchaseModel");
const Customer = require("../models/customerModel");
const Supplier = require("../models/supplierModel");
const ActivityLog = require("../models/activeLog");

const exportProducts = async (req, res) => {
  try {
    const products = await Product.find()
      .populate("category", "name")
      .lean();

    const data = products.map((product) => ({
      Name: product.name,
      SKU: product.sku,
      Barcode: product.barcode || "",
      Category: product.category?.name || "",
      PurchasePrice: product.purchasePrice,
      SellingPrice: product.sellingPrice,
      Stock: product.stock,
      LowStockLimit: product.lowStockLimit,
      Status: product.isActive ? "Active" : "Inactive",
      CreatedAt: product.createdAt
    }));

    const parser = new Parser();
    const csv = parser.parse(data);

    res.header("Content-Type", "text/csv");
    res.attachment("products.csv");
    return res.send(csv);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Products export failed",
      error: error.message
    });
  }
};

const exportSales = async (req, res) => {
  try {
    const sales = await Sale.find()
      .populate("cashier", "name email role")
      .sort({ createdAt: -1 })
      .lean();

    const data = sales.map((sale) => ({
      InvoiceNo: sale.invoiceNo,
      Customer: sale.customerName,
      Cashier: sale.cashier?.name || "",
      PaymentMethod: sale.paymentMethod,
      Subtotal: sale.subtotal,
      Discount: sale.discount,
      Tax: sale.tax,
      GrandTotal: sale.grandTotal,
      TotalProfit: sale.totalProfit,
      PaidAmount: sale.paidAmount,
      ChangeAmount: sale.changeAmount,
      Status: sale.status,
      CreatedAt: sale.createdAt
    }));

    const parser = new Parser();
    const csv = parser.parse(data);

    res.header("Content-Type", "text/csv");
    res.attachment("sales.csv");
    return res.send(csv);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Sales export failed",
      error: error.message
    });
  }
};

const exportPurchases = async (req, res) => {
  try {
    const purchases = await Purchase.find()
      .populate("supplier", "name phone companyName")
      .populate("createdBy", "name email role")
      .sort({ createdAt: -1 })
      .lean();

    const data = purchases.map((purchase) => ({
      Supplier: purchase.supplier?.name || "",
      Company: purchase.supplier?.companyName || "",
      Items: purchase.items?.length || 0,
      TotalAmount: purchase.totalAmount,
      PaidAmount: purchase.paidAmount,
      DueAmount: purchase.dueAmount,
      PaymentStatus: purchase.paymentStatus,
      CreatedBy: purchase.createdBy?.name || "",
      CreatedAt: purchase.createdAt
    }));

    const parser = new Parser();
    const csv = parser.parse(data);

    res.header("Content-Type", "text/csv");
    res.attachment("purchases.csv");
    return res.send(csv);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Purchases export failed",
      error: error.message
    });
  }
};

const exportCustomers = async (req, res) => {
  try {
    const customers = await Customer.find().sort({ createdAt: -1 }).lean();

    const data = customers.map((customer) => ({
      Name: customer.name,
      Phone: customer.phone,
      Email: customer.email || "",
      Address: customer.address || "",
      Status: customer.status,
      CreatedAt: customer.createdAt
    }));

    const parser = new Parser();
    const csv = parser.parse(data);

    res.header("Content-Type", "text/csv");
    res.attachment("customers.csv");
    return res.send(csv);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Customers export failed",
      error: error.message
    });
  }
};

const exportSuppliers = async (req, res) => {
  try {
    const suppliers = await Supplier.find().sort({ createdAt: -1 }).lean();

    const data = suppliers.map((supplier) => ({
      Name: supplier.name,
      Phone: supplier.phone,
      Email: supplier.email || "",
      CompanyName: supplier.companyName || "",
      Address: supplier.address || "",
      Status: supplier.status,
      CreatedAt: supplier.createdAt
    }));

    const parser = new Parser();
    const csv = parser.parse(data);

    res.header("Content-Type", "text/csv");
    res.attachment("suppliers.csv");
    return res.send(csv);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Suppliers export failed",
      error: error.message
    });
  }
};

const exportActivityLogs = async (req, res) => {
  try {
    const logs = await ActivityLog.find()
      .populate("user", "name email role")
      .sort({ createdAt: -1 })
      .limit(1000)
      .lean();

    const data = logs.map((log) => ({
      User: log.user?.name || "System",
      Email: log.user?.email || "",
      Role: log.user?.role || "",
      Module: log.module,
      Action: log.action,
      Description: log.description,
      Metadata: JSON.stringify(log.metadata || {}),
      CreatedAt: log.createdAt
    }));

    const parser = new Parser();
    const csv = parser.parse(data);

    res.header("Content-Type", "text/csv");
    res.attachment("activity-logs.csv");
    return res.send(csv);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Activity logs export failed",
      error: error.message
    });
  }
};

module.exports = {
  exportProducts,
  exportSales,
  exportPurchases,
  exportCustomers,
  exportSuppliers,
  exportActivityLogs
};