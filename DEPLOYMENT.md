> **Canonical for:** deployment. Last verified against code: 2026-12-17 (database readiness).

# BrightBoost Deployment Guide

## Production Stack

| Component                | Platform          | URL                                      |
| ------------------------ | ----------------- | ---------------------------------------- |
| Backend + Frontend       | Railway           | `fe-production-3552.up.railway.app`      |
| Backend API (standalone) | Railway           | `brightboost-production.up.railway.app`  |
| Database                 | Supabase Postgres | Connected via `DATABASE_URL` env var     |
| Schema management        | Prisma ORM        | `prisma/schema.prisma` (source of truth) |

## Architecture

- **Frontend**: React (Vite) build served on Railway (nginx via `Dockerfile.frontend`, or Express with `SERVE_FRONTEND=true`).
- **Backend**: Node.js (Express) hosted on Railway.
- **Database**: PostgreSQL hosted on Supabase.

## How Production Deploys

1. Code is pushed to the `main` branch on GitHub
2. Railway detects the push and starts a new deployment
3. Railway builds using `Dockerfile.backend` (at repo root)
4. On container start, `backend/scripts/predeploy.sh` runs:
   - `prisma migrate deploy` (applies any new migration files; hard-fails on error)
   - `prisma generate` (regenerates Prisma client)
   - Seed step is gated by `RUN_SEED=true` (default behavior is skip)
5. Express server starts at `dist/src/server.js`
6. With `SERVE_FRONTEND=true`, Express serves the Vite-built SPA for non-API routes

## Release checks

- **Process:** `GET /health` on the backend reports the process and shared engine only. It stays responsive during a database outage.
- **Database:** `GET /api/ready` checks the application pool with a read-only query. Expect HTTP 200 and `{"status":"ready"}`, or HTTP 503 within 1.5 seconds on a database failure. Concurrent calls share a probe; after a timeout it stays unavailable until the outstanding query settles and a fresh probe succeeds. The manual Production Smoke Test checks this through the frontend proxy.
- **Classroom:** after migrations and curriculum installation, run `node backend/scripts/verify-classroom.cjs` from the built backend image with the release database configured. This read-only check verifies login and progress columns and the published game activities in their expected modules. Treat a nonzero exit as a failed release check. Investigate migrations or missing content; do not reset the database or enable demo seeding as a repair.

