import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

export const applicationsRouter = Router();

// One-tap apply.
applicationsRouter.post("/jobs/:jobId/apply", requireAuth, async (req, res) => {
  const job = await prisma.job.findUnique({ where: { id: req.params.jobId } });
  if (!job || job.status !== "OPEN") return res.status(404).json({ error: "Job not open for applications" });

  try {
    const application = await prisma.application.create({
      data: { jobId: req.params.jobId, workerId: req.userId! },
    });
    return res.status(201).json(application);
  } catch {
    return res.status(409).json({ error: "Already applied to this job" });
  }
});

applicationsRouter.get("/jobs/:jobId/applications", requireAuth, async (req, res) => {
  const job = await prisma.job.findUnique({ where: { id: req.params.jobId } });
  if (!job || job.employerId !== req.userId) return res.status(404).json({ error: "Job not found" });

  const applications = await prisma.application.findMany({
    where: { jobId: req.params.jobId },
    include: {
      worker: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          locationName: true,
          language: true,
          vouchCount: true,
          workerProfile: true,
        },
      },
    },
    orderBy: { appliedAt: "asc" },
  });

  // So the client knows upfront whether this employer already vouched for each
  // worker, instead of showing a "Vouch" button that silently no-ops on click.
  const existingVouches = await prisma.vouch.findMany({
    where: { voucherId: req.userId, voucheeId: { in: applications.map((a) => a.workerId) } },
    select: { voucheeId: true },
  });
  const vouchedWorkerIds = new Set(existingVouches.map((v) => v.voucheeId));
  const enriched = applications.map((a) => ({ ...a, worker: { ...a.worker, vouchedByMe: vouchedWorkerIds.has(a.workerId) } }));

  return res.json(enriched);
});

applicationsRouter.get("/me/applications", requireAuth, async (req, res) => {
  const applications = await prisma.application.findMany({
    where: { workerId: req.userId },
    include: { job: true },
    orderBy: { appliedAt: "desc" },
  });
  return res.json(applications);
});

const updateApplicationSchema = z.object({
  status: z.enum(["ACCEPTED", "REJECTED", "WITHDRAWN"]),
});

applicationsRouter.patch("/applications/:id", requireAuth, async (req, res) => {
  const parsed = updateApplicationSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const application = await prisma.application.findUnique({
    where: { id: req.params.id },
    include: { job: true },
  });
  if (!application) return res.status(404).json({ error: "Application not found" });

  const isEmployer = application.job.employerId === req.userId;
  const isWorker = application.workerId === req.userId;
  if (parsed.data.status === "WITHDRAWN" && !isWorker) return res.status(403).json({ error: "Forbidden" });
  if (["ACCEPTED", "REJECTED"].includes(parsed.data.status) && !isEmployer) {
    return res.status(403).json({ error: "Forbidden" });
  }

  const updated = await prisma.application.update({
    where: { id: req.params.id },
    data: { status: parsed.data.status },
  });

  if (parsed.data.status === "ACCEPTED") {
    const acceptedCount = await prisma.application.count({
      where: { jobId: application.jobId, status: "ACCEPTED" },
    });
    if (acceptedCount >= application.job.workersNeeded) {
      await prisma.job.update({ where: { id: application.jobId }, data: { status: "FILLED" } });
    }
  }

  return res.json(updated);
});
