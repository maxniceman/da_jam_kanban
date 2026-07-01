// Centralized, validated environment configuration.
function required(name: string): string {
  const v = process.env[name];
  if (!v || v.trim() === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return v;
}

function optional(name: string, fallback: string): string {
  const v = process.env[name];
  return v === undefined || v === "" ? fallback : v;
}

export const env = {
  nodeEnv: optional("NODE_ENV", "development"),
  port: parseInt(optional("PORT", "4000"), 10),
  databaseUrl: required("DATABASE_URL"),
  jwtSecret: required("JWT_SECRET"),
  // Public base URL of the SPA, used to build verification links.
  appBaseUrl: optional("APP_BASE_URL", "http://localhost:8080"),
  smtp: {
    host: optional("SMTP_HOST", "mailpit"),
    port: parseInt(optional("SMTP_PORT", "1025"), 10),
    secure: optional("SMTP_SECURE", "false") === "true",
    user: optional("SMTP_USER", ""),
    password: optional("SMTP_PASSWORD", ""),
    from: optional("SMTP_FROM", "Kanban <no-reply@kanban.local>"),
  },
  // 24h verification token lifetime (in milliseconds).
  verificationTtlMs: 24 * 60 * 60 * 1000,
  // Auth cookie lifetime (7 days).
  authTokenTtlMs: 7 * 24 * 60 * 60 * 1000,
};

export const AUTH_COOKIE = "kanban_token";
