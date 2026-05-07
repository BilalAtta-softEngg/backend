const Inventory = require("../models/inventory");
const Setting = require("../models/setting");
const { sendMail } = require("../utils/mailer");

const sendLowStockAlerts = async () => {
  const settings = await Setting.find({
    alertsEnabled: true,
    alertEmail: { $ne: "" },
  });

  for (const setting of settings) {
    try {
      const lowStockLimit = setting.lowStockLimit ?? 5;

      const items = await Inventory.find({
        shop: setting.shop,
        quantity: { $lte: lowStockLimit },
      })
        .sort({ quantity: 1 })
        .limit(20);

      if (items.length === 0) continue;

      const rows = items
        .map(
          (item) => `
            <tr>
              <td>${item.title || "N/A"}</td>
              <td>${item.sku || "N/A"}</td>
              <td>${item.quantity}</td>
              <td>${item.locationName || item.locationId || "Default"}</td>
            </tr>
          `
        )
        .join("");

      await sendMail({
        to: setting.alertEmail,
        subject: `Low stock alert - ${setting.shop}`,
        html: `
          <h2>Low Stock Alert</h2>
          <p>Store: <strong>${setting.shop}</strong></p>
          <p>Low stock limit: <strong>${lowStockLimit}</strong></p>

          <table border="1" cellpadding="8" cellspacing="0">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Quantity</th>
                <th>Location</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
          </table>
        `,
      });

      console.log(`Low stock email sent to ${setting.alertEmail}`);
    } catch (error) {
      console.error(
        `Low stock alert failed for ${setting.shop}:`,
        error.message
      );
    }
  }
};

module.exports = { sendLowStockAlerts };
