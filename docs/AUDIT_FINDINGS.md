# Delgra Autos — Full Audit Findings (2026-12-28)

> **Companion file:** `docs/TODO.md` is the single source of truth for execution. Every finding here has an ID (`A-xx`) mapped to a tracked item there. Statuses: `FIXED` (done in the 2026-12-28 audit pass), `OPEN` (tracked in TODO), `OWNER` (needs owner config/legal, not code).
>
> **Scope audited:** all runtime code (`server/`, `lib/`, `app/`, `components/Storefront.jsx`, `web/src/main.jsx`, `worker/`), all 102 API route checks, every user flow (anonymous, buyer, vendor/dealer, inspector, ops/listing, finance, admin, auditor), the 4 surfaces (Home 1 `/`, Home 2 `/d2`, Home 3 `/d3`, portals), styles, SEO, tests, CI, docs, and deploy paths (Node legacy, Next.js primary, Cloudflare Worker).

## Executive summary — top risks first

1. **No password reset existed anywhere** — a locked-out user (or an invited dealer-team member) could never get back in. `[FIXED]`
2. **Next.js pages shipped without CSP/HSTS** (only the legacy static handler had them). `[FIXED]`
3. **Three copies of the same logic** (`server/index.js` → generated `lib/api-handler.js` + `worker/index.js`; `web/src/main.jsx` → copied `components/Storefront.jsx`) with **no drift guard in CI** — the wrong copy is easy to edit and nothing would catch it. `[OPEN — mitigation added: scripts/gen-storefront.py + gen scripts; CI check still TODO]`
4. **SEO is excellent on `/`, `/cars`, `/dealers`, `/vehicle/<id>` but every other route shares one default title/meta**, and `/d2`/`/d3` duplicate the homepage inventory (thin-duplicate risk). `[OPEN]`
5. **No frontend tests at all** (no component, e2e, or accessibility tests); the Next adapter/AppBoot path is only curl-smoke-verified, while the suite exercises the legacy server. `[OPEN]`
6. **Vendors could not edit a vehicle after creating the draft** — any typo meant delete-and-recreate (and there is no delete either). `[FIXED for draft/submitted edit]`
7. **Accessibility debt**: no `prefers-reduced-motion`, tables overflowed mobile screens, admin `.btn.tiny` targets ≈30px (WCAG wants 44px), hover-only nav menus. `[PARTLY FIXED]`

---

## Findings register

### Security & authentication
| ID | Sev | Finding | Evidence (path) | Why it matters | Status |
|---|---|---|---|---|---|
| A-01 | **Critical** | No forgot/reset-password flow; admin user-update cannot reset passwords either, despite copy promising an "admin reset flow" | `server/index.js` (no `auth/password/*` route before this pass; `admin/users` handler only sets role/status; line ~631 note) | Permanent lockout; dealer-team invites created accounts with unknown passwords → invitees could never sign in | **FIXED** — `POST /auth/password/forgot` (enumeration-safe, OTP, rate-limited) + `POST /auth/password/reset` (policy-checked, kills all sessions) + Login UI panel; suite-tested |
| A-02 | High | Invited team members still aren't *sent* a reset code automatically — they must use "Forgot password?" themselves | `server/index.js` `vendor/team/invite` | Invite email claiming "sign in with…" misleads; first-run friction | FIXED 2026-12-28 (implement-all pass) → TODO T-201 |
| A-03 | High | Next.js HTML responses had **no CSP and no HSTS** (only nosniff/referrer/frame); CSP existed only in the legacy static file handler | `next.config.mjs` (pre-fix) | XSS blast radius, no transport-security pinning on the primary runtime | **FIXED** — CSP + HSTS added (script-src allows `'unsafe-inline'` because App Router emits inline flight data; nonce-based CSP is the stricter future step, TODO T-118) |
| A-04 | Medium | Uploads trust the client-declared MIME from the data-URL prefix; no magic-byte sniffing; media responses lacked `nosniff` | `server/index.js` `POST /media` | Polyglot/mislabeled content served later; mitigated by forced `.jpg` extension + mime whitelist (jpeg/png/webp only, no SVG) | FIXED 2026-12-28 (implement-all pass) → TODO T-119 |
| A-05 | Medium | Rate limiting is IP-only, in-memory, per-process; map keys grow unbounded; shared NAT (offices, estates) can lock everyone out (this actually tripped the test suite) | `server/index.js` `rateLimited()` + `login:` limiter 15/10min | Availability + weakens brute-force protection across restarts/instances | FIXED 2026-12-28 (implement-all pass) → TODO T-120 |
| A-06 | Medium | Sessions: fixed 7-day expiry, no sliding renewal, no "sign out everywhere", no session list | `server/index.js` `setSession()` | Stale sessions on shared devices; support can't forcibly sign a user out except via password reset (now possible) | FIXED (backend) 2026-12-28 — session-list UI pending → TODO T-121 |
| A-07 | Low | Webhook verification is signature-only (no timestamp/replay window) | `server/providers.js` `verifyPaystackWebhook`/`verifyFlutterwaveWebhook` | Replayed (validly-signed, old) events could re-trigger; idempotent handlers (`pur.status === 'created'` guards) limit damage | FIXED 2026-12-28 (implement-all pass) → TODO T-122 |
| A-08 | Low | `GET /notifications/mine` mutates state (marks queued → sent) | `server/index.js` notifications route | Breaks HTTP semantics; caches/proxies may misbehave | FIXED 2026-12-28 (implement-all pass) → TODO T-123 |

