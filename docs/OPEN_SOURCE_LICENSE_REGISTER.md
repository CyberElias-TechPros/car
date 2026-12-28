# Open-Source License Register

| Component | License | Use |
|---|---|---|
| Node.js (runtime + stdlib incl. `node:sqlite`) | MIT | Runs the API |
| SQLite | Public domain | Local DB |
| React / ReactDOM 18 | MIT | Web UI |
| Vite + @vitejs/plugin-react | MIT | Build tooling (dev) |
| Docker (tooling, owner-side) | Apache-2.0 | Optional packaging |
| Inter + Roboto variable fonts (self-hosted subsets in `web/public/fonts/`) | SIL OFL 1.1 (see `Inter-LICENSE.txt` / `Roboto-LICENSE.txt` alongside the font files) | Headings / body text — bundled locally, no external font requests |

No copyleft components are linked into the app. No marketplace code, vehicle photographs, or datasets were copied from third-party repositories — UI, copy, seed data and schema are original to this repo. Vehicle makes/models are factual references. Before commercial launch, re-check each dependency version's LICENSE file in `web/node_modules` (not committed) and keep this register updated.
