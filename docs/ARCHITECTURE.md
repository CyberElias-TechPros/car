# Architecture (MVP-1) + Architecture Decisions

## Running shape (what actually runs today)
```
Browser (React+Vite PWA, mobile-first)
  └─ same-origin ─▶ Node ≥22 stdlib API (server/index.js, zero runtime deps)
                      ├─ SQLite (server/db.js + migrations/001_init.sql)  [D1-portable SQL]
                      ├─ Local file storage data/uploads-public|private   [R2 in Phase-2 port]
                      ├─ EmailProvider: console → Resend → Brevo          (server/providers.js)
                      └─ Cron: POST /internal/cron (stale auto-hide + reminders)
```
All business gates are server-side (`server/domain.js`): vehicle/deal/payment state machines, publication gate (approved vendor + authority doc + passing reviewed inspection), fresh-availability gate before viewing/offer/payment progression, kobo-exact commercial lock, integer-kobo money, partner allocation on profit pool only.

## Surfaces (one SPA, role-aware hash routes)
Public catalogue/detail · Buyer · Vendor · Inspector · Admin (overview, vehicles, vendors, deals, finance, cases, verifications, audit). Roles: buyer, vendor_individual, dealer_owner, inspector, listing_manager, operations, finance, support, auditor, super_admin.

## ADRs
- **ADR-1 Node stdlib API, no framework deps.** $0, no supply-chain surprises, runs on any existing hardware and in Docker. Trade-off: more hand-written routing.
- **ADR-2 SQLite now, D1 later.** Same SQL dialect; `server/db.js` is the only store touchpoint besides raw SQL in routes (documented port task T-08). Neon/Supabase would need a Postgres port — rejected for MVP (Supabase connector is also off in this session).
- **ADR-3 No MUI/Framer Motion.** PRD suggested them; a hand-rolled design system keeps the bundle at ~60 KB gzip (low-bandwidth Android priority) and avoids a second UI dependency. Deviation recorded here, reversible.
- **ADR-4 Email OTP (L1) + manual L2.** No $0 SMS/KYC exists (see ledger). UI labels manual review honestly.
- **ADR-5 Payments = orchestration only.** No wallet/escrow/gateway. Payment intents + finance-confirmed bank references + reconciliation states only, until B-PAY clears.
- **ADR-6 PWA, no native apps.** Avoids Apple/Google store fees; installable manifest included.
- **ADR-7 Client image compression.** Canvas → ≤1280px JPEG before upload caps bandwidth/storage (free-tier protection).
- **ADR-8 Seed data quarantined.** `SEED_DEMO=1` only, `is_seed=1` rows, demo password documented; production must run with it unset.

## Domain boundaries (PRD §9/Blueprint §2) — enforced by route role checks
Identity · Vendors · Inventory · Inspection (submit ≠ approve) · Publication · Buyer/CRM · Deals · Payments-orchestration · Finance ledger · Support cases · Audit (append-only; no update/delete endpoints).

## Phase-2 Cloudflare target (Tier 4, not built)
Pages (static) + Workers API + D1 + R2 + Cron. Config sketch: `deploy/cloudflare-wrangler.example.toml`. Set Workers spending limit to $0/fail-closed; verify commercial-use terms at signup (UNKNOWN today).
