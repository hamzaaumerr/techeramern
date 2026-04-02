import mongoose from "mongoose";

const RoleSchema = new mongoose.Schema(
  {
    roleName: { type: String, required: true, unique: true },
    description: { type: String, default: "" },

    roleMap: {
      type: Object,
      default: {},
    }
  },
  { timestamps: true }
);

export default mongoose.model("Role", RoleSchema);