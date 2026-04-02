import express from "express";
import multer from "multer";
import { verifyToken } from "../middleware/verifyToken.js";
import { requirePermission } from "../middleware/permission.js";
import {
  createInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
  getInventoryList,
  getInventoryLowStock,
  getInventoryItem,
  getInventoryByCode,
  checkItemCode,
} from "../controllers/inventoryController.js";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// Apply module-level RBAC
router.use(verifyToken, requirePermission("InventoryModule"));

// Check item code
router.get("/check-code", requirePermission("ViewInventory"), checkItemCode);

// Lookup by code
router.get("/by-code/:itemCode", requirePermission("ViewInventory"), getInventoryByCode);

// List inventory
router.get("/", requirePermission("ViewInventory"), getInventoryList);

// Low stock items
router.get("/low-stock", requirePermission("ViewInventory"), getInventoryLowStock);

// View 1 item
router.get("/:id", requirePermission("ViewInventory"), getInventoryItem);

// Create item
router.post(
  "/",
  requirePermission("AddInventory"),
  upload.single("imageFile"),
  createInventoryItem
);

// Update item (PATCH)
router.patch(
  "/:id",
  requirePermission("EditInventory"),
  upload.single("imageFile"),
  updateInventoryItem
);

// Update item (PUT)
router.put(
  "/:id",
  requirePermission("EditInventory"),
  upload.single("imageFile"),
  updateInventoryItem
);

// Delete item
router.delete(
  "/:id",
  requirePermission("EditInventory"),
  deleteInventoryItem
);

export default router;