### Money & payments logic
| ID | Sev | Finding | Evidence | Status |
|---|---|---|---|---|
| A-09 | Medium | Money inputs are float-multiplied then rounded (`Math.round(+B.amount_naira * 100)`) in 3 places — safe today, fragile pattern | `server/index.js` lines ~582/953/996 | FIXED 2026-12-28 (implement-all pass) → TODO T-124 (central `nairaToKobo()` with string parsing) |
| A-10 | Medium | Failed subscription rebills (auto-renew) have no vendor-visible dunning state; plan silently downgrades at expiry check | `server/index.js` `planForOrg()` lazy expiry; purchase flow | FIXED 2026-12-28 (implement-all pass) → TODO T-125 |
| A-11 | Info (good) | Kobo-exact ledger, maker-checker settlements, refund lifecycle with gateway execution + honest 502 on configured-gateway failure — verified by tests | `server/index.js`, `test/api.test.js` | Keep; extend tests → TODO T-126 |

### API & data layer
| ID | Sev | Finding | Status |
|---|---|---|---|
| A-12 | Medium | No OpenAPI/contract spec for 100+ routes; frontend/backend contract is tribal knowledge | OPEN → TODO T-127 |
| A-13 | Medium | Sort/filter SQL interpolation is whitelisted (`sort` map, parameterized `where`) — correct but undocumented; future contributors may copy the pattern unsafely | OPEN (document) → TODO T-128 |
| A-14 | Low | Error shape mostly `{error}` but blockers only sometimes attached; network/HTML errors surfaced as `undefined — …` in UI | **FIXED** — `api()` now falls back to `Request failed (<status>)` |
| A-15 | Low | CSV export fields are system-generated (low injection risk) but no formula-prefix escaping | FIXED 2026-12-28 (implement-all pass) → TODO T-129 |

### Frontend, UX & the 4 surfaces
**Home 1 (`/`)** — strongest surface: hero, filters, car grid, trust sections. Gaps: no skeleton loading (static→app swap flashes), filter state lives only in URL params on first load, counters come from meta (good). **Home 2 (`/d2`)** — centered hero + Load More; pagination-by-button duplicates `/cars` content with no canonical strategy. **Home 3 (`/d3`)** — split hero; same duplicate-inventory issue. All three homes index the same cars → Google may treat them as thin duplicates and dilute ranking. Recommendation: canonicalize `/d2` + `/d3` to `/` (or `noindex`) — OPEN → TODO T-130.

**Portals (buyer/vendor/inspector/admin)** — functional and dense; gaps:
| ID | Finding | Status |
|---|---|---|
| A-16 | No React error boundary — any render crash = blank page | **FIXED** — `components/AppBoot.jsx` boundary with reload + phone fallback |
| A-17 | Vendor could not edit a draft vehicle (typos = stuck) | **FIXED** — `POST /vendor/vehicles/:id/update` (draft/submitted, owner-only) + Edit UI |
| A-18 | Bank-account change flow promised in UI copy ("changes need dual approval") has no complete maker-checker path in admin UI | FIXED 2026-12-28 (implement-all pass) → TODO T-131 |
| A-19 | Destructive/confirm actions use native `prompt()`/`confirm()` (settlement refs, refunds, account close) — unstyled, unvalidatable, mobile-hostile | FIXED 2026-12-28 (implement-all pass) → TODO T-132 |
| A-20 | Buyer cannot *request a viewing* (viewings are staff-created, buyer sees read-only list); no test-drive booking CTA from vehicle page | FIXED 2026-12-28 (implement-all pass) → TODO T-133 |
| A-21 | Guest enquiry creates a lead but does not carry into an account if the guest later registers (double entry, lost context) | FIXED 2026-12-28 (implement-all pass) → TODO T-134 |
| A-22 | Inspector evidence-photo flow is acknowledged-awkward in UI copy ("note filenames… for MVP-1") | OPEN → TODO T-135 |
| A-23 | No admin **system health/backup status** view (monitoring is webhook-only) | FIXED 2026-12-28 (implement-all pass) → TODO T-136 |
| A-24 | Push deep-links always land on `#/buyer` regardless of role/event | FIXED 2026-12-28 (implement-all pass) → TODO T-137 |

