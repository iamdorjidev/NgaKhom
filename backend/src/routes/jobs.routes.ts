import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

export const jobsRouter = Router();

const createJobSchema = z.object({
  title: z.string().min(1),
  category: z.string().min(1),
  experienceLevel: z.enum(["NO_EXPERIENCE_NEEDED", "SKILLED"]).default("NO_EXPERIENCE_NEEDED"),
  workersNeeded: z.number().int().min(1).default(1),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  payAmount: z.number().positive(),
  payCurrency: z.string().default("BTN"),
  payType: z.enum(["HOUR", "DAY", "TASK", "EVENT"]).default("DAY"),
  locationName: z.string().min(1),
  description: z.string().optional(),
  photoUrl: z.string().url().optional(),
  voiceNoteUrl: z.string().url().optional(),
});

// Post a job. Designed for a <60s flow: category -> workers needed -> dates -> pay -> location -> optional media.
jobsRouter.post("/", requireAuth, async (req, res) => {
  const parsed = createJobSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const job = await prisma.job.create({
    data: { ...parsed.data, employerId: req.userId! },
  });
  return res.status(201).json(job);
});

// Rehire: clone a past job's details and re-invite the same worker directly via an accepted application.
jobsRouter.post("/:id/rehire", requireAuth, async (req, res) => {
  const { workerId, startDate, endDate } = req.body as {
    workerId: string;
    startDate: string;
    endDate: string;
  };
  const sourceJob = await prisma.job.findUnique({ where: { id: req.params.id } });
  if (!sourceJob || sourceJob.employerId !== req.userId) {
    return res.status(404).json({ error: "Job not found" });
  }

  const newJob = await prisma.job.create({
    data: {
      employerId: req.userId!,
      title: sourceJob.title,
      category: sourceJob.category,
      experienceLevel: sourceJob.experienceLevel,
      workersNeeded: 1,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      payAmount: sourceJob.payAmount,
      payCurrency: sourceJob.payCurrency,
      payType: sourceJob.payType,
      locationName: sourceJob.locationName,
      description: sourceJob.description,
      applications: { create: { workerId, status: "ACCEPTED" } },
    },
    include: { applications: true },
  });
  return res.status(201).json(newJob);
});

const feedQuerySchema = z.object({
  experienceLevel: z.enum(["NO_EXPERIENCE_NEEDED", "SKILLED"]).optional(),
  category: z.string().optional(),
  locationName: z.string().optional(),
  status: z.enum(["OPEN", "FILLED", "COMPLETED", "CANCELLED"]).optional(),
});

// Feed: filterable by the skill-first toggle, category, and named location, newest/soonest first.
jobsRouter.get("/", async (req, res) => {
  const parsed = feedQuerySchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { experienceLevel, category, locationName, status } = parsed.data;

  const jobs = await prisma.job.findMany({
    where: {
      status: status ?? "OPEN",
      ...(experienceLevel ? { experienceLevel } : {}),
      ...(category ? { category } : {}),
      ...(locationName ? { locationName: { contains: locationName, mode: "insensitive" } } : {}),
    },
    include: { employer: { select: { id: true, name: true, avatarUrl: true } } },
    orderBy: { startDate: "asc" },
  });
  return res.json(jobs);
});

jobsRouter.get("/mine", requireAuth, async (req, res) => {
  const jobs = await prisma.job.findMany({
    where: { employerId: req.userId },
    orderBy: { createdAt: "desc" },
  });
  return res.json(jobs);
});

jobsRouter.get("/:id", async (req, res) => {
  const job = await prisma.job.findUnique({
    where: { id: req.params.id },
    include: {
      employer: { select: { id: true, name: true, avatarUrl: true, locationName: true } },
      applications: true,
    },
  });
  if (!job) return res.status(404).json({ error: "Job not found" });
  return res.json(job);
});

const updateJobSchema = z.object({
  status: z.enum(["OPEN", "FILLED", "COMPLETED", "CANCELLED"]),
});

jobsRouter.patch("/:id", requireAuth, async (req, res) => {
  const parsed = updateJobSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const job = await prisma.job.findUnique({ where: { id: req.params.id } });
  if (!job || job.employerId !== req.userId) return res.status(404).json({ error: "Job not found" });

  const updated = await prisma.job.update({ where: { id: req.params.id }, data: parsed.data });
  return res.json(updated);
});
