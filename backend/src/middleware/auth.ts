import { NextFunction, Request, Response } from "express";
import { AUTH_COOKIE } from "../env";
import { prisma } from "../db";
import { verifyAuthToken } from "../lib/jwt";
import { forbidden, unauthorized } from "../lib/errors";

// Augment Express request with the authenticated user.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: { id: string; email: string };
    }
  }
}

// Requires a valid auth cookie AND a verified email. All protected endpoints use this.
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[AUTH_COOKIE];
    if (!token) throw unauthorized();

    const payload = verifyAuthToken(token);
    if (!payload) throw unauthorized("Invalid or expired session");

    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw unauthorized("Account no longer exists");
    if (!user.emailVerified) {
      throw forbidden("Email not verified. Please verify your email before continuing.");
    }

    req.user = { id: user.id, email: user.email };
    next();
  } catch (err) {
    next(err);
  }
}
