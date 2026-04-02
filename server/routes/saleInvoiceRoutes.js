import express from "express";
import { verifyToken } from "../middleware/verifyToken.js";
import { requirePermission } from "../middleware/permission.js";
import {
  createSaleInvoice,
  listSaleInvoices,
  getSaleInvoiceById,
  deleteSaleInvoice,
} from "../controllers/saleInvoiceController.js";

const router = express.Router();

// Base RBAC requirement for module access
router.use(verifyToken, requirePermission("InventoryModule"));

// CREATE Sale Invoice
router.post(
  "/invoices",
  requirePermission("CreateSaleInvoice"),
  createSaleInvoice
);

// LIST Sale Invoices
router.get(
  "/invoices",
  requirePermission("ViewSaleInvoices"),
  listSaleInvoices
);

// GET Sale Invoice by ID
router.get(
  "/invoices/:id",
  requirePermission("ViewSaleInvoices"),
  getSaleInvoiceById
);

// DELETE Sale Invoice
router.delete(
  "/invoices/:id",
  requirePermission("ViewSaleInvoices"),
  deleteSaleInvoice
);

export default router;