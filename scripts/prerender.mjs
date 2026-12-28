// Prerender crawlable SEO pages into web/dist after the Vite build.
// Hash-routed SPA alone is invisible to non-JS crawlers/social scrapers, so this
// generates real HTML (title/meta/OG/JSON-LD + readable body content) for:
//   /                      (home, with live car links)
//   /cars/                 (all published cars)
//   /vehicle/<id>/         (per-car detail + Vehicle JSON-LD)
//   /dealers/              (approved dealer list)
//   /sitemap.xml, /robots.txt
// The React app still boots on these URLs (assets copied from dist/index.html)
// and replaces #root; the router also understands clean paths (no # needed).
// Data comes from the app DB (read-only); on a fresh checkout it seeds a temp DB.
// SITE_URL env sets the absolute base for canonical/OG/sitemap (default placeholder).
import { existsSync, mkdirSync, readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'web', 'dist');
const SITE = (process.env.SITE_URL || 'https://delgraautos.example').replace(/\/$/, '');
const PHONE = '+2349058628386';

if (!existsSync(join(DIST, 'index.html'))) {
  console.warn('[prerender] web/dist/index.html missing — run the Vite build first. Skipping.');
  process.exit(0);
}
const built = readFileSync(join(DIST, 'index.html'), 'utf8');
const pick = (re) => [...built.matchAll(re)].map((m) => m[0]).join('\n');
const ASSETS =
  pick(/<link rel="stylesheet"[^>]*>/g) + '\n' +
  pick(/<link rel="preload"[^>]*>/g) + '\n' +
  pick(/<link rel="(?:icon|shortcut icon|apple-touch-icon|manifest)"[^>]*>/g);
