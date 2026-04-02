import express from "express";
import multer from "multer";
import { getMe, updateMe, getAllUsers, getPendingUsers } from "../controllers/userController.js";
import { verifyToken } from "../middleware/verifyToken.js";
import { requirePermission } from "../middleware/permission.js";

const router = express.Router();

// Profile image upload
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, 
  fileFilter: (req, file, cb) => {
    if (!file?.mimetype?.startsWith("image/")) {
      return cb(new Error("Only image files are allowed"));
    }
    cb(null, true);
  },
});

// Get my profile
router.get(
  "/me",
  verifyToken,
  getMe
);

// Update my profile
router.put(
  "/me",
  verifyToken,
  upload.single("profileImage"),
  updateMe
);

// List all users
router.get(
  "/",
  verifyToken,
  requirePermission("AdminDashboard"),
  getAllUsers
);

// List pending users
router.get(
  "/pending",
  verifyToken,
  requirePermission("AdminDashboard"),
  getPendingUsers
);

export default router;