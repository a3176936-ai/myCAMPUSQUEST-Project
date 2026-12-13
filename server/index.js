import "dotenv/config";
import express from "express";
import cors from "cors";
import connectDB from "./config/db.js";
import authRoutes from "./routes/auth.js";
import portalRoutes from "./routes/portal.js";

const app = express();
const allowedOrigins = new Set([
  process.env.CLIENT_ORIGIN,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
].filter(Boolean));
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error("This frontend origin is not allowed."));
  },
}));
app.use(express.json({ limit: "1mb" }));
app.use("/api/auth", authRoutes);
app.use("/api", portalRoutes);
app.use((error, request, response, next) => {
  if (error.name === "MulterError") return response.status(400).json({ message: "The PDF could not be uploaded." });
  if (error.message === "Only PDF files are allowed.") return response.status(400).json({ message: error.message });
  console.error(error);
  return response.status(500).json({ message: "The server could not complete this request." });
});

const port = process.env.PORT || 5000;
connectDB().then(() => app.listen(port, () => console.log(`CampusQuest API listening on ${port}.`)))
  .catch((error) => {
    console.error(`Could not start CampusQuest API: ${error.message}`);
    process.exit(1);
  });
