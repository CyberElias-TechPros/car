# Delgra Autos — Cloudflare Worker port

`index.js` is **generated** from `server/index.js` by `scripts/gen-worker.py` — do not edit it by hand.
Same routes and business rules as the Node/SQLite server; the platform differences only:

| Concern | Node server | Worker port |
|---|---|---|
| Database | node:sqlite (sync) | D1 via async `q/qa/run` shims (identical SQL) |
| Uploads/backups | local disk (`data/`) | R2: `FILES` bucket (media), `BACKUPS` bucket (cron JSON dumps) |
| Frontend | Express-style static handler + gzip | `ASSETS` binding over `web/dist` (+ SPA fallback) |
| Cron | POST `/internal/cron` (+ optional in-process backup timer) | `scheduled()` trigger → same internal/cron logic |
| Runtime APIs | node:http/fs/zlib | nodejs_compat (node:crypto for scrypt/providers/push) |

## Regenerate + verify (no Cloudflare account needed)
```
npm run gen:worker      # python3 scripts/gen-worker.py
node --check worker/index.js
node worker/harness.mjs # Fake D1 (node:sqlite) + Fake R2; 14 route checks
```

## Deploy ($0 free tier)
See `../wrangler.toml` and `docs/DEPLOYMENT_GUIDE.md` (T-08 quickstart). Hard gate before go-live:
set the Workers **spending limit to $0, fail-closed**.
