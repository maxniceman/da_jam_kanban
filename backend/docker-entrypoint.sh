#!/bin/sh
set -e

echo "[entrypoint] Applying database migrations..."
npx prisma migrate deploy

if [ "${SEED_ON_START}" = "true" ]; then
  echo "[entrypoint] Seeding database (idempotent)..."
  npx tsx prisma/seed.ts || echo "[entrypoint] Seed step finished (non-fatal)."
fi

echo "[entrypoint] Starting API server..."
exec node dist/index.js
