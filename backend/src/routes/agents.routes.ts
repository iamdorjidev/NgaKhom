import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

export const agentsRouter = Router();

async function requireVerifiedAgent(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user?.roles.includes("AGENT")) return { ok: false as const, status: 403, error: "Agent access required" };
  if (!user.agentVerified) return { ok: false as const, status: 403, error: "Your agent account isn't verified yet" };
  return { ok: true as const };
}

const onboardWorkerSchema = z.object({
  phone: z.string().min(8).max(15),
  password: z.string().min(4),
  name: z.string().min(1),
  locationName: z.string().min(1),
  language: z.enum(["en", "dz"]).default("en"),
});

// A verified local agent registers a worker who can't do it themselves (no phone/app literacy).
agentsRouter.post("/onboard-worker", requireAuth, async (req, res) => {
  const check = await requireVerifiedAgent(req.userId!);
  if (!check.ok) return res.status(check.status).json({ error: check.error });

  const parsed = onboardWorkerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const existing = await prisma.user.findUnique({ where: { phone: parsed.data.phone } });
  if (existing) return res.status(409).json({ error: "Phone number already registered" });

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const worker = await prisma.user.create({
    data: {
      phone: parsed.data.phone,
      passwordHash,
      name: parsed.data.name,
      locationName: parsed.data.locationName,
      language: parsed.data.language,
      roles: ["WORKER"],
      onboardedByAgentId: req.userId,
      workerProfile: { create: {} },
    },
  });
  const { passwordHash: _passwordHash, ...safeWorker } = worker;
  return res.status(201).json(safeWorker);
});

agentsRouter.get("/me/onboarded", requireAuth, async (req, res) => {
  const check = await requireVerifiedAgent(req.userId!);
  if (!check.ok) return res.status(check.status).json({ error: check.error });

  const workers = await prisma.user.findMany({
    where: { onboardedByAgentId: req.userId },
    select: { id: true, name: true, phone: true, locationName: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
  return res.json(workers);
});
