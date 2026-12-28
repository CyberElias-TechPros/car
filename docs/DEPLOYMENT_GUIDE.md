# Deployment Guide ($0-first)

## Option 1 — Self-host on existing hardware (works TODAY, marginal $0)
Prereq: a computer you already own, Node ≥22 (or Docker), power + internet.
```bash
git clone <this repo> && cd car
npm --prefix web install && npm run build:web
SEED_DEMO=1 npm run seed            # demo only — skip in production
NODE_ENV=production PORT=8787 CRON_SECRET=<long-random> npm start
# → http://localhost:8787  (API + built UI, same origin)
```
Docker: `docker compose up --build` (data in the `marketplace-data` volume).
Expose publicly: put it behind your existing domain/tunnel/reverse-proxy. HTTPS termination is the proxy's job. A Cloudflare Tunnel needs a zone (domain) — UNKNOWN free terms, verify; quick tunnels are demo-grade only.

## Option 2 — Cloudflare free tier (Phase-2 port, Tier 4)
Port the API to Workers (D1+R2 bindings; SQL already portable), host static UI on Pages, daily Cron → `/internal/cron`. **Before go-live:** verify current free limits + commercial-use terms in docs/FREE_SERVICE_CATALOGUE.md, create the D1 DB/R2 bucket from `deploy/cloudflare-wrangler.example.toml`, set the Workers **spending limit to $0 fail-closed**, disable any pay-as-you-go overages. Free allowances checked 2026-12-28: Workers 100k req/day, D1 5 GB, R2 10 GB-month.

## Option 3 — Vercel
Frontend-only preview builds are fine. **Production commercial use needs paid Pro (Hobby = non-commercial)** → X at $0. Do not deploy production here under this mandate.

## Environment
See `.env.example`. Core runs with zero keys. Optional: `EMAIL_PROVIDER=resend|brevo` + key (free tiers), `CRON_SECRET`.
**Never** set `SEED_DEMO=1` in production; never commit `.env`, `data/`, or real documents.

## Backups / restore (pilot-grade $0)
SQLite file = whole DB. Nightly: copy `data/marketplace.db` (+ uploads/) to owner-controlled storage (e.g. an encrypted drive) via your OS scheduler calling `POST /api/v1/internal/cron` daily and copying files. Restore = replace files + restart. Test a restore before onboarding real vendors. Private documents must never go into git.

## Rollback
Code: redeploy previous commit. Data/schema: forward-fix (never destructive-restore financial tables without reconciliation, per PRD).
