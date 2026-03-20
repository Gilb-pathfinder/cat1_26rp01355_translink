import dotenv from "dotenv";

dotenv.config();

const required = ["DATABASE_URL", "JWT_SECRET"] as const;
const normalizeOrigin = (value: string) => value.trim().replace(/\/+$/, "");

for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing environment variable: ${key}`);
  }
}

export const config = {
  port: Number(process.env.PORT || 4000),
  dbUrl: process.env.DATABASE_URL!,
  jwtSecret: process.env.JWT_SECRET!,
  corsOrigin: normalizeOrigin(process.env.CORS_ORIGIN || "http://localhost:5173"),
  bodySizeLimit: process.env.BODY_SIZE_LIMIT || "25mb"
};

