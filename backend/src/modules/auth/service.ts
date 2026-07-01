import crypto from "crypto";
import { prisma } from "../../db";
import { env } from "../../env";
import { hashPassword, verifyPassword } from "../../lib/password";
import { sendVerificationEmail } from "../../lib/email";
import { conflict, forbidden, unauthorized, AppError } from "../../lib/errors";
import { normalizeEmail } from "../../lib/validate";

function hashToken(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

// Generate a fresh single-use token, invalidating any earlier unused tokens for the user.
async function issueVerificationToken(userId: string): Promise<string> {
  const raw = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(raw);
  const expiresAt = new Date(Date.now() + env.verificationTtlMs);

  await prisma.$transaction([
    // Invalidate prior unused tokens so only the newest one is valid.
    prisma.emailVerificationToken.updateMany({
      where: { userId, usedAt: null },
      data: { usedAt: new Date() },
    }),
    prisma.emailVerificationToken.create({
      data: { userId, tokenHash, expiresAt },
    }),
  ]);

  return raw;
}

export async function signup(emailInput: string, password: string) {
  const email = normalizeEmail(emailInput);

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw conflict("An account with this email already exists.");
  }

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: { email, passwordHash },
  });

  const token = await issueVerificationToken(user.id);
  await sendVerificationEmail(email, token);

  return { id: user.id, email: user.email };
}

export async function resendVerification(emailInput: string) {
  const email = normalizeEmail(emailInput);
  const user = await prisma.user.findUnique({ where: { email } });

  // Only send if the account exists and is still unverified.
  if (user && !user.emailVerified) {
    const token = await issueVerificationToken(user.id);
    await sendVerificationEmail(email, token);
  }
  // Generic response regardless, to avoid leaking which emails are registered.
}

export async function verifyEmail(rawToken: string) {
  const tokenHash = hashToken(rawToken);
  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash },
  });

  if (!record || record.usedAt) {
    throw new AppError(400, "INVALID_TOKEN", "This verification link is invalid or has already been used.");
  }
  if (record.expiresAt.getTime() < Date.now()) {
    throw new AppError(400, "EXPIRED_TOKEN", "This verification link has expired. Please request a new one.");
  }

  // Single-use: mark the token used and the user verified atomically.
  await prisma.$transaction([
    prisma.emailVerificationToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: record.userId },
      data: { emailVerified: true },
    }),
  ]);
}

export async function login(emailInput: string, password: string) {
  const email = normalizeEmail(emailInput);
  const user = await prisma.user.findUnique({ where: { email } });

  // Same generic message for unknown email vs wrong password.
  if (!user) throw unauthorized("Invalid email or password.");

  const ok = await verifyPassword(user.passwordHash, password);
  if (!ok) throw unauthorized("Invalid email or password.");

  if (!user.emailVerified) {
    throw forbidden("Please verify your email before logging in.");
  }

  return { id: user.id, email: user.email };
}
