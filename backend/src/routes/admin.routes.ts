import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/admin.js";

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function last30Days(): string[] {
  const days: string[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - i);
    days.push(dayKey(d));
  }
  return days;
}

// Active jobs, fill rate, worker/employer growth, payment volume — the platform-operator overview.
adminRouter.get("/analytics/overview", async (_req, res) => {
  const since = new Date();
  since.setUTCDate(since.getUTCDate() - 30);

  const [activeJobs, totalJobs, filledOrCompleted, totalWorkers, totalEmployers, recentUsers, confirmedPayments, paymentTotals] =
    await Promise.all([
      prisma.job.count({ where: { status: "OPEN" } }),
      prisma.job.count(),
      prisma.job.count({ where: { status: { in: ["FILLED", "COMPLETED"] } } }),
      prisma.user.count({ where: { roles: { has: "WORKER" } } }),
      prisma.user.count({ where: { roles: { has: "EMPLOYER" } } }),
      prisma.user.findMany({
        where: { createdAt: { gte: since } },
        select: { createdAt: true, roles: true },
      }),
      prisma.payment.findMany({
        where: { status: "CONFIRMED", confirmedAt: { gte: since } },
        select: { confirmedAt: true, amount: true },
      }),
      prisma.payment.groupBy({ by: ["currency"], where: { status: "CONFIRMED" }, _sum: { amount: true } }),
    ]);

  const days = last30Days();
  const workerSignups = new Map(days.map((d) => [d, 0]));
  const employerSignups = new Map(days.map((d) => [d, 0]));
  for (const user of recentUsers) {
    const key = dayKey(user.createdAt);
    if (user.roles.includes("WORKER") && workerSignups.has(key)) workerSignups.set(key, workerSignups.get(key)! + 1);
    if (user.roles.includes("EMPLOYER") && employerSignups.has(key)) employerSignups.set(key, employerSignups.get(key)! + 1);
  }

  const paymentByDay = new Map(days.map((d) => [d, 0]));
  for (const payment of confirmedPayments) {
    if (!payment.confirmedAt) continue;
    const key = dayKey(payment.confirmedAt);
    if (paymentByDay.has(key)) paymentByDay.set(key, paymentByDay.get(key)! + Number(payment.amount));
  }

  return res.json({
    activeJobs,
    totalJobs,
    fillRate: totalJobs === 0 ? 0 : filledOrCompleted / totalJobs,
    totalWorkers,
    totalEmployers,
    paymentVolumeByCurrency: paymentTotals.map((p) => ({ currency: p.currency, total: Number(p._sum.amount ?? 0) })),
    signupSeries: days.map((date) => ({
      date,
      workers: workerSignups.get(date) ?? 0,
      employers: employerSignups.get(date) ?? 0,
    })),
    paymentSeries: days.map((date) => ({ date, amount: paymentByDay.get(date) ?? 0 })),
  });
});

adminRouter.get("/jobs/categories", async (_req, res) => {
  const jobs = await prisma.job.groupBy({ by: ["category"], _count: { _all: true } });
  return res.json(jobs.map((j) => ({ category: j.category, count: j._count._all })).sort((a, b) => b.count - a.count));
});

adminRouter.get("/jobs", async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const jobs = await prisma.job.findMany({
    where: status ? { status: status as never } : undefined,
    include: { employer: { select: { id: true, name: true, locationName: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return res.json(jobs);
});

// Disputed payments awaiting human review.
adminRouter.get("/disputes", async (_req, res) => {
  const disputes = await prisma.payment.findMany({
    where: { status: "DISPUTED" },
    include: {
      job: { select: { id: true, title: true, employer: { select: { id: true, name: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });
  return res.json(disputes);
});

const resolveDisputeSchema = z.object({
  status: z.enum(["CONFIRMED", "PENDING"]),
  resolutionNote: z.string().min(1),
});

adminRouter.patch("/disputes/:id/resolve", async (req, res) => {
  const parsed = resolveDisputeSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const payment = await prisma.payment.findUnique({ where: { id: req.params.id } });
  if (!payment || payment.status !== "DISPUTED") return res.status(404).json({ error: "Dispute not found" });

  const updated = await prisma.payment.update({
    where: { id: req.params.id },
    data: {
      status: parsed.data.status,
      resolutionNote: parsed.data.resolutionNote,
      resolvedAt: new Date(),
      confirmedAt: parsed.data.status === "CONFIRMED" ? new Date() : null,
    },
  });
  return res.json(updated);
});

// Local agents who help onboard/verify workers who can't do it themselves.
adminRouter.get("/agents", async (_req, res) => {
  const agents = await prisma.user.findMany({
    where: { roles: { has: "AGENT" } },
    select: { id: true, name: true, phone: true, locationName: true, agentVerified: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
  return res.json(agents);
});

adminRouter.patch("/users/:id/verify-agent", async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!user || !user.roles.includes("AGENT")) return res.status(404).json({ error: "Agent not found" });

  const updated = await prisma.user.update({ where: { id: req.params.id }, data: { agentVerified: true } });
  return res.json({ id: updated.id, agentVerified: updated.agentVerified });
});

// ID document review queue — for higher-value or safety-sensitive jobs down the line.
adminRouter.get("/identity-verifications", async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : "PENDING";
  const records = await prisma.identityVerification.findMany({
    where: { status: status as never },
    include: { user: { select: { id: true, name: true, phone: true, locationName: true } } },
    orderBy: { createdAt: "asc" },
  });
  return res.json(records);
});

const reviewVerificationSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  reviewNote: z.string().min(1),
});

adminRouter.patch("/identity-verifications/:id/review", async (req, res) => {
  const parsed = reviewVerificationSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const record = await prisma.identityVerification.findUnique({ where: { id: req.params.id } });
  if (!record) return res.status(404).json({ error: "Verification not found" });

  const updated = await prisma.identityVerification.update({
    where: { id: req.params.id },
    data: { status: parsed.data.status, reviewNote: parsed.data.reviewNote, reviewedAt: new Date() },
  });
  return res.json(updated);
});
