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
Port the API to Workers (D1+R2 bindings; SQL already portable), host static UI on Pages, daily Cron → `/internal/cron`. **Before go-live:** verify current free limits + commercial-use terms in docs/FREE_SERVICE_CATALOGUE.md, create the D1 DB/R2 bucket from `repo-root `wrangler.toml``, set the Workers **spending limit to $0 fail-closed**, disable any pay-as-you-go overages. Free allowances checked 2026-12-28: Workers 100k req/day, D1 5 GB, R2 10 GB-month.

## Option 3 — Vercel
Frontend-only preview builds are fine. **Production commercial use needs paid Pro (Hobby = non-commercial)** → X at $0. Do not deploy production here under this mandate.

## Environment
See `.env.example`. Core runs with zero keys. Optional: `EMAIL_PROVIDER=resend|brevo` + key (free tiers), `CRON_SECRET`.
**Never** set `SEED_DEMO=1` in production; never commit `.env`, `data/`, or real documents.

## Backups / restore (pilot-grade $0)
SQLite file = whole DB. Nightly: copy `data/marketplace.db` (+ uploads/) to owner-controlled storage (e.g. an encrypted drive) via your OS scheduler calling `POST /api/v1/internal/cron` daily and copying files. Restore = replace files + restart. Test a restore before onboarding real vendors. Private documents must never go into git.

## Rollback
Code: redeploy previous commit. Data/schema: forward-fix (never destructive-restore financial tables without reconciliation, per PRD).

## T-08 port checklist (Cloudflare Workers/D1/R2 — owner account required)
1. Create the account; verify commercial-use free-tier terms at signup (UNKNOWN until then — see FREE_SERVICE_CATALOGUE).
2. Provision D1 (SQLite dialect = current migrations run unchanged), R2 bucket for uploads, Workers Paid = OFF with a $0 spending limit (fail-closed).
3. Bindings/env: DB (D1), UPLOADS (R2), APP_ENCRYPTION_KEY, PAYSTACK_SECRET_KEY, FLUTTERWAVE_SECRET_KEY, SMS_API_*, WHATSAPP_*, KYC_API_*, RESEND/BREVO keys, CRON_SECRET. Add a custom domain (B-DOMAIN, paid registration) + SSL.
4. Port notes: db.js sync node:sqlite calls become async D1 calls behind the same q/qa/run helpers; providers.js fetch adapters port unchanged; cron trigger -> POST /internal/cron equivalent.
5. Set DEMO_MODE=0, seed production staff accounts (never SEED_DEMO in prod), run the full test suite against the Worker, then a small-value real payment + refund drill.

## Worker quickstart (T-08, code-complete)
1. `npm run build:web` (frontend goes into the ASSETS binding from web/dist).
2. `npm run gen:worker` after any server/*.js change; verify with `node worker/harness.mjs` (Fake D1/R2, no account needed).
3. In your Cloudflare account: `wrangler d1 create delgra-autos`, `wrangler r2 bucket create delgra-autos-files`, `wrangler r2 bucket create delgra-autos-backups`; paste the D1 id into wrangler.toml.
4. `wrangler d1 migrations apply delgra-autos --remote` (worker/migrations: schema + idempotent columns).
5. Secrets: `wrangler secret put PAYSTACK_SECRET_KEY` etc. (full list in .env.example); set DEMO_MODE=0 via wrangler.toml [vars] for strict production.
6. `wrangler deploy`. Cron trigger (every 6h) calls scheduled() → internal/cron with backup dump to R2.
7. Set the account Workers **spending limit to $0 fail-closed** before go-live (hard gate, T-08).

## SEO (prerendered pages)
Hash-only URLs are invisible to most crawlers, so `npm run build:web` ends with `scripts/prerender.mjs`, which generates crawlable HTML into `web/dist`: home, `/cars`, `/dealers`, and one `/vehicle/<id>` page per published car (unique title/meta/OG/canonical + Vehicle JSON-LD + readable body with price, facts, inspection outcome). It also writes `sitemap.xml` (25 URLs at seed scale) and `robots.txt`. The React app boots on those clean URLs and the router understands paths without `#`. Set `SITE_URL=https://your-domain` before building so canonical/OG/sitemap URLs use your real domain. The Node static handler and the Worker ASSETS fallback both resolve clean paths to the prerendered files.

## Next.js (primary runtime, since 2026-12-28)
The app now runs as a Next.js 16 (App Router) application at the repo root — no Docker needed:
- `npm install && npm run build && npm run start` (port from `PORT`, default 8787); dev: `npm run dev`.
- Server-rendered SEO pages (`app/page.js`, `app/cars`, `app/dealers`, `app/vehicle/[id]`) + `app/sitemap.js`/`app/robots.js`; all other routes boot the full client storefront (`components/Storefront.jsx`) via `components/AppBoot.jsx` (static SEO content first, app takes over on mount).
- API: `app/api/v1/[...path]/route.js` → `lib/api-adapter.js` → `lib/api-handler.js` (generated from `server/index.js` by `scripts/gen-next-api.py`; regenerate after editing `server/index.js`, then `node --check lib/api-handler.js`).
- The legacy Node+Vite stack (`server/`, `web/`) remains as the test/reference copy: `npm test` still exercises it, and the Cloudflare Worker port is still generated from it. Docker files were removed per owner request.
