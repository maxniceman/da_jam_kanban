import { PrismaClient } from "@prisma/client";
import argon2 from "argon2";

// Idempotent seed: a verified demo account + sample teams/epics/tickets/comments
// so QA can log in and see a populated board immediately.
const prisma = new PrismaClient();

const DEMO_EMAIL = "demo@kanban.local";
const DEMO_PASSWORD = "password123";

async function main() {
  const existing = await prisma.user.findUnique({ where: { email: DEMO_EMAIL } });
  if (existing) {
    console.log("[seed] Demo data already present, skipping.");
    return;
  }

  const passwordHash = await argon2.hash(DEMO_PASSWORD, { type: argon2.argon2id });
  const user = await prisma.user.create({
    data: { email: DEMO_EMAIL, passwordHash, emailVerified: true },
  });

  const platform = await prisma.team.create({
    data: { name: "Platform", nameNormalized: "platform" },
  });
  const mobile = await prisma.team.create({
    data: { name: "Mobile", nameNormalized: "mobile" },
  });

  const authEpic = await prisma.epic.create({
    data: { teamId: platform.id, title: "Authentication", description: "Sign up, login, email verification." },
  });
  const onboardingEpic = await prisma.epic.create({
    data: { teamId: mobile.id, title: "Onboarding", description: "First-run mobile experience." },
  });

  const t1 = await prisma.ticket.create({
    data: {
      teamId: platform.id,
      epicId: authEpic.id,
      title: "Implement password reset",
      description: "Allow users to reset a forgotten password via email.",
      status: "TODO",
      createdByUserId: user.id,
    },
  });
  await prisma.ticket.create({
    data: {
      teamId: platform.id,
      epicId: authEpic.id,
      title: "Add rate limiting to login",
      status: "IN_PROGRESS",
      createdByUserId: user.id,
    },
  });
  await prisma.ticket.create({
    data: {
      teamId: mobile.id,
      epicId: onboardingEpic.id,
      title: "Design welcome carousel",
      status: "DONE",
      createdByUserId: user.id,
    },
  });
  await prisma.ticket.create({
    data: {
      teamId: mobile.id,
      title: "Investigate cold-start crash",
      description: "App crashes intermittently on first launch (Android 14).",
      status: "TODO",
      createdByUserId: user.id,
    },
  });

  await prisma.comment.create({
    data: { ticketId: t1.id, authorUserId: user.id, body: "Let's reuse the verification-token table pattern for reset tokens." },
  });

  console.log(`[seed] Created demo user ${DEMO_EMAIL} / ${DEMO_PASSWORD} with sample data.`);
}

main()
  .catch((e) => {
    console.error("[seed] Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
