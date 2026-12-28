#!/usr/bin/env python3
"""Regenerate components/Storefront.jsx (Next client shell) from web/src/main.jsx.
web/src/main.jsx is the single source for the storefront UI; run after editing it
(then: python3 scripts/gen-next-api.py && npm run build)."""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
src = (ROOT / 'web/src/main.jsx').read_text()
def rep(old, new, label):
    global src
    assert src.count(old) == 1, (label, src.count(old), old[:70])
    src = src.replace(old, new); print('ok:', label)
rep("import { createRoot } from 'react-dom/client';\n", '', 'drop createRoot import')
rep("import './styles.css';\n", '', 'drop css import')
rep("function App() {", "export default function App() {", 'export App')
rep("if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});\ncreateRoot(document.getElementById('root')).render(<App />);\n", '', 'drop bootstrap')
header = "'use client';\n// Full Delgra Autos storefront + portals (client app), ported from web/src/main.jsx.\n// Navigation: real history paths + per-route remount + scroll management (Next-like).\n"
(ROOT / 'components/Storefront.jsx').write_text(header + src)
print('components/Storefront.jsx regenerated')
