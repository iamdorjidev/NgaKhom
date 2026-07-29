import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

export const ratingsRouter = Router();

const createRatingSchema = z.object({
  toUserId: z.string(),
  stars: z.number().int().min(1).max(5),
  voiceNoteUrl: z.string().url().optional(),
});

// Two-way rating via stars/icons, with an optional voice note instead of written text.
ratingsRouter.post("/jobs/:jobId/ratings", requireAuth, async (req, res) => {
  const parsed = createRatingSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const rating = await prisma.rating.create({
    data: { jobId: req.params.jobId, fromUserId: req.userId!, ...parsed.data },
  });

  const workerProfile = await prisma.workerProfile.findUnique({ where: { userId: parsed.data.toUserId } });
  if (workerProfile) {
    const agg = await prisma.rating.aggregate({
      where: { toUserId: parsed.data.toUserId },
      _avg: { stars: true },
      _count: true,
    });
    await prisma.workerProfile.update({
      where: { userId: parsed.data.toUserId },
      data: { reliabilityStars: agg._avg.stars ?? 0 },
    });
  }

  return res.status(201).json(rating);
});

ratingsRouter.get("/users/:userId/ratings", async (req, res) => {
  const ratings = await prisma.rating.findMany({
    where: { toUserId: req.params.userId },
    orderBy: { createdAt: "desc" },
  });
  return res.json(ratings);
});
