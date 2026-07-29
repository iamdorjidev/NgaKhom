import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { uploadVideo } from "../lib/upload.js";

export const usersRouter = Router();

usersRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    include: { workerProfile: true, employerProfile: true },
  });
  if (!user) return res.status(404).json({ error: "User not found" });
  const { passwordHash: _passwordHash, ...safeUser } = user;
  return res.json(safeUser);
});

const updateMeSchema = z.object({
  name: z.string().min(1).optional(),
  avatarUrl: z.string().url().optional(),
  locationName: z.string().min(1).optional(),
  language: z.enum(["en", "dz"]).optional(),
});

usersRouter.patch("/me", requireAuth, async (req, res) => {
  const parsed = updateMeSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const user = await prisma.user.update({ where: { id: req.userId }, data: parsed.data });
  const { passwordHash: _passwordHash, ...safeUser } = user;
  return res.json(safeUser);
});

const workerProfileSchema = z.object({
  skills: z.array(z.string()).optional(),
  experienceLevel: z.enum(["NO_EXPERIENCE_NEEDED", "SKILLED"]).optional(),
  introVideoUrl: z.string().url().optional(),
});

usersRouter.patch("/me/worker-profile", requireAuth, async (req, res) => {
  const parsed = workerProfileSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const profile = await prisma.workerProfile.upsert({
    where: { userId: req.userId! },
    update: parsed.data,
    create: { userId: req.userId!, ...parsed.data },
  });
  return res.json(profile);
});

// A 30-second video intro in place of a written resume/bio — workers who can't or
// don't want to write get an equally strong way to make a first impression.
usersRouter.post("/me/worker-profile/intro-video", requireAuth, uploadVideo.single("video"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No video uploaded" });

  const introVideoUrl = `/uploads/${req.file.filename}`;
  const profile = await prisma.workerProfile.upsert({
    where: { userId: req.userId! },
    update: { introVideoUrl },
    create: { userId: req.userId!, introVideoUrl },
  });
  return res.status(201).json(profile);
});

const employerProfileSchema = z.object({
  businessName: z.string().optional(),
  employerType: z.enum(["SHOP", "FARM", "EVENT_HOST", "INDIVIDUAL", "OTHER"]).optional(),
});

usersRouter.patch("/me/employer-profile", requireAuth, async (req, res) => {
  const parsed = employerProfileSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const profile = await prisma.employerProfile.upsert({
    where: { userId: req.userId! },
    update: parsed.data,
    create: { userId: req.userId!, ...parsed.data },
  });
  return res.json(profile);
});

usersRouter.get("/:id", async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.params.id },
    include: { workerProfile: true, employerProfile: true },
  });
  if (!user) return res.status(404).json({ error: "User not found" });
  const { passwordHash: _passwordHash, ...safeUser } = user;
  return res.json(safeUser);
});

// Vouching is restricted to people who have actually worked together — not an open
// endorsement anyone can hand out — so it stays a meaningful trust signal.
async function hasWorkedTogether(voucherId: string, voucheeId: string): Promise<boolean> {
  const employedVouchee = await prisma.application.findFirst({
    where: { workerId: voucheeId, status: "ACCEPTED", job: { employerId: voucherId } },
  });
  if (employedVouchee) return true;

  const [voucherJobs, voucheeJobs] = await Promise.all([
    prisma.application.findMany({ where: { workerId: voucherId, status: "ACCEPTED" }, select: { jobId: true } }),
    prisma.application.findMany({ where: { workerId: voucheeId, status: "ACCEPTED" }, select: { jobId: true } }),
  ]);
  const voucheeJobIds = new Set(voucheeJobs.map((a) => a.jobId));
  return voucherJobs.some((a) => voucheeJobIds.has(a.jobId));
}

usersRouter.post("/:id/vouch", requireAuth, async (req, res) => {
  const voucheeId = req.params.id;
  const voucherId = req.userId!;
  if (voucheeId === voucherId) return res.status(400).json({ error: "You can't vouch for yourself" });

  const vouchee = await prisma.user.findUnique({ where: { id: voucheeId } });
  if (!vouchee) return res.status(404).json({ error: "User not found" });

  const eligible = await hasWorkedTogether(voucherId, voucheeId);
  if (!eligible) return res.status(403).json({ error: "You can only vouch for someone you've worked with" });

  try {
    const [vouch] = await prisma.$transaction([
      prisma.vouch.create({ data: { voucherId, voucheeId } }),
      prisma.user.update({ where: { id: voucheeId }, data: { vouchCount: { increment: 1 } } }),
    ]);
    return res.status(201).json(vouch);
  } catch (err: unknown) {
    if (typeof err === "object" && err !== null && "code" in err && err.code === "P2002") {
      return res.status(409).json({ error: "You've already vouched for this person" });
    }
    throw err;
  }
});
