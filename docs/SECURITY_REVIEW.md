# Security Review (MVP-1, honest scope)

## Implemented
- Passwords: scrypt + per-user salt (stdlib), timing-safe verify; policy ≥10 chars mixed case+digit.
- Sessions: opaque random tokens, only hashes stored, httpOnly + SameSite=Lax cookies, Secure in production, 7-day expiry.
- Staff MFA: RFC 6238 TOTP (authenticator app) enforced at login for staff roles when enabled; setup/enable endpoints staff-only.
- RBAC + resource checks on every route (buyer↔own deals only, inspector↔assigned only, finance-only payment confirm, maker-checker on partner allocations, no self role-escalation in admin user update).
- Publication & money gates server-side (never client-trusted): inspection gate, fresh-availability gate, kobo-exact lock, provider-reference-required payment confirmation.
- Private media: private-by-default for documents; access requires staff/owner and is audit-logged; public projection strips VIN (masked), min payout, contacts, bank data.
- Audit: append-only events (no mutation endpoints), IP captured, CSV export permission-gated + logged.
- Uploads: image-only, ≤4 MB post-compression, client canvas compression; stored with SHA-256.

## Known gaps / TODO before real users (tracked in ROADMAP_AND_TASKS)
- No rate limiting on login/OTP endpoints beyond OTP attempt cap (5) — add IP throttling (T-05).
- No CSRF token (relies on SameSite=Lax + same-origin API) — add token if cross-origin deploys (T-05).
- TOTP secrets stored unencrypted in DB (pilot) — encrypt at rest / move to secrets manager when hosted (T-06).
- No malware scanning of uploads; DB-stored file paths are server-generated (no user-controlled paths).
- Security headers (CSP/HSTS) are deployment-proxy responsibility — set them in Option 1/2 guides (T-05).
- Manual L2 document review stores ID images — retention/deletion schedule needs Nigerian counsel (NDPA) before use with real users (B-KYC).

## Privacy (NDPA-aligned defaults)
Data minimisation: account last-4 only, masked VIN, provider/outcome-only verification records for API KYC (future), no NIN/biometric storage in this build. A privacy notice + retention schedule are legal deliverables outside this codebase (see MASTER_CONTEXT blockers).
