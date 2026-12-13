import { Router } from "express";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import multer from "multer";
import Announcement from "../models/Announcement.js";
import Doubt from "../models/Doubt.js";
import StudyMaterial from "../models/StudyMaterial.js";
import User from "../models/User.js";
import { allowRoles, protect } from "../middleware/auth.js";

const router = Router();
const uploadDirectory = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "uploads");
fs.mkdirSync(uploadDirectory, { recursive: true });
const upload = multer({
	storage: multer.diskStorage({
		destination: uploadDirectory,
		filename: (request, file, done) => done(null, `${crypto.randomUUID()}.pdf`),
	}),
	limits: { fileSize: 15 * 1024 * 1024 },
	fileFilter: (request, file, done) => {
		if (file.mimetype !== "application/pdf" || path.extname(file.originalname).toLowerCase() !== ".pdf") {
			return done(new Error("Only PDF files are allowed."));
		}
		return done(null, true);
	},
});

router.use(protect);

router.get("/profile", (request, response) => {
	const user = request.user.toObject();
	delete user.password;
	return response.json({ user });
});

router.patch("/profile", async (request, response, next) => {
	try {
		const editable = request.user.role === "teacher"
			? ["name", "department", "designation", "subjectSpecialization", "bio"]
			: ["name", "branch", "semester", "bio"];
		const updates = Object.fromEntries(editable.filter((key) => typeof request.body[key] === "string").map((key) => [key, request.body[key].trim()]));
		const user = await User.findByIdAndUpdate(request.user.id, updates, { new: true, runValidators: true });
		return response.json({ user });
	} catch (error) {
		return next(error);
	}
});

router.get("/teachers", async (request, response, next) => {
	try {
		const teachers = await User.find({ role: "teacher", status: "active" })
			.select("name department designation subjectSpecialization bio email")
			.sort({ name: 1 });
		return response.json({ teachers });
	} catch (error) {
		return next(error);
	}
});

router.get("/materials", async (request, response, next) => {
	try {
		const filters = request.user.role === "teacher" ? { teacher: request.user.id } : {};
		if (request.query.subject) filters.subject = request.query.subject;
		if (request.query.semester) filters.semester = request.query.semester;
		const materials = await StudyMaterial.find(filters).populate("teacher", "name department subjectSpecialization").sort({ createdAt: -1 });
		return response.json({ materials });
	} catch (error) {
		return next(error);
	}
});

router.post("/materials", allowRoles("teacher"), upload.single("file"), async (request, response, next) => {
	try {
		const { title, description = "", subject, semester } = request.body;
		if (!request.file || !title?.trim() || !subject?.trim() || !semester?.trim()) {
			if (request.file) fs.unlinkSync(request.file.path);
			return response.status(400).json({ message: "Add a PDF, title, subject, and semester." });
		}
		const material = await StudyMaterial.create({
			teacher: request.user.id, title: title.trim(), description: description.trim(),
			subject: subject.trim(), semester: semester.trim(),
			fileUrl: `/api/materials/file/${request.file.filename}`, fileName: request.file.originalname,
		});
		return response.status(201).json({ material });
	} catch (error) {
		return next(error);
	}
});

router.get("/materials/file/:filename", async (request, response, next) => {
	try {
		const filename = path.basename(request.params.filename);
		const material = await StudyMaterial.findOne({ fileUrl: `/api/materials/file/${filename}` });
		if (!material) return response.status(404).json({ message: "Study material not found." });
		return response.sendFile(path.join(uploadDirectory, filename));
	} catch (error) {
		return next(error);
	}
});

router.delete("/materials/:id", allowRoles("teacher"), async (request, response, next) => {
	try {
		const material = await StudyMaterial.findOneAndDelete({ _id: request.params.id, teacher: request.user.id });
		if (!material) return response.status(404).json({ message: "Material not found or not owned by you." });
		const storedFile = path.join(uploadDirectory, path.basename(material.fileUrl));
		if (fs.existsSync(storedFile)) fs.unlinkSync(storedFile);
		return response.json({ message: "Study material deleted." });
	} catch (error) {
		return next(error);
	}
});