### Accessibility (WCAG)
| ID | Finding | Status |
|---|---|---|
| A-25 | No `prefers-reduced-motion` handling anywhere | **FIXED** — global reduce block in `styles.css`/`app/globals.css` |
| A-26 | Data tables overflow on mobile (no scroll wrapper; 0 `overflow-x` in CSS) | **FIXED** — `.table-scroll` wrapper (audit log) + nowrap cells under 760px |
| A-27 | `.btn.tiny` ≈ 30px tall (< 44px WCAG target size) across dense admin actions | **PARTLY FIXED** — `min-height:36px`; full 44px pass OPEN → TODO T-138 |
| A-28 | Motex body-text `#757F95` on white ≈ 4.1:1 (fails AA for small text); white on theme-red `#EF1D26` ≈ 3.9:1 (fails AA normal text) | FIXED (muted token) 2026-12-28 — white-on-red relies on large/bold exemption → TODO T-139 |
| A-29 | Nav dropdowns are hover-driven; keyboard/touch access relies on the drawer fallback; drawer has no focus trap or visible Esc handling | FIXED (partial) 2026-12-28 — drawer dialog shipped; dropdown keyboard pending → TODO T-140 |
| A-30 | Form inputs largely lack `autocomplete` attributes (name/email/tel/current-password) → password-manager friction | FIXED 2026-12-28 (implement-all pass) → TODO T-141 |
| A-31 | Good baseline: skip-link, `:focus-visible` outlines, labels on most inputs, `alt` on all `<img>` (32/32) | Keep; add axe checks → TODO T-142 |

### Responsive & layout
| ID | Finding | Status |
|---|---|---|
| A-32 | 18 media queries exist; grids collapse acceptably; finance/audit tables were the overflow risk (A-26) | **FIXED** (tables) |
| A-33 | Artificial 700ms preloader on every boot delays perceived load | OPEN → TODO T-143 (tie to actual readiness, cap 300ms) |
| A-34 | Single 324kB JS bundle for every route (no per-portal code-splitting); plain `<img>` (no responsive srcset) | OPEN → TODO T-144 |

### SEO
| ID | Finding | Status |
|---|---|---|
| A-35 | Only `/`, `/cars`, `/dealers`, `/vehicle/[id]` have unique metadata; all catch-all views (about, services, 3 blog posts, pricing, FAQ, shop…) share the default title/description | OPEN → TODO T-145 (per-route metadata map in catch-all + blog post metadata) |
| A-36 | `/d2` + `/d3` duplicate homepage inventory without canonical/noindex strategy | OPEN → TODO T-130 |
| A-37 | Good baseline: SSR static content, JSON-LD (AutoDealer + Vehicle), sitemap/robots, canonicals via `SITE_URL` | Keep |

### Testing & CI
| ID | Finding | Status |
|---|---|---|
| A-38 | Zero frontend tests (components, routing, forms); zero e2e; zero a11y checks | OPEN → TODO T-146 |
| A-39 | API suite (27 tests) exercises the **legacy** server only; Next adapter + AppBoot are curl-verified only | OPEN → TODO T-147 |
| A-40 | CI exists (`.github/workflows/ci.yml`: web ci → build → test) but does **not** verify generated copies are in sync (`lib/`, `worker/`, `components/Storefront.jsx`) | OPEN → TODO T-148 |
| A-41 | Good baseline: strict-mode API tests, webhook HMAC tests, kobo-exact lock test, Worker harness (17 checks) in `npm test` | Keep |

