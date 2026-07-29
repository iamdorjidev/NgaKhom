import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { upload } from "../lib/upload.js";

export const verificationRouter = Router();

verificationRouter.get("/me/identity-verification", requireAuth, async (req, res) => {
  const record = await prisma.identityVerification.findUnique({ where: { userId: req.userId } });
  if (!record) return res.status(404).json({ error: "No verification submitted yet" });
  return res.json(record);
});

// Uploading again always resets to PENDING — re-review is required, an old approval
// doesn't carry over to a new document.
verificationRouter.post("/me/identity-verification", requireAuth, upload.single("document"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No document uploaded" });
  const documentType = typeof req.body.documentType === "string" ? req.body.documentType : "ID document";

  const record = await prisma.identityVerification.upsert({
    where: { userId: req.userId! },
    update: { documentUrl: `/uploads/${req.file.filename}`, documentType, status: "PENDING", reviewNote: null, reviewedAt: null },
    create: { userId: req.userId!, documentUrl: `/uploads/${req.file.filename}`, documentType },
  });
  return res.status(201).json(record);
});
