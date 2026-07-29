import type { NextFunction, Request, Response } from "express";
import { prisma } from "../lib/prisma.js";

// JWTs only carry the user id, so admin status is checked against current DB state
// on every request rather than trusted from the token (a demoted admin loses access immediately).
export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const user = await prisma.user.findUnique({ where: { id: req.userId }, select: { roles: true } });
  if (!user?.roles.includes("ADMIN")) {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
}
