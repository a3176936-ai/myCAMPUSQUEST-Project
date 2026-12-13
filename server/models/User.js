import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 8, select: false },
  role: { type: String, enum: ["student", "teacher"], required: true },
  status: { type: String, enum: ["active", "pending"], default: "active" },
  enrollmentId: { type: String, trim: true },
  branch: { type: String, trim: true },
  semester: { type: String, trim: true },
  employeeId: { type: String, trim: true },
  department: { type: String, trim: true },
  designation: { type: String, trim: true },
  subjectSpecialization: { type: String, trim: true },
  bio: { type: String, maxlength: 180, default: "" },
}, { timestamps: true });

userSchema.pre("save", async function hashPassword() {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.checkPassword = function checkPassword(password) {
  return bcrypt.compare(password, this.password);
};

export default mongoose.model("User", userSchema);
