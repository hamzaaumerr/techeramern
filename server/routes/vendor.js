import express from "express";
import { verifyToken } from "../middleware/verifyToken.js";
import { requirePermission } from "../middleware/permission.js";
import {
  checkVendorId,
  listVendors,
  getVendor,
  createVendor,
  updateVendor,
  deleteVendor,
} from "../controllers/vendorController.js";

const router = express.Router();

// Apply RBAC module access
router.use(verifyToken, requirePermission("VendorModule"));

// CHECK vendorId
router.get("/check-id", requirePermission("ViewVendors"), checkVendorId);

// LIST vendors
router.get("/", requirePermission("ViewVendors"), listVendors);

// GET vendor by ID
router.get("/:id", requirePermission("ViewVendors"), getVendor);

// CREATE vendor
router.post("/", requirePermission("AddVendor"), createVendor);

// UPDATE vendor (PATCH)
router.patch("/:id", requirePermission("EditVendor"), updateVendor);

// FULL UPDATE (PUT)
router.put("/:id", requirePermission("EditVendor"), updateVendor);

// DELETE vendor
router.delete("/:id", requirePermission("EditVendor"), deleteVendor);

export default router;