import express from "express";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";
import { config } from "./config.js";
import publicRoutes from "./routes/public.js";
import authRoutes from "./routes/auth.js";
import passengerRoutes from "./routes/passenger.js";
import agencyRoutes from "./routes/agency.js";
import staffRoutes from "./routes/staff.js";
import adminRoutes from "./routes/admin.js";
import { requireAuth, requireRole } from "./middleware/auth.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: config.bodySizeLimit }));
app.use(express.urlencoded({ extended: true, limit: config.bodySizeLimit }));
app.use(morgan("dev"));

app.use("/api/public", publicRoutes);
app.use("/api/auth", authRoutes);

app.use("/api/passenger", requireAuth, requireRole("PASSENGER"), passengerRoutes);
app.use("/api/agency", requireAuth, requireRole("AGENCY"), agencyRoutes);
app.use("/api/staff", requireAuth, requireRole("STAFF"), staffRoutes);
app.use("/api/admin", requireAuth, requireRole("ADMIN"), adminRoutes);

app.listen(config.port, () => {
  console.log(`TransLink API running on http://localhost:${config.port}`);
});
