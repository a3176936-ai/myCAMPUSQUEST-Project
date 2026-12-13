import mongoose from "mongoose";

const announcementSchema = new mongoose.Schema({
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  importantDate: { type: Date, default: null },
}, { timestamps: true });

export default mongoose.model("Announcement", announcementSchema);
