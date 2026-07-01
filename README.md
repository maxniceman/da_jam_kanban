# Kanban Ticket Tracker

A small but complete **Kanban-style ticket tracker** built as a classic three-tier
single-page application:

| Tier | Technology |
|------|-----------|
| **Presentation** (SPA) | React + TypeScript + Vite + Tailwind CSS, served by nginx |
| **Application / API** | Node.js + TypeScript + Express, Prisma ORM, zod validation |
| **Persistence** | PostgreSQL 16 with SQL migrations and foreign keys |

Authentication uses Argon2id password hashing and email verification over configurable SMTP.
Tickets move across a fixed **Todo → In Progress → Done** workflow via drag-and-drop.

---

## Quick start

From a clean checkout, **one command** from the repository root:

```bash
docker compose up --build
```

No host-installed Node, database, or build tools are required — only Docker + Docker Compose.

Then open:

| URL | What |
|-----|------|
| http://localhost:8080 | The application (SPA) |
| http://localhost:8025 | **Mailpit** — view verification emails sent during local testing |

### Demo account (seeded automatically)

A verified demo user and sample teams/epics/tickets are seeded on first start:

```
Email:    demo@kanban.local
Password: password123
```

Log in with these to see a populated board immediately. (Disable seeding with
`SEED_ON_START=false`.)

---

## Trying the full flow yourself

1. Open http://localhost:8080 → **Sign up** with any email + an 8+ char password.
2. Open **Mailpit** at http://localhost:8025 → open the verification email → click the link
   (or the backend logs the link too, e.g. `docker compose logs api`).
3. You're redirected to the **login** screen. Log in.
4. Create a **Team**, then an **Epic** in that team, then **Tickets**.
5. On the **Board**, drag tickets between columns — reload the page to confirm the status
   persisted. Click a ticket to open its detail drawer and add **comments**.

---

## Architecture & layout

```
DA_Jam/
├── docker-compose.yml        # db + mailpit + api + web
├── .env.example              # all config (compose has working defaults)
├── backend/                  # Application / API tier
│   ├── prisma/
│   │   ├── schema.prisma     # data model
│   │   ├── migrations/       # SQL migrations (applied via `prisma migrate deploy`)
│   │   └── seed.ts           # idempotent demo seed
│   └── src/
│       ├── app.ts            # Express app, route wiring, auth gating
│       ├── index.ts          # server bootstrap
│       ├── middleware/       # auth (verified-only) + error handling
│       ├── lib/              # password (argon2id), jwt, email, validation, errors
│       └── modules/          # auth, teams, epics, tickets, comments (routes + logic)
└── frontend/                 # Presentation tier
    ├── nginx.conf            # serves SPA + proxies /api to the API container
    └── src/
        ├── api/              # typed fetch client + endpoint functions
        ├── auth/             # auth context + protected routing
        ├── components/       # layout, ticket form/drawer, comments, UI primitives
        └── pages/            # signup, login, verify, resend, board, tickets, epics, teams
```

The three tiers are clearly separated: the SPA talks only to the HTTP API, the API holds all
business logic and is the only thing that touches the database, and PostgreSQL stores all state.
nginx serves the compiled SPA and reverse-proxies `/api` to the backend (same-origin → no CORS).

---

## Configuration

Everything has a working default in `docker-compose.yml`; override via a root `.env`
(see `.env.example`). Key variables:

| Variable | Default | Purpose |
|----------|---------|---------|
| `WEB_PORT` | `8080` | Host port for the SPA |
| `APP_BASE_URL` | `http://localhost:8080` | Base URL used to build verification links |
| `JWT_SECRET` | `dev-insecure-change-me` | **Change in any real deployment** |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | `kanban` | Database credentials |
| `SMTP_HOST` | `mailpit` | SMTP server host |
| `SMTP_PORT` | `1025` | SMTP server port |
| `SMTP_SECURE` | `false` | Use TLS on connect |
| `SMTP_USER` / `SMTP_PASSWORD` | empty | SMTP auth (optional) |
| `SMTP_FROM` | `Kanban <no-reply@kanban.local>` | From header |
| `SEED_ON_START` | `true` | Seed demo data on first start |

### Using the DataArt relay instead of Mailpit

Set these (e.g. in `.env`) and restart:

```env
SMTP_HOST=relay1.dataart.com
SMTP_PORT=25
SMTP_SECURE=false
SMTP_FROM=Kanban <no-reply@yourdomain>
```

---

## API overview

All endpoints are under `/api`. Public: `POST /auth/signup`, `POST /auth/login`,
`POST /auth/logout`, `POST /auth/resend`, `GET /auth/verify`, `GET /health`, static assets.
Everything else requires an authenticated, **email-verified** session (httpOnly cookie).

| Resource | Endpoints |
|----------|-----------|
| Auth | `POST /auth/signup` · `POST /auth/login` · `POST /auth/logout` · `GET /auth/verify?token=` · `POST /auth/resend` · `GET /auth/me` |
| Teams | `GET/POST /teams` · `PATCH/DELETE /teams/:id` |
| Epics | `GET/POST /epics` · `PATCH/DELETE /epics/:id` |
| Tickets | `GET/POST /tickets` · `GET/PATCH/DELETE /tickets/:id` |
| Comments | `GET/POST /tickets/:id/comments` |

### Enforced business rules (server-side)

- Emails normalized (trim + lowercase) and unique case-insensitively; passwords ≥ 8 chars, Argon2id-hashed.
- Verification tokens: single-use, expire after 24h, and issuing a new one invalidates prior unused ones.
- Team names: trimmed, non-empty, unique case-insensitively.
- Teams cannot be deleted while they have epics or tickets (no cascade).
- Epics belong to one team (fixed at creation); cannot be deleted while referenced by tickets.
- Tickets must reference an epic from the **same team**; enforced on create and edit.
- Ticket status restricted to `TODO` / `IN_PROGRESS` / `DONE`.
- Comment bodies must be non-empty; listed chronologically.

---

## Local development (without Docker, optional)

Requires Node 20 and a reachable PostgreSQL.

```bash
# backend
cd backend
npm install
export DATABASE_URL=postgresql://kanban:kanban@localhost:5432/kanban
export JWT_SECRET=dev SMTP_HOST=localhost SMTP_PORT=1025
npx prisma migrate deploy && npm run seed
npm run dev            # API on http://localhost:4000

# frontend (separate terminal)
cd frontend
npm install
npm run dev            # SPA on http://localhost:5173 (proxies /api to :4000)
```

---

## Known limitations

- Comment editing/deletion is not implemented (create + list only, as scoped).
- No pagination — fine for the expected small data volumes.
- The default `JWT_SECRET` and SMTP settings target local development; set real values for any
  non-local deployment.
- Out of scope by design: sprints/scrum, SSO/external identity providers, team ownership/membership,
  and moving epics between teams.
