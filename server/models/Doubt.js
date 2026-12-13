import mongoose from "mongoose";

const doubtSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  question: { type: String, required: true, trim: true },
  reply: { type: String, trim: true, default: "" },
  status: { type: String, enum: ["pending", "resolved"], default: "pending" },
  resolvedAt: { type: Date, default: null },
}, { timestamps: true });

export default mongoose.model("Doubt", doubtSchema);
