#!/usr/bin/env python3
"""Regenerate the embedded-migrations fallback string in server/db.js.

Local/dev boots read migrations/*.sql from disk; serverless bundles (Vercel)
may not trace that directory, so db.js falls back to MIGRATIONS_EMBEDDED.
Run after editing any migrations/*.sql file, then: python3 scripts/gen-next-api.py
"""
import pathlib, re, json
ROOT = pathlib.Path(__file__).resolve().parent.parent
sql = '\n'.join((ROOT / 'migrations' / f).read_text() for f in sorted(p.name for p in (ROOT / 'migrations').glob('*.sql')))
p = ROOT / 'server' / 'db.js'; t = p.read_text()
pat = re.compile(r'/\*EMBEDDED-BEGIN\*/ const MIGRATIONS_EMBEDDED = "(?:[^"\\]|\\.)*"; /\*EMBEDDED-END\*/')
new = '/*EMBEDDED-BEGIN*/ const MIGRATIONS_EMBEDDED = ' + json.dumps(sql) + '; /*EMBEDDED-END*/'
assert pat.search(t), 'embedded marker not found in server/db.js'
p.write_text(pat.sub(lambda _: new, t))
print(f'embedded {len(sql)} chars from migrations/ into server/db.js')
