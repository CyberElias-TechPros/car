# Cost & Quota Ledger — what "$0" does and does not cover (2026-12-28)

## Targets (assessed independently, per master prompt §3)
| Target | Verdict | Evidence |
|---|---|---|
| **A — $0 development** | ✅ **Met** | Node stdlib + SQLite + Vite/React (MIT). No paid tools, IDEs, or APIs used to build. Tests run locally (`npm test`, 12/12). |
| **B — $0 deployment (pilot)** | ⚠️ **Met conditionally** | Same-origin Node server on owner's existing hardware (F) = $0 marginal. Or Phase-2 Cloudflare free tier (C) after Worker port. Vercel Hobby is **not** a production answer (non-commercial). A free subdomain (`*.pages.dev`) replaces a paid domain. |
| **C — $0 ongoing operation** | ⚠️ **Software-only, pilot scale** | At pilot volume (<100k req/day, <300 emails/day, ≤30 vehicles) software infra fits free tiers (see catalogue). **The business itself is not $0** — see ledger below. Anyone claiming "$0 to run a car marketplace" is hiding these lines. |

## Ledger
| Line | Software $0 path | Real-world cost that remains (NOT $0) |
|---|---|---|
| Hosting/compute | Existing computer (F) or Cloudflare Free (C, Phase-2) | Electricity + internet if self-hosting; VPS when free tiers pause |
| Database/storage | SQLite file / D1 Free / R2 Free (10 GB-mo) | Growth beyond free tiers |
| Domain | Free subdomain | Custom domain registration/renewal (paid) |
| HTTPS/DNS | Automatic on free subdomains/tunnel | — |
| Email | Console mode, then Resend 100/day or Brevo 300/day free | Beyond ~100–300/day needs paid plan (NOT auto-enabled) |
| SMS OTP | **None at $0** — email OTP + staff callback | Funded SMS provider per-message |
| KYC Level-2 | Manual staff document review (labelled as such) | Licensed KYC API per-check when funded |
| Payments/settlement | Orchestration + manual bank-ref confirmation only | Gateway fees (%/txn), provider/bank arrangement, legal validation — **gated blocker B-PAY** |
| App stores | PWA (no store fees) | Apple/Google fees if native apps later |
| AI | None needed for MVP (rules + checks in code) | Optional browser-local models later (Tier 4) |
| Monitoring/analytics | In-app audit + KPIs ($0) | Optional Sentry/PostHog free tiers (quota-bound) |
| **CAC incorporation, legal, accounting, state dealer permits** | — | **Paid professional/government fees — outside software budget; required before trading** |
| **Inspectors, fuel, depot, insurance, staff** | — | **Real operating costs of the marketplace business** |

## Blockers (Tier 5 — require money or legal validation; implemented as safe stubs/gates, never faked)
- **B-PAY:** Third-party settlement/escrow structure needs written bank/provider confirmation + Nigerian counsel review (CBN PSP categorisation). App therefore has NO wallet, NO escrow ledger, NO gateway keys field. Finance confirms against bank/provider references only.
- **B-KYC:** Licensed NIN/biometric verification needs a funded provider + privacy assessment. MVP uses Level-1 email OTP + manual Level-2 document review.
- **B-SMS:** Nigerian SMS OTP needs a funded provider. MVP: email OTP.
- **B-DOMAIN:** Custom domain needs paid registration. MVP: free subdomain.

## $0 ceiling protections
No `OVERAGE`/pay-as-you-go flags anywhere; email adapters return `queued` on 429 instead of buying more; console email default; Spending-limit guidance for Cloudflare in DEPLOYMENT_GUIDE; no card details requested by any integration in this repo.
