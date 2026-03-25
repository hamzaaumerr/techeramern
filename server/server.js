import "./config/env.js";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import inventoryRoutes from "./routes/inventory.js"
import vendorRoutes from "./routes/vendor.js";
import userRoutes from "./routes/users.js";
// import adminRoutes from "./routes/adminRoutes.js";
import connectDB from "./config/db.js";
import purchaseInvoiceRoutes from "./routes/purchaseInvoiceRoutes.js";
import saleInvoiceRoutes from "./routes/saleInvoiceRoutes.js";
import { startPurchaseInvoiceCron } from "./jobs/purchaseInvoiceCron.js";
import { startSaleInvoiceCron } from "./jobs/saleInvoiceCron.js";

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Database connection
connectDB();
startPurchaseInvoiceCron();
startSaleInvoiceCron();

app.use("/api/auth", authRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/vendors", vendorRoutes);
app.use("/api/users", userRoutes);
app.use("/api/purchases", purchaseInvoiceRoutes);
app.use("/api/sales", saleInvoiceRoutes);
// app.use("/api/admin", adminRoutes);

// Server start
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));