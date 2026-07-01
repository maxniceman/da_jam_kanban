import nodemailer from "nodemailer";
import { env } from "../env";

// SMTP transport built entirely from environment configuration so the same image
// can target the bundled Mailpit container or relay1.dataart.com without code changes.
const transporter = nodemailer.createTransport({
  host: env.smtp.host,
  port: env.smtp.port,
  secure: env.smtp.secure,
  auth:
    env.smtp.user || env.smtp.password
      ? { user: env.smtp.user, pass: env.smtp.password }
      : undefined,
});

export async function sendVerificationEmail(to: string, token: string): Promise<void> {
  const link = `${env.appBaseUrl}/verify?token=${encodeURIComponent(token)}`;

  // Always log the link so QA can verify the flow even if SMTP delivery is unavailable.
  console.log(`[email] Verification link for ${to}: ${link}`);

  const html = `
    <div style="font-family: system-ui, sans-serif; line-height: 1.6;">
      <h2>Confirm your email</h2>
      <p>Thanks for signing up for the Kanban tracker. Please confirm your email address to activate your account.</p>
      <p><a href="${link}" style="background:#1f2937;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;display:inline-block;">Verify email</a></p>
      <p>Or paste this link into your browser:</p>
      <p><a href="${link}">${link}</a></p>
      <p style="color:#6b7280;font-size:13px;">This link expires in 24 hours and can be used only once.</p>
    </div>`;

  try {
    await transporter.sendMail({
      from: env.smtp.from,
      to,
      subject: "Verify your email address",
      text: `Confirm your email by visiting: ${link} (expires in 24 hours, single use).`,
      html,
    });
  } catch (err) {
    // Do not fail the request if SMTP is misconfigured; the link is logged above.
    console.error("[email] Failed to send verification email:", err);
  }
}
