import jwt from "jsonwebtoken";
import { campusStore } from "../data/store.js";

export const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Authorization token missing. Please log in to access this GTU campus resource.",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "ckpcet_super_secret_jwt_key_gtu_009_2026");
    const user = campusStore.findUserById(decoded.id);

    if (!user || (decoded.role && user.role !== decoded.role)) {
      return res.status(401).json({
        success: false,
        message: "User session expired or user record not found.",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired JWT token.",
      error: error.message,
    });
  }
};

export const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Access restricted to [${roles.join(", ")}] roles only.`,
      });
    }
    next();
  };
};

export const isStudent = requireRole("student");
export const isFaculty = requireRole("faculty");
export const isAdmin = requireRole("admin");
