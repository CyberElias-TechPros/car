# Roadmap, Task Tracker & Gap Register

## Delivered this build (verified)
MVP-1 operating loop: vendor onboarding → vehicle draft+docs → inspection assignment/checklist/submit → independent review → publication gate → public catalogue with freshness → buyer L1 → enquiry/deal → availability reconfirmation → viewing → offers → commercial lock → payment intent/confirm/reconcile (orchestration) → handover gate → finance ledger + 20% allocation maker-checker → cases, KPIs, audit, CSV export. Tests: `npm test` 21/21. Build: `npm run build:web` clean. Full-implementation pass added: ungated demo workflows, Motex-design storefront (3 homepages + all inner pages), self-hosted fonts/fast-loading build (gzip + caching + WebP), Paystack/Flutterwave gateway adapters + signed webhooks, NIN KYC + phone OTP + SMS/WhatsApp adapters, TOTP encryption at rest, rate limits + security headers + origin CSRF check, dealer plans with publish enforcement, moderated reviews, finance applications, delivery tracking, legal pages + cookie consent, backup script.

## Tasks (priority · cost impact)
| ID | Task | Status |
|---|---|---|
| T-01 | Counsel/provider validation for B-PAY settlement structure | BLOCKED (external) |
| T-02 | Funded KYC provider + NDPA privacy assessment for B-KYC | BLOCKED (external) |
| T-03 | Funded SMS/WhatsApp Business integration behind existing adapters | BLOCKED (funding) |
| T-04 | Supply Resend/Brevo free keys; verify deliverability in Nigeria | READY (owner action, $0) — adapters built; also SMS_API_*, WHATSAPP_*, PAYSTACK_/FLUTTERWAVE_*, KYC_API_* keys now all env-configurable |
| T-05 | Security hardening: rate limits, CSRF token, CSP/HSTS at proxy | DONE (rate limits, origin CSRF check, CSP/HSTS/nosniff headers in server) |
| T-06 | Encrypt TOTP secrets at rest; secrets management when hosted | DONE codewise (AES-256-GCM via APP_ENCRYPTION_KEY; set a long random key in prod) |
| T-07 | Multi-step vehicle form + video URL field + dealer team invites | DONE (vendor portal: multi-file photos, video URL, team invites) |
| T-08 | Cloudflare Workers/D1/R2 port (Phase-2) + $0 spending limit | NOT STARTED (Tier 4) |
| T-09 | Inspector evidence-photo upload in inspector portal | DONE |
| T-10 | Scheduled backup script + restore drill | DONE (npm run backup; drill = owner to run restore once) |
| T-11 | Full PWA offline caching (service worker) | DONE |
| T-12 | Partner agreement figures entered (pool def., split, commission rates) | BLOCKED (partners) |

## Gap register (top risks)
G-01 Payment custody misclassification → mitigated by orchestration-only design; residual = legal sign-off (T-01). · G-02 Fake/stolen vehicles → gate + docs review; residual = inspector quality in field. · G-03 Stale listings → cron + on-read freshness. · G-04 Free-tier pauses (hosting/email) → console/in-app fallbacks + catalogue limits. · G-05 Private data breach → private-by-default media, audit-logged access; residual = hosting hardening (T-05/T-06).

## Phases ahead (PRD §12)
MVP-2 deal execution (post B-PAY/B-KYC) → Release 3 inspector network/zones/delivery → Release 4 sourcing/subscriptions/fleet. Do not build Release-4 revenue features before pilot unit economics are proven.