router.get("/announcements", async (request, response, next) => {
	try {
		const filters = request.user.role === "teacher" ? { teacher: request.user.id } : {};
		const announcements = await Announcement.find(filters).populate("teacher", "name department").sort({ importantDate: 1, createdAt: -1 });
		return response.json({ announcements });
	} catch (error) {
		return next(error);
	}
});

router.post("/announcements", allowRoles("teacher"), async (request, response, next) => {
	try {
		const { title, description, importantDate } = request.body;
		if (!title?.trim() || !description?.trim()) return response.status(400).json({ message: "Add an announcement title and description." });
		const announcement = await Announcement.create({
			teacher: request.user.id, title: title.trim(), description: description.trim(),
			importantDate: importantDate || null,
		});
		return response.status(201).json({ announcement });
	} catch (error) {
		return next(error);
	}
});

router.put("/announcements/:id", allowRoles("teacher"), async (request, response, next) => {
	try {
		const { title, description, importantDate } = request.body;
		const announcement = await Announcement.findOneAndUpdate(
			{ _id: request.params.id, teacher: request.user.id },
			{ title: title?.trim(), description: description?.trim(), importantDate: importantDate || null },
			{ new: true, runValidators: true },
		);
		if (!announcement) return response.status(404).json({ message: "Announcement not found or not owned by you." });
		return response.json({ announcement });
	} catch (error) {
		return next(error);
	}
});

router.delete("/announcements/:id", allowRoles("teacher"), async (request, response, next) => {
	try {
		const announcement = await Announcement.findOneAndDelete({ _id: request.params.id, teacher: request.user.id });
		if (!announcement) return response.status(404).json({ message: "Announcement not found or not owned by you." });
		return response.json({ message: "Announcement deleted." });
	} catch (error) {
		return next(error);
	}
});

router.get("/doubts", async (request, response, next) => {
	try {
		const filters = request.user.role === "teacher" ? { teacher: request.user.id } : { student: request.user.id };
		const doubts = await Doubt.find(filters)
			.populate("student", "name branch")
			.populate("teacher", "name department subjectSpecialization")
			.sort({ createdAt: -1 });
		return response.json({ doubts });
	} catch (error) {
		return next(error);
	}
});

router.post("/doubts", allowRoles("student"), async (request, response, next) => {
	try {
		const { teacherId, question } = request.body;
		const teacher = await User.findOne({ _id: teacherId, role: "teacher", status: "active" });
		if (!teacher) return response.status(404).json({ message: "Choose an available teacher." });
		if (!question?.trim()) return response.status(400).json({ message: "Write your question first." });
		const doubt = await Doubt.create({ student: request.user.id, teacher: teacher.id, question: question.trim() });
		return response.status(201).json({ doubt });
	} catch (error) {
		return next(error);
	}
});

router.patch("/doubts/:id/reply", allowRoles("teacher"), async (request, response, next) => {
	try {
		if (!request.body.reply?.trim()) return response.status(400).json({ message: "Write a reply first." });
		const doubt = await Doubt.findOneAndUpdate(
			{ _id: request.params.id, teacher: request.user.id },
			{ reply: request.body.reply.trim() },
			{ new: true, runValidators: true },
		).populate("student", "name branch");
		if (!doubt) return response.status(404).json({ message: "Question not found or not assigned to you." });
		return response.json({ doubt });
	} catch (error) {
		return next(error);
	}
});

router.patch("/doubts/:id/resolve", allowRoles("teacher"), async (request, response, next) => {
	try {
		const doubt = await Doubt.findOneAndUpdate(
			{ _id: request.params.id, teacher: request.user.id },
			{ status: "resolved", resolvedAt: new Date() },
			{ new: true },
		);
		if (!doubt) return response.status(404).json({ message: "Question not found or not assigned to you." });
		return response.json({ doubt });
	} catch (error) {
		return next(error);
	}
});

export default router;