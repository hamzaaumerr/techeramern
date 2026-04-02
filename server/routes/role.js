import express from "express";
import { createRole, getRoles, updateRole, deleteRole, assignRole, getRoleById } from "../controllers/roleController.js";
import { verifyToken } from "../middleware/verifyToken.js";

const router = express.Router();

router.post("/", verifyToken, createRole);
router.get("/", verifyToken, getRoles);
router.get("/:roleId", verifyToken, getRoleById);
router.put("/:roleId", verifyToken, updateRole);
router.delete("/:roleId", verifyToken, deleteRole);
router.post("/assign", verifyToken, assignRole);

export default router;