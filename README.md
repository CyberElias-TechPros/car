# Managed Vehicle Marketplace — Port Harcourt Pilot ($0 build)

Inspection-first managed vehicle marketplace & digital dealership (Nigeria). Public vehicles appear **only after** physical inspection + independent review approval, with seller-of-record (company-owned vs third-party) and availability freshness shown on every listing.

> The owner's original Business Plan / PRD / Blueprint / Financial Model dump is preserved verbatim at [`docs/original/README-as-provided.md`](docs/original/README-as-provided.md). Start with [`docs/MASTER_CONTEXT.md`](docs/MASTER_CONTEXT.md).

## Run it ($0, ~1 minute) — Next.js (primary runtime)
```bash
npm install
npm run build
SEED_DEMO=1 npm run seed     # demo accounts/vehicles — NEVER in production
npm start                    # Next.js on http://localhost:8787
npm test                     # API + domain tests + Worker harness
```
Dev mode: `npm run dev` (Next on 8787). The legacy Node/Vite stack stays in `server/` + `web/` as the test/reference copy (`npm run legacy:api`, `npm run legacy:web`). Single source of truth for status + remaining work: [`docs/TODO.md`](docs/TODO.md).
Demo logins (seed only): `admin@demo.local`, `ops@`, `listing@`, `finance@`, `inspector@`, `vendor@`, `buyer@demo.local` — password `Demo1234!`

## $0 guarantee — and its honest limits
- **Development: $0.** Node ≥22 stdlib API (zero runtime dependencies) + SQLite + React/Vite. No paid tools or APIs.
- **Pilot deployment: $0 conditional.** Self-host on existing hardware today; Cloudflare free tier (Workers/D1/R2) is the documented Phase-2 port. Vercel Hobby is **not** used for production (non-commercial terms).
- **Not $0 (never hidden):** company incorporation/legal, inspectors/fuel/depot, SMS, licensed KYC, payment fees — and a custom domain. See [`docs/COST_AND_QUOTA_LEDGER.md`](docs/COST_AND_QUOTA_LEDGER.md) + [`docs/FREE_SERVICE_CATALOGUE.md`](docs/FREE_SERVICE_CATALOGUE.md) for every verified limit, class (A–F/X), and quota-exhaustion behaviour.
- **Payments:** orchestration only. The app never holds buyer money, runs no wallet/escrow, and needs written bank/provider + legal confirmation before third-party funds move (B-PAY). Likewise L2 identity is a labelled manual review — no fake "API-verified" claims (B-KYC).

## What's inside
Public catalogue (freshness-filtered) · buyer L1 email OTP + saved/enquiries/offers · vendor portal (confidential min-payout, private docs) · inspector checklist (submit ≠ approve) · admin console (publication gate, deal inbox, viewings, finance ledger, 20% profit-pool allocation with maker-checker, cases, audit) · stale-listing auto-hide cron · PWA manifest · Docker self-host.

Docs: [Architecture](docs/ARCHITECTURE.md) · [Deployment](docs/DEPLOYMENT_GUIDE.md) · [Completeness matrix](docs/FEATURE_COMPLETENESS_MATRIX.md) · [Security review](docs/SECURITY_REVIEW.md) · [Roadmap & gaps](docs/ROADMAP_AND_TASKS.md) · [Licenses](docs/OPEN_SOURCE_LICENSE_REGISTER.md)
