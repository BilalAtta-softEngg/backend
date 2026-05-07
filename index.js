const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const morgan = require("morgan");
const connectDB = require("./config/db");

dotenv.config();
connectDB();

const app = express();


const webhookRoute = require("./routes/webhookRoute");
app.use("/api/webhooks", express.raw({ type: "application/json" }), webhookRoute);

app.use(
  "/api/stripe/webhook",
  express.raw({ type: "application/json" }),
  require("./routes/stripeWebhookRoute")
);

app.use(express.json());
app.use(morgan("dev"));

const allowedOrigins = [
  "http://localhost:4200",
  "https://sm8h5j8f-4200.inc1.devtunnels.ms",
];

const corsOptions = {
  origin: allowedOrigins,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));

app.options(/.*/, cors(corsOptions));

app.use((req, res, next) => {
  console.log(req.method, req.path, req.headers.origin);
  next();
});


app.use("/api/shopify", require("./routes/authRoute"));
app.use("/api/products", require("./routes/productRoute"));
app.use("/api/orders", require("./routes/orderRoute"));
app.use("/api/inventory", require("./routes/inventoryRoute"));
app.use("/api/dashboard", require("./routes/dashboardRoute"));
app.use("/api/sync", require("./routes/syncRoute"));
app.use("/api/settings", require("./routes/settingRoute"));
app.use("/api/stripe", require("./routes/stripeRoute"));
require("./cron/cronjob");

app.get("/", (req, res) => {
  res.send("Shopify Inventory Backend Running");
});

app.listen(process.env.PORT, () => {
  console.log(`Server running on port ${process.env.PORT}`);
});
