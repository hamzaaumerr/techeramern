import bcrypt from "bcryptjs";
import path from "path";
import User from "../models/User.js";
import { supabase } from "../config/supabaseClient.js";

const nameRegex = /^[A-Za-z\s'-]+$/;
const passwordStrongRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{8,}$/;
const USER_BUCKET = process.env.SUPABASE_USER_BUCKET || "profile-images";

function safeSlug(str = "") {
  return String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function buildProfilePath(userId, firstName, originalname) {
  const ext = (path.extname(originalname || "") || ".jpg").toLowerCase();
  const ts = Date.now();
  const namePart = safeSlug(firstName || "user");
  return `users/${userId}/${ts}_${namePart}${ext}`;
}

async function uploadToSupabase(file, storagePath) {
  const { error } = await supabase.storage
    .from(USER_BUCKET)
    .upload(storagePath, file.buffer, {
      contentType: file.mimetype,
      upsert: true,
    });

  if (error) {
    throw new Error(`Supabase upload failed: ${error.message}`);
  }

  const { data } = supabase.storage.from(USER_BUCKET).getPublicUrl(storagePath);
  return { publicUrl: data.publicUrl, storagePath };
}

async function removeFromSupabase(storagePath) {
  if (!storagePath) return;
  const { error } = await supabase.storage
    .from(USER_BUCKET)
    .remove([storagePath]);

  if (error) {
    console.warn("Supabase remove warning:", error.message);
  }
}

// Get logged-in user profile
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate("roleId");

    if (!user) return res.status(404).json({ message: "User not found" });

    return res.json({
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      age: user.age,
      gender: user.gender,
      roleId: user.roleId?._id || null,
      roleName: user.roleId?.roleName || null,
      roleMap: user.roleId?.roleMap || {},
      profileImage: user.profileImage || null,
    });
  } catch (err) {
    console.error("getMe error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

export const updateMe = async (req, res) => {
  try {
    const { firstName, lastName, age, gender, currentPassword, newPassword } =
      req.body;

    const updates = {};

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    // First Name
    if (firstName !== undefined) {
      const fn = String(firstName).trim();
      if (fn.length < 2 || fn.length > 50 || !nameRegex.test(fn)) {
        return res.status(400).json({
          message:
            "First name must be 2–50 chars and only letters, spaces, hyphens, apostrophes",
        });
      }
      updates.firstName = fn;
    }

    // Last Name
    if (lastName !== undefined) {
      const ln = String(lastName).trim();
      if (ln.length < 2 || ln.length > 50 || !nameRegex.test(ln)) {
        return res.status(400).json({
          message:
            "Last name must be 2–50 chars and only letters, spaces, hyphens, apostrophes",
        });
      }
      updates.lastName = ln;
    }

    // Age
    if (age !== undefined) {
      const a = Number(age);
      if (!Number.isInteger(a) || a < 13 || a > 120) {
        return res.status(400).json({
          message: "Age must be an integer between 13 and 120",
        });
      }
      updates.age = a;
    }

    // Gender
    if (gender !== undefined) {
      const g = String(gender).trim().toLowerCase();
      if (!["male", "female"].includes(g)) {
        return res.status(400).json({
          message: "Gender must be 'male' or 'female'",
        });
      }
      updates.gender = g;
    }

    // Password change
    if (newPassword) {
      if (!currentPassword)
        return res.status(400).json({
          message: "Current password required",
        });

      const match = await bcrypt.compare(currentPassword, user.password);
      if (!match)
        return res.status(400).json({ message: "Current password incorrect" });

      if (!passwordStrongRegex.test(newPassword))
        return res.status(400).json({
          message:
            "Password must be 8+ chars, include uppercase, lowercase, number & special character",
        });

      updates.password = await bcrypt.hash(newPassword, 10);
    }

    // Profile image
    if (req.file) {
      const first = updates.firstName || user.firstName || "user";
      const storagePath = buildProfilePath(
        user._id,
        first,
        req.file.originalname
      );

      const uploaded = await uploadToSupabase(req.file, storagePath);
      updates.profileImage = uploaded.publicUrl;
      updates.profileImagePath = uploaded.storagePath;

      if (
        user.profileImagePath &&
        user.profileImagePath !== uploaded.storagePath
      ) {
        await removeFromSupabase(user.profileImagePath);
      }
    }

    // Apply updates
    Object.assign(user, updates);
    await user.save();

    // Reload AFTER update so roleMap is included
    const populatedUser = await User.findById(user._id).populate("roleId");

    return res.json({
      id: populatedUser._id,
      firstName: populatedUser.firstName,
      lastName: populatedUser.lastName,
      email: populatedUser.email,
      age: populatedUser.age,
      gender: populatedUser.gender,
      status: populatedUser.status,
      roleId: populatedUser.roleId?._id || null,
      roleName: populatedUser.roleId?.roleName || null,
      roleMap: populatedUser.roleId?.roleMap || {},
      profileImage: populatedUser.profileImage || null,
      profileImagePath: populatedUser.profileImagePath || null,
    });

  } catch (err) {
    console.error("updateMe error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

// Admin: Get All Users
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().populate("roleId");
    res.json(users);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Admin: Get Pending Users
export const getPendingUsers = async (req, res) => {
  try {
    const users = await User.find({ status: "pending" });
    res.json(users);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Server error" });
  }
};