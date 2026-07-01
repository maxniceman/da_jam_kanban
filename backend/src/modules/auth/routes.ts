import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../../lib/asyncHandler";
import { parse } from "../../lib/validate";
import { AUTH_COOKIE, env } from "../../env";
import { signAuthToken } from "../../lib/jwt";
import { requireAuth } from "../../middleware/auth";
import * as authService from "./service";

const router = Router();

const credentialsSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

const emailSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
});

function setAuthCookie(res: import("express").Response, token: string) {
  res.cookie(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.nodeEnv === "production" && env.appBaseUrl.startsWith("https"),
    maxAge: env.authTokenTtlMs,
    path: "/",
  });
}

// --- Public routes ---

router.post(
  "/signup",
  asyncHandler(async (req, res) => {
    const { email, password } = parse(credentialsSchema, req.body);
    const user = await authService.signup(email, password);
    res.status(201).json({
      user,
      message: "Account created. Check your email to verify your account before logging in.",
    });
  })
);

router.post(
  "/resend",
  asyncHandler(async (req, res) => {
    const { email } = parse(emailSchema, req.body);
    await authService.resendVerification(email);
    res.json({
      message: "If an unverified account exists for that email, a new verification message has been sent.",
    });
  })
);

router.get(
  "/verify",
  asyncHandler(async (req, res) => {
    const schema = z.object({ token: z.string().min(1, "Token is required") });
    const { token } = parse(schema, req.query);
    await authService.verifyEmail(token);
    res.json({ message: "Email verified successfully. You can now log in." });
  })
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { email, password } = parse(credentialsSchema, req.body);
    const user = await authService.login(email, password);
    const token = signAuthToken({ sub: user.id, email: user.email });
    setAuthCookie(res, token);
    res.json({ user });
  })
);

router.post("/logout", (_req, res) => {
  res.clearCookie(AUTH_COOKIE, { path: "/" });
  res.json({ message: "Logged out." });
});

// --- Protected ---

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user });
  })
);

export default router;
