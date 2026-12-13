import mongoose from "mongoose";

const studyMaterialSchema = new mongoose.Schema({
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: "" },
  subject: { type: String, required: true, trim: true },
  semester: { type: String, required: true, trim: true },
  fileUrl: { type: String, required: true },
  fileName: { type: String, required: true },
}, { timestamps: true });

export default mongoose.model("StudyMaterial", studyMaterialSchema);
