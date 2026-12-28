# Bid Prototype Notes (internal — not client-facing copy)

This branch is configured as a **sales-ready bid prototype**: Motex-genre dealership storefront
(original code/design inspired by that layout pattern; no ThemeForest assets or code copied),
frictionless buying journey, and `DEMO_MODE` on.

## What DEMO_MODE relaxes (server/index.js)
- No login/OTP needed to enquire — public leads (`POST /api/v1/public/leads`) create sales leads visible in Admin → Leads.
- No stale-listing auto-hide for sample stock; admin one-click publish in the demo (audit-logged `vehicle.demo_publish_bypass`).
- Strict gates are **not deleted**: set `DEMO_MODE=0` to restore PRD behaviour (tests run strict and verify the gates).

## Placeholders to swap when the client signs (1-line changes)
| Placeholder | Where |
|---|---|
| Brand name "Prime Auto Motors" | `BRAND` in web/src/main.jsx; page title in web/index.html |
| Phone/WhatsApp +234 800 000 0000 | `PHONE_*` / `WA_LINK` in web/src/main.jsx |
| Showroom address/hours | Header util-bar, footer, AboutPage |
| Sample cars, prices, photos | Seed data (`server/seed.js`, SEED_DEMO=1 only) + web/public/cars/*.jpg (AI-generated illustrative photos) |
| Sample testimonials & stats | Home sections in web/src/main.jsx — replace with the client's real reviews/numbers before public launch |
| Seller badges | "Showroom Stock" = company-owned · "Partner Verified" = third-party — keep these factual labels; they are trust features and a consumer-protection requirement |

## Before any real public launch
1. `DEMO_MODE=0`, `SEED_DEMO` unset, fresh production DB (never ship seed cars as real stock).
2. Real inventory photos per car (uploaded via vendor portal), real phone/WhatsApp Business, real CAC/legal review of payment & refund flows (blockers B-PAY/B-KYC in COST_AND_QUOTA_LEDGER.md).
3. Replace sample testimonials/stats with verifiable ones.

## Demo script for the client presentation (3 minutes, every step live)
1. Home → search by make/budget/year/mileage → filter SUV → open a car → photos, finance calculator, Call / WhatsApp / Send Enquiry (no account).
2. Sell Your Car → submit a valuation request with car details.
3. Sign in as ops (`ops@demo.local` / Demo1234!) → Admin → Leads: click Convert to Deal on the enquiry.
4. Deals tab: move stages, book viewing, lock commercial terms, create payment intent.
5. Sign in as finance (`finance@demo.local`) → Finance: confirm bank reference → reconcile → Prepare Settlement (Deals tab) → Approve → Complete. Refunds work the same way.
6. Deals tab: Complete Handover (buyer+vendor signed) — deal closes; it appears under Recent Deliveries on the homepage.
7. Vendor portal (`vendor@demo.local`): add team member, submit a car with photos/documents/video link, Publish Now — it is live on the homepage instantly.
8. Inspector portal (`inspector@demo.local`): complete a checklist with evidence photo on a submitted car.
