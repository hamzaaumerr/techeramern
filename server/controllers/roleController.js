import Role from "../models/Role.js";
import User from "../models/User.js";

// CREATE ROLE (with permissions)
export const createRole = async (req, res) => {
  try {
    const { roleName, description, roleMap } = req.body;

    if (!roleName) {
      return res.status(400).json({ message: "Role name is required" });
    }

    // Check duplicate role name
    const exists = await Role.findOne({ roleName });
    if (exists) {
      return res.status(409).json({ message: "Role already exists" });
    }

    // Validate roleMap type
    if (roleMap && typeof roleMap !== "object") {
      return res.status(400).json({ message: "roleMap must be an object" });
    }

    const role = await Role.create({
      roleName,
      description,
      roleMap: roleMap || {},
    });

    res.status(201).json({ message: "Role created successfully", role });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// GET ALL ROLES
export const getRoles = async (req, res) => {
  try {
    const roles = await Role.find().sort({ createdAt: -1 });
    res.json(roles);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// GET ROLE BY ID
export const getRoleById = async (req, res) => {
  try {
    const { roleId } = req.params;

    const role = await Role.findById(roleId);
    if (!role) return res.status(404).json({ message: "Role not found" });

    res.json(role);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// UPDATE ROLE
export const updateRole = async (req, res) => {
  try {
    const { roleId } = req.params;
    const data = req.body;

    // Validate roleMap if included
    if (data.roleMap && typeof data.roleMap !== "object") {
      return res.status(400).json({ message: "roleMap must be an object" });
    }

    const updated = await Role.findByIdAndUpdate(roleId, data, {
      new: true,
    });

    if (!updated) {
      return res.status(404).json({ message: "Role not found" });
    }

    res.json({ message: "Role updated successfully", role: updated });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// DELETE ROLE
export const deleteRole = async (req, res) => {
  try {
    const { roleId } = req.params;

    // Check if any user is using this role
    const userCount = await User.countDocuments({ roleId });
    if (userCount > 0) {
      return res.status(400).json({
        message: "Cannot delete role. It is assigned to users.",
      });
    }

    const deleted = await Role.findByIdAndDelete(roleId);

    if (!deleted) {
      return res.status(404).json({ message: "Role not found" });
    }

    res.json({ message: "Role deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// ASSIGN ROLE TO USER
export const assignRole = async (req, res) => {
  try {
    const { userId, roleId } = req.body;

    if (!userId || !roleId) {
      return res.status(400).json({ message: "userId and roleId are required" });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    const role = await Role.findById(roleId);
    if (!role) return res.status(404).json({ message: "Role not found" });

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { roleId, status: "active" },
      { new: true }
    ).populate("roleId");

    res.json({ message: "Role assigned successfully", user: updatedUser });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};