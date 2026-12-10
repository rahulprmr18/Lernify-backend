import jwt from "jsonwebtoken";
import { User } from "../models/User.js";

export const isAuth = async (req, res, next) => {
  try {
    const token = req.headers.token;
    if (!token) return res.status(401).json({ message: "Please log in" });

    const decoded = jwt.verify(token, process.env.Jwt_Sec);
    const user = await User.findById(decoded._id);
    if (!user) return res.status(401).json({ message: "Session expired, please log in again" });

    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: "Session expired, please log in again" });
  }
};

export const isAdmin = (req, res, next) => {
  if (req.user?.role !== "admin") return res.status(403).json({ message: "Admins only" });
  next();
};

export const isSuperAdmin = (req, res, next) => {
  if (req.user?.mainrole !== "superadmin")
    return res.status(403).json({ message: "Only the super admin can do that" });
  next();
};

// Demo accounts can look around but not change shared data
export const blockDemo = (req, res, next) => {
  if (req.user?.isDemo)
    return res.status(403).json({
      message: "Demo accounts are read-only. Create a free account to try this.",
    });
  next();
};
