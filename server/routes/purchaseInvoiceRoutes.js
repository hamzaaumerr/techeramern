import express from "express";
import { verifyToken } from "../middleware/verifyToken.js";
import { requirePermission } from "../middleware/permission.js";
import {
  createPurchaseInvoice,
  listPurchaseInvoices,
  getPurchaseInvoiceById,
  deletePurchaseInvoice,
} from "../controllers/purchaseInvoiceController.js";

const router = express.Router();

// Apply base RBAC for entire Purchase Invoice module
router.use(verifyToken, requirePermission("InventoryModule"));

// CREATE invoice
router.post(
  "/invoices",
  requirePermission("CreatePurchaseInvoice"),
  createPurchaseInvoice
);

// LIST all invoices
router.get(
  "/invoices",
  requirePermission("ViewPurchaseInvoices"),
  listPurchaseInvoices
);

// GET single invoice
router.get(
  "/invoices/:id",
  requirePermission("ViewPurchaseInvoices"),
  getPurchaseInvoiceById
);

// DELETE invoice
router.delete(
  "/invoices/:id",
  requirePermission("ViewPurchaseInvoices"),
  deletePurchaseInvoice
);

export default router;