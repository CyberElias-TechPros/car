# Roadmap, Task Tracker & Gap Register

## Delivered this build (verified)
MVP-1 operating loop: vendor onboarding → vehicle draft+docs → inspection assignment/checklist/submit → independent review → publication gate → public catalogue with freshness → buyer L1 → enquiry/deal → availability reconfirmation → viewing → offers → commercial lock → payment intent/confirm/reconcile (orchestration) → handover gate → finance ledger + 20% allocation maker-checker → cases, KPIs, audit, CSV export. Tests: `npm test` 12/12 (domain + API incl. full pipeline). Build: `npm run build:web` clean.

## Tasks (priority · cost impact)
| ID | Task | Status |
|---|---|---|
| T-01 | Counsel/provider validation for B-PAY settlement structure | BLOCKED (external) |
| T-02 | Funded KYC provider + NDPA privacy assessment for B-KYC | BLOCKED (external) |
| T-03 | Funded SMS/WhatsApp Business integration behind existing adapters | BLOCKED (funding) |
| T-04 | Supply Resend/Brevo free keys; verify deliverability in Nigeria | READY (owner action, $0) |
| T-05 | Security hardening: rate limits, CSRF token, CSP/HSTS at proxy | NOT STARTED |
| T-06 | Encrypt TOTP secrets at rest; secrets management when hosted | NOT STARTED |
| T-07 | Multi-step vehicle form + video URL field + dealer team invites | NOT STARTED |
| T-08 | Cloudflare Workers/D1/R2 port (Phase-2) + $0 spending limit | NOT STARTED (Tier 4) |
| T-09 | Inspector evidence-photo upload in inspector portal | NOT STARTED |
| T-10 | Scheduled backup script + restore drill | NOT STARTED |
| T-11 | Full PWA offline caching (service worker) | NOT STARTED |
| T-12 | Partner agreement figures entered (pool def., split, commission rates) | BLOCKED (partners) |

## Gap register (top risks)
G-01 Payment custody misclassification → mitigated by orchestration-only design; residual = legal sign-off (T-01). · G-02 Fake/stolen vehicles → gate + docs review; residual = inspector quality in field. · G-03 Stale listings → cron + on-read freshness. · G-04 Free-tier pauses (hosting/email) → console/in-app fallbacks + catalogue limits. · G-05 Private data breach → private-by-default media, audit-logged access; residual = hosting hardening (T-05/T-06).

## Phases ahead (PRD §12)
MVP-2 deal execution (post B-PAY/B-KYC) → Release 3 inspector network/zones/delivery → Release 4 sourcing/subscriptions/fleet. Do not build Release-4 revenue features before pilot unit economics are proven.
