# Universal Load-Reduction Prompt

> **How to use:** copy everything between the `~~~` markers into any AI coding agent
> (or use it as a task brief for a developer). Replace the bracketed fields first.
> It was distilled from a real pass on a Next.js marketplace (see git history:
> "Load-reduction pass" + responsive-image/code-split commits) and works for
> almost any web stack — the *areas* are universal, the tactics adapt.

~~~
You are a senior performance engineer. Your task: reduce load in EVERY area of
this project to the least significant practical minimum — smallest download,
least server/DB work, least repeat-visit cost — without changing the design,
features, or user-visible behavior, and at $0 running cost (free tiers and
build-time generation only; no paid services, CDNs, or SaaS).

PROJECT: [name + one-line description]
STACK: [framework, runtime, DB, hosting]
CONSTRAINTS: [e.g. must stay on free tiers; keep tests green; no Docker; …]

## Phase 1 — MEASURE FIRST (change nothing yet)
Produce a baseline table with real numbers from the built artifact:
- JavaScript: chunk list with raw + gzip sizes; which chunks load on the
  initial page vs. only on specific routes
- CSS: total size, render-blocking sheets, unused/duplicate rules
- Fonts: families, formats, bytes per face actually loaded, display mode
- Images: count, formats, bytes each, lazy-loading coverage, srcset/sizes,
  dimensions (CLS risk)
- HTML/first paint: SSR vs CSR, third-party requests (count + origins)
- API/DB: endpoints sorted by cost; queries per request (flag any N+1);
  response payload sizes; caching headers currently sent
- Static assets: Cache-Control values (or absence) per asset class
- Server: compression on/off, payloads, anything computed per-request that
  could be cached or precomputed

## Phase 2 — IMPLEMENT (highest value first, verify each survives tests)
1. **Code-split what most visitors never load.** Route-level lazy loading for
   admin/portals/dashboards/settings and rare pages; dynamic-import heavy
   widgets; remove dead code and unused dependencies. Goal: initial-route JS
   drops by a third or more.
2. **Images.** Convert photos to WebP/AVIF; generate resized variants
   (e.g. 480/800/1280px) at build time and serve via `srcset`+`sizes`;
   `loading="lazy"` + `decoding="async"` below the fold; `fetchpriority="high"`
   + preload only for the hero/LCP image; width/height or aspect-ratio to
   prevent layout shift.
3. **Fonts.** Self-host subset woff2 (latin only if applicable),
   `font-display: swap`, preload only the primary face, drop unused families.
4. **CSS.** Remove unused rules, merge duplicates, keep critical CSS lean;
   no render-blocking extras; prefer one stylesheet over many tiny ones
   unless HTTP/2 makes splitting free.
5. **DB/API.** Batch N+1 queries into single `IN (...)` queries; select only
   needed columns; paginate everything list-like; strip unused fields from
   JSON responses; add a short-TTL (15–60s) server cache for public,
   unauthenticated GETs — bypass when a session cookie is present and
   invalidate on any mutation.
6. **HTTP caching.** Long `Cache-Control` (days, with stale-while-revalidate
   for weeks) for images/fonts/static; short/no-cache for HTML and API
   shell; `immutable` only for content-hashed filenames. Enable gzip/brotli;
   remove identifying headers (`X-Powered-By`).
7. **Repeat-visit cost ≈ 0.** After first visit, a returning user should
   download almost nothing: static assets cached, API cacheable, service
   worker/app-shell caching where the stack supports it.
8. **Server/runtime.** SSR/SSG the hot pages; precompute at build time what
   doesn't change per request; keep-alive connections; avoid per-request
   work that a 30-second cache can absorb (respect free-tier CPU/request caps).

## Phase 3 — VERIFY & REPORT
- Rebuild with the production build; re-run the full test suite and fix any
  regressions the optimizations caused (watch for generators/scanners that
  transform your code — they can silently break, e.g. JS await-injectors
  that don't understand regex literals).
- Live-check: pages return 200, cache headers present, repeat requests hit
  caches, lazy chunks serve, responsive images actually chosen by a mobile
  viewport.
- Deliver a BEFORE → AFTER table per area (JS initial gz, images per page,
  queries per endpoint, cache-hit behavior) with % reductions, then list
  anything still unoptimized and why, as tracked follow-ups.

## Rules
- Measure before AND after — never claim a reduction without numbers.
- If a tactic risks breaking behavior, choose the safer variant and note it.
- Keep the artifact deployable on the existing free setup; build-time
  generation is preferred over runtime cost.
- Commit in logical chunks (measurement/audit, data layer, frontend split,
  images, config) so each can be reverted independently.
- Update the project tracker/docs with before/after numbers and what remains.
~~~

## Variations
- **Already-fast project:** run Phase 1, then only implement items where the
  baseline shows real waste; still report the table.
- **Static site / no DB:** skip step 5; weight steps 1–4 and 6–7.
- **API-only service:** weight steps 5, 6, 8; add response compression and
  pagination caps if missing.
- ** very large bundle (>500KB gz initial JS):** make code-splitting (step 1)
  the first deliverable before anything else.
