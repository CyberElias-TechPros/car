# Free-Service Catalogue & Verification Matrix (checked 2026-12-28)

Classes: **A** open-source/self-hostable · **B** permanently free hosted · **C** limited free tier · **D** free with registration/key · **E** free no key · **F** existing-resource dependent · **X** not acceptable at $0 for this use.
Limits below were read from official docs on the check date. Re-verify before production — free tiers change. UNKNOWN = could not verify from official source.

| Service | Use | Class | Published free allowance (official) | Card? | Commercial? | On quota exhaust | Verdict |
|---|---|---|---|---|---|---|---|
| Node.js ≥22 stdlib (`node:sqlite`, `node:http`, scrypt) | API runtime + DB (current runtime) | A | n/a (runs anywhere) | No | Yes (MIT) | n/a | **PRIMARY** |
| SQLite | DB file (dev/self-host) | A | n/a | No | Yes (public domain) | n/a | **PRIMARY (local)** |
| Cloudflare Workers Free | Phase-2 API hosting | C | 100,000 req/day; 10 ms CPU/invocation (official limits page) | UNKNOWN at signup — verify, must be $0 ceiling | UNKNOWN from limits page — verify ToS at signup | Error 1027 at daily limit; set spending limit, fail-closed | Phase-2 target only (port not built) |
| Cloudflare D1 Free | Phase-2 DB | C | 5 GB total storage/account; 5M rows read/day; 100k rows written/day; 10 DBs | as above | as above | Queries error until UTC reset | Phase-2 target (SQL already D1-portable) |
| Cloudflare R2 Free | Phase-2 media | C | 10 GB-month storage; 1M Class A/mo; 10M Class B/mo; egress free | as above | as above | Ops blocked beyond allowance | Phase-2 target |
| Cloudflare Pages | Phase-2 static frontend | C | UNKNOWN exact (not re-verified this pass) | — | — | — | Phase-2 candidate; verify |
| Vercel Hobby | Hosting | C→**X for production** | $0 Hobby: 100 GB fast transfer, 1M function invocations/mo etc. (official Hobby page); Hobby terms reported as personal/**non-commercial** only | No | **No (commercial marketplace needs paid Pro)** | Feature pauses ~30 days (no bill) | **X for production.** Preview/dev only. This is why Vercel is NOT the production pick despite being connected. |
| Neon Postgres Free | Alt DB (Postgres port) | C | $0: 100 CU-hours/project/mo, 1 GB storage/project (20 GB account), 5 GB egress/project/mo (official plans page) | No (per docs summary) | Yes (free plan ToS — verify) | Compute suspends; HTTP 402 on egress overage until reset | Fallback DB if Postgres port chosen; **not** used now |
| Supabase Free | DB/auth | C | Pauses after inactivity (secondary); **connector is OFF in this session** — user must turn it on before any use | — | — | Project pause | Not used. Do not enable without owner decision. |
| Resend Free | Transactional email/OTP | D | 100/day, 3,000/mo transactional (sent+received count); 3 domains; data retained 30 days (official) | No | Yes | 429 `*_quota_exhausted`; no queue/retry in Resend | **PRIMARY email (adapter ready, off by default)** |
| Brevo Free | Email fallback | D | 300/day; 100k contacts; 1 user; branding on free emails (official FAQ) | No | Yes | Sends queue up to 1,000 transactional, then dropped | Fallback email (adapter ready) |
| Email console mode | Dev OTP/notifications | A (in-app) | Unlimited locally | No | Yes | n/a — notifications visible in-app | **PRIMARY for pilot until keys set** |
| SMS OTP (Nigeria) | Phone OTP | — | **No reliable $0 tier found** | — | — | — | **BLOCKED (Tier 5).** Email OTP + staff callback instead. Adapter records intent only. |
| KYC/NIN API (Dojah/VerifyMe/Smile ID class) | Buyer Level-2 | — | Per-check pricing; no $0 production tier verified | — | — | — | **BLOCKED (Tier 5).** Manual document review workflow instead (labelled manual, never "API-verified"). |
| Payment gateway / escrow-split | Money movement | — | Transaction fees always apply; licensing gate (CBN PSP categorisation in PRD) | — | — | — | **BLOCKED (Tier 5).** Orchestration-only in app; funds move via validated bank/provider outside app. |
| GitHub (+ Actions) | Source + CI | C/D | Repo exists (owner). Actions public-repo minutes free tier — exact current allowance UNKNOWN | No | Yes | Minutes exhaust → CI pauses | Used for source/CI file. Verify allowance at signup. |
| Sentry Developer (optional) | Error reporting | C | 5,000 errors/mo, 1 user (secondary source, Dec 2026) | UNKNOWN | Yes | Blind after quota; enable spike protection | Optional adapter only; core uses own audit log ($0) |
| PostHog Free (optional) | Analytics | C | 1M events/mo (secondary, Dec 2026) | No | Yes | Stops at limit, no charge | Optional; core KPIs are in-app ($0) so app works without it |
| OpenStreetMap (optional maps) | Maps | E | Tile policy: no bulk/commercial tile scraping; fair-use only | No | Restricted | Tile block if abused | Not required. State/City/LGA structured fields instead. |
| Google Maps/Places | Maps | C→X | Free tier historically small; billing account required | **Yes** | Yes | Paid overage risk | **X** (card + overage risk violates mandate) |
| Docker / Docker Compose | Self-host packaging | A | n/a (Apache-2.0) | No | Yes | n/a | Used (Dockerfile/compose) |
| Cloudflare Tunnel (self-host expose) | Public URL for home server | C/F | UNKNOWN exact current free allowance — verify before relying | UNKNOWN | UNKNOWN | Tunnel may drop | Documented option only; requires a Cloudflare zone (domain). Quick tunnels are demo-grade. |
| Custom domain (.com/.ng) | Public domain | X at $0 | Registration + annual renewal always paid | Yes | — | Site loses domain at expiry | **$0 workarounds:** `*.pages.dev` / `*.workers.dev` / tunnel hostnames. Buy domain only when funded. |
| Apple App Store / Google Play | Native distribution | X at $0 | Apple ~$99/yr; Google one-time fee (well-known; verify) | Yes | — | — | **Avoided:** installable PWA instead. |

Official sources (checked 2026-12-28): Cloudflare Workers pricing https://developers.cloudflare.com/workers/platform/pricing/ · Limits https://developers.cloudflare.com/workers/platform/limits/ · D1 pricing https://developers.cloudflare.com/d1/platform/pricing/ · R2 pricing https://developers.cloudflare.com/r2/pricing/ · Vercel Hobby https://vercel.com/docs/plans/hobby · Neon plans https://neon.com/docs/introduction/plans · Resend quotas https://resend.com/docs/knowledge-base/account-quotas-and-limits · Brevo FAQ https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan

## Quota-exhaustion design (no paid fallback, ever)
- Email: in-app notifications always work; OTP falls back to console/staff-assisted verification; provider switch Resend↔Brevo is config-only.
- Hosting (Phase-2 Cloudflare): set Workers spending limit to reject at $0; static catalogue served from CDN cache; write-heavy admin paths queue via DB `notifications` rows.
- DB: pilot volumes (≤30 vehicles) are orders of magnitude below D1/Neon free allowances; daily export script (OPERATIONS_GUIDE) protects against lock-in.
- Images: client-side canvas compression to ≤1280px JPEG before upload (bandwidth/storage budget); no paid image API.