### Docs & developer experience
| ID | Finding | Status |
|---|---|---|
| A-42 | README run instructions described the old Vite stack as primary | **FIXED** — Next.js primary; legacy noted |
| A-43 | `components/Storefront.jsx` regeneration was an undocumented manual transform | **FIXED** — `scripts/gen-storefront.py` codified |
| A-44 | No lint/format/typecheck configuration anywhere | OPEN → TODO T-149 |
| A-45 | `docs/ARCHITECTURE.md` predates Next.js; license register needs Next/React entries verified | OPEN → TODO T-150 |
| A-46 | Monoliths: `web/src/main.jsx` / `components/Storefront.jsx` 1,836 lines; `server/index.js` 1,218 lines — review and onboarding cost | OPEN → TODO T-151 (incremental split along existing seams) |

### Operations & deployment
| ID | Finding | Status |
|---|---|---|
| A-47 | Backup *restore* has never been drill-tested; Worker cron dumps full-DB JSON every 6h with **no retention pruning** in R2 (quota/cost creep, and full-table dumps won't scale) | OPEN → TODO T-152 |
| A-48 | `DEMO_MODE` defaults ON when unset — a production deploy that forgets the flag silently relaxes gates | FIXED 2026-12-28 (implement-all pass) → TODO T-153 |
| A-49 | Health endpoint covers uptime/memory; no readiness checks for DB writability, provider config state | FIXED 2026-12-28 (implement-all pass) → TODO T-154 |

---

## Happy-path analysis per persona

**Anonymous visitor** — Browse cars ✓ (SSR + filters) → vehicle detail ✓ (inspect summary, photos) → enquire ✓ (public lead) → finance calculator ✓ → apply ✓ → newsletter ✓. **Breaks/gaps:** after enquiring as guest, registering starts the buyer journey from zero (A-21); no password reset if they later lock out (A-01, now fixed); share links to `#/...` legacy URLs still work but clean paths preferred.

**Buyer** — Register ✓ → verify email (OTP) ✓ / phone OTP ✓ / NIN KYC ✓ → saved cars (server-synced) ✓ → enquiry→deal ✓ → offers/messages ✓ → viewing (staff-made) ✓-read → payment via gateway link or staff-confirmed transfer ✓ → delivery tracking ✓ → handover ✓ → review ✓ → push alerts ✓ (now automatic) → data export/delete ✓. **Gaps:** viewing/test-drive *request* missing (A-20); no documents vault for owned car post-handover; no price-drop alerts on saved cars (value-add V-1); push lands generically (A-24); password change while logged in doesn't exist (only reset flow now — acceptable but TODO T-155).

**Vendor / dealer** — Register ✓ → profile + agreement ✓ → staff approval ✓ → team invites ⚠️ (invitee password problem, mitigated by A-01 fix; auto-send still TODO A-02) → add vehicle ✓ → **edit draft ✓ (now fixed)** → submit → inspection → publish (plan limits enforced) ✓ → featured by plan ✓ → availability reconfirm ✓ → delivery updates ✓ → plan purchase/auto-renew ✓. **Gaps:** bank-change maker-checker incomplete (A-18); no vehicle delete/withdraw self-serve (staff-mediated); no sales analytics per listing (views/enquiries per car) — value-add V-2.

**Inspector** — Assignments ✓ → inspection checklist submit ✓ → evidence photo attach ⚠️ awkward (A-22). **Gaps:** no workload/route optimization; no offline mode for inspections on-site (PWA opportunity V-3).

**Ops / listing manager** — Leads inbox ✓ convert ✓ → schedule inspection ✓ → review/approve/publish gates ✓ → freshness auto-hide ✓ → cases ✓. **Gaps:** no bulk actions; manual inspector selection (no load balancing); system health invisible (A-23).

**Finance** — Payment confirm/reconcile ✓ → settlements maker-checker ✓ → refunds incl. gateway execution ✓ → plan purchases ✓ → finance applications queue ✓ → ledger ✓. **Gaps:** renewal dunning visibility (A-10); `prompt()`-based reference entry (A-19).

**Admin / auditor** — Users/roles/status ✓ (self-change blocked) → zones ✓ → verifications ✓ → audit log ✓ (now scrollable on mobile) → analytics ✓ → exports ✓. **Gaps:** no password reset for users (now self-service exists; admin-initiated reset still TODO T-156); JSON export of audit log missing.

**Cross-cutting happy-path verdict:** the money path (enquiry→deal→lock→pay→reconcile→settle→deliver→review) and the publish path (draft→inspect→approve→publish) are complete and tested. The broken/awkward edges are account recovery (fixed), vehicle editing (fixed), invitee onboarding, guest→account continuity, and admin ergonomics — all tracked in `docs/TODO.md`.
