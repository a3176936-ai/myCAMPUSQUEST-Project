import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function protect(request, response, next) {
  try {
    const authorization = request.headers.authorization || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) return response.status(401).json({ message: "Sign in to continue." });
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user || (user.role === "teacher" && user.status !== "active")) {
      return response.status(401).json({ message: "This account is unavailable." });
    }
    request.user = user;
    return next();
  } catch {
    return response.status(401).json({ message: "Your session is invalid or expired." });
  }
}

export function allowRoles(...roles) {
  return (request, response, next) => {
    if (!request.user || !roles.includes(request.user.role)) {
      return response.status(403).json({ message: "You do not have permission to do that." });
    }
    return next();
  };
}
