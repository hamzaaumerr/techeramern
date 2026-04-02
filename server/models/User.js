import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
    lastName:  { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
    email:     { type: String, required: true, unique: true, lowercase: true, trim: true },

    age: { type: Number, required: true, min: 13, max: 120 },
    gender: { type: String, required: true, enum: ["male", "female"] },
    password: { type: String, required: true, minlength: 8 },

    roleId: { type: mongoose.Schema.Types.ObjectId, ref: "Role", default: null },
    status: { type: String, enum: ["pending", "active"], default: "pending" },

    profileImage: { type: String, trim: true, default: null },
    profileImagePath: { type: String, trim: true, default: null }
  },
  { timestamps: true }
);

export default mongoose.model("User", UserSchema);