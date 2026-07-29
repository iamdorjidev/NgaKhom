import path from "node:path";
import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import multer from "multer";
import { UploadRejectedError } from "./lib/upload.js";
import { authRouter } from "./routes/auth.routes.js";
import { usersRouter } from "./routes/users.routes.js";
import { jobsRouter } from "./routes/jobs.routes.js";
import { applicationsRouter } from "./routes/applications.routes.js";
import { shiftsRouter } from "./routes/shifts.routes.js";
import { paymentsRouter } from "./routes/payments.routes.js";
import { messagesRouter } from "./routes/messages.routes.js";
import { ratingsRouter } from "./routes/ratings.routes.js";
import { adminRouter } from "./routes/admin.routes.js";
import { agentsRouter } from "./routes/agents.routes.js";
import { verificationRouter } from "./routes/verification.routes.js";

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

  app.get("/health", (_req, res) => res.json({ ok: true }));

  app.use("/auth", authRouter);
  app.use("/users", usersRouter);
  app.use("/jobs", jobsRouter);
  app.use("/", applicationsRouter);
  app.use("/", shiftsRouter);
  app.use("/", paymentsRouter);
  app.use("/", messagesRouter);
  app.use("/", ratingsRouter);
  app.use("/", verificationRouter);
  app.use("/admin", adminRouter);
  app.use("/agents", agentsRouter);

  // Without this, a rejected upload (wrong file type, too large) bubbles up as a raw
  // 500 HTML error page instead of the JSON error shape every other endpoint returns.
  // Only these two specific, known-safe error types are treated as 400s — anything
  // else still falls through to Express's default 500 handling rather than being
  // silently reclassified as a client error.
  const handleUploadErrors: ErrorRequestHandler = (err, _req, res, next) => {
    if (err instanceof multer.MulterError) {
      const message = err.code === "LIMIT_FILE_SIZE" ? "File is too large" : err.message;
      return res.status(400).json({ error: message });
    }
    if (err instanceof UploadRejectedError) {
      return res.status(400).json({ error: err.message });
    }
    next(err);
  };
  app.use(handleUploadErrors);

  return app;
}
