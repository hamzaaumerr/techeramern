import mongoose from "mongoose";

const OtpSchema = new mongoose.Schema({
  email: { type: String, required: true, index: true },
  codeHash: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, expires: 300 },
  attempts: { type: Number, default: 0 },
});

export default mongoose.model("Otp", OtpSchema);