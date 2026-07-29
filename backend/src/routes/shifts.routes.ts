import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

export const shiftsRouter = Router();

// Generate one shift per day of the job for every accepted worker (bulk hiring: each worker tracked individually).
shiftsRouter.post("/jobs/:jobId/shifts/generate", requireAuth, async (req, res) => {
  const job = await prisma.job.findUnique({ where: { id: req.params.jobId } });
  if (!job || job.employerId !== req.userId) return res.status(404).json({ error: "Job not found" });

  const acceptedWorkers = await prisma.application.findMany({
    where: { jobId: job.id, status: "ACCEPTED" },
    select: { workerId: true },
  });

  const days: Date[] = [];
  const cursor = new Date(job.startDate);
  while (cursor <= job.endDate) {
    days.push(new Date(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  const shifts = await prisma.$transaction(
    acceptedWorkers.flatMap(({ workerId }) =>
      days.map((date) =>
        prisma.shift.upsert({
          where: { jobId_workerId_date: { jobId: job.id, workerId, date } },
          update: {},
          create: { jobId: job.id, workerId, date },
        })
      )
    )
  );
  return res.status(201).json(shifts);
});

shiftsRouter.get("/jobs/:jobId/shifts", async (req, res) => {
  const shifts = await prisma.shift.findMany({
    where: { jobId: req.params.jobId },
    include: { worker: { select: { id: true, name: true, avatarUrl: true } } },
    orderBy: { date: "asc" },
  });
  return res.json(shifts);
});

shiftsRouter.get("/me/shifts", requireAuth, async (req, res) => {
  const shifts = await prisma.shift.findMany({
    where: { workerId: req.userId },
    include: { job: true },
    orderBy: { date: "asc" },
  });
  return res.json(shifts);
});

// Large tap targets on the client; this just records the timestamp.
shiftsRouter.patch("/shifts/:id/clock-in", requireAuth, async (req, res) => {
  const shift = await prisma.shift.findUnique({ where: { id: req.params.id } });
  if (!shift || shift.workerId !== req.userId) return res.status(404).json({ error: "Shift not found" });

  const updated = await prisma.shift.update({
    where: { id: req.params.id },
    data: { clockIn: new Date(), attendanceStatus: "PRESENT" },
  });
  return res.json(updated);
});

shiftsRouter.patch("/shifts/:id/clock-out", requireAuth, async (req, res) => {
  const shift = await prisma.shift.findUnique({ where: { id: req.params.id } });
  if (!shift || shift.workerId !== req.userId) return res.status(404).json({ error: "Shift not found" });

  const updated = await prisma.shift.update({
    where: { id: req.params.id },
    data: { clockOut: new Date() },
  });
  return res.json(updated);
});

// Employer can mark a no-show.
shiftsRouter.patch("/shifts/:id/absent", requireAuth, async (req, res) => {
  const shift = await prisma.shift.findUnique({ where: { id: req.params.id }, include: { job: true } });
  if (!shift || shift.job.employerId !== req.userId) return res.status(404).json({ error: "Shift not found" });

  const updated = await prisma.shift.update({
    where: { id: req.params.id },
    data: { attendanceStatus: "ABSENT" },
  });
  return res.json(updated);
});