**Railway cutover (#893):** the staging and production backends used `/health` at review time. Deploy the route first. In staging, verify both paths and the classroom check, then set the backend deployment health check to `/api/ready`. Verify the next deployment uses that path before repeating in production. Keep process-only monitoring on `/health`. Before rolling back to an image without the new route, restore the previous check path.

## Required Environment Variables (Railway)

| Variable                    | Required    | Description                                                                                  |
| --------------------------- | ----------- | -------------------------------------------------------------------------------------------- |
| `DATABASE_URL`              | Yes         | Supabase Postgres connection string (pooled)                                                 |
| `DIRECT_URL`                | Yes         | Supabase direct connection string (session pooler, port 5432); predeploy hard-fails if unset |
| `RUN_SEED`                  | No          | Optional deploy-time seed gate; only exact `true` runs seed (default: unset = skip)          |
| `SEED_ALLOW_PRODUCTION`     | No          | Second gate **inside** the seed; only exact `true` lets it write to a production target      |
| `SEED_RESET`                | No          | Separate wipe switch; exact `true` forces the pre-seed wipe, `false` forbids it (see below)  |
| `RUN_GAMIFICATION_BACKFILL` | No          | Existing sibling gate; same exact `"true"` convention as `RUN_SEED`                          |
| `SESSION_SECRET`            | Yes         | JWT signing secret — must NOT be the default                                                 |
| `NODE_ENV`                  | Yes         | `production`                                                                                 |
| `PORT`                      | Auto        | Railway sets this automatically                                                              |
| `SERVE_FRONTEND`            | Yes         | `true` to serve frontend from Express                                                        |
| `FRONTEND_URL`              | Recommended | Public URL for password reset email links                                                    |
| `FRONTEND_ORIGINS`          | Optional    | Comma-separated CORS origins (Railway domain is hardcoded)                                   |
| `SMTP_HOST`                 | Optional    | SMTP server for email delivery                                                               |
| `SMTP_PORT`                 | Optional    | SMTP port                                                                                    |
| `SMTP_USER`                 | Optional    | SMTP username                                                                                |
| `SMTP_PASS`                 | Optional    | SMTP password                                                                                |
| `MAIL_FROM`                 | Optional    | From address for emails                                                                      |

On SIGTERM or SIGINT the API stops accepting new requests and lets active requests finish before flushing analytics and disconnecting Prisma. The total budget is 8 seconds by default; set `SHUTDOWN_GRACE_MS` (100–120000 ms) below the host's termination grace period. Work still pending at the deadline is disconnected and the process exits nonzero. Student completion retries use the same attempt ID.

## First-time Railway + Supabase setup

Prerequisites: accounts on [Railway](https://railway.app) and [Supabase](https://supabase.com); GitHub repo connected.

### Database (Supabase)

1. Create a new project on Supabase.
2. Go to **Project Settings** → **Database**.
3. Copy **two** connection strings from **Project Settings → Database → Connection String**:
   - **Transaction Mode (port 6543)** → `DATABASE_URL` (runtime queries via pooler).
   - **Session Mode (port 5432)** → `DIRECT_URL` (Prisma migrations need a direct/session connection).
   - Ensure both strings end with `?sslmode=require`.
   - If the direct host `db.<ref>.supabase.co:5432` is blocked by your host, use the **pooler Session** string (`<ref>.pooler.supabase.com:5432`) as `DIRECT_URL` instead.

### Backend (Railway)

1. Create a Railway project; deploy from the GitHub repo.
2. Prefer the root `Dockerfile.backend` path used in production (see **How Production Deploys** above). If configuring a Node service manually:
   - **Root Directory**: `backend`
   - **Build Command**: `npm run build`
   - **Start Command**: `npm run start`
3. Set the required environment variables from the table above. Locally, `DIRECT_URL` may equal `DATABASE_URL` (both point at local Postgres).

### Frontend (Railway)

1. Create a second Railway service from the same GitHub repo, or serve the SPA from Express with `SERVE_FRONTEND=true`.
2. For a separate frontend service, build from `Dockerfile.frontend` (Vite build served by nginx).
3. Set build/service variables:
   - `VITE_API_BASE`: `/api` (default) — same-origin API calls. Nginx (`docs/nginx.conf`) proxies `/api/` → `${BACKEND_URL}/api/`.
   - `BACKEND_URL`: deployed Railway backend URL (no trailing slash).
   - `VITE_*` vars are inlined at build time — they must be present when the image builds.

### Donation campaign

The public Support page at `/donate` starts at $2,023 toward the $3,000 goal. Set `DONATION_CHECKOUT_URL` on the backend to the nonprofit’s verified public HTTPS checkout. The frontend build also accepts `VITE_DONATION_URL` as an outage fallback. Use the same destination for both. Until checkout is configured, the page offers the nonprofit’s donor inquiry address, `info@brightbotsint.org`.

To count new gifts, connect the payment platform’s successful payment and refund notifications to a private server-side workflow. Configure the backend and the workflow with the following values.

| Backend setting        | Value                                                                                                                                                                                          |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DONATION_CAMPAIGN_ID` | The provider’s identifier for this specific campaign or payment link. Filter incoming payments to this campaign before forwarding them.                                                        |
| `DONATION_SYNC_START`  | The ISO 8601 instant at which new gifts start counting, including a timezone. The $2,023 opening balance covers gifts before that instant. Keep the cutoff fixed when retrying or backfilling. |
| `DONATION_SYNC_TOKEN`  | A dedicated random secret of at least 32 characters, shared only with the sending workflow.                                                                                                    |

Have the workflow authenticate the provider notification and look up the settled payment when needed. POST the following fields to `/api/donations/receipts` as JSON with `Authorization: Bearer <DONATION_SYNC_TOKEN>`.

| Field                        | Source                                                                                                                                                               |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `campaignId`, `paymentId`    | The campaign and the original payment’s stable ID. Reuse the payment ID for every refund and retry.                                                                  |
| `paidAt`                     | The original successful payment timestamp, including its timezone.                                                                                                   |
| `live`, `status`, `currency` | Forward only live, successfully paid USD gifts as `true`, `"paid"`, `"USD"`. A refund notification still references that original paid gift.                         |
| `paidCents`, `refundedCents` | Original gift principal in integer cents, excluding platform tips, and the cumulative amount successfully refunded on that gift. A new gift has zero refunded cents. |

The backend acknowledges deliveries with HTTP 204. It checks the campaign and cutoff, deduplicates each payment and preserves the highest confirmed cumulative refund across out-of-order deliveries. A 409 indicates the original payment amount or timestamp conflicts with the stored receipt. Retry transient failures and reconcile missed deliveries with the same payment IDs. The public `GET /api/donations/progress` returns only the checkout URL and net additional cents. The open page refreshes once a minute and on return to the tab.

### Database initialization (production)

Prefer letting `predeploy.sh` run `prisma migrate deploy` on deploy. To bootstrap schema/seed once against Supabase from a laptop (use production credentials only when intentional):

```bash
npx prisma migrate deploy --schema prisma/schema.prisma
# Optional one-shot seed — prefer RUN_SEED=true on Railway instead (see below).
# The seed refuses non-local targets; SEED_ALLOW_PRODUCTION=true is the opt-in.
# It permits writing only: a remote target is never wiped (SEED_RESET below).
SEED_ALLOW_PRODUCTION=true SEED_RESET=false npx prisma db seed
```

`npm run db:init` is **not** the production runbook primary path — it always seeds, and the seed is a development fixture that rewrites demo user rows. Use migrate deploy + the gated seed as above. (The `#646` baseline has landed, so `migrate deploy` builds a fresh database cleanly; `#650` still tracks the production migration-history follow-up.)

## RUN_SEED Runbook (Production)

`predeploy.sh` treats seeding as opt-in (same shape as `RUN_GAMIFICATION_BACKFILL`):

- Only the exact string `RUN_SEED=true` runs the seed (`node "$SEED_FILE"`, typically `../prisma/seed.cjs`).
- Unset (the default) skips seeding.
- Values like `1`, `yes`, or `TRUE` do **not** enable the seed — exact `"true"` only (same rule as `RUN_GAMIFICATION_BACKFILL`).

Use `RUN_SEED` only when bootstrapping a fresh/empty production database — essentially never otherwise.

Since #700 the seed carries its own gate as well: it refuses to write when `NODE_ENV=production`, or when `DATABASE_URL` points at anything other than a loopback host, and exits 1 with `SEED REFUSED — … No writes performed.` before a Prisma client is even constructed. (An unset `DATABASE_URL` exits 2 — could not run, not refused.) A production bootstrap therefore needs **both** flags. `RUN_SEED` decides whether predeploy calls the seed; `SEED_ALLOW_PRODUCTION` decides whether the seed will touch a production database at all (it also covers a hand-run `npx prisma db seed` pointed at Supabase).

### `SEED_RESET` — the wipe is a separate decision

The seed can also **wipe** before reseeding: `matchTurn`, `match`, `unlockedAbility`, `ability`, `progress`, `avatar`, `activity`, `lesson`, `unit`, `userBadge`, `badge`, `module`, `user`. That is governed by `SEED_RESET`, not by the write gate — **`SEED_ALLOW_PRODUCTION=true` permits writing, never deleting.** Precedence:

| Condition                                                    | Wipe?                                                           |
| ------------------------------------------------------------ | --------------------------------------------------------------- |
| `SEED_RESET=true`                                            | **yes** — explicit request, wins everywhere                     |
| `SEED_RESET=false`                                           | no                                                              |
| `NODE_ENV=production`                                        | no (the Railway path)                                           |
| `DATABASE_URL` is not a loopback host                        | no                                                              |
| database name has no bounded `test`, `tests`, or `e2e` token | no — includes ordinary names reached through a localhost tunnel |
| otherwise (local test database, `SEED_RESET` unset)          | yes — disposable test-data default                              |

The database-name check uses whole tokens separated by `_` or `-`: `brightboost_test`
and `e2e_local` qualify; `brightboost`, `postgres`, and `contest` do not. Missing or
malformed names also skip cleanup. This changes only automatic deletion: the write
gate and explicit `SEED_RESET=true`/`false` decisions remain separate.

The seed announces the decision on its first lines, before it connects: `Cleanup: enabled — …` or `Cleanup: skipped — …`. Treat `SEED_RESET=true` against anything but a throwaway database as a destructive operation.

1. Set `RUN_SEED=true` **and** `SEED_ALLOW_PRODUCTION=true` on the Railway backend service.
2. Trigger a deploy.
3. Confirm logs include: `predeploy: RUN_SEED=true — running seed from …` followed by
   `Seed environment gate: SEED_ALLOW_PRODUCTION=true — production guard explicitly overridden by the operator`.
   A line reading `SEED REFUSED` means `SEED_ALLOW_PRODUCTION` is missing or not the exact string `true`.
4. Clear `RUN_SEED` **and** `SEED_ALLOW_PRODUCTION` immediately after the successful bootstrap.
5. Trigger (or observe) the next deploy and confirm logs include:  
   `predeploy: skipping seed (RUN_SEED not set — see DEPLOYMENT.md, issue #651)`

Warnings:

- The seed find-or-creates demo accounts **and refreshes their password hashes** on every run (`prisma/seed.cjs` — "Always refresh password hash on seed").
- Seed cleanup automatically wipes only a local designated test database with `SEED_RESET` unset, and wipes an otherwise permitted target with `SEED_RESET=true`. See the `SEED_RESET` table above.
- Do not set `RUN_SEED=true` against a populated production database unless you intend both.

Local dev and CI are unchanged: neither path calls `predeploy.sh`; contributors should continue running seed directly (`npm run seed`) when needed. If we add a future DB-backed CI job, it should call seed directly and must not route through `predeploy.sh`.

## Local Development

For zero-to-running setup, use [`SETUP.md`](SETUP.md). Tracked Docker Postgres defaults and env examples live there and in `.env.example`.

## Schema Management

- **Source of truth:** `prisma/schema.prisma` (repo root)
- **Secondary copy:** `backend/prisma/schema.prisma` (kept in sync for Dockerfile compatibility)
- **Migrations:** `prisma/migrations/` — applied via `prisma migrate deploy` on production startup
- **Seed:** `prisma/seed.cjs` — deploy seeding is gated by `RUN_SEED=true`; default is skip

## Troubleshooting

- **Prisma / connection limits**: Confirm `DATABASE_URL` and `DIRECT_URL`. For connection-limit errors, use the Supabase Transaction pooler (port 6543) for the app and Session pooler (port 5432) for migrations.
- **CORS**: With same-origin `/api` (nginx proxy) you should not hit CORS. If the frontend is on a different origin, configure `FRONTEND_ORIGINS` / CORS for that domain.

## Pipeline reference

See [`docs/ops/deployment-pipeline.md`](docs/ops/deployment-pipeline.md) for CI workflow inventory (separate from Railway deploy).

## Legacy Deployment References

The repo still contains files from earlier deployment phases (AWS Lambda, Azure Static Web Apps, Aurora PostgreSQL). These are **no longer the production path**:

- `.github/workflows/deploy-stem1.yml` — marked `[LEGACY]`; removal is a separate follow-up
- `.github/workflows/prod-smoke.yml` — Azure SWA smoke test (legacy)
- `docs/azure/` — may retain infrastructure-as-code (e.g. `.bicep`); point-in-time Azure markdown runbooks were removed
- `docker-compose.yml` — references Azure Functions `func start` (legacy)

These leftovers should not drive production decisions. Canonical deploy path is Railway + Supabase above.
