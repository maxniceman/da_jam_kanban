import { createApp } from "./app";
import { env } from "./env";
import { prisma } from "./db";

const app = createApp();

const server = app.listen(env.port, () => {
  console.log(`[api] Listening on port ${env.port} (env: ${env.nodeEnv})`);
});

// Graceful shutdown.
async function shutdown(signal: string) {
  console.log(`[api] Received ${signal}, shutting down...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
