import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { env } from "./env";
import { errorHandler } from "./middleware/error";
import { requireAuth } from "./middleware/auth";
import { notFound } from "./lib/errors";

import authRoutes from "./modules/auth/routes";
import teamsRoutes from "./modules/teams/routes";
import epicsRoutes from "./modules/epics/routes";
import ticketsRoutes from "./modules/tickets/routes";

export function createApp() {
  const app = express();

  app.use(express.json());
  app.use(cookieParser());

  // In production the SPA is served same-origin via nginx, so CORS is not needed.
  // For local non-Docker dev (Vite on :5173), allow the dev origin with credentials.
  if (env.nodeEnv !== "production") {
    app.use(
      cors({
        origin: ["http://localhost:5173", "http://localhost:8080"],
        credentials: true,
      })
    );
  }

  // Health / readiness (public).
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

  // Auth endpoints (public + a protected /me inside).
  app.use("/api/auth", authRoutes);

  // All remaining business endpoints require a verified, authenticated user.
  app.use("/api/teams", requireAuth, teamsRoutes);
  app.use("/api/epics", requireAuth, epicsRoutes);
  app.use("/api/tickets", requireAuth, ticketsRoutes);

  app.use("/api", (_req, _res, next) => next(notFound("Endpoint not found.")));

  app.use(errorHandler);

  return app;
}
