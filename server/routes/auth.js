import { Router } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const router = Router();
const publicUser = (user) => {
  const data = user.toObject();
  delete data.password;
  return data;
};
const issueToken = (user) => jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: "7d" });

router.post("/register", async (request, response, next) => {
  try {
    const { name, email, password, role, ...details } = request.body;
    if (!name?.trim() || !email?.trim() || !password || !["student", "teacher"].includes(role)) {
      return response.status(400).json({ message: "Complete the required account details." });
    }
    if (password.length < 8 || !/\d/.test(password)) {
      return response.status(400).json({ message: "Use at least 8 characters and include a number." });
    }
    const requiredTeacherFields = ["employeeId", "department", "designation", "subjectSpecialization"];
    const requiredStudentFields = ["enrollmentId", "branch", "semester"];
    const missing = (role === "teacher" ? requiredTeacherFields : requiredStudentFields).some((field) => !details[field]?.trim());
    if (missing) return response.status(400).json({ message: "Complete all role-specific details." });
    const user = await User.create({
      name: name.trim(), email: email.trim().toLowerCase(), password, role,
      ...Object.fromEntries((role === "teacher" ? requiredTeacherFields : requiredStudentFields).map((field) => [field, details[field].trim()])),
      status: role === "teacher" ? "pending" : "active",
    });
    if (role === "teacher") return response.status(201).json({ message: "Registration received. Your account is waiting for administrator approval." });
    return response.status(201).json({ user: publicUser(user), token: issueToken(user) });
  } catch (error) {
    if (error.code === 11000) return response.status(409).json({ message: "An account with that email already exists." });
    return next(error);
  }
});

router.post("/login", async (request, response, next) => {
  try {
    const { email, password, role } = request.body;
    if (!email || !password || !["student", "teacher"].includes(role)) {
      return response.status(400).json({ message: "Enter your email, password, and account type." });
    }
    const user = await User.findOne({ email: email.trim().toLowerCase(), role }).select("+password");
    if (!user || !(await user.checkPassword(password))) {
      return response.status(401).json({ message: "Email or password is incorrect." });
    }
    if (role === "teacher" && user.status !== "active") {
      return response.status(403).json({ message: "Your teacher account is awaiting administrator approval." });
    }
    return response.json({ user: publicUser(user), token: issueToken(user) });
  } catch (error) {
    return next(error);
  }
});

router.get("/teachers/pending", async (request, response, next) => {
  try {
    const approvalKey = process.env.TEACHER_APPROVAL_KEY;
    if (!approvalKey) return response.status(503).json({ message: "Teacher approval is not configured." });
    if (request.get("x-teacher-approval-key") !== approvalKey) {
      return response.status(403).json({ message: "Invalid teacher approval key." });
    }
    const teachers = await User.find({ role: "teacher", status: "pending" })
      .select("name email employeeId department designation subjectSpecialization createdAt")
      .sort({ createdAt: 1 });
    return response.json({ teachers });
  } catch (error) {
    return next(error);
  }
});

router.post("/teachers/:id/approve", async (request, response, next) => {
  try {
    const approvalKey = process.env.TEACHER_APPROVAL_KEY;
    if (!approvalKey) return response.status(503).json({ message: "Teacher approval is not configured." });
    if (request.get("x-teacher-approval-key") !== approvalKey) {
      return response.status(403).json({ message: "Invalid teacher approval key." });
    }
    const user = await User.findOneAndUpdate(
      { _id: request.params.id, role: "teacher", status: "pending" },
      { status: "active" },
      { new: true },
    );
    if (!user) return response.status(404).json({ message: "Pending teacher account not found." });
    return response.json({ message: "Teacher account approved.", user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
});

export default router;
