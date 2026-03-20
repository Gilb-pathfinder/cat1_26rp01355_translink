import jwt from "jsonwebtoken";
import { config } from "../config.js";

export type AuthPayload = {
  sub: string;
  role: "PASSENGER" | "AGENCY" | "STAFF" | "ADMIN";
};

export const createAccessToken = (payload: AuthPayload) => {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: "24h" });
};

export const verifyToken = (token: string): AuthPayload => {
  return jwt.verify(token, config.jwtSecret) as AuthPayload;
};

export const generateBookingRef = () => {
  const code = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `TRW-${code}`;
};
