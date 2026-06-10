const Sale = require("../models/saleModel");
const Product = require("../models/productModel");
const Customer = require("../models/customerModel");
const generateInvoiceNo = require("../utils/generateInvoiceNo");
const generateInvoicePDF = require("../utils/generatePDF")
const Setting = require("../models/settingModel");
const logActivity = require("../utils/activeLogger")
const path = require("path");

const createSale = async (req, res) => {
  try {
    const { customer, items, discount = 0, tax = 0, paymentMethod = "Cash", paidAmount = 0, paymentBreakdown = [] } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Sale items are required"
      });
    }

    let saleItems = [];
    let subtotal = 0;
    let totalProfit = 0;

    for (const item of items) {
      const product = await Product.findById(item.product);

      if (!product) {
        return res.status(404).json({
          success: false,
          message: `Product not found: ${item.product}`
        });
      }

      if (!product.isActive) {
        return res.status(400).json({
          success: false,
          message: `${product.name} is inactive`
        });
      }

      if (product.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Only ${product.stock} stock available for ${product.name}`
        });
      }

      const price = Number(item.price || product.sellingPrice);
      const quantity = Number(item.quantity);
      const itemSubtotal = price * quantity;
      const itemProfit = (price - product.purchasePrice) * quantity;

      saleItems.push({
        product: product._id,
        name: product.name,
        quantity,
        price,
        purchasePrice: product.purchasePrice,
        subtotal: itemSubtotal,
        profit: itemProfit
      });

      subtotal += itemSubtotal;
      totalProfit += itemProfit;

      product.stock -= quantity;
      await product.save();
    }

    const grandTotal = subtotal - Number(discount) + Number(tax);
    const changeAmount = Number(paidAmount) - grandTotal;

    let customerName = "Walk-in Customer";

    if (customer) {
      const customerData = await Customer.findById(customer);
      if (customerData) {
        customerName = customerData.name;
      }
    }

    const invoiceNo = await generateInvoiceNo();

    const sale = await Sale.create({
      invoiceNo,
      customer: customer || null,
      customerName,
      items: saleItems,
      subtotal,
      discount,
      tax,
      grandTotal,
      totalProfit,

      paymentMethod,
      paymentBreakdown,

      paidAmount,
      changeAmount,

      cashier: req.user._id
    });

    // ✅ Activity log after sale created successfully
    await logActivity({
      user: req.user,
      action: "CREATE",
      module: "SALE",
      description: `Created sale invoice ${sale.invoiceNo}`,
      metadata: {
        saleId: sale._id,
        invoiceNo: sale.invoiceNo,
        grandTotal: sale.grandTotal
      }
    })

    let populatedSale = await Sale.findById(sale._id)
      .populate("customer", "name phone email")
      .populate("cashier", "name email role");

    const pdfPath = await generateInvoicePDF(populatedSale);
    populatedSale.invoicePdf = pdfPath;
    await populatedSale.save();

    populatedSale = await Sale.findById(sale._id)
      .populate("customer", "name phone email")
      .populate("cashier", "name email role");

    res.status(201).json({
      success: true,
      message: "Sale created successfully",
      invoicePdf: pdfPath,
      sale: populatedSale
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Sale create failed",
      error: error.message
    });
  }
};

const getSales = async (req, res) => {
  try {
    const { startDate, endDate, paymentMethod, status } = req.query;

    let filter = {};

    if (paymentMethod) {
      filter.paymentMethod = paymentMethod;
    }

    if (status) {
      filter.status = status;
    }

    if (startDate && endDate) {
      filter.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const sales = await Sale.find(filter)
      .populate("customer", "name phone email")
      .populate("cashier", "name email role")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: sales.length,
      sales
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Sales fetch failed",
      error: error.message
    });
  }
};

const getSaleById = async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate("customer", "name phone email address")
      .populate("cashier", "name email role");

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: "Sale not found"
      });
    }

    res.json({
      success: true,
      sale
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Sale fetch failed",
      error: error.message
    });
  }
};

const cancelSale = async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id);

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: "Sale not found"
      });
    }

    if (sale.status === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "Sale is already cancelled"
      });
    }

    for (const item of sale.items) {
      const product = await Product.findById(item.product);

      if (product) {
        product.stock += item.quantity;
        await product.save();
      }
    }

    sale.status = "Cancelled";
    await sale.save();

    // Activity log for cancel action
    await logActivity({
      user: req.user,
      action: "CANCEL",
      module: "SALE",
      description: `Cancelled sale invoice ${sale.invoiceNo}`,
      metadata: {
        saleId: sale._id,
        invoiceNo: sale.invoiceNo
      }
    })

    res.json({
      success: true,
      message: "Sale cancelled and stock restored successfully",
      sale
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Sale cancel failed",
      error: error.message
    });
  }
};

const downloadInvoicePDF = async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id);

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: "Sale not found"
      });
    }

    if (!sale.invoicePdf) {
      return res.status(404).json({
        success: false,
        message: "Invoice PDF not found"
      });
    }

    const filePath = path.join(__dirname, "..", sale.invoicePdf);

    return res.download(filePath, `${sale.invoiceNo}.pdf`);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Invoice download failed",
      error: error.message
    });
  }
};

// const getReceiptData = async (req, res) => {
//   try {
//     const sale = await Sale.findById(req.params.id)
//       .populate("customer", "name phone email address")
//       .populate("cashier", "name email role");

//     if (!sale) {
//       return res.status(404).json({
//         success: false,
//         message: "Sale not found"
//       });
//     }

//     res.json({
//       success: true,
//       receipt: {
//         store: {
//           name: settings?.storeName || "Smart POS System",
//           address: settings?.storeAddress || "Karachi, Pakistan",
//           phone: settings?.storePhone || "0300-1234567",
//           currency: settings?.currency || "Rs.",
//           footer: settings?.receiptFooter || "Thank you for shopping!"
//         },
//         invoiceNo: sale.invoiceNo,
//         date: sale.createdAt,
//         customer: sale.customer
//           ? {
//             name: sale.customer.name,
//             phone: sale.customer.phone,
//             email: sale.customer.email,
//             address: sale.customer.address
//           }
//           : {
//             name: sale.customerName || "Walk-in Customer"
//           },
//         cashier: sale.cashier?.name || "N/A",
//         items: sale.items,
//         subtotal: sale.subtotal,
//         discount: sale.discount,
//         tax: sale.tax,
//         grandTotal: sale.grandTotal,
//         paidAmount: sale.paidAmount,
//         changeAmount: sale.changeAmount,
//         paymentMethod: sale.paymentMethod,
//         status: sale.status
//       }
//     });
//   } catch (error) {
//     res.status(500).json({
//       success: false,
//       message: "Receipt fetch failed",
//       error: error.message
//     });
//   }
// };


const getReceiptData = async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate("customer", "name phone email address")
      .populate("cashier", "name email role");

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: "Sale not found"
      });
    }

    const settings = await Setting.findOne();

    res.json({
      success: true,
      receipt: {
        store: {
          name: settings?.storeName || "Smart POS System",
          address: settings?.storeAddress || "Karachi, Pakistan",
          phone: settings?.storePhone || "0300-1234567",
          currency: settings?.currency || "Rs.",
          footer:
            settings?.receiptFooter || "Thank you for shopping with us!"
        },

        invoiceNo: sale.invoiceNo,
        date: sale.createdAt,

        customer: sale.customer
          ? {
            name: sale.customer.name,
            phone: sale.customer.phone,
            email: sale.customer.email,
            address: sale.customer.address
          }
          : {
            name: sale.customerName || "Walk-in Customer"
          },

        cashier: sale.cashier?.name || "N/A",

        items: sale.items,

        subtotal: sale.subtotal,
        discount: sale.discount,
        tax: sale.tax,
        grandTotal: sale.grandTotal,
        paidAmount: sale.paidAmount,
        changeAmount: sale.changeAmount,

        paymentMethod: sale.paymentMethod,
        paymentBreakdown: sale.paymentBreakdown || [],
        status: sale.status
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Receipt fetch failed",
      error: error.message
    });
  }
};

const refundSale = async (req, res) => {
  try {
    const { reason } = req.body;

    const sale = await Sale.findById(req.params.id);

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: "Sale not found"
      });
    }

    if (sale.status === "Refunded") {
      return res.status(400).json({
        success: false,
        message: "Sale is already refunded"
      });
    }

    if (sale.status === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cancelled sale cannot be refunded"
      });
    }

    for (const item of sale.items) {
      const product = await Product.findById(item.product);

      if (product) {
        product.stock += item.quantity;
        await product.save();
      }
    }

    sale.status = "Refunded";
    sale.refundReason = reason || "No reason provided";
    sale.refundedBy = req.user._id;
    sale.refundedAt = new Date();

    await sale.save();

    // Activity log for refund action
    await logActivity({
      user: req.user,
      action: "REFUND",
      module: "SALE",
      description: `Refunded sale invoice ${sale.invoiceNo}`,
      metadata: {
        saleId: sale._id,
        invoiceNo: sale.invoiceNo,
        reason: sale.refundReason
      }
    })

    const refundedSale = await Sale.findById(sale._id)
      .populate("customer", "name phone email")
      .populate("cashier", "name email role")
      .populate("refundedBy", "name email role");

    res.json({
      success: true,
      message: "Sale refunded successfully and stock restored",
      sale: refundedSale
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Sale refund failed",
      error: error.message
    });
  }
};

module.exports = {
  createSale,
  getSales,
  getSaleById,
  cancelSale,
  downloadInvoicePDF,
  getReceiptData,
  refundSale,
};