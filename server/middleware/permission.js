import User from "../models/User.js";
import Role from "../models/Role.js";

export const requirePermission = (permission) => {
  return async (req, res, next) => {
    try {
      const user = await User.findById(req.user.id).populate("roleId");

      if (!user) return res.status(404).json({ message: "User not found." });

      // No role = no permissions
      if (!user.roleId) {
        return res.status(403).json({ message: "Role not assigned yet." });
      }

      const roleMap = user.roleId.roleMap || {};

      if (!roleMap[permission]) {
        return res.status(403).json({ message: "Permission denied." });
      }

      next();
    } catch (err) {
      return res.status(500).json({ message: "Server error." });
    }
  };
};