const SCRIPTS = pick(/<script type="module"[^>]*><\/script>/g);

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const naira = (kobo) => '₦' + Math.round((+kobo || 0) / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const carName = (v) => `${v.year || ''} ${v.make || ''} ${v.model || ''} ${v.trim || ''}`.trim().replace(/\s+/g, ' ');

// ---- data (read-only) ----
let vehicles = [], dealers = [];
try {
  const defaultDb = process.env.DB_PATH || join(ROOT, 'data', 'marketplace.db');
  if (!existsSync(defaultDb)) {
    const tmp = mkdtempSync(join(tmpdir(), 'delgra-prerender-'));
    process.env.DB_PATH = join(tmp, 'seo.db'); process.env.DATA_DIR = tmp;
  }
  const dbm = await import('../server/db.js');
  const n = dbm.q(`SELECT COUNT(*) n FROM vehicles WHERE status='published'`)?.n || 0;
  if (!n) { const seed = await import('../server/seed.js'); seed.seedIfEmpty(); }
  vehicles = dbm.qa(`SELECT v.*,
    (SELECT id FROM vehicle_media WHERE vehicle_id=v.id AND visibility='public' ORDER BY created_at LIMIT 1) AS photo_id,
    (SELECT outcome FROM inspections WHERE vehicle_id=v.id ORDER BY version DESC LIMIT 1) AS insp_outcome
    FROM vehicles v WHERE v.status='published' ORDER BY v.featured DESC, v.created_at DESC`);
  dealers = dbm.qa(`SELECT legal_name, city, state FROM vendor_profiles WHERE status='approved' ORDER BY legal_name`);
} catch (e) {
  console.warn('[prerender] DB unavailable, generating shell pages only:', e.message);
}

function page({ path, title, description, bodyHtml, jsonLd, type = 'website', image }) {
  const url = SITE + path;
  const ld = jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>\n` : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<link rel="canonical" href="${esc(url)}" />
<meta property="og:type" content="${type}" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${esc(url)}" />
<meta property="og:site_name" content="DELGRA AUTOS" />
${image ? `<meta property="og:image" content="${esc(image)}" />\n` : ''}<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(description)}" />
${ld}<meta name="theme-color" content="#17324D" />
${ASSETS}
</head>
<body>
<div id="root">${bodyHtml}</div>
${SCRIPTS}
</body>
</html>
`;
}
const carListHtml = (list) => '<ul>' + list.map((v) =>
  `<li><a href="/vehicle/${encodeURIComponent(v.id)}">${esc(carName(v))}</a> — <strong>${naira(v.asking_price_kobo)}</strong> · ${esc(v.city || '')}, ${esc(v.state || '')}${v.featured ? ' · ★ Featured' : ''}</li>`).join('') + '</ul>';
const cta = `<p><a href="tel:${PHONE}">📞 Call +234 905 862 8386</a> · <a href="https://wa.me/2349058628386">WhatsApp us</a> · <a href="/cars">Browse all cars</a></p>`;

// ---- home ----
const homeBody = `<main>
<h1>DELGRA AUTOS — Quality Cars in Port Harcourt, Nigeria</h1>
<p>Port Harcourt's inspection-first managed vehicle marketplace. Every car passes an independent 200-point inspection, payment is escrow-protected, and ${vehicles.length} quality cars are in stock right now — Nigeria-used and foreign-used, delivered nationwide.</p>
<h2>Latest cars in stock</h2>
${carListHtml(vehicles.slice(0, 12))}
<p>${dealers.length} approved partner dealers · serving Rivers &amp; Bayelsa</p>
${cta}
</main>`;
writeFileSync(join(DIST, 'index.html'), page({
  path: '/', title: 'Delgra Autos — Quality Cars in Port Harcourt, Nigeria',
  description: "Delgra Autos — Port Harcourt's inspection-first managed vehicle marketplace. Every car passes an independent 200-point inspection; escrow-protected payment; dealer delivery tracking.",
  bodyHtml: homeBody,
  jsonLd: { '@context': 'https://schema.org', '@type': 'AutoDealer', name: 'DELGRA AUTOS', telephone: PHONE, areaServed: 'Port Harcourt, Rivers State, Nigeria', slogan: 'Inspection-first managed vehicle marketplace' },
}));

// ---- cars index ----
// ---- cars index ----
mkdirSync(join(DIST, 'cars'), { recursive: true });
writeFileSync(join(DIST, 'cars', 'index.html'), page({
  path: '/cars', title: `Cars for Sale in Port Harcourt (${vehicles.length} Inspected) | DELGRA AUTOS`,
  description: `${vehicles.length} inspected cars for sale in Port Harcourt — Nigeria-used & foreign-used SUVs and sedans with 200-point inspection reports, escrow-protected payment and nationwide delivery.`,
  bodyHtml: `<main><h1>Cars for Sale in Port Harcourt</h1><p>Every vehicle below passed an independent 200-point inspection by Delgra Autos before publication.</p>${carListHtml(vehicles)}${cta}</main>`,
}));

// ---- dealers ----
mkdirSync(join(DIST, 'dealers'), { recursive: true });
writeFileSync(join(DIST, 'dealers', 'index.html'), page({
  path: '/dealers', title: `Trusted Car Dealers in Port Harcourt | DELGRA AUTOS`,
  description: `${dealers.length} approved partner dealers on Delgra Autos — verified businesses selling inspected cars in Port Harcourt, Rivers State.`,
  bodyHtml: `<main><h1>Our Partner Dealers</h1><ul>${dealers.map((d) => `<li><strong>${esc(d.legal_name)}</strong> — ${esc(d.city || '')}, ${esc(d.state || '')}</li>`).join('')}</ul>${cta}</main>`,
}));

// ---- vehicle detail pages ----
const urls = [
  { loc: '/', priority: '1.0' }, { loc: '/cars', priority: '0.9' }, { loc: '/dealers', priority: '0.7' },
  ...['/how', '/services', '/contact', '/blog', '/calculator', '/pricing', '/faq', '/team', '/shop', '/terms', '/privacy', '/refunds'].map((loc) => ({ loc, priority: '0.6' })),
];
for (const v of vehicles) {
  const name = carName(v);
  const price = naira(v.asking_price_kobo);
  const desc = `${name} for sale in ${v.city || 'Port Harcourt'} for ${price}. ${v.insp_outcome ? 'Passed Delgra Autos 200-point inspection (' + String(v.insp_outcome).replaceAll('_', ' ') + '). ' : ''}Escrow-protected purchase, inspected quality, nationwide delivery. Call +234 905 862 8386.`;
  const img = v.photo_id ? `${SITE}/files/public/${v.photo_id}` : null;
  const facts = [['Body type', v.body_type], ['Fuel', v.fuel], ['Transmission', v.transmission], ['Mileage', v.mileage ? `${v.mileage} km` : ''], ['Engine', v.engine_size], ['Seats', v.seating], ['Usage category', v.usage_category], ['Location', `${v.city || ''}, ${v.state || ''}`]]
    .filter(([, val]) => val).map(([k, val]) => `<dt>${esc(k)}</dt><dd>${esc(val)}</dd>`).join('');
  const bodyHtml = `<main>
<p><a href="/">Home</a> › <a href="/cars">Cars</a> › ${esc(name)}</p>
<h1>${esc(name)}</h1>
<p><strong>${price}</strong>${v.featured ? ' · ★ Featured listing' : ''}</p>
${v.photo_id ? `<p><img src="/files/public/${v.photo_id}" alt="${esc(name)}" width="900" /></p>` : ''}
${v.description_public ? `<p>${esc(v.description_public)}</p>` : ''}
<dl>${facts}</dl>
${v.insp_outcome ? `<p>Inspection outcome: <strong>${esc(String(v.insp_outcome).replaceAll('_', ' '))}</strong> — point-in-time record of a 200-point inspection by Delgra Autos.</p>` : ''}
<p>${v.ownership_type === 'company_owned' ? 'Showroom stock — sold & serviced by Delgra Autos.' : 'Verified partner stock — sold with our coordination & support.'} Payment is held in escrow until handover is confirmed.</p>
${cta}
</main>`;
  mkdirSync(join(DIST, 'vehicle', v.id), { recursive: true });
  writeFileSync(join(DIST, 'vehicle', v.id, 'index.html'), page({
    path: `/vehicle/${v.id}`, title: `${name} for Sale — ${price} | DELGRA AUTOS`,
    description: desc, bodyHtml, type: 'product', image: img,
    jsonLd: { '@context': 'https://schema.org', '@type': 'Vehicle', name, brand: v.make, model: v.model, vehicleModelDate: String(v.year || ''), bodyType: v.body_type, fuelType: v.fuel, itemCondition: 'https://schema.org/UsedCondition', offers: { '@type': 'Offer', price: Math.round((+v.asking_price_kobo || 0) / 100), priceCurrency: 'NGN', availability: 'https://schema.org/InStock', seller: { '@type': 'AutoDealer', name: 'DELGRA AUTOS', telephone: PHONE } } },
  }));
  urls.push({ loc: `/vehicle/${v.id}`, priority: '0.9' });
}

// ---- sitemap + robots ----
const today = new Date().toISOString().slice(0, 10);
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map((u) => `  <url><loc>${SITE}${u.loc}</loc><lastmod>${today}</lastmod><priority>${u.priority}</priority></url>`).join('\n') + '\n</urlset>\n';
writeFileSync(join(DIST, 'sitemap.xml'), xml);
writeFileSync(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`[prerender] ${vehicles.length} vehicle pages, ${dealers.length} dealers, sitemap ${urls.length} URLs -> ${DIST}`);
