# Feature Completeness Matrix (Tier 1 core → Tier 5 blocked)

| Capability (PRD ref) | Tier | Status in this build |
|---|---|---|
| Public catalogue: only published+fresher listings, search/filter/sort, no private fields (§5.7) | 1 | ✅ Built + tested |
| Inspection summary, seller-of-record, freshness on listing (§5.5–5.7) | 1 | ✅ Built |
| Auth: register/login, scrypt, sessions, staff TOTP MFA (§5.1) | 1 | ✅ Built (TOTP for staff roles) |
| Buyer L1 email OTP (§5.2) | 1 | ✅ Built (console-mode code in dev; Resend/Brevo adapters) |
| Buyer L2 KYC API (§5.2) | 5 | 🚫 Manual document review built instead; API blocked (B-KYC) |
| SMS OTP / WhatsApp (§5.15) | 5 | 🚫 Adapter stub only; in-app messages built. No fake sends. |
| Vendor/dealer onboarding + agreement + bank last-4 (§5.3) | 1 | ✅ Built (staff approval in admin) |
| Vehicle submission wizard + disclosures + min-payout confidentiality (§5.4) | 1 | ✅ Built (single form MVP; draft→submit) |
| Media upload public photos / private docs, client compression (§5.4) | 1 | ✅ Built (photos; video = external URL field only in schema/UI note) |
| Inspection assignment/checklist/outcome, submit≠approve (§5.5) | 1 | ✅ Built + pipeline test |
| Publication gate + weekly/expiry auto-hide (§5.6) | 1 | ✅ Built (`internal/cron` + on-read freshness) |
| Enquiry→Deal with code, assignment, staff inbox (§5.8) | 1 | ✅ Built |
| Internal messaging, masked contacts (§5.8) | 1 | ✅ Built (in-app; WhatsApp manual outside system) |
| Viewings + attendance (§5.9) | 1 | ✅ Built (soft scheduling; paid reservation BLOCKED pending legal) |
| Offers versioned + commercial lock kobo-exact (§5.10) | 1/2 | ✅ Built |
| Payment intents + provider-confirm + reconcile (§5.11) | 2 | ⚠️ Orchestration only; gateway/escrow BLOCKED (B-PAY) |
| Settlements dual-approval, refunds via cases (§5.11–5.12) | 5→2 | ⚠️ State model + cases built; real money movement blocked |
| Handover checklist + completion gate (§5.13) | 2 | ✅ Built (needs confirmed payment + both sign-offs) |
| Finance ledger, contribution, 20% allocation maker-checker (§5.14) | 2 | ✅ Built (pool/split are configurable placeholders) |
| Notifications queue + stale reminders (§5.15) | 2 | ✅ In-app queue built; email/SMS/WhatsApp delivery partial/blocked above |
| KPIs, audit log, CSV export (§5.16) | 2 | ✅ Built |
| Zones Port Harcourt pilot (§4) | 1 | ✅ Seeded tiers; admin CRUD via API |
| PWA installable, offline shell | 3 | ⚠️ Manifest included; full offline caching not yet (T-11) |
| Browser-local AI (image dedupe, VIN advisory) | 3 | ✅ VIN check-digit advisory built; dedupe = SHA-256 stored (UI later) |
| Cloudflare Workers/D1/R2 production port | 4 | 📐 Config + port plan only (T-08) — current runtime is Node/SQLite |
| Native mobile apps, subscriptions, auctions, lending | 6 | Future (explicitly out of MVP-1 per PRD §12) |

Acceptance gates (master prompt §22): G1–G5 ✅ for MVP-1 scope · G6 ⚠️ (Resend/Brevo adapters built, keys not supplied — console mode tested) · G7 ✅ (no paid deps) · G8 ✅ (quota ledger) · G9 ⚠️ (deployable via Docker/self-host; no public deploy performed — needs owner account/hardware) · G10 ⚠️ (sandbox preview verified; production verification pending owner deploy) · G11: tests act as independent check (12/12).
