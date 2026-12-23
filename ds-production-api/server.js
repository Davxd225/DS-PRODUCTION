require("dotenv").config();

const dns = require("node:dns");
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const mongoDnsServers = (process.env.MONGO_DNS_SERVERS || "")
  .split(",")
  .map((server) => server.trim())
  .filter(Boolean);
if (mongoDnsServers.length > 0) {
  dns.setServers(mongoDnsServers);
}

const authRoutes = require("./routes/auth");
const productRoutes = require("./routes/products");
const promotionRoutes = require("./routes/promotions");
const settingsRoutes = require("./routes/settings");

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/promotions", promotionRoutes);
app.use("/api/settings", settingsRoutes);

app.get("/", (req, res) => {
  res.json({ message: "DS PRODUCTION API" });
});
app.get('/health', (req, res) => {
  res.status(200).send('OK');
});
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("✅ MongoDB connecté à la base :", mongoose.connection.name);
    app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("❌ MongoDB :", error.message);
    process.exit(1);
  });
