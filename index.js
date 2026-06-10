const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const morgan = require("morgan");
const path = require("path");
const connectDB = require("./config/db");

dotenv.config();
connectDB();

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(morgan("dev"));

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "POS Backend API is running"
  });
});

// Routes
app.use("/api/auth", require("./routes/authRoute"));
app.use("/api/products", require("./routes/productRoute"));
app.use("/api/categories", require("./routes/categoryRoute"));
app.use("/api/sales", require("./routes/saleRoute"));
app.use("/api/customers", require("./routes/customerRoute"));
app.use("/api/suppliers", require("./routes/supplierRoute"));
app.use("/api/purchases", require("./routes/purchaseRoute"));
app.use("/api/dashboard", require("./routes/dashboardRoute"));
app.use("/api/settings", require("./routes/settingRoute"));
app.use("/api/activity-logs", require("./routes/activeLogRoute"))
app.use("/api/export", require("./routes/exportRoute"));
app.use("/api/stock-adjustments", require("./routes/stockAdjustmentRoute"));
app.use("/api/expenses", require("./routes/expenseRoute"));

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});