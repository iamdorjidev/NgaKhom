import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { broadcastToJob } from "../lib/ws.js";

export const messagesRouter = Router();

// Group chat shared by everyone hired to a job (employer + all accepted workers).
messagesRouter.get("/jobs/:jobId/messages", requireAuth, async (req, res) => {
  const messages = await prisma.message.findMany({
    where: { jobId: req.params.jobId },
    include: { sender: { select: { id: true, name: true, avatarUrl: true } } },
    orderBy: { createdAt: "asc" },
  });
  return res.json(messages);
});

const sendMessageSchema = z.object({ content: z.string().min(1) });

messagesRouter.post("/jobs/:jobId/messages", requireAuth, async (req, res) => {
  const parsed = sendMessageSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const message = await prisma.message.create({
    data: { jobId: req.params.jobId, senderId: req.userId!, content: parsed.data.content },
    include: { sender: { select: { id: true, name: true, avatarUrl: true } } },
  });
  broadcastToJob(req.params.jobId, message);
  return res.status(201).json(message);
});
