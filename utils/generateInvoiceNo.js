const Sale = require("../models/saleModel");

const generateInvoiceNo = async () => {
  const lastSale = await Sale.findOne().sort({ createdAt: -1 });

  if (!lastSale) {
    return "INV-0001";
  }

  const lastInvoiceNumber = lastSale.invoiceNo.split("-")[1];
  const newInvoiceNumber = Number(lastInvoiceNumber) + 1;

  return `INV-${newInvoiceNumber.toString().padStart(4, "0")}`;
};

module.exports = generateInvoiceNo;