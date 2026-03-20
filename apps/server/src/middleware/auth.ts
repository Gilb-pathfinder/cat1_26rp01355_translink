import { NextFunction, Request, Response } from "express";
import { verifyToken } from "../utils/security.js";

type Role = "PASSENGER" | "AGENCY" | "STAFF" | "ADMIN";

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        role: Role;
      };
    }
  }
}

export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Missing token" });
  }

  try {
    const token = header.replace("Bearer ", "").trim();
    const payload = verifyToken(token);
    req.auth = { userId: payload.sub, role: payload.role };
    return next();
  } catch (_error) {
    return res.status(401).json({ message: "Invalid token" });
  }
};

export const requireRole = (...roles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.auth) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if (!roles.includes(req.auth.role)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    return next();
  };
};
