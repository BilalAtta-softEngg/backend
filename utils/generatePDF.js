const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");
const Setting = require("../models/settingModel");

const generateInvoicePDF = async (sale) => {
  const settings = await Setting.findOne();

  const storeName = settings?.storeName || "Smart POS System";
  const storeAddress = settings?.storeAddress || "Karachi, Pakistan";
  const storePhone = settings?.storePhone || "0300-1234567";
  const currency = settings?.currency || "Rs.";
  const receiptFooter =
    settings?.receiptFooter || "Thank you for shopping with us!";

  return new Promise((resolve, reject) => {
    try {
      const invoiceDir = path.join(__dirname, "../uploads/invoices");

      if (!fs.existsSync(invoiceDir)) {
        fs.mkdirSync(invoiceDir, { recursive: true });
      }

      const fileName = `${sale.invoiceNo}.pdf`;
      const filePath = path.join(invoiceDir, fileName);

      const doc = new PDFDocument({ margin: 50 });

      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      // Header
      doc.fontSize(22).text(storeName, { align: "center" });

      doc
        .fontSize(10)
        .text(storeAddress, { align: "center" })
        .text(`Phone: ${storePhone}`, { align: "center" })
        .moveDown();

      doc.fontSize(16).text("SALE INVOICE", { align: "center" }).moveDown();

      // Invoice Info
      doc.fontSize(11);
      doc.text(`Invoice No: ${sale.invoiceNo}`);
      doc.text(`Customer: ${sale.customerName || "Walk-in Customer"}`);
      doc.text(`Cashier: ${sale.cashier?.name || "N/A"}`);
      doc.text(`Payment Method: ${sale.paymentMethod}`);
      doc.text(`Date: ${new Date(sale.createdAt).toLocaleString()}`);
      doc.moveDown();

      // Table Header
      doc
        .fontSize(11)
        .text("Product", 50, doc.y, { continued: true })
        .text("Qty", 250, doc.y, { continued: true })
        .text("Price", 320, doc.y, { continued: true })
        .text("Total", 420, doc.y);

      doc.moveTo(50, doc.y + 5).lineTo(550, doc.y + 5).stroke();
      doc.moveDown();

      // Items
      sale.items.forEach((item) => {
        doc
          .fontSize(10)
          .text(item.name, 50, doc.y, { continued: true })
          .text(String(item.quantity), 250, doc.y, { continued: true })
          .text(`${currency} ${item.price}`, 320, doc.y, { continued: true })
          .text(`${currency} ${item.subtotal}`, 420, doc.y);

        doc.moveDown(0.5);
      });

      doc.moveDown();
      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
      doc.moveDown();

      // Totals
      doc.fontSize(11);
      doc.text(`Subtotal: ${currency} ${sale.subtotal}`, { align: "right" });
      doc.text(`Discount: ${currency} ${sale.discount}`, { align: "right" });
      doc.text(`Tax: ${currency} ${sale.tax}`, { align: "right" });
      doc.text(`Grand Total: ${currency} ${sale.grandTotal}`, {
        align: "right"
      });
      doc.text(`Paid Amount: ${currency} ${sale.paidAmount}`, {
        align: "right"
      });
      doc.text(`Change: ${currency} ${sale.changeAmount}`, {
        align: "right"
      });

      if (sale.paymentBreakdown?.length) {
        doc.moveDown();

        doc
          .fontSize(12)
          .text("Payment Details", {
            underline: true
          });

        sale.paymentBreakdown.forEach((payment) => {
          doc.text(
            `${payment.method}: Rs. ${payment.amount}`
          );
        });
      }

      doc.moveDown();

      doc.fontSize(10).text(receiptFooter, { align: "center" });

      doc.end();

      stream.on("finish", () => {
        resolve(`/uploads/invoices/${fileName}`);
      });

      stream.on("error", reject);
    } catch (error) {
      reject(error);
    }
  });
};

module.exports = generateInvoicePDF;