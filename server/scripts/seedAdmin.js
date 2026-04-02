import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import User from "../models/User.js";
import Role from "../models/Role.js";

dotenv.config();

// Connect to DB
const connectDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI missing in .env");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");
  } catch (error) {
    console.error("DB connection failed:", error.message);
    process.exit(1);
  }
};

// Seed Admin Role + User
const seedAdmin = async () => {
  try {
    await connectDB();

    const {
      ADMIN_EMAIL,
      ADMIN_PASSWORD,
      ADMIN_FIRST_NAME,
      ADMIN_LAST_NAME
    } = process.env;

    if (!ADMIN_EMAIL || !ADMIN_PASSWORD || !ADMIN_FIRST_NAME || !ADMIN_LAST_NAME) {
      throw new Error("Missing ADMIN_* environment variables");
    }

    // Create or Find the Admin Role
    let adminRole = await Role.findOne({ roleName: "Admin" });

    if (!adminRole) {
      console.log("🔧 Creating Admin role...");

      adminRole = await Role.create({
        roleName: "Admin",
        description: "Full system access",
        roleMap: {
          InventoryModule: "Inventory Module Access",
          AddInventory: "Add Inventory",
          EditInventory: "Edit Inventory",
          ViewInventory: "View Inventory",
          ViewItem: "View Item",
          VendorModule: "Vendor Module Access",
          AddVendor: "Add Vendor",
          EditVendor: "Edit Vendor",
          ViewVendors: "View Vendors",
          ViewVendor: "View Vendor",
          CreatePurchaseInvoice: "Create Purchase Invoice",
          ViewPurchaseInvoices: "Purchase Invoice List",
          ViewPurchaseInvoice: "View Purchase Invoice",
          CreateSaleInvoice: "Create Sale Invoice",
          ViewSaleInvoices: "Sale Invoice List",
          ViewSaleInvoice: "View Sale Invoice",
          RoleModule: "Role Module Access",
          AddRole: "Add Role",
          ViewRole: "View Role",
          EditRole: "Edit Role",
          AssignRole: "Assign Role",
          AdminDashboard: "Admin Dashboard Access",
        }
      });

      console.log("Admin role created");
    } else {
      console.log("Admin role already exists");
    }

    // Check if admin user already exists
    const existingAdmin = await User.findOne({
      email: ADMIN_EMAIL,
      roleId: adminRole._id
    });

    if (existingAdmin) {
      console.log("Admin user already exists. Skipping.");
      process.exit(0);
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

    // Create the admin user
    await User.create({
      firstName: ADMIN_FIRST_NAME.trim(),
      lastName: ADMIN_LAST_NAME.trim(),
      email: ADMIN_EMAIL.toLowerCase(),
      password: hashedPassword,
      age: 25,
      gender: "male",
      roleId: adminRole._id,
      status: "active",
    });

    console.log(`Admin user (${ADMIN_EMAIL}) created successfully`);
    process.exit(0);

  } catch (error) {
    console.error("Seeding error:", error.message);
    process.exit(1);
  }
};

// Run script
seedAdmin();