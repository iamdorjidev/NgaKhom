import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { signToken } from "../middleware/auth.js";

export const authRouter = Router();

const registerSchema = z.object({
  phone: z.string().min(8).max(15),
  password: z.string().min(4),
  name: z.string().min(1),
  locationName: z.string().min(1),
  language: z.enum(["en", "dz"]).default("en"),
  roles: z.array(z.enum(["EMPLOYER", "WORKER", "AGENT"])).min(1).default(["WORKER"]),
});

authRouter.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const { phone, password, name, locationName, language, roles } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { phone } });
  if (existing) {
    return res.status(409).json({ error: "Phone number already registered" });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      phone,
      passwordHash,
      name,
      locationName,
      language,
      roles,
      workerProfile: roles.includes("WORKER") ? { create: {} } : undefined,
      employerProfile: roles.includes("EMPLOYER") ? { create: {} } : undefined,
    },
  });

  const token = signToken(user.id);
  return res.status(201).json({ token, user: { id: user.id, name: user.name, roles: user.roles } });
});

const loginSchema = z.object({
  phone: z.string().min(8).max(15),
  password: z.string().min(4),
});

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const { phone, password } = parsed.data;

  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user) {
    return res.status(401).json({ error: "Invalid phone or password" });
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: "Invalid phone or password" });
  }

  const token = signToken(user.id);
  return res.json({ token, user: { id: user.id, name: user.name, roles: user.roles } });
});
