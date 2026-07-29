import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

export const paymentsRouter = Router();

const createPaymentSchema = z.object({
  workerId: z.string(),
  amount: z.number().positive(),
  currency: z.string().default("BTN"),
  method: z.enum(["CASH", "DIGITAL"]).default("CASH"),
});

// Employer records what's owed to a worker for a job (cash or digital).
paymentsRouter.post("/jobs/:jobId/payments", requireAuth, async (req, res) => {
  const parsed = createPaymentSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const job = await prisma.job.findUnique({ where: { id: req.params.jobId } });
  if (!job || job.employerId !== req.userId) return res.status(404).json({ error: "Job not found" });

  const payment = await prisma.payment.create({
    data: { jobId: job.id, ...parsed.data },
  });
  return res.status(201).json(payment);
});

// Employer-only: lists every worker's payment for a job. Workers see their own via /me/payments.
paymentsRouter.get("/jobs/:jobId/payments", requireAuth, async (req, res) => {
  const job = await prisma.job.findUnique({ where: { id: req.params.jobId } });
  if (!job || job.employerId !== req.userId) return res.status(404).json({ error: "Job not found" });

  const payments = await prisma.payment.findMany({ where: { jobId: req.params.jobId } });
  return res.json(payments);
});

paymentsRouter.get("/me/payments", requireAuth, async (req, res) => {
  const payments = await prisma.payment.findMany({
    where: { workerId: req.userId },
    include: { job: true },
    orderBy: { createdAt: "desc" },
  });
  return res.json(payments);
});

// Employer taps "mark as paid".
paymentsRouter.patch("/payments/:id/mark-paid", requireAuth, async (req, res) => {
  const payment = await prisma.payment.findUnique({ where: { id: req.params.id }, include: { job: true } });
  if (!payment || payment.job.employerId !== req.userId) return res.status(404).json({ error: "Payment not found" });

  const updated = await prisma.payment.update({
    where: { id: req.params.id },
    data: { status: "MARKED_PAID", markedPaidAt: new Date() },
  });
  return res.json(updated);
});

// Worker counter-confirms receipt — this is what builds trust history for cash jobs.
paymentsRouter.patch("/payments/:id/confirm", requireAuth, async (req, res) => {
  const payment = await prisma.payment.findUnique({ where: { id: req.params.id } });
  if (!payment || payment.workerId !== req.userId) return res.status(404).json({ error: "Payment not found" });
  if (payment.status !== "MARKED_PAID") {
    return res.status(400).json({ error: "Payment has not been marked as paid yet" });
  }

  const updated = await prisma.payment.update({
    where: { id: req.params.id },
    data: { status: "CONFIRMED", confirmedAt: new Date() },
  });
  return res.json(updated);
});

const disputePaymentSchema = z.object({ reason: z.string().min(1).optional() });

paymentsRouter.patch("/payments/:id/dispute", requireAuth, async (req, res) => {
  const parsed = disputePaymentSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const payment = await prisma.payment.findUnique({ where: { id: req.params.id } });
  if (!payment || payment.workerId !== req.userId) return res.status(404).json({ error: "Payment not found" });

  const updated = await prisma.payment.update({
    where: { id: req.params.id },
    data: { status: "DISPUTED", disputeReason: parsed.data.reason },
  });
  return res.json(updated);
});
