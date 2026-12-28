# Feature Completeness Matrix (Tier 1 core → Tier 5 blocked)

| Capability (PRD ref) | Tier | Status in this build |
|---|---|---|
| Public catalogue: only published+fresher listings, search/filter/sort, no private fields (§5.7) | 1 | ✅ Built + tested |
| Inspection summary, seller-of-record, freshness on listing (§5.5–5.7) | 1 | ✅ Built |
| Auth: register/login, scrypt, sessions, staff TOTP MFA (§5.1) | 1 | ✅ Built (TOTP for staff roles) |
| Buyer L1 email OTP (§5.2) | 1 | ✅ Built (console-mode code in dev; Resend/Brevo adapters) |
| Buyer L2 KYC API (§5.2) | 5→2 | ✅ NIN adapter built (`buyer/kyc/nin`, hash+last4 storage, API when KYC keys set) + manual review queue fallback |
| SMS OTP / WhatsApp (§5.15) | 5→2 | ✅ Phone OTP routes + generic SMS adapter + WhatsApp Cloud adapter built; console fallback without keys (B-SMS = keys only) |
| Vendor/dealer onboarding + agreement + bank last-4 (§5.3) | 1 | ✅ Built (staff approval in admin) |
| Vehicle submission wizard + disclosures + min-payout confidentiality (§5.4) | 1 | ✅ Built (single form MVP; draft→submit) |
| Media upload public photos / private docs, client compression (§5.4) | 1 | ✅ Built (photos; video = external URL field only in schema/UI note) |
| Inspection assignment/checklist/outcome, submit≠approve (§5.5) | 1 | ✅ Built + pipeline test |
| Publication gate + weekly/expiry auto-hide (§5.6) | 1 | ✅ Built (`internal/cron` + on-read freshness) |
| Enquiry→Deal with code, assignment, staff inbox (§5.8) | 1 | ✅ Built |
| Internal messaging, masked contacts (§5.8) | 1 | ✅ Built (in-app; WhatsApp manual outside system) |
| Viewings + attendance (§5.9) | 1 | ✅ Built (soft scheduling; paid reservation BLOCKED pending legal) |
| Offers versioned + commercial lock kobo-exact (§5.10) | 1/2 | ✅ Built |
| Payment intents + provider-confirm + reconcile (§5.11) | 2 | ✅ Paystack + Flutterwave adapters + signed webhooks + gateway-link route built (keys = B-PAY config); manual bank confirmation retained |
| Settlements dual-approval, refunds via cases (§5.11–5.12) | 2 | ✅ Built incl. webhook-confirmed payments feeding settlement; external money movement stays with bank/provider by design |
| Handover checklist + completion gate (§5.13) | 2 | ✅ Built (needs confirmed payment + both sign-offs) |
| Finance ledger, contribution, 20% allocation maker-checker (§5.14) | 2 | ✅ Built (pool/split are configurable placeholders) |
| Notifications queue + stale reminders (§5.15) | 2 | ✅ In-app queue built; email/SMS/WhatsApp delivery partial/blocked above |
| KPIs, audit log, CSV export (§5.16) | 2 | ✅ Built |
| Zones Port Harcourt pilot (§4) | 1 | ✅ Seeded tiers; admin CRUD via API |
| PWA installable, offline shell | 3 | ✅ Service worker precaches shell + hero + fonts; network-first with offline fallback |
| Browser-local AI (image dedupe, VIN advisory) | 3 | ✅ VIN check-digit advisory built; dedupe = SHA-256 stored (UI later) |
| Cloudflare Workers/D1/R2 production port | 4 | ✅ worker/index.js generated from server/index.js (D1 async data layer + R2 uploads/backups + ASSETS frontend + cron trigger), verified locally by worker/harness.mjs; Node/SQLite runtime unchanged. Owner still provisions the account (T-08) |
| Dealer subscription plans + featured listings (§12 R4) | 2 | ✅ Plans, purchases (manual/gateway confirm), publish-limit enforcement, featured sort/badges built |
| Reviews, finance applications, delivery tracking | 2 | ✅ Built (moderated reviews; finance application intake; delivery status events) |
| Legal pages (Terms/Privacy/Refunds) + cookie consent | 2 | ✅ Built (NDPA-oriented copy; counsel review still advised pre-launch) |
| Auctions, native mobile apps, direct lending | 6 | Future (explicitly out of scope until pilot economics proven) |

Acceptance gates (master prompt §22): G1–G5 ✅ for MVP-1 scope · G6 ⚠️ (Resend/Brevo adapters built, keys not supplied — console mode tested) · G7 ✅ (no paid deps) · G8 ✅ (quota ledger) · G9 ⚠️ (deployable via Docker/self-host; no public deploy performed — needs owner account/hardware) · G10 ⚠️ (sandbox preview verified; production verification pending owner deploy) · G11: tests act as independent check (21/21).

## Completion pass (2026-12-28, "do all of it")
| Item | Status |
|---|---|
| Gateway-initiated refunds (Paystack/Flutterwave refund APIs) | ✅ Wired into refund lifecycle; unconfigured gateway keeps manual flow; configured-but-failing gateway returns 502 (never fakes success) |
| Dealer plan auto-renew (gateway plans/subscriptions) | ✅ createGatewayPlan + plan purchase auto_renew + subscription.create webhook + expiry notices via cron |
| Scheduled backups | ✅ In-process scheduler (BACKUP_INTERVAL_HOURS), POST /internal/cron {backup:true}, scripts/backup.js CLI; Worker: R2 JSON dump on cron |
| Monitoring/alerts | ✅ ALERT_WEBHOOK_URL JSON alerts on server_error/backup_failed; health endpoint reports uptime/memory |
| NDPA self-serve data export + account close | ✅ GET /buyer/data-export (JSON download in buyer/vendor UI), POST /buyer/account/close (scrubs profile, deletes sessions/push subs, anonymised retention note) |
| Web Push subscriptions | ✅ VAPID (RFC 8291 aes128gcm, stdlib-only implementation in providers.js), /public/push-key, buyer push subscribe/unsubscribe/test, SW push handler |
| Finance-applications admin UI | ✅ Admin overview: analytics panel + finance applications queue (contacted/approved/declined) |
| Vendor delivery UI | ✅ Vendor portal "My Deals & Delivery" (dispatched/in_transit/delivered) |
| SEO/accessibility | ✅ Meta description, canonical, OpenGraph/Twitter, JSON-LD AutoDealer schema, skip-link, :focus-visible outlines |
| Production strict-mode readiness | ✅ Tests run DEMO_MODE=0 (25/25); DEMO_MODE=0 restores all gates; Worker vars note in wrangler.toml |
| Cloudflare Workers/D1/R2 port | ✅ Generated + harness-verified (see T-08) |
| Next.js runtime (App Router, SSR SEO pages, route-handler API) | 1 | ✅ Primary runtime: `npm run build && npm run start`; legacy stack kept for tests |
