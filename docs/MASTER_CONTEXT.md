# Master Context — Managed Vehicle Marketplace (Port Harcourt pilot)

Source of truth for product facts: `docs/original/README-as-provided.md` (the owner's Business Plan + PRD + Blueprint + Financial Model dump, preserved verbatim). This file records how those documents were interpreted for the $0 build.

## Product in one paragraph
Inspection-first managed vehicle marketplace & digital dealership for Nigeria. Pilot hub **Port Harcourt, Rivers State** (decided in source docs); nationwide discovery, physical coverage expands by zone. Two inventory models — **company-owned** vs **third-party (vendor)** — never blurred. No public listing before inspection + listing-manager approval. Payments are orchestrated, never custodied by the app (CBN PSP constraint).

## Roles built
Public visitor · Buyer · Vendor individual/dealer · Inspector · Listing manager · Operations · Finance · Support · Auditor · Super admin (PRD §3).

## Assumptions made (reversible, documented)
1. MVP-1 = PRD §12 "Controlled marketplace" (no automated settlement, subscriptions, auctions, native apps).
2. Combined 20% partner allocation stays a configurable rate on a defined profit pool; individual split defaults 50/50 **placeholder only** (source docs: undecided).
3. L1 = email OTP; L2 = manual document review (see COST ledger blockers B-KYC/B-SMS).
4. Pilot operating costs in the source financial model (inspectors, depot, CAC, legal) are **business costs outside the $0 software mandate** — not hidden inside "free hosting".

## Open decisions (owner/counsel — NOT decided by code)
Brand/domain · equity & partner split signature · startup capital & owned-stock budget · vendor commission rates · inspection fees · payment provider written confirmation (B-PAY) · KYC provider + privacy assessment (B-KYC) · refund/reservation legal text · first inspector hires · state dealer licensing checklist.

## Launch sequence embedded in the product
Zones seeded: Port Harcourt/Obio-Akpor + PH City = `active`; Bayelsa, Akwa Ibom, Lagos, Abuja = `listing_only` (registration open, inspection not promised). Expansion order per source: Rivers → Bayelsa/Akwa Ibom → Delta/Cross River → Lagos/Abuja → partner network.
