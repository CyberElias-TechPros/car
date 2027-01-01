import React, { useEffect, useState, useCallback, useRef, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

// Portals are code-split: loaded only when a signed-in portal route is visited.
const Buyer = lazy(() => import('./portals').then((m) => ({ default: m.Buyer })));
const Vendor = lazy(() => import('./portals').then((m) => ({ default: m.Vendor })));
const Inspector = lazy(() => import('./portals').then((m) => ({ default: m.Inspector })));
const Admin = lazy(() => import('./portals').then((m) => ({ default: m.Admin })));
const AboutPage = lazy(() => import('./sections').then((m) => ({ default: m.AboutPage })));
const ServicesPageLegacy = lazy(() => import('./sections').then((m) => ({ default: m.ServicesPageLegacy })));
const ContactPage = lazy(() => import('./sections').then((m) => ({ default: m.ContactPage })));
const BlogPage = lazy(() => import('./sections').then((m) => ({ default: m.BlogPage })));
const ArticlePage = lazy(() => import('./sections').then((m) => ({ default: m.ArticlePage })));
const CalculatorPage = lazy(() => import('./sections').then((m) => ({ default: m.CalculatorPage })));
const DealersPageLegacy = lazy(() => import('./sections').then((m) => ({ default: m.DealersPageLegacy })));
const Home2 = lazy(() => import('./sections').then((m) => ({ default: m.Home2 })));
const Home3 = lazy(() => import('./sections').then((m) => ({ default: m.Home3 })));
const InventoryPage = lazy(() => import('./sections').then((m) => ({ default: m.InventoryPage })));
const DealerSingle = lazy(() => import('./sections').then((m) => ({ default: m.DealerSingle })));
const DealersPage = lazy(() => import('./sections').then((m) => ({ default: m.DealersPage })));
const ServicesPage = lazy(() => import('./sections').then((m) => ({ default: m.ServicesPage })));
const ServiceSingle = lazy(() => import('./sections').then((m) => ({ default: m.ServiceSingle })));
const FaqPage = lazy(() => import('./sections').then((m) => ({ default: m.FaqPage })));
const TeamPage = lazy(() => import('./sections').then((m) => ({ default: m.TeamPage })));
const PricingPage = lazy(() => import('./sections').then((m) => ({ default: m.PricingPage })));
const ShopPage = lazy(() => import('./sections').then((m) => ({ default: m.ShopPage })));
const LegalShell = lazy(() => import('./sections').then((m) => ({ default: m.LegalShell })));
const TermsPage = lazy(() => import('./sections').then((m) => ({ default: m.TermsPage })));
const PrivacyPage = lazy(() => import('./sections').then((m) => ({ default: m.PrivacyPage })));
const RefundPage = lazy(() => import('./sections').then((m) => ({ default: m.RefundPage })));

const api = async (path, opts = {}) => {
  const r = await fetch('/api/v1/' + path, { credentials: 'include', headers: { 'Content-Type': 'application/json' }, ...opts });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((data.error || ('Request failed (' + r.status + ')')) + (data.blockers ? ' — ' + data.blockers.join('; ') : ''));
  return data;
};
const post = (p, b) => api(p, { method: 'POST', body: JSON.stringify(b || {}) });
const naira = (k) => '₦' + Math.round((k || 0) / 100).toLocaleString('en-NG');
const fmtDate = (s) => s ? new Date(s).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
const routeFromLocation = () => { if (typeof location === 'undefined') return '/'; const h = location.hash.slice(1); if (h) return h; const p0 = location.pathname.replace(/\/index\.html$/, '').replace(/\/$/, '') || '/'; const p = p0 + (location.search || ''); return p.startsWith('/') ? p : '/'; };
const useHash = () => { const [h, setH] = useState(routeFromLocation); useEffect(() => { const f = () => setH(routeFromLocation()); addEventListener('hashchange', f); addEventListener('popstate', f); return () => { removeEventListener('hashchange', f); removeEventListener('popstate', f); }; }, []); return h; };
const go = (p) => { history.pushState(null, '', p); dispatchEvent(new PopStateEvent('popstate')); };

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => { const max = 1280; const scale = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.82)); };
    img.onerror = reject; img.src = url;
  });
}
async function uploadFile(file, kind, visibility, vehicle_id) {
  const data_url = await compressImage(file);
  return post('media', { data_url, kind, visibility, vehicle_id });
}

// ---------------- Public storefront (Delgra Autos) ----------------
const BRAND = 'DELGRA AUTOS';
const PHONE_DISPLAY = '+234 905 862 8386';
const PHONE_LINK = 'tel:+2349058628386';
const WA_LINK = 'https://wa.me/2349058628386?text=' + encodeURIComponent('Hello Delgra Autos, I saw a car on your website and I would like to enquire.');
const getFavs = () => { try { return JSON.parse(localStorage.getItem('da_favs') || '[]'); } catch { return []; } };
const getCompare = () => { try { return JSON.parse(localStorage.getItem('da_compare') || '[]'); } catch { return []; } };
function toggleFav(id) { let a = getFavs(); a = a.includes(id) ? a.filter((x) => x !== id) : [...a, id]; localStorage.setItem('da_favs', JSON.stringify(a)); dispatchEvent(new Event('fav-changed')); return a; }
function toggleCompare(id) { let a = getCompare(); if (a.includes(id)) a = a.filter((x) => x !== id); else if (a.length >= 3) { alert('You can compare up to 3 cars at a time.'); return a; } else a = [...a, id]; localStorage.setItem('da_compare', JSON.stringify(a)); dispatchEvent(new Event('compare-changed')); return a; }

function carImage(v) {
  const up = (v.media || []).find((m) => m.url);
  if (up) return up.url;
  const luxury = ['Mercedes-Benz', 'Lexus'].includes(v.make);
  if (v.body_type === 'SUV') return (v.model || '').includes('RX') || (v.model || '').includes('Highlander') ? '/cars/suv-white.webp' : '/cars/suv-dark.webp';
  if (luxury) return '/cars/luxury-sedan-dark.webp';
  return '/cars/sedan-silver.webp';
}
function carSrcSet(url) {
  if (!url || typeof url !== 'string' || !url.endsWith('.webp')) return undefined;
  const isCar = url.startsWith('/cars/');
  if (!isCar && !url.startsWith('/parts/')) return undefined;
  const base = url.slice(0, -5);
  const cand = [`${base}-480.webp 480w`, `${base}-800.webp 800w`];
  if (isCar) cand.push(`${base}-1280.webp 1280w`);
  cand.push(`${url} ${isCar ? 1536 : 1100}w`);
  return cand.join(', ');
}
const Badge = ({ children, tone }) => <span className={`badge ${tone || ''}`}>{children}</span>;

function VehicleCard({ v, favs, compares }) {
  const isFav = favs.includes(v.id), isCmp = compares.includes(v.id);
  return (
    <article className="mx-car-card">
      <div className="mx-car-imgwrap">
        <img src={carImage(v)} srcSet={carSrcSet(carImage(v))} sizes="(max-width:640px) 100vw, (max-width:1100px) 50vw, 380px" alt={`${v.year} ${v.make} ${v.model}`} loading="lazy" decoding="async" onClick={() => go('/vehicle/' + v.id)} />
        <span className="mx-status">{v.usage_category?.includes('Foreign') ? 'Foreign Used' : 'Nigeria Used'}</span>
        <span className="mx-seller-badge">{v.seller_badge || 'Partner Verified'}</span>{v.featured && <span className="mx-status" style={{ top: '2.1rem' }}>★ Featured</span>}
        <div className="mx-car-btns">
          <button className={isFav ? 'on' : ''} aria-label="Save to favourites" onClick={() => toggleFav(v.id)}>{isFav ? '❤️' : '🤍'}</button>
          <button className={isCmp ? 'on' : ''} aria-label="Add to compare" onClick={() => toggleCompare(v.id)}>⇄</button>
        </div>
      </div>
      <div className="mx-car-body">
        <h4><button className="mx-car-title" onClick={() => go('/vehicle/' + v.id)}>{v.year} {v.make} {v.model} {v.trim}</button></h4>
        <div className="stars">★★★★★ <span>Inspected {fmtDate(v.inspection_summary?.inspected_at)}</span></div>
        <ul className="mx-car-list">
          <li>⚙️ {v.transmission}</li><li>🛣️ {v.mileage?.toLocaleString()} km</li><li>📅 Model: {v.year}</li><li>⛽ {v.fuel}</li>
        </ul>
        <div className="mx-car-foot"><span className="mx-price">{naira(v.asking_price_kobo)}</span>
          <span className="row"><a className="icon-call" href={PHONE_LINK} aria-label="Call Delgra Autos">📞</a><button className="btn small accent" onClick={() => go('/vehicle/' + v.id)}>👁 Details</button></span></div>
      </div>
    </article>
  );
}
function VehicleRow({ v, favs, compares }) {
  return (<article className="mx-car-row">
    <img src={carImage(v)} srcSet={carSrcSet(carImage(v))} sizes="(max-width:768px) 100vw, 340px" alt={`${v.make} ${v.model}`} loading="lazy" decoding="async" onClick={() => go('/vehicle/' + v.id)} />
    <div className="mx-row-body">
      <h4><button className="mx-car-title" onClick={() => go('/vehicle/' + v.id)}>{v.year} {v.make} {v.model} {v.trim}</button></h4>
      <span className="muted">{v.body_type} · {v.city} · {v.seller_badge}</span>
      <ul className="mx-car-list"><li>⚙️ {v.transmission}</li><li>🛣️ {v.mileage?.toLocaleString()} km</li><li>⛽ {v.fuel}</li><li>🏎️ {v.engine_size}</li></ul>
      <p className="muted small">{v.description_public}</p>
    </div>
    <div className="mx-row-side"><span className="mx-price">{naira(v.asking_price_kobo)}</span>
      <button className="btn small accent" onClick={() => go('/vehicle/' + v.id)}>👁 Details</button>
      <button className="btn small secondary" onClick={() => toggleCompare(v.id)}>{compares.includes(v.id) ? '✓ Comparing' : '⇄ Compare'}</button></div>
  </article>);
}

function LeadForm({ vehicle, fixedType, title }) {
  const [f, setF] = useState({ name: '', phone: '', message: '', type: fixedType || 'enquiry', when: '' });
  const [done, setDone] = useState(null); const [busy, setBusy] = useState(false);
  const submit = async (e) => { e.preventDefault(); setBusy(true);
    try { const d = await post('public/leads', { ...f, message: f.message + (f.when ? ` Preferred date/time: ${new Date(f.when).toLocaleString('en-NG')}.` : ''), vehicle_id: vehicle?.id, type: fixedType || f.type }); setDone(d); }
    catch (err2) { alert(err2.message); } setBusy(false); };
  if (done) return <div className="lead-success"><div className="lead-success-icon">✓</div><h3>Thank you, {f.name.split(' ')[0]}!</h3><p>{done.message}</p><p className="muted">Your reference is <strong>{done.ref}</strong>. Prefer to talk now? <a href={PHONE_LINK}>Call {PHONE_DISPLAY}</a></p></div>;
  return (<form className="lead-form" onSubmit={submit}>
    {title && <h3>{title}</h3>}
    {!fixedType && <label>I'm interested in<select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="enquiry">Buying this car</option><option value="viewing">Booking a viewing / test drive</option><option value="offer">Making an offer</option><option value="callback">Requesting a callback</option></select></label>}
    <label>Your name *<input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Chidi Okafor" /></label>
    <label>Phone number *<input required inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="080…" /></label>
    {(fixedType || f.type) === 'viewing' && <label>Preferred viewing date & time<input type="datetime-local" value={f.when} onChange={(e) => setF({ ...f, when: e.target.value })} /></label>}
    <label>Message<textarea rows={3} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder={vehicle ? `Hi, I'm interested in the ${vehicle.year} ${vehicle.make} ${vModel(vehicle)}…` : 'How can we help?'} /></label>
    <button className="btn accent block" disabled={busy}>{busy ? 'Sending…' : 'Send Enquiry →'}</button>
    <p className="form-note">No account needed — we only use your number to call you back about this car.</p>
  </form>);
}
const vModel = (v) => `${v.model}`;
function FinanceCalc({ priceKobo }) {
  const [price, setPrice] = useState(priceKobo ? priceKobo / 100 : 15000000);
  const [depPct, setDepPct] = useState(30); const [months, setMonths] = useState(36);
  const principal = Math.max(0, price * (1 - depPct / 100)); const r = 0.24 / 12;
  const monthly = principal * r / (1 - Math.pow(1 + r, -months));
  return (<div className="calc-box mx-calc"><h4>💳 Finance Calculator</h4>
    <label>Car price (₦)<input inputMode="numeric" value={price || ''} onChange={(e) => setPrice(+e.target.value.replace(/\D/g, '') || 0)} /></label>
    <label>Deposit: {depPct}% ({naira(Math.round(price * depPct / 100 * 100))})<input type="range" min="10" max="80" step="5" value={depPct} onChange={(e) => setDepPct(+e.target.value)} /></label>
    <label>Repayment period<select value={months} onChange={(e) => setMonths(+e.target.value)}>{[12,24,36,48,60].map((m) => <option key={m} value={m}>{m} months</option>)}</select></label>
    <div className="calc-out"><span>Estimated monthly</span><strong>{naira(Math.round(monthly * 100))}</strong><small>Illustrative at 24% p.a. over {months} months after deposit. Final terms confirmed with our finance partners.</small></div><FinanceApply amountKobo={Math.round(price * 100)} depositKobo={Math.round(price * depPct / 100 * 100)} months={months} monthlyKobo={Math.round(monthly * 100)} /></div>);
}
function Counter({ to, label, icon }) {
  const [n, setN] = useState(0); const ref = React.useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) {
      const t0 = Date.now(); const tick = () => { const p = Math.min(1, (Date.now() - t0) / 1400); setN(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(tick); }; tick(); io.disconnect(); }
    }, { threshold: 0.4 });
    io.observe(el); return () => io.disconnect();
  }, [to]);
  return <div className="mx-counter" ref={ref}><span className="mx-counter-icon">{icon}</span><strong>{n.toLocaleString()}+</strong><span>{label}</span></div>;
}

const HERO_SLIDES = [
  { img: '/cars/hero.webp', kicker: 'Welcome To Delgra Autos!', title: 'Best Way To Find Your Dream Car', sub: 'Inspected quality cars at honest prices — verified documents, certified condition, nationwide delivery.' },
  { img: '/cars/suv-white.webp', kicker: 'Family-Ready SUVs', title: 'Space, Power & Peace of Mind', sub: 'From Toyota Highlander to Lexus RX — every SUV on our lot passes a full professional inspection first.' },
  { img: '/cars/luxury-sedan-dark.webp', kicker: 'Executive Class', title: 'Luxury Sedans, Ready To Drive', sub: 'Mercedes-Benz and Lexus comfort with verified history. Test drive today at our Port Harcourt showroom.' },
];
const BLOG_POSTS = [
  { id: 'inspect-before-you-buy', title: 'Why Every Smart Buyer Inspects Before Paying', img: '/cars/suv-dark.webp', date: 'Buyer\'s Guide', excerpt: 'The checks that separate a bargain from a money pit — and what our inspectors look for on every car.', body: ['A car can look perfect on the outside and still hide expensive problems. Before you pay for any used car, a physical inspection should cover the engine and transmission, electrics, brakes, steering and suspension, tyres, bodywork and a road test.', 'At Delgra Autos every vehicle is inspected before it is offered for sale, and the conditions are recorded: accident history, repainting, known faults and service history are disclosed to you upfront. Ask for the inspection highlights during your viewing — a confident seller will always share them.', 'Our advice: never rely on photos alone, always see the car (or send someone you trust), confirm the documents match the VIN and engine number, and budget a little for first servicing. Buy the car that was checked, not just the car that photographs well.'] },
  { id: 'nigeria-used-vs-foreign-used', title: 'Nigeria-Used vs Foreign-Used: Which Should You Choose?', img: '/cars/sedan-silver.webp', date: 'Buying Tips', excerpt: 'Both can be excellent — the difference is condition, not origin. Here is how to judge each one fairly.', body: ['Foreign-used cars (often called Tokunbo) typically arrive with lower mileage and factory-fresh interiors, but shipping and clearing costs are reflected in the price, and their history abroad can be harder to verify.', 'Nigeria-used cars you can inspect in person, meet the owner, and verify every document locally. With a proper inspection and service history, a good Nigeria-used car can outlast a poorly chosen foreign-used one.', 'At Delgra Autos we stock both, and every car — regardless of origin — passes the same inspection and document verification before sale. Judge the individual car, its condition report and its price, not the label.'] },
  { id: 'sell-your-car-faster', title: 'Five Ways To Sell Your Car Faster (Without Dropping Your Price)', img: '/cars/coupe-sport.webp', date: 'Seller\'s Corner', excerpt: 'Clean photos, honest disclosure and the right price window — what actually moves a car quickly in PH.', body: ['First impressions sell cars: clean the car inside and out, remove clutter, and photograph it in daylight from every angle — including the dashboard with the true mileage.', 'Be upfront about faults. Buyers in Port Harcourt have been burned before, so a seller who discloses a fault and prices fairly earns trust fast — and the right buyer will close quickly.', 'Or let us do the work: Delgra Autos markets your car to ready buyers, handles all enquiries and viewings, and settles your agreed amount when it sells. You focus on your day; we focus on your car.'] },
];
const CATEGORIES = [
  ['Sedan', '/cars/sedan-silver.webp', { body_type: 'Sedan' }], ['SUV', '/cars/suv-white.webp', { body_type: 'SUV' }],
  ['Hatchback', '/cars/sedan-silver.webp', { body_type: 'Hatchback' }], ['Coupe', '/cars/coupe-sport.webp', { body_type: 'Coupe' }],
  ['Pickup', '/cars/suv-dark.webp', { body_type: 'Pickup' }], ['Van / MPV', '/cars/suv-white.webp', { body_type: 'Van' }],
  ['Luxury', '/cars/luxury-sedan-dark.webp', { premium: '1' }], ['Hybrid', '/cars/sedan-silver.webp', { fuel: 'Hybrid' }],
  ['Electric', '/cars/coupe-sport.webp', { fuel: 'Electric' }], ['Sports', '/cars/coupe-sport.webp', { body_type: 'Coupe' }],
  ['Crossover', '/cars/suv-dark.webp', { body_type: 'SUV' }], ['Family Cars', '/cars/suv-white.webp', { body_type: 'SUV' }],
];

// Light-particle car over the hero (original, lightweight — inspired by the
// "car made of light" technique, no third-party code/assets). Points sample a
// hand-drawn SUV profile polygon, spring home, and scatter from the pointer.
// Counts are capped (2.6k mobile / 8k desktop), the loop pauses off-screen or
// when the tab is hidden, starts ~400ms late so first paint/LCP is unaffected,
// and renders a single static frame under prefers-reduced-motion / Save-Data.
const CAR_PROFILE = [[2,30],[4,24],[10,22],[22,21],[32,12],[38,8],[58,7],[66,8],[74,15],[84,20],[95,23],[98,28],[97,34],[90,36],[78,36],[74,31],[70,36],[30,36],[26,31],[22,36],[8,36],[3,34]];
const CAR_WHEELS = [[26,32,4.6],[74,32,4.6]];
function inProfile(x, y) { let inside = false; const P = CAR_PROFILE; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const xi = P[i][0], yi = P[i][1], xj = P[j][0], yj = P[j][1]; if (((yi > y) !== (yj > y)) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside; } return inside; }
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
function ParticleCar() {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return; const ctx = cv.getContext('2d'); if (!ctx) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator.connection && navigator.connection.saveData);
    let cw = 0, ch = 0, parts = [], raf = 0, running = false, visible = true, booted = false, bootTimer = 0, rsRaf = 0;
    const ptr = { x: -9999, y: -9999, active: false };
    function build() {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, w < 640 ? 1 : 1.5);
      cw = w; ch = h; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = w < 480 ? 2600 : w < 900 ? 4500 : 8000;
      const scale = Math.min(w / 108, h / 44), ox = (w - 100 * scale) / 2, oy = h * 0.54 - 21 * scale;
      const rnd = mulberry32(20261228), out = [];
      let guard = 0;
      while (out.length < count && guard++ < count * 40) {
        const x = rnd() * 100, y = 7 + rnd() * 30;
        if (!inProfile(x, y)) continue;
        if (CAR_WHEELS.some((wh) => (x - wh[0]) * (x - wh[0]) + (y - wh[1]) * (y - wh[1]) < wh[2] * wh[2])) continue;
        const tx = ox + x * scale, ty = oy + y * scale;
        out.push({ tx, ty, x: tx + (rnd() - 0.5) * 70, y: ty + (rnd() - 0.5) * 44, vx: 0, vy: 0, red: rnd() < 0.08 });
      }
      parts = out;
    }
    function paint(p) { ctx.fillStyle = p.red ? 'rgba(255,92,92,.9)' : 'rgba(255,255,255,.78)'; ctx.fillRect(p.x, p.y, 2, 2); }
    function drawStatic() { ctx.clearRect(0, 0, cw, ch); for (const p of parts) { p.x = p.tx; p.y = p.ty; paint(p); } }
    function frame() {
      raf = 0; ctx.clearRect(0, 0, cw, ch);
      for (const p of parts) {
        if (ptr.active) { const dx = p.x - ptr.x, dy = p.y - ptr.y, d2 = dx * dx + dy * dy; if (d2 > 0.01 && d2 < 12100) { const d = Math.sqrt(d2), f = (110 - d) / 110 * 2.4; p.vx += dx / d * f; p.vy += dy / d * f; } }
        p.vx += (p.tx - p.x) * 0.03; p.vy += (p.ty - p.y) * 0.03; p.vx *= 0.82; p.vy *= 0.82; p.x += p.vx; p.y += p.vy; paint(p);
      }
      if (running) raf = requestAnimationFrame(frame);
    }
    function start() { if (running || reduced || !booted || !visible || document.hidden || !parts.length) return; running = true; raf = requestAnimationFrame(frame); }
    function stop() { running = false; cancelAnimationFrame(raf); raf = 0; }
    const host = cv.parentElement;
    const onMove = (e) => { const r = cv.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.active = true; };
    const onOff = () => { ptr.active = false; ptr.x = -9999; ptr.y = -9999; };
    const onVis = () => { if (document.hidden) stop(); else start(); };
    const io = new IntersectionObserver((es) => { visible = es[0] && es[0].isIntersecting; if (visible) start(); else stop(); }, { threshold: 0.05 });
    io.observe(cv);
    const ro = typeof ResizeObserver !== 'undefined' && host ? new ResizeObserver(() => { if (rsRaf) return; rsRaf = requestAnimationFrame(() => { rsRaf = 0; build(); if (reduced) drawStatic(); else if (running) { /* targets refreshed in place */ } }); }) : null;
    if (host && ro) ro.observe(host);
    if (host) { host.addEventListener('pointermove', onMove, { passive: true }); host.addEventListener('pointerdown', onMove, { passive: true }); host.addEventListener('pointerleave', onOff); host.addEventListener('pointercancel', onOff); }
    document.addEventListener('visibilitychange', onVis);
    build();
    if (reduced) drawStatic();
    bootTimer = setTimeout(() => { booted = true; start(); }, 400);
    return () => { clearTimeout(bootTimer); cancelAnimationFrame(rsRaf); stop(); io.disconnect(); if (ro) ro.disconnect(); document.removeEventListener('visibilitychange', onVis); if (host) { host.removeEventListener('pointermove', onMove); host.removeEventListener('pointerdown', onMove); host.removeEventListener('pointerleave', onOff); host.removeEventListener('pointercancel', onOff); } };
  }, []);
  return <canvas ref={ref} className="mx-hero-canvas" aria-hidden="true" />;
}

function Home({ notify, init = {} }) {
  const [list, setList] = useState([]); const [meta, setMeta] = useState(null);
  const [f, setF] = useState({ make: init.make || '', model: '', max_naira: init.max_kobo ? Math.round(init.max_kobo / 100) : '', min_kobo: init.min_kobo || '', body_type: init.body || '', fuel: '', transmission: '', sort: '', year_from: '', max_mileage: '', q: init.q || '', usage_category: '', vendor_org_id: '', premium: init.premium || '' });
  const [showAll, setShowAll] = useState(false); const [view, setView] = useState('grid'); const [slide, setSlide] = useState(0);
  const [favs, setFavs] = useState(getFavs()); const [compares, setCompares] = useState(getCompare());
  const [videoOpen, setVideoOpen] = useState(false); const [vSlide, setVSlide] = useState(0); const [installEvt, setInstallEvt] = useState(null);
  useEffect(() => {
    const onFav = () => setFavs(getFavs()); const onCmp = () => setCompares(getCompare());
    addEventListener('fav-changed', onFav); addEventListener('compare-changed', onCmp);
    const onBip = (e) => { e.preventDefault(); setInstallEvt(e); }; addEventListener('beforeinstallprompt', onBip);
    return () => { removeEventListener('fav-changed', onFav); removeEventListener('compare-changed', onCmp); removeEventListener('beforeinstallprompt', onBip); };
  }, []);
  useEffect(() => { const t = setInterval(() => setSlide((s) => (s + 1) % HERO_SLIDES.length), 5200); return () => clearInterval(t); }, []);
  useEffect(() => { if (!videoOpen) return; const t = setInterval(() => setVSlide((s) => (s + 1) % 4), 2600); return () => clearInterval(t); }, [videoOpen]);
  const load = useCallback(async () => {
    const qs = new URLSearchParams();
    if (f.make) qs.set('make', f.make); if (f.model) qs.set('model', f.model); if (f.body_type) qs.set('body_type', f.body_type);
    if (f.fuel) qs.set('fuel', f.fuel); if (f.transmission) qs.set('transmission', f.transmission); if (f.sort) qs.set('sort', f.sort);
    if (f.usage_category) qs.set('usage_category', f.usage_category); if (f.vendor_org_id) qs.set('vendor_org_id', f.vendor_org_id);
    if (f.q) qs.set('q', f.q);
    if (f.max_naira) qs.set('max_kobo', Math.round(+f.max_naira * 100)); if (f.min_kobo) qs.set('max_kobo', f.min_kobo) && qs.set('min_kobo', f.min_kobo);
    if (f.year_from) qs.set('year_from', f.year_from); if (f.max_mileage) qs.set('max_mileage', f.max_mileage);
    const [a, b] = await Promise.all([api('public/vehicles?' + qs + '&limit=60'), api('public/meta')]);
    let vehicles = a.vehicles;
    if (f.premium) vehicles = vehicles.filter((v) => ['Lexus', 'Mercedes-Benz'].includes(v.make));
    setList(vehicles); setMeta(b);
  }, [f]);
  useEffect(() => { load().catch((e) => notify(e.message, 'err')); }, [load]);
  const jumpCars = (id) => document.getElementById(id || 'inventory')?.scrollIntoView({ behavior: 'smooth' });
  const shown = showAll ? list : list.slice(0, 8);
  const models = (meta?.models_by_make || {})[f.make] || [];
  const applyCat = (patch) => { setF((x) => ({ make: '', model: '', max_naira: '', min_kobo: '', body_type: '', fuel: '', transmission: '', sort: '', year_from: '', max_mileage: '', q: '', usage_category: '', vendor_org_id: '', premium: '', ...patch })); setShowAll(false); jumpCars(); };
  const hero = HERO_SLIDES[slide];
  const stats = meta?.stats || {};
  return (<main>
    {/* ===== HERO SLIDER ===== */}
    <section className="mx-hero">
      <img className="mx-hero-bg" src={hero.img} srcSet={carSrcSet(hero.img)} sizes="100vw" fetchPriority="high" alt="" key={hero.img} />
      <div className="mx-hero-shade" />
      <ParticleCar />
      <div className="wrap mx-hero-inner">
        <div className="mx-hero-text" key={slide}>
          <p className="hero-eyebrow">{hero.kicker}</p><h1>{hero.title}</h1><p>{hero.sub}</p>
          <div className="hero-ctas"><button className="btn accent" onClick={() => jumpCars()}>Browse Cars →</button><button className="btn outline-light" onClick={() => go('/sell')}>Sell Your Car</button></div>
        </div>
        <div className="mx-hero-dots">{HERO_SLIDES.map((s, i) => <button key={i} aria-label={`Slide ${i + 1}`} className={i === slide ? 'on' : ''} onClick={() => setSlide(i)} />)}</div>
      </div>
    </section>

    {/* ===== FIND YOUR CAR ===== */}
    <section className="wrap mx-find-wrap">
      <form className="mx-find" onSubmit={(e) => { e.preventDefault(); jumpCars(); }}>
        <h4>🔎 Let's Find Your Perfect Car</h4>
        <div className="mx-find-grid">
          <label>Car Condition<select value={f.usage_category} onChange={(e) => setF({ ...f, usage_category: e.target.value })}><option value="">All Cars</option><option value="Nigeria-used">Nigeria Used</option><option value="Foreign-used">Foreign Used</option></select></label>
          <label>Brand Name<select value={f.make} onChange={(e) => setF({ ...f, make: e.target.value, model: '' })}><option value="">All Brands</option>{(meta?.makes || []).map((m) => <option key={m}>{m}</option>)}</select></label>
          <label>Car Model<select value={f.model} onChange={(e) => setF({ ...f, model: e.target.value })} disabled={!f.make}><option value="">All Models</option>{models.map((m) => <option key={m}>{m}</option>)}</select></label>
          <label>Choose Year<select value={f.year_from} onChange={(e) => setF({ ...f, year_from: e.target.value })}><option value="">All Years</option>{[2024,2023,2022,2021,2020,2019,2018,2017,2016].map((y) => <option key={y} value={y}>{y} & newer</option>)}</select></label>
          <label>Choose Mileage<select value={f.max_mileage} onChange={(e) => setF({ ...f, max_mileage: e.target.value })}><option value="">All Mileage</option><option value="50000">Under 50,000 km</option><option value="80000">Under 80,000 km</option><option value="100000">Under 100,000 km</option><option value="150000">Under 150,000 km</option></select></label>
          <label>Price Range<select value={f.max_naira ? String(f.max_naira) : ''} onChange={(e) => setF({ ...f, max_naira: e.target.value })}><option value="">All Prices</option><option value="15000000">Under ₦15M</option><option value="20000000">Under ₦20M</option><option value="25000000">Under ₦25M</option><option value="30000000">Under ₦30M</option><option value="40000000">Under ₦40M</option></select></label>
          <label>Body Type<select value={f.body_type} onChange={(e) => setF({ ...f, body_type: e.target.value })}><option value="">All Body Types</option>{['Sedan','SUV','Hatchback','Pickup','Van','Coupe'].map((m) => <option key={m}>{m}</option>)}</select></label>
          <button className="btn accent mx-find-btn" type="submit">🔍 Find Your Car</button>
        </div>
        {f.q && <p className="muted">Showing results for “{f.q}” — <button type="button" className="linklike" onClick={() => setF({ ...f, q: '' })}>clear search</button></p>}
      </form>
    </section>

    {/* ===== ABOUT ===== */}
    <section className="wrap mx-about">
      <div className="mx-about-img"><img src="/cars/suv-dark.webp" srcSet={carSrcSet('/cars/suv-dark.webp')} sizes="(max-width:900px) 100vw, 560px" alt="Delgra Autos showroom car" loading="lazy" decoding="async" />
        <div className="mx-about-badge"><span>🚗</span><b>Quality Service<br />You Can Trust</b></div></div>
      <div>
        <p className="eyebrow">★ About Us</p><h2>Port Harcourt's Trusted <span>Car Dealer</span> & Marketplace.</h2>
        <p>Hundreds of drivers across Nigeria have bought and sold through Delgra Autos. We inspect every car, verify every document, and stay with you from test drive to keys-in-hand.</p>
        <ul className="tick-list"><li>Every car physically inspected & certified before sale</li><li>Ownership, customs & history documents verified</li><li>Fair, transparent pricing — no hidden charges</li><li>Nationwide insured delivery to your doorstep</li></ul>
        <button className="btn accent" onClick={() => go('/how')}>Discover More →</button>
      </div>
    </section>

    {/* ===== COUNTERS ===== */}
    <section className="mx-counters"><div className="wrap mx-counter-grid">
      <Counter to={stats.cars_in_stock || 0} label="Available Cars" icon="🚗" />
      <Counter to={stats.happy_clients || 0} label="Happy Clients" icon="🔑" />
      <Counter to={stats.partner_dealers || 0} label="Partner Dealers" icon="🤝" />
      <Counter to={stats.vehicles_sold || 0} label="Cars Delivered" icon="🏁" />
    </div></section>

    {/* ===== LATEST CARS ===== */}
    <section className="wrap" id="inventory">
      <div className="section-head"><p className="eyebrow">★ New Arrivals</p><h2>Let's Check Latest Cars</h2><div className="mx-divider" /></div>
      <div className="quick-filters">
        <button className={!f.body_type && !f.premium ? 'chip active' : 'chip'} onClick={() => applyCat({})}>All Cars</button>
        <button className={f.body_type === 'SUV' ? 'chip active' : 'chip'} onClick={() => applyCat({ body_type: 'SUV' })}>SUVs</button>
        <button className={f.body_type === 'Sedan' ? 'chip active' : 'chip'} onClick={() => applyCat({ body_type: 'Sedan' })}>Sedans</button>
        <button className={f.premium ? 'chip active' : 'chip'} onClick={() => applyCat({ premium: '1' })}>Luxury</button>
        <span className="view-toggle"><button aria-label="Grid view" className={view === 'grid' ? 'on' : ''} onClick={() => setView('grid')}>▦</button><button aria-label="List view" className={view === 'list' ? 'on' : ''} onClick={() => setView('list')}>☰</button></span>
        <select aria-label="Sort cars" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })}><option value="">Sort: Newest</option><option value="price_asc">Price: Low → High</option><option value="price_desc">Price: High → Low</option><option value="year_desc">Year: Newest</option><option value="mileage_asc">Lowest Mileage</option></select>
      </div>
      <p className="muted">{list.length} car(s) available {f.vendor_org_id && <>from selected dealer — <button className="linklike" onClick={() => setF({ ...f, vendor_org_id: '' })}>show all dealers</button></>}</p>
      {list.length === 0 ? <div className="card empty">No cars match your search yet — <a href={PHONE_LINK}>call us</a> and we'll source one for you.</div>
        : view === 'grid' ? <div className="car-grid">{shown.map((v) => <VehicleCard key={v.id} v={v} favs={favs} compares={compares} />)}</div>
        : <div className="mx-rows">{shown.map((v) => <VehicleRow key={v.id} v={v} favs={favs} compares={compares} />)}</div>}
      {list.length > 8 && <div className="center" style={{ marginTop: '1.2rem' }}><button className="btn accent" onClick={() => setShowAll(!showAll)}>{showAll ? 'Show Less ↑' : `Load More Cars (${list.length - 8} more) ↻`}</button></div>}
    </section>

    {/* ===== CATEGORIES ===== */}
    <section className="wrap">
      <div className="section-head"><p className="eyebrow">★ Car Category</p><h2>Car By Body Types</h2><div className="mx-divider" /></div>
      <div className="mx-cat-grid">{CATEGORIES.map(([name, img, patch]) => (
        <button key={name} className="mx-cat" onClick={() => applyCat(patch)}><img src={img} srcSet={carSrcSet(img)} sizes="(max-width:640px) 25vw, 120px" alt={name} loading="lazy" decoding="async" /><strong>{name}</strong></button>))}
      </div>
    </section>

    {/* ===== VIDEO ===== */}
    <section className="mx-video" style={{ backgroundImage: 'url(/cars/hero.webp)' }}>
      <button className="mx-play" aria-label="Play showroom tour" onClick={() => setVideoOpen(true)}>▶</button>
      <p>Take a tour of our showroom</p>
    </section>
    {videoOpen && <div className="mx-modal" onClick={() => setVideoOpen(false)}><div className="mx-modal-box" onClick={(e) => e.stopPropagation()}>
      <button className="mx-modal-x" onClick={() => setVideoOpen(false)}>✕</button>
      <img src={['/cars/hero.webp','/cars/suv-white.webp','/cars/luxury-sedan-dark.webp','/cars/sedan-silver.webp'][vSlide]} srcSet={carSrcSet(['/cars/hero.webp','/cars/suv-white.webp','/cars/luxury-sedan-dark.webp','/cars/sedan-silver.webp'][vSlide])} sizes="100vw" fetchPriority="high" alt="Delgra Autos showroom" />
      <p><strong>Delgra Autos Showroom — Port Harcourt</strong><br /><span className="muted">Inspected cars, honest prices, keys ready today. Call {PHONE_DISPLAY}</span></p>
      <div className="mx-hero-dots dark">{[0,1,2,3].map((i) => <button key={i} className={i === vSlide ? 'on' : ''} onClick={() => setVSlide(i)} aria-label={`Showroom photo ${i + 1}`} />)}</div>
    </div></div>}

    {/* ===== DEALERS ===== */}
    <section className="wrap" id="dealers">
      <div className="section-head"><p className="eyebrow">★ Car Dealers</p><h2>Best Dealers In Your City</h2><div className="mx-divider" /></div>
      <div className="mx-dealer-grid">
        <div className="mx-dealer"><div className="mx-dealer-ava">DA</div><span className="mx-dealer-count">{stats.cars_in_stock || 0} Listings</span>
          <h4>Delgra Autos Showroom</h4><p>📍 Port Harcourt, Rivers State<br />📞 <a href={PHONE_LINK}>{PHONE_DISPLAY}</a></p>
          <button className="btn small accent" onClick={() => applyCat({})}>View Our Cars →</button></div>
        {(meta?.dealers || []).map((d) => (
          <div className="mx-dealer" key={d.org_id}><div className="mx-dealer-ava">{(d.name || 'PA').split(' ').map((w) => w[0]).slice(0, 2).join('')}</div>
            <span className="mx-dealer-count">{d.listings} Listing{d.listings == 1 ? '' : 's'}</span>
            <h4>{d.name}</h4><p>📍 {d.city}, {d.state}</p>
            <button className="btn small secondary" onClick={() => { setF({ ...f, vendor_org_id: d.org_id }); jumpCars(); }}>View Stock →</button></div>))}
      </div>
    </section>

    {/* ===== WHY CHOOSE US ===== */}
    <section className="mx-choose"><div className="wrap mx-choose-grid">
      <div><p className="eyebrow light">★ Why Choose Us</p><h2>We Are Dedicated To Provide Quality Service</h2>
        <p className="mx-choose-p">Buying a car in Nigeria should not be a gamble. Delgra Autos stands behind every vehicle — inspected, documented and delivered with care.</p>
        <img className="mx-choose-img" src="/cars/suv-white.webp" srcSet={carSrcSet('/cars/suv-white.webp')} sizes="(max-width:900px) 100vw, 640px" alt="Quality inspected car" loading="lazy" decoding="async" /></div>
      <div className="mx-choose-items">
        {[['01', '🚗', 'Best Quality Cars', 'Every car passes a full professional inspection — engine, transmission, brakes, electrics and road test — before it is offered for sale.'],
          ['02', '🔧', 'Certified Inspections', 'Trained inspectors verify condition, mileage and documents. The report is shared with you at viewing.'],
          ['03', '🏷️', 'Popular Brands', 'Toyota, Honda, Lexus, Mercedes-Benz and more — Nigeria\'s favourite cars, ready in our showroom.'],
          ['04', '💰', 'Reasonable Prices', 'Fair market pricing with the full cost clear from the start. No hidden charges, no stories.']].map(([n, ic, t, b]) => (
          <div className="mx-choose-item" key={n}><span className="mx-choose-num">{n}</span><span className="mx-choose-icon">{ic}</span><div><h3>{t}</h3><p>{b}</p></div></div>))}
      </div>
    </div></section>

    {/* ===== BRANDS ===== */}
    <section className="wrap">
      <div className="section-head"><p className="eyebrow">★ Popular Brands</p><h2>Our Top Quality Brands</h2><div className="mx-divider" /></div>
      <div className="mx-brand-grid">{(meta?.makes || []).map((m) => (
        <button key={m} className="mx-brand" onClick={() => applyCat({ make: m })}><span>{m.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span><strong>{m}</strong></button>))}
      </div>
    </section>

    {/* ===== TESTIMONIALS / DELIVERIES ===== */}
    <section className="mx-band-light"><div className="wrap">
      <div className="section-head"><p className="eyebrow">★ Testimonials</p><h2>What Our Clients Say</h2><div className="mx-divider" /></div>
      <div className="why-grid three">
        {(meta?.recent_sold || []).map((s, i) => (
          <div className="quote-card" key={i}><div className="stars">★★★★★</div><p>“Delivered my {s.year} {s.make} {s.model} exactly as inspected. Smooth from viewing to keys.”</p><strong>New Owner</strong><span className="muted">{s.city}, {s.state} · {fmtDate(s.sold_at)}</span></div>))}
        {(meta?.recent_sold || []).length === 0 && <div className="quote-card"><div className="stars">★★★★★</div><p>Inspected cars, verified documents, nationwide delivery.</p><strong>The Delgra Promise</strong></div>}
      </div>
    </div></section>

    {/* ===== BLOG ===== */}
    <section className="wrap">
      <div className="section-head"><p className="eyebrow">★ Our Blog</p><h2>Latest News & Buying Guides</h2><div className="mx-divider" /></div>
      <div className="why-grid three">{BLOG_POSTS.map((b) => (
        <article className="mx-blog" key={b.id}><img src={b.img} srcSet={carSrcSet(b.img)} sizes="(max-width:640px) 100vw, 400px" alt={b.title} loading="lazy" decoding="async" />
          <div className="mx-blog-body"><span className="muted">✍️ Delgra Autos · {b.date}</span><h4>{b.title}</h4><p>{b.excerpt}</p>
          <button className="btn small accent" onClick={() => go('/blog/' + b.id)}>Read More →</button></div></article>))}
      </div>
    </section>

    {/* ===== APP / PWA ===== */}
    <section className="wrap"><div className="mx-appband">
      <div><p className="eyebrow light">★ Get Our App</p><h2>Add Delgra Autos To Your Home Screen</h2>
        <p>Our lightweight web app installs in seconds — full car search, viewing bookings and instant call-back, even on small data.</p>
        <div className="row wrap">
          <button className="btn accent" onClick={async () => { if (installEvt) { installEvt.prompt(); } else { alert('On Android Chrome: tap the ⋮ menu → "Install app" (or "Add to Home screen"). On iPhone Safari: Share → "Add to Home Screen".'); } }}>📱 Install App</button>
          <a className="btn whatsapp" href={WA_LINK} target="_blank" rel="noreferrer">💬 Chat On WhatsApp</a></div></div>
      <img src="/cars/hero.webp" srcSet={carSrcSet('/cars/hero.webp')} sizes="(max-width:900px) 100vw, 520px" alt="Delgra Autos app" loading="lazy" decoding="async" />
    </div></section>

    <section className="cta-band"><div className="wrap center">
      <h2>Ready To Drive Your Dream Car?</h2><p>Visit our Port Harcourt showroom or call us today — test drives welcome.</p>
      <div className="row center wrap"><a className="btn accent" href={PHONE_LINK}>📞 Call {PHONE_DISPLAY}</a><a className="btn outline-light" href={WA_LINK} target="_blank" rel="noreferrer">💬 WhatsApp Us</a></div>
    </div></section>
  </main>);
}

function VehicleDetail({ id, notify }) {
  const [v, setV] = useState(null); const [similar, setSimilar] = useState([]); const [loadErr, setLoadErr] = useState('');
  const [qty, setQty] = useState(0); const [favs, setFavs] = useState(getFavs()); const [compares, setCompares] = useState(getCompare());
  useEffect(() => {
    let cancelled = false;
    const onF = () => setFavs(getFavs()), onC = () => setCompares(getCompare());
    addEventListener('fav-changed', onF); addEventListener('compare-changed', onC);
    api('public/vehicles/' + id).then(async (d) => { if (cancelled) return; setV(d.vehicle);
      try { const s = await api('public/vehicles?limit=12'); if (!cancelled) setSimilar(s.vehicles.filter((x) => x.id !== d.vehicle.id && (x.body_type === d.vehicle.body_type || x.make === d.vehicle.make)).slice(0, 3)); } catch {}
    }).catch((e) => { if (!cancelled) setLoadErr(e.message || 'Vehicle not found'); });
    return () => { cancelled = true; removeEventListener('fav-changed', onF); removeEventListener('compare-changed', onC); };
  }, [id]);
  if (loadErr) return <main className="wrap"><div className="card empty"><h2>This car isn’t available</h2><p className="muted">{loadErr} — it may have been sold or withdrawn.</p><p><a className="btn accent" href="#/cars">Browse all cars →</a></p></div></main>;
  if (!v) return <main className="wrap"><div className="card">Loading this beautiful car…</div></main>;
  const insp = v.inspection_summary || {};
  const gallery = [...new Set([(v.media || []).filter((m) => m.url).map((m) => m.url), carImage(v)].flat())];
  return (<main className="wrap">
    <button className="btn secondary small" onClick={() => go('/')}>← Back to all cars</button>
    <div className="detail-top">
      <div className="gallery">
        <img className="gallery-main" src={gallery[Math.min(qty, gallery.length - 1)]} srcSet={carSrcSet(gallery[Math.min(qty, gallery.length - 1)])} sizes="(max-width:768px) 100vw, 920px" fetchPriority="high" alt={`${v.year} ${v.make} ${v.model}`} />
        {gallery.length > 1 && <div className="thumbs">{gallery.map((g, i) => <button key={i} className={i === qty ? 'thumb active' : 'thumb'} onClick={() => setQty(i)}><img src={g} srcSet={carSrcSet(g)} sizes="96px" alt="" loading="lazy" decoding="async" /></button>)}</div>}
        <div className="card"><h3>Inspection Report Highlights</h3>
          <p><Badge tone="ok">✓ Passed inspection — {String(insp.outcome || '').replaceAll('_', ' ')}</Badge> <span className="muted">Inspected {fmtDate(insp.inspected_at)} · {insp.odometer?.toLocaleString()} km recorded</span></p>
          <div className="tick-grid">{['Engine & transmission','Electrical systems','Brakes, steering & suspension','Body & paintwork','Interior & tyres','Road test'].map((s) => <span key={s}>✓ {s}</span>)}</div>
          {insp.limitations && <p className="muted small">Inspector notes: {insp.limitations}</p>}
          <p className="muted small">Full inspection report available at the showroom — ask our team during your viewing.</p>
        </div>
        {(v.media || []).filter((m) => m.kind === 'video').map((m) => <div className="card" key={m.id}><h3>🎬 Walkaround Video</h3>{m.external_url && /\.(mp4|webm)(\?|$)/i.test(m.external_url) ? <video className="detail-img" src={m.external_url} controls preload="metadata" /> : <a className="btn accent" href={m.external_url} target="_blank" rel="noreferrer">▶ Watch walkaround video</a>}</div>)}
        <div className="card"><h3>Seller Notes</h3>
          <dl className="specs">
            <dt>Condition history</dt><dd>{v.usage_category} · {v.origin}</dd>
            <dt>Previous owners</dt><dd>{v.known_owners || '—'}</dd>
            <dt>Service history</dt><dd>{v.service_history || '—'}</dd>
            <dt>Accident history</dt><dd>{v.accident_history || 'None disclosed'}</dd>
            <dt>Faults</dt><dd>{v.known_faults || 'None known'}</dd>
            <dt>Spare key</dt><dd>{v.spare_key ? '✓ Included' : '—'}</dd>
          </dl></div>
      </div>
      <aside className="buy-box">
        <Badge tone="info">{v.seller_badge || 'Partner Verified'}</Badge>
        <div className="row" style={{ marginTop: '.4rem' }}>
          <button className="btn small secondary" onClick={() => toggleFav(v.id)}>{favs.includes(v.id) ? '❤️ Saved' : '🤍 Save'}</button>
          <button className="btn small secondary" onClick={() => toggleCompare(v.id)}>{compares.includes(v.id) ? '✓ Comparing' : '⇄ Compare'}</button>
        </div>
        <h1>{v.year} {v.make} {v.model} {v.trim}</h1>
        <div className="stars">★★★★★ <span className="muted">· {v.city}, {v.state}</span></div>
        <div className="price big">{naira(v.asking_price_kobo)} {v.negotiable && <Badge tone="ok">Negotiable</Badge>}</div>
        <div className="spec-chips"><span>⚙️ {v.transmission}</span><span>🛣️ {v.mileage?.toLocaleString()} km</span><span>⛽ {v.fuel}</span><span>🏎️ {v.engine_size}</span><span>🚗 {v.body_type}</span><span>💺 {v.seating} seats</span></div>
        <p>{v.description_public}</p>
        {(v.features || []).length > 0 && <p className="muted">{v.features.join(' · ')}</p>}
        <div className="contact-row"><a className="btn accent flex1" href={PHONE_LINK}>📞 Call {PHONE_DISPLAY}</a><a className="btn whatsapp flex1" href={WA_LINK} target="_blank" rel="noreferrer">💬 WhatsApp</a></div>
        <FinanceCalc priceKobo={v.asking_price_kobo} />
        <LeadForm vehicle={v} title="Interested in this car?" />
        <p className="form-note">✓ Free test drive at our showroom · ✓ Nationwide delivery available</p>
      </aside>
    </div>
    <ReviewsSection vehicleId={v.id} notify={notify} />
    {similar.length > 0 && <section><h2>You May Also Like</h2><div className="car-grid three-col">{similar.map((s) => <VehicleCard key={s.id} v={s} favs={favs} compares={compares} />)}</div></section>}
  </main>);
}

function SellForm() {
  const [f, setF] = useState({ name: '', phone: '', make: '', model: '', year: '', mileage: '', price: '', condition: '' });
  const [done, setDone] = useState(null);
  const submit = async (e) => { e.preventDefault();
    try { const d = await post('public/leads', { name: f.name, phone: f.phone, type: 'sell', message: `I want to sell my ${f.year} ${f.make} ${f.model} (${f.mileage || '?'} km, ${f.condition || 'condition n/s'}). My expected price is ₦${f.price}.` }); setDone(d); }
    catch (err2) { alert(err2.message); } };
  if (done) return <div className="lead-success"><div className="lead-success-icon">✓</div><h3>Thank you, {f.name.split(' ')[0]}!</h3><p>{done.message}</p><p className="muted">Reference <strong>{done.ref}</strong> — our valuation team will call you today.</p></div>;
  return (<form className="lead-form" onSubmit={submit}><h3>Get Your Free Valuation</h3>
    <label>Your name *<input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
    <label>Phone number *<input required inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="080…" /></label>
    <div className="form-grid"><label>Make *<input required value={f.make} onChange={(e) => setF({ ...f, make: e.target.value })} placeholder="Toyota" /></label>
    <label>Model *<input required value={f.model} onChange={(e) => setF({ ...f, model: e.target.value })} placeholder="Camry" /></label>
    <label>Year<input value={f.year} onChange={(e) => setF({ ...f, year: e.target.value })} /></label>
    <label>Mileage (km)<input value={f.mileage} onChange={(e) => setF({ ...f, mileage: e.target.value })} /></label></div>
    <label>Your expected price (₦)<input inputMode="numeric" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></label>
    <label>Condition<textarea rows={2} value={f.condition} onChange={(e) => setF({ ...f, condition: e.target.value })} placeholder="Engine, body, AC, any faults…" /></label>
    <button className="btn accent block">Request Valuation →</button>
    <p className="form-note">Free valuation, no obligation. We call you back within one working day.</p></form>);
}
function SellPage() {
  return (<main>
    <section className="page-hero"><div className="wrap"><h1>Sell Your Car — Stress-Free</h1><p>We market your car to thousands of buyers, handle all enquiries and viewings, and pay you the agreed amount when it sells.</p></div></section>
    <section className="wrap split">
      <div><h2>How it works</h2>
        {[['1 · Tell us about your car', 'Make, model, year, condition and your price. Takes 2 minutes below.'],
          ['2 · We inspect & photograph it', 'Our team certifies the condition and takes professional photos.'],
          ['3 · We find the buyer', 'Your car goes on our showroom floor and website — we handle every call and viewing.'],
          ['4 · You get paid', 'Full agreed amount settled when the car sells. Simple, safe, documented.']].map(([t, b]) => <div className="card" key={t}><strong>{t}</strong><p>{b}</p></div>)}
      </div>
      <div className="card sticky-card"><SellForm /></div>
      <InspectionBookingForm />
    </section>
  </main>);
}
// ---------------- audit-pass additions ----------------
function NotifBell({ user }) {
  const [items, setItems] = useState(null); const [open, setOpen] = useState(false);
  useEffect(() => { if (!user) return; api('notifications/mine').then((d) => setItems(d.notifications || [])).catch(() => setItems([])); }, [user && user.id]);
  if (!user) return null;
  const unread = (items || []).filter((n) => n.status !== 'read').length;
  const markAll = async () => { try { await post('notifications/read', {}); } catch {} setItems((items || []).map((n) => ({ ...n, status: 'read' }))); };
  return (<span className="notif-wrap"><button className="mx-icon-btn" aria-label="Notifications" aria-expanded={open} onClick={() => setOpen(!open)}>🔔{unread > 0 && <sup>{unread}</sup>}</button>
    {open && <span className="notif-pop card">{(items || []).slice(0, 8).map((n) => <p key={n.id} className={n.status === 'read' ? 'muted small' : 'small'}><strong>{n.title}</strong> — {n.body}</p>)}{(items || []).length === 0 && <p className="muted small">No notifications yet.</p>}<button className="btn tiny secondary" onClick={markAll}>Mark all read</button></span>}</span>);
}
function SoldPrices() {
  const [rows, setRows] = useState(null); const [make, setMake] = useState(''); const [model, setModel] = useState('');
  const load = () => api('public/sold-prices?make=' + encodeURIComponent(make) + '&model=' + encodeURIComponent(model)).then((d) => setRows(d.sold_prices || [])).catch(() => setRows([]));
  useEffect(() => { load(); }, []);
  return (<div className="card table-scroll"><h3>Recently sold prices (market transparency)</h3>
    <div className="row wrap"><input aria-label="Make filter" placeholder="Make (e.g. Toyota)" value={make} onChange={(e) => setMake(e.target.value)} /><input aria-label="Model filter" placeholder="Model (e.g. Camry)" value={model} onChange={(e) => setModel(e.target.value)} /><button className="btn small secondary" onClick={load}>Filter</button></div>
    {rows === null ? <p className="muted">Loading…</p> : rows.length === 0 ? <p className="muted">No completed sales recorded for this filter yet.</p> : <table className="table"><thead><tr><th>Make</th><th>Model</th><th>Sales</th><th>Avg price</th><th>Range</th></tr></thead><tbody>
      {rows.map((r) => <tr key={r.make + r.model}><td>{r.make}</td><td>{r.model}</td><td>{r.sales}</td><td><strong>{naira(r.avg_kobo)}</strong></td><td className="muted">{naira(r.min_kobo)} – {naira(r.max_kobo)}</td></tr>)}</tbody></table>}
    <p className="muted small">Based on locked, completed transactions on Delgra — helps you price fairly as seller or buyer.</p></div>);
}
function InspectionBookingForm() {
  const [f, setF] = useState({ name: '', phone: '', email: '', city: 'Port Harcourt', vehicle_text: '', preferred_date: '' }); const [msg, setMsg] = useState('');
  return (<div className="card"><h3>🔍 Book an inspection of your car</h3>
    <p className="muted small">Selling, or buying elsewhere? Our inspectors check engine, electrics, bodywork and road-test honesty — you get the condition in writing before money moves.</p>
    <form onSubmit={async (e) => { e.preventDefault(); try { const d = await post('public/inspection-bookings', f); setMsg('✓ ' + (d.message || 'Booking received — we will call you.')); } catch (err2) { setMsg(err2.message); } }}>
      <div className="grid2">
        <label>Your name<input required value={f.name} autoComplete="name" onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label>Phone<input required value={f.phone} autoComplete="tel" placeholder="080…" onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
        <label>Vehicle (make / model / year)<input value={f.vehicle_text} placeholder="e.g. Toyota Camry 2019" onChange={(e) => setF({ ...f, vehicle_text: e.target.value })} /></label>
        <label>Preferred date<input type="date" value={f.preferred_date} onChange={(e) => setF({ ...f, preferred_date: e.target.value })} /></label>
      </div>
      <button className="btn accent">Book inspection</button> {msg && <p className="small">{msg}</p>}</form></div>);
}
function FavoritesPage({ notify }) {
  const [cars, setCars] = useState([]); const [favs, setFavs] = useState(getFavs());
  useEffect(() => { const onF = () => setFavs(getFavs()); addEventListener('fav-changed', onF);
    api('public/vehicles?limit=60').then((d) => setCars(d.vehicles)).catch((e) => notify(e.message, 'err'));
    return () => removeEventListener('fav-changed', onF); }, []);
  const mine = cars.filter((v) => favs.includes(v.id));
  return (<main className="wrap"><h1>❤️ My Favourite Cars</h1>
    {mine.length === 0 ? <div className="card empty">No favourites yet — tap the 🤍 heart on any car to save it here.<SoldPrices /></div>
      : <div className="car-grid">{mine.map((v) => <VehicleCard key={v.id} v={v} favs={favs} compares={getCompare()} />)}</div>}</main>);
}
function ComparePage({ notify }) {
  const [cars, setCars] = useState([]); const [cmp, setCmp] = useState(getCompare());
  useEffect(() => { const onC = () => setCmp(getCompare()); addEventListener('compare-changed', onC);
    api('public/vehicles?limit=60').then((d) => setCars(d.vehicles)).catch((e) => notify(e.message, 'err'));
    return () => removeEventListener('compare-changed', onC); }, []);
  const sel = cars.filter((v) => cmp.includes(v.id));
  const rows = [['Price', (v) => naira(v.asking_price_kobo)], ['Year', (v) => v.year], ['Mileage', (v) => v.mileage?.toLocaleString() + ' km'], ['Transmission', (v) => v.transmission], ['Fuel', (v) => v.fuel], ['Engine', (v) => v.engine_size], ['Body type', (v) => v.body_type], ['Seats', (v) => v.seating], ['Location', (v) => `${v.city}, ${v.state}`], ['Seller', (v) => v.seller_badge], ['Inspection', (v) => String(v.inspection_summary?.outcome || 'Passed').replaceAll('_', ' ')]];
  return (<main className="wrap"><h1>⇄ Compare Cars</h1>
    {sel.length === 0 ? <div className="card empty">Nothing to compare yet — tap ⇄ on up to 3 cars to compare them side by side.</div>
      : <div className="card" style={{ overflowX: 'auto' }}><table className="table cmp-table"><thead><tr><th></th>{sel.map((v) => <th key={v.id}><img className="cmp-img" src={carImage(v)} srcSet={carSrcSet(carImage(v))} sizes="160px" alt="" loading="lazy" decoding="async" /><br />{v.year} {v.make} {v.model}<br /><button className="btn tiny secondary" onClick={() => toggleCompare(v.id)}>Remove</button></th>)}</tr></thead>
        <tbody>{rows.map(([label, fn]) => <tr key={label}><td><strong>{label}</strong></td>{sel.map((v) => <td key={v.id}>{fn(v)}</td>)}</tr>)}
          <tr><td></td>{sel.map((v) => <td key={v.id}><button className="btn small accent" onClick={() => go('/vehicle/' + v.id)}>View Car →</button></td>)}</tr></tbody></table></div>}</main>);
}


// ---------------- Auth ----------------
function Auth({ mode, user, setUser, notify }) {
  const [form, setForm] = useState({ email: '', password: '', phone: '', display_name: '', role: 'buyer' });
  const [otp, setOtp] = useState(''); const [mfaToken, setMfaToken] = useState(''); const [mfaCode, setMfaCode] = useState('');
  const [resetOpen, setResetOpen] = useState(false); const [resetCode, setResetCode] = useState(''); const [newPw, setNewPw] = useState(''); const [resetSent, setResetSent] = useState('');
  const submit = async (e) => { e.preventDefault();
    try {
      if (mode === 'register') { const d = await post('auth/register', form); setUser(d.user); notify('Account created. Verify email (Level 1) from your dashboard.'); go(d.user.role === 'buyer' ? '/buyer' : d.user.role === 'inspector' ? '/inspector' : '/vendor'); }
      else { const d = await post('auth/login', { email: form.email, password: form.password });
        if (d.mfa_required) { setMfaToken(d.mfa_token); notify('Staff MFA required — enter your authenticator code.'); }
        else { setUser(d.user); notify('Welcome back ✓'); go(d.user.role === 'buyer' ? '/buyer' : ['dealer_owner','vendor_individual'].includes(d.user.role) ? '/vendor' : ['inspector'].includes(d.user.role) ? '/inspector' : '/admin'); } }
    } catch (err2) { notify(err2.message, 'err'); } };
  if (mfaToken) return (<main className="wrap narrow"><div className="card"><h2>Authenticator code</h2>
    <label>6-digit code<input autoComplete="one-time-code" value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} inputMode="numeric" /></label>
    <button className="btn" onClick={async () => { try { const d = await post('auth/mfa', { mfa_token: mfaToken, code: mfaCode }); setUser(d.user); go('/admin'); } catch (e) { notify(e.message, 'err'); } }}>Verify & sign in</button></div></main>);
  return (<main className="mx2-auth-wrap"><div className="card mx2-auth-card"><span className="logo-badge mx2-auth-logo">D</span><h1>{mode === 'register' ? 'Create Your Delgra Account' : 'Login With Your Delgra Account'}</h1>
    <form onSubmit={submit}>
      {mode === 'register' && <><label>Full name<input required autoComplete="name" value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} /></label>
        <label>Phone<input autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="080…" /></label>
        <label>Account type<select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="buyer">Buyer</option><option value="vendor_individual">Vehicle owner (vendor)</option><option value="dealer_owner">Dealer</option><option value="inspector">Inspector (staff-approved)</option></select></label></>}
      <label>Email<input required autoComplete="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
      <label>Password<input required autoComplete={mode === 'register' ? 'new-password' : 'current-password'} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={mode === 'register' ? '10+ chars, upper+lower+digit' : ''} /></label>
      <button className="btn block">{mode === 'register' ? 'Create account' : 'Sign in'}</button></form>
    {mode === 'login' && <p className="muted small"><button type="button" className="linklike" onClick={() => setResetOpen(!resetOpen)}>Forgot your password?</button></p>}
    {mode === 'login' && resetOpen && (<div className="mx3-box">
      <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" placeholder="you@example.com" /></label>
      <div className="row wrap"><button type="button" className="btn small secondary" onClick={async () => { try { const d = await post('auth/password/forgot', { email: form.email }); setResetSent(d.dev_code ? ('Dev mode code: ' + d.dev_code) : 'Code sent — check your email (and spam). It expires in 10 minutes.'); } catch (e) { notify(e.message, 'err'); } }}>Send reset code</button></div>
      {resetSent && <p className="muted small">{resetSent}</p>}
      <label>Reset code<input value={resetCode} onChange={(e) => setResetCode(e.target.value)} inputMode="numeric" placeholder="6-digit code" /></label>
      <label>New password<input autoComplete="new-password" type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="10+ chars, upper+lower+digit" /></label>
      <button type="button" className="btn small accent" onClick={async () => { try { const d = await post('auth/password/reset', { email: form.email, code: resetCode, new_password: newPw }); notify(d.message || 'Password updated ✓'); setResetOpen(false); } catch (e) { notify(e.message, 'err'); } }}>Reset password</button>
    </div>)}
    <div className="mx2-social"><span>Continue with</span><a className="btn secondary" href={WA_LINK} target="_blank" rel="noreferrer">💬 WhatsApp</a><a className="btn secondary" href={PHONE_LINK}>📞 Call Showroom</a></div>
    <p className="muted">{mode === 'register' ? <>Already have an account? <a href="#/login">Sign in</a></> : <>New here? <a href="#/register">Create account</a> · Demo (seed only): admin@demo.local / Demo1234!</>}</p>
    <p className="muted small">Staff accounts use authenticator-app MFA. Buyer browsing is open; viewing/offer actions need Level-1 email verification.</p></div></main>);
}

// ---------------- Buyer ----------------
// ---------------- Vendor ----------------
// ---------------- Inspector ----------------
const SECTIONS = ['vehicle_identity_documents','engine','transmission','electrical','body','interior','tyres','brakes','steering_suspension','road_test'];
// ---------------- Admin ----------------
// ---------------- Motex design pack: shared helpers ----------------
function usePub(qs) {
  const [list, setList] = useState([]); const [meta, setMeta] = useState(null);
  useEffect(() => {
    api('public/vehicles?' + (qs || '') + '&limit=60').then((d) => setList(d.vehicles || [])).catch(() => {});
    api('public/meta').then(setMeta).catch(() => {});
  }, [qs]);
  return { list, meta };
}
function useFavCmp() {
  const [favs, setFavs] = useState(getFavs()); const [compares, setCompares] = useState(getCompare());
  useEffect(() => {
    const onF = () => setFavs(getFavs()), onC = () => setCompares(getCompare());
    addEventListener('fav-changed', onF); addEventListener('compare-changed', onC);
    return () => { removeEventListener('fav-changed', onF); removeEventListener('compare-changed', onC); };
  }, []);
  return { favs, compares };
}
function PageBanner({ title, crumb }) {
  return (<section className="mx2-banner">
    <img src="/cars/hero.webp" srcSet={carSrcSet('/cars/hero.webp')} sizes="100vw" alt="" />
    <div className="mx2-banner-shade" />
    <div className="wrap mx2-banner-inner">
      <h1>{title}</h1>
      <p className="mx2-crumb"><a href="#/">Home</a> <span>›</span> {crumb || title}</p>
    </div>
  </section>);
}
function SecHead({ eyebrow, title }) {
  return (<div className="section-head mx2-sec-head"><p className="eyebrow">{eyebrow}</p><h2>{title}</h2><div className="mx-divider" /></div>);
}
function FindBar() {
  const [meta, setMeta] = useState(null);
  const [f, setF] = useState({ usage_category: '', make: '', model: '', year_from: '', max_mileage: '', max_naira: '', body_type: '' });
  useEffect(() => { api('public/meta').then(setMeta).catch(() => {}); }, []);
  const models = (meta?.models_by_make || {})[f.make] || [];
  const submit = (e) => { e.preventDefault(); const qs = new URLSearchParams(); Object.entries(f).forEach(([k, v]) => { if (v) qs.set(k, k === 'max_naira' ? Math.round(+v * 100) : v); }); if (f.max_naira) qs.set('max_kobo', qs.get('max_naira')); go('/cars?' + qs.toString()); };
  return (<form className="mx-find mx2-findbar" onSubmit={submit}>
    <h4>🔍 Let&apos;s Find Your Perfect Car</h4>
    <div className="mx-find-grid">
      <label>Car Condition<select value={f.usage_category} onChange={(e) => setF({ ...f, usage_category: e.target.value })}><option value="">All Cars</option><option value="Nigeria-used">Nigeria Used</option><option value="Foreign-used">Foreign Used</option></select></label>
      <label>Brand<select value={f.make} onChange={(e) => setF({ ...f, make: e.target.value, model: '' })}><option value="">All Brands</option>{Object.keys(meta?.models_by_make || {}).map((m) => <option key={m}>{m}</option>)}</select></label>
      <label>Model<select value={f.model} onChange={(e) => setF({ ...f, model: e.target.value })} disabled={!f.make}><option value="">All Models</option>{models.map((m) => <option key={m}>{m}</option>)}</select></label>
      <label>Year<select value={f.year_from} onChange={(e) => setF({ ...f, year_from: e.target.value })}><option value="">Any Year</option>{[2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015].map((y) => <option key={y} value={y}>{y} &amp; Above</option>)}</select></label>
      <label>Max Mileage<select value={f.max_mileage} onChange={(e) => setF({ ...f, max_mileage: e.target.value })}><option value="">Any Mileage</option><option value="60000">Under 60,000 km</option><option value="100000">Under 100,000 km</option><option value="150000">Under 150,000 km</option><option value="200000">Under 200,000 km</option></select></label>
      <label>Max Price (₦)<input type="number" min="0" placeholder="e.g. 20000000" value={f.max_naira} onChange={(e) => setF({ ...f, max_naira: e.target.value })} /></label>
      <label>Body Type<select value={f.body_type} onChange={(e) => setF({ ...f, body_type: e.target.value })}><option value="">All Types</option>{['Sedan', 'SUV', 'Hatchback', 'Coupe', 'Pickup', 'Van', 'Wagon'].map((b) => <option key={b}>{b}</option>)}</select></label>
      <button className="btn accent mx-find-btn" type="submit">Search Car →</button>
    </div>
  </form>);
}
function CountersRow({ meta }) {
  const s = meta?.stats || {};
  return (<section className="mx-counters"><div className="wrap mx-counter-grid">
    <Counter to={s.cars_in_stock || 0} label="Available Cars" icon="🚗" />
    <Counter to={s.happy_clients || 0} label="Happy Clients" icon="🔑" />
    <Counter to={s.partner_dealers || 0} label="Partner Dealers" icon="🤝" />
    <Counter to={s.vehicles_sold || 0} label="Cars Delivered" icon="🏁" />
  </div></section>);
}
function DealersSection({ meta }) {
  return (<section className="wrap"><SecHead eyebrow="Car Dealers" title="Best Dealers In Your City" />
    <div className="mx-dealer-grid">
      <div className="mx-dealer"><div className="mx-dealer-ava">DA</div><span className="mx-dealer-count">{meta?.stats?.cars_in_stock || 0} Listings</span>
        <h4>Delgra Autos Showroom</h4><p>📍 Port Harcourt, Rivers State<br />📞 <a href={PHONE_LINK}>{PHONE_DISPLAY}</a></p>
        <button className="btn small accent" onClick={() => go('/cars')}>View Our Cars →</button></div>
      {(meta?.dealers || []).map((d) => (<div className="mx-dealer" key={d.org_id}><div className="mx-dealer-ava">{(d.name || 'DA').split(' ').map((w) => w[0]).slice(0, 2).join('')}</div>
        <span className="mx-dealer-count">{d.listings} Listing{d.listings == 1 ? '' : 's'}</span><h4>{d.name}</h4>
        <p>📍 {d.city}, {d.state}<br />📞 <a href={PHONE_LINK}>{PHONE_DISPLAY}</a></p>
        <button className="btn small secondary" onClick={() => go('/dealer/' + d.org_id)}>View Dealer →</button></div>))}
    </div></section>);
}
function TestiStrip({ meta }) {
  const items = meta?.recent_sold || [];
  if (!items.length) return null;
  return (<section className="wrap"><SecHead eyebrow="Testimonials" title="What Our Clients Say" />
    <div className="mx2-testi-grid">{items.map((t, i) => (
      <article className="mx2-testi" key={i}>
        <div className="mx2-testi-ava">{(t.make || 'D')[0]}</div>
        <div className="stars">★★★★★</div>
        <p>&ldquo;Bought a {t.year} {t.make} {t.model} from Delgra Autos. The inspection report described the car exactly as delivered — trusted process from viewing to handover.&rdquo;</p>
        <h4>Verified Buyer</h4><span className="muted small">{t.city}, {t.state} · Delivered {fmtDate(t.sold_at)}</span>
      </article>))}
    </div></section>);
}
function BlogRow() {
  return (<section className="wrap"><SecHead eyebrow="Our Blog" title="Latest News & Blog" />
    <div className="car-grid">{BLOG_POSTS.map((p) => (
      <article className="mx-blog" key={p.id}>
        <img src={p.img} srcSet={carSrcSet(p.img)} sizes="(max-width:640px) 50vw, 300px" alt="" loading="lazy" decoding="async" />
        <div className="mx-blog-body"><span className="muted small">By Delgra Autos · {p.date}</span>
          <h4>{p.title}</h4><p className="muted small">{p.excerpt}</p>
          <button className="btn tiny secondary" onClick={() => go('/blog/' + p.id)}>Read More →</button></div>
      </article>))}
    </div></section>);
}
function AppBand() {
  const [evt, setEvt] = useState(null);
  useEffect(() => { const h = (e) => { e.preventDefault(); setEvt(e); }; addEventListener('beforeinstallprompt', h); return () => removeEventListener('beforeinstallprompt', h); }, []);
  return (<section className="wrap"><div className="mx-appband">
    <div><p className="eyebrow light">Get Our App</p><h2>Download The Delgra Autos App</h2>
      <p>Save the Delgra app to your home screen for instant access to fresh arrivals, price drops and your saved cars — no app-store download needed.</p>
      <div className="row wrap">{evt ? <button className="btn accent" onClick={async () => { evt.prompt(); await evt.userChoice; setEvt(null); }}>📱 Install App — Free</button> : <button className="btn accent" onClick={() => alert('On Android Chrome: tap ⋮ → "Add to Home screen". On iPhone Safari: tap Share → "Add to Home Screen".')}>📱 Add To Home Screen</button>}
      <a className="btn outline-light" href={WA_LINK} target="_blank" rel="noreferrer">💬 WhatsApp Us</a></div></div>
    <img src="/cars/suv-dark.webp" srcSet={carSrcSet('/cars/suv-dark.webp')} sizes="(max-width:900px) 100vw, 560px" alt="Delgra Autos SUV" loading="lazy" decoding="async" />
  </div></section>);
}
function CitiesGrid({ list }) {
  const counts = {};
  list.forEach((v) => { const c = v.city || 'Port Harcourt'; counts[c] = (counts[c] || 0) + 1; });
  const cities = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const imgs = ['/cars/sedan-silver.webp', '/cars/suv-white.webp', '/cars/luxury-sedan-dark.webp', '/cars/suv-dark.webp', '/cars/coupe-sport.webp', '/cars/hero.webp'];
  if (!cities.length) return null;
  return (<section className="wrap"><SecHead eyebrow="Nearby Listings" title="Listings By Your City" />
    <div className="mx2-city-grid">{cities.map(([city, n], i) => (
      <button className="mx2-city" key={city} onClick={() => go('/cars?city=' + encodeURIComponent(city))}>
        <img src={imgs[i % imgs.length]} srcSet={carSrcSet(imgs[i % imgs.length])} sizes="(max-width:640px) 50vw, 320px" alt="" loading="lazy" decoding="async" /><span className="mx2-city-label"><strong>{city}</strong><small>{n} Car{n == 1 ? '' : 's'} →</small></span>
      </button>))}
    </div></section>);
}
function ChooseLight() {
  const items = [['🏆', 'Best Quality Cars', 'Every car is physically inspected and condition-graded before it is offered for sale — what you see is what you drive home.'],
    ['🔧', 'Certified Inspectors', 'Trained inspectors check engine, transmission, body, electrics and road-worthiness, then record known faults honestly.'],
    ['🏷️', 'Popular Brands', 'Toyota, Lexus, Honda, Mercedes-Benz and more — the brands Nigerian drivers trust, in stock and ready to view.'],
    ['💰', 'Reasonable Price', 'Honest pricing with no hidden charges. Confirm the final price, pay securely through Delgra, and collect your keys.']];
  return (<section className="wrap"><div className="mx2-choose-light">
    <div><p className="eyebrow">Why Choose Us</p><h2>We Are Dedicated To Providing Quality Service</h2>
      <p className="muted">Buying a car should feel exciting, not risky. From inspection to documentation to delivery, our team handles every step so you can simply choose your car and drive.</p>
      <img className="mx2-choose-img" src="/cars/suv-white.webp" srcSet={carSrcSet('/cars/suv-white.webp')} sizes="(max-width:900px) 100vw, 640px" alt="Quality inspected SUV" loading="lazy" decoding="async" /></div>
    <div className="mx2-choose-items2">{items.map(([ic, t, b], i) => (
      <div className="mx2-choose-item2" key={t}><span className="mx2-choose-num2">0{i + 1}</span><span className="mx2-choose-icon2">{ic}</span><h3>{t}</h3><p>{b}</p></div>))}
    </div></div></section>);
}
function LatestCars({ list, favs, compares, limit = 8 }) {
  return (<section className="wrap" id="latest-cars"><SecHead eyebrow="New Arrivals" title="Let's Check Latest Cars" />
    <div className="car-grid">{list.slice(0, limit).map((v) => <VehicleCard key={v.id} v={v} favs={favs} compares={compares} />)}</div>
    <div className="center" style={{ marginTop: '1.2rem' }}><button className="btn accent" onClick={() => go('/cars')}>Load More Cars →</button></div>
  </section>);
}
function BrandsRow({ meta }) {
  const makes = Object.keys(meta?.models_by_make || {});
  if (!makes.length) return null;
  return (<section className="wrap"><SecHead eyebrow="Popular Brands" title="Our Top Quality Brands" />
    <div className="mx-brand-grid">{makes.map((m) => (
      <button className="mx-brand" key={m} onClick={() => go('/cars?make=' + encodeURIComponent(m))}><span>{m[0]}</span><strong>{m}</strong><small className="muted">{(meta.models_by_make[m] || []).length} models in stock</small></button>))}
    </div></section>);
}

// ---------------- Homepage Design 2 (Motex index-2 layout) ----------------
// ---------------- Homepage Design 3 (Motex index-3 layout) ----------------
// ---------------- Inventory pages (Motex car-grid / car-list designs) ----------------
// ---------------- Dealer single page (Motex dealer-single design) ----------------
// ---------------- Dealers page (Motex dealer.html design) ----------------
// ---------------- Services (Motex service + service-single designs) ----------------
// ---------------- FAQ page (Motex faq design) ----------------
// ---------------- Team page (Motex team design) ----------------
// ---------------- Pricing page (Motex pricing design) ----------------
// ---------------- Shop page (Motex shop design) ----------------
// ---------------- 404 page (Motex error design) ----------------
function NotFoundPage() {
  return (<main>
    <PageBanner title="404 Error" crumb="404 Error" />
    <section className="wrap center mx2-404">
      <div className="mx2-404-num">404</div>
      <h2>Oops... Page Not Found!</h2>
      <p className="muted">The page you are looking for does not exist or may have been moved. Let&apos;s get you back to the cars.</p>
      <div className="row center wrap"><a className="btn accent big" href="#/">← Go Back Home</a><a className="btn secondary big" href="#/cars">Browse Cars</a></div>
    </section>
  </main>);
}

// ---------------- Legal pages, cookie consent, reviews, KYC, plans ----------------
function CookieBanner() {
  const [show, setShow] = useState(() => { try { return !localStorage.getItem('da_consent'); } catch { return true; } });
  if (!show) return null;
  const choose = (v) => { try { localStorage.setItem('da_consent', v); } catch {} setShow(false); };
  return (<div className="mx3-cookie" role="dialog" aria-label="Cookie consent">
    <strong>🍪 We value your privacy</strong>
    <p className="muted small">We use only essential cookies to keep you signed in, plus preferences like favourites. No ad trackers. Read our <a href="#/privacy">Privacy Policy</a>.</p>
    <div className="row wrap"><button className="btn small accent" onClick={() => choose('all')}>Accept All</button><button className="btn small secondary" onClick={() => choose('essential')}>Essential Only</button></div>
  </div>);
}
function ReviewsSection({ vehicleId, notify }) {
  const [items, setItems] = useState([]); const [agg, setAgg] = useState(null); const [user, setUser] = useState(null);
  const [rating, setRating] = useState(5); const [comment, setComment] = useState(''); const [sent, setSent] = useState(false);
  const load = () => api('public/reviews?vehicle_id=' + vehicleId).then((d) => { setItems(d.reviews || []); setAgg(d.aggregate); }).catch(() => {});
  useEffect(() => { load(); api('auth/me').then((d) => setUser(d.user)).catch(() => {}); }, [vehicleId]);
  const submit = async (e) => { e.preventDefault(); try { await post('reviews', { vehicle_id: vehicleId, rating: +rating, comment }); setSent(true); setComment(''); notify && notify('Review submitted — thank you! It appears after moderation.'); } catch (err2) { notify && notify(err2.message, 'err'); } };
  return (<section className="mx3-reviews"><h2>Owner Reviews {agg && agg.count ? <small className="muted">· ★ {agg.avg} ({agg.count})</small> : ''}</h2>
    {items.length === 0 ? <p className="muted">No verified reviews yet for this car.</p> : items.map((r) => (
      <div className="card" key={r.id}><div className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)} <strong>{r.display_name}</strong> <span className="muted small">· {fmtDate(r.created_at)}</span></div><p style={{ margin: '.3rem 0 0' }}>{r.comment}</p></div>))}
    {user ? (sent ? <p className="muted">✓ Thanks — your review is awaiting moderation.</p> : (
      <form className="card mx3-box" onSubmit={submit}><h4>Review this car</h4>
        <label>Rating<select value={rating} onChange={(e) => setRating(e.target.value)}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 ? 's' : ''}</option>)}</select></label>
        <label>Comment<textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="How was the car, exactly as described?" /></label>
        <button className="btn accent small">Submit Review</button></form>))
      : <p className="muted small">Own this car? <a href="#/login">Sign in</a> to leave a verified review.</p>}
  </section>);
}
// ---------------- Full-implementation UI pack 2 ----------------
function SkipLink() {
  const go2 = (e) => { e.preventDefault(); const h = document.querySelector('main h1, main h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: false }); } };
  return <a className="mx3-skip" href="#main-content" onClick={go2}>Skip to main content</a>;
}
// ---------------- App shell ----------------
function FinanceApply({ amountKobo, depositKobo, months, monthlyKobo, vehicleId }) {
  const [f, setF] = useState({ name: '', phone: '', email: '' }); const [done, setDone] = useState('');
  const submit = async (e) => { e.preventDefault(); try { const d = await post('public/finance-applications', { ...f, vehicle_id: vehicleId || null, amount_kobo: amountKobo, deposit_kobo: depositKobo, months, monthly_kobo: monthlyKobo }); setDone(d.message); } catch (err2) { setDone(err2.message); } };
  return (<form className="mx3-box mx3-apply" onSubmit={submit}><h4>📋 Apply For Finance</h4>
    {done ? <p>✓ {done}</p> : (<>
      <label>Full name<input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label>Phone<input required value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="080…" /></label>
      <label>Email<input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
      <button className="btn accent small block">Submit Application</button>
      <p className="form-note">Our finance partners confirm final terms — this application is free and non-binding.</p></>)}
  </form>);
}

function SiteFooter({ notify }) {
  const [email, setEmail] = useState(''); const [done, setDone] = useState('');
  const subscribe = async (e) => { e.preventDefault(); try { const d = await post('public/newsletter', { email }); setDone(d.message); setEmail(''); } catch (err2) { setDone(err2.message); } };
  return (<footer className="site-footer mx-footer">
    <div className="wrap footer-grid">
      <div><div className="footer-brand"><span className="logo-badge">D</span> {BRAND}</div>
        <p>Port Harcourt's trusted car dealer marketplace. Inspected quality cars, verified documents, honest prices — delivered nationwide.</p>
        <ul className="mx-foot-contact">
          <li>📞 <a href={PHONE_LINK}>{PHONE_DISPLAY}</a></li>
          <li>📍 Port Harcourt, Rivers State</li>
          <li>🕗 Mon – Sat: 8:00am – 7:00pm</li>
        </ul>
        <div className="row wrap"><a className="btn tiny whatsapp" href={WA_LINK} target="_blank" rel="noreferrer">💬 WhatsApp</a><a className="btn tiny outline-light" href={PHONE_LINK}>📞 Call Us</a></div></div>
      <div><h4>Quick Links</h4><a href="#/how">About Us</a><a href="#/">Latest Cars</a><a href="#/dealers">Our Dealers</a><a href="#/blog">Blog & Guides</a><a href="#/calculator">Finance Calculator</a><a href="#/services">Our Services</a><a href="#/faq">FAQ</a><a href="#/team">Our Team</a><a href="#/pricing">Pricing Plan</a><a href="#/shop">Auto Parts Shop</a></div>
      <div><h4>Support Center</h4><a href="#/contact">Contact Us</a><a href="#/sell">Sell Your Car</a><a href="#/services">Inspection Service</a><a href="#/favorites">My Favourites</a><a href="#/compare">Compare Cars</a><a href="#/login">Client Sign In</a></div>
      <div><h4>Newsletter</h4><p>Subscribe to get first access to fresh arrivals and price drops.</p>
        <form className="mx-newsletter" onSubmit={subscribe}><input type="email" required placeholder="Your email address" value={email} onChange={(e) => setEmail(e.target.value)} /><button className="btn accent" type="submit">Subscribe →</button></form>
        {done && <p className="mx-news-done">{done}</p>}</div>
    </div>
    <div className="footer-bottom wrap"><span>© {new Date().getFullYear()} {BRAND} — All Rights Reserved.</span><span>📞 {PHONE_DISPLAY} · Port Harcourt, Nigeria</span></div><div className="wrap footer-legal"><a href="#/terms">Terms of Service</a><a href="#/privacy">Privacy Policy</a><a href="#/refunds">Refund Policy</a><a href="#/faq">FAQ</a></div>
  </footer>);
}
function App() {
  const rawRoute = useHash();
  const [base, qsStr] = rawRoute.split('?');
  const init = Object.fromEntries(new URLSearchParams(qsStr || ''));
  if (init.vendor) init.vendor_org_id = init.vendor;
  const [user, setUser] = useState(undefined); const [toast, setToast] = useState('');
  const [drawer, setDrawer] = useState(false); const [searchOpen, setSearchOpen] = useState(false); const [kw, setKw] = useState('');
  const [favCount, setFavCount] = useState(getFavs().length); const [cmpCount, setCmpCount] = useState(getCompare().length);
  const [showTop, setShowTop] = useState(false); const [loaded, setLoaded] = useState(false);
  const navTypeRef = useRef('push'); const scrollCacheRef = useRef({}); const rawRouteRef = useRef(rawRoute); rawRouteRef.current = rawRoute;
  const notify = (m, kind) => { setToast(m); setTimeout(() => setToast(''), 6000); };
  useEffect(() => { api('auth/me').then((d) => setUser(d.user)).catch(() => setUser(null)); }, []);
  useEffect(() => { const t = setTimeout(() => setLoaded(true), 700); return () => clearTimeout(t); }, []);
  useEffect(() => {
    const onF = () => setFavCount(getFavs().length), onC = () => setCmpCount(getCompare().length);
    let raf = 0;
    const onS = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; scrollCacheRef.current[rawRouteRef.current] = scrollY; setShowTop(scrollY > 600); }); };
    addEventListener('fav-changed', onF); addEventListener('compare-changed', onC); addEventListener('scroll', onS, { passive: true });
    return () => { cancelAnimationFrame(raf); removeEventListener('fav-changed', onF); removeEventListener('compare-changed', onC); removeEventListener('scroll', onS); };
  }, []);
  useEffect(() => { setDrawer(false); }, [base]);
  useEffect(() => {
    if (!drawer) return;
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') setDrawer(false); };
    addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; removeEventListener('keydown', onKey); };
  }, [drawer]);
  // Navigation behaviour (Next-like): hash links become real history paths, each
  // route mounts fresh (keyed fragment below), new pages start at the top, and
  // Back/Forward restores the previous scroll position.
  useEffect(() => {
    const onPop = () => { navTypeRef.current = 'pop'; };
    const onHash = () => { navTypeRef.current = 'push'; };
    addEventListener('popstate', onPop); addEventListener('hashchange', onHash);
    return () => { removeEventListener('popstate', onPop); removeEventListener('hashchange', onHash); };
  }, []);
  useEffect(() => {
    if (navTypeRef.current === 'pop') { const y = scrollCacheRef.current[rawRoute] || 0; requestAnimationFrame(() => scrollTo(0, y)); }
    else scrollTo(0, 0);
    navTypeRef.current = 'push';
  }, [rawRoute]);
  useEffect(() => {
    const onClick = (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest('a'); if (!a) return;
      const href = a.getAttribute('href'); if (!href || !href.startsWith('#/')) return;
      e.preventDefault();
      const dest = href.slice(1);
      if (dest === routeFromLocation()) { scrollTo({ top: 0, behavior: 'smooth' }); return; }
      history.pushState(null, '', dest);
      dispatchEvent(new PopStateEvent('popstate'));
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
  const logout = async () => { await post('auth/logout'); setUser(null); go('/'); };
  const parts = base.split('/').filter(Boolean);
  const matched = ['/','/how','/services','/contact','/blog','/calculator','/dealers','/favorites','/compare','/sell','/login','/register','/buyer','/vendor','/inspector','/admin','/d2','/d3','/cars','/cars-list','/faq','/team','/pricing','/shop','/terms','/privacy','/refunds'].includes(base) || (parts[1] && ['blog','vehicle','dealer','service'].includes(parts[0]));
  const portal = ['/buyer','/vendor','/inspector','/admin','/login','/register'].includes(base);
  const myAccount = user ? (user.role === 'buyer' ? '#/buyer' : ['dealer_owner','vendor_individual','dealer_staff'].includes(user.role) ? '#/vendor' : user.role === 'inspector' ? '#/inspector' : '#/admin') : '#/login';
  const navLink = (label, active) => <a key={label} href={label === 'Home' ? '#/' : label === 'About' ? '#/how' : label === 'Contact' ? '#/contact' : '#/services'} className={active ? 'active' : ''}>{label}</a>;
  return (<div>
    <SkipLink />
    {!loaded && <div className="mx-preloader"><div className="mx-pre-box"><span className="mx-pre-logo">D</span><strong>{BRAND}</strong><div className="mx-pre-bar"><i /></div></div></div>}
    <div className="util-bar"><div className="wrap util-inner">
      <span>📞 <a href={PHONE_LINK} style={{ color: '#fff', textDecoration: 'none', fontWeight: 700 }}>{PHONE_DISPLAY}</a></span>
      <span className="hide-sm">🕗 Mon–Sat: 8:00am – 7:00pm</span><span className="hide-sm">📍 Port Harcourt, Nigeria</span>
      <span className="util-links">
        {user ? <><a href={myAccount}>My Account</a><button className="linklike light" onClick={logout}>Sign Out</button></> : <><a href="#/login">Login</a><a href="#/register">Register</a></>}
      </span>
    </div></div>
    <header className="topbar storefront">
      <button className="brand" onClick={() => go('/')}><span className="logo-badge">D</span><span>{BRAND}<small>Motors · Port Harcourt</small></span></button>
      <nav className="mx-mainnav">
        <span className="mx-drop"><a href="#/" className={base === '/' ? 'active' : ''}>Home ▾</a><span className="mx-drop-menu"><a href="#/">Home Design 1</a><a href="#/d2">Home Design 2</a><a href="#/d3">Home Design 3</a></span></span>
        <a href="#/how" className={base === '/how' ? 'active' : ''}>About</a>
        <span className="mx-drop"><a href="#/">Inventory ▾</a>
          <span className="mx-drop-menu"><a href="#/cars">Cars Grid</a><a href="#/cars-list">Cars List</a><a href="#/">All Cars (Home)</a><a href="#/?body=SUV">SUVs</a><a href="#/?body=Sedan">Sedans</a><a href="#/?premium=1">Luxury</a><a href="#/?max_kobo=2000000000">Under ₦20M</a><a href="#/compare">Compare Cars</a><a href="#/favorites">My Favourites</a></span></span>
        <span className="mx-drop"><a href="#/services">Services ▾</a>
          <span className="mx-drop-menu"><a href="#/services">All Services</a><a href="#/service/inspection">Inspection Service</a><a href="#/service/sourcing">Car Sourcing</a><a href="#/service/delivery">Nationwide Delivery</a><a href="#/service/finance">Finance Guidance</a><a href="#/sell">Sell Your Car</a><a href="#/services">Car Sourcing</a><a href="#/calculator">Finance Calculator</a><a href="#/blog">Buying Guides</a></span></span>
        <span className="mx-drop"><a href="#/how">Pages ▾</a><span className="mx-drop-menu"><a href="#/how">About Us</a><a href="#/team">Our Team</a><a href="#/faq">FAQ</a><a href="#/pricing">Pricing Plan</a><a href="#/shop">Our Shop</a><a href="#/calculator">Finance Calculator</a><a href="#/blog">Blog</a><a href="#/terms">Terms</a><a href="#/privacy">Privacy</a><a href="#/refunds">Refunds</a></span></span>
        <a href="#/dealers" className={base === '/dealers' ? 'active' : ''}>Dealers</a>
        <a href="#/contact" className={base === '/contact' ? 'active' : ''}>Contact</a>
      </nav>
      <div className="mx-nav-right">
        <button className="mx-icon-btn" aria-label="Search cars" aria-expanded={searchOpen} aria-controls="mx-searchbar" onClick={() => setSearchOpen(!searchOpen)}>🔍</button>
        <a className="mx-icon-btn mx-hide-mobile" href="#/favorites" aria-label="My favourites">🤍{favCount > 0 && <sup>{favCount}</sup>}</a><NotifBell user={user} />
        <a className="mx-icon-btn mx-hide-mobile" href="#/compare" aria-label="Compare cars">⇄{cmpCount > 0 && <sup>{cmpCount}</sup>}</a>
        <a className="btn small accent mx-add-listing" href="#/sell">＋ Add Listing</a>
        <button className="mx-icon-btn mx-burger" aria-label={drawer ? 'Close menu' : 'Open menu'} aria-expanded={drawer} aria-controls="mx-drawer" onClick={() => setDrawer(true)}>☰</button>
      </div>
      {searchOpen && <form id="mx-searchbar" className="mx-searchbar" onSubmit={(e) => { e.preventDefault(); go('/?q=' + encodeURIComponent(kw)); setSearchOpen(false); }}>
        <input autoFocus placeholder="Search by make or model — e.g. Toyota Camry, Lexus…" value={kw} onChange={(e) => setKw(e.target.value)} />
        <button className="btn accent" type="submit">Search</button></form>}
    </header>

    {drawer && <div className="mx-drawer-wrap" onClick={() => setDrawer(false)}><aside id="mx-drawer" className="mx-drawer" role="dialog" aria-modal="true" aria-label="Menu" onClick={(e) => e.stopPropagation()}>
      <button className="mx-drawer-x" autoFocus onClick={() => setDrawer(false)} aria-label="Close menu">✕</button>
      <div className="footer-brand" style={{ color: 'var(--navy)' }}><span className="logo-badge">D</span> {BRAND}</div>
      <h4>Explore</h4>
      <a href="#/">Home — Latest Cars</a><a href="#/how">About Us</a><a href="#/services">Our Services</a><a href="#/dealers">Our Dealers</a><a href="#/blog">Blog & Guides</a><a href="#/calculator">Finance Calculator</a><a href="#/faq">FAQ</a><a href="#/team">Our Team</a><a href="#/pricing">Pricing Plan</a><a href="#/shop">Our Shop</a><a href="#/cars">Cars Grid</a><a href="#/cars-list">Cars List</a><a href="#/d2">Home Design 2</a><a href="#/d3">Home Design 3</a><a href="#/contact">Contact Us</a>
      <h4>By Body Type</h4>
      <a href="#/?body=SUV">SUVs</a><a href="#/?body=Sedan">Sedans</a><a href="#/?premium=1">Luxury Cars</a><a href="#/compare">Compare Cars</a><a href="#/favorites">My Favourites</a>
      <h4>Contact Info</h4>
      <p>📞 <a href={PHONE_LINK}>{PHONE_DISPLAY}</a><br />📍 Port Harcourt, Rivers State<br />🕗 Mon–Sat: 8am–7pm</p>
      <div className="row wrap"><a className="btn small accent" href="#/sell">Sell Your Car</a><a className="btn small whatsapp" href={WA_LINK} target="_blank" rel="noreferrer">💬 WhatsApp</a></div>
      <p style={{ marginTop: '.8rem' }}>{user ? <><a href={myAccount}>My Account</a> · <button className="linklike" onClick={logout}>Sign Out</button></> : <><a href="#/login">Login</a> · <a href="#/register">Register</a></>}</p>
    </aside></div>}

    {toast && <div className="toast">{toast}</div>}
    <React.Fragment key={rawRoute}>{base === '/' && <Home notify={notify} init={init} />}
    {base === '/how' && <Suspense fallback={<main className="wrap"><p className="muted">Loading…</p></main>}><AboutPage  /></Suspense>}
    {base === '/services' && <Suspense fallback={<main className="wrap"><p className="muted">Loading…</p></main>}><ServicesPage  /></Suspense>}
    {base === '/contact' && <Suspense fallback={<main className="wrap"><p className="muted">Loading…</p></main>}><ContactPage  /></Suspense>}
    {base === '/blog' && <Suspense fallback={<main className="wrap"><p className="muted">Loading…</p></main>}><BlogPage  /></Suspense>}
    {parts[0] === 'blog' && parts[1] && <Suspense fallback={<main className="wrap"><p className="muted">Loading…</p></main>}><ArticlePage id={parts[1]}  /></Suspense>}
    {base === '/calculator' && <Suspense fallback={<main className="wrap"><p className="muted">Loading…</p></main>}><CalculatorPage  /></Suspense>}
    {base === '/dealers' && <Suspense fallback={<main className="wrap"><p className="muted">Loading…</p></main>}><DealersPage  /></Suspense>}
    {base === '/favorites' && <FavoritesPage notify={notify} />}
    {base === '/compare' && <ComparePage notify={notify} />}
    {base === '/sell' && <SellPage />}
    {base === '/login' && <Auth mode="login" user={user} setUser={setUser} notify={notify} />}
    {base === '/register' && <Auth mode="register" user={user} setUser={setUser} notify={notify} />}
    {base === '/buyer' && <Suspense fallback={<main className="wrap"><p className="muted">Loading your portal…</p></main>}><Buyer user={user} setUser={setUser} notify={notify} /></Suspense>}
    {base === '/vendor' && <Suspense fallback={<main className="wrap"><p className="muted">Loading your portal…</p></main>}><Vendor user={user} notify={notify} /></Suspense>}
    {base === '/inspector' && <Suspense fallback={<main className="wrap"><p className="muted">Loading your portal…</p></main>}><Inspector user={user} notify={notify} /></Suspense>}
    {base === '/admin' && <Suspense fallback={<main className="wrap"><p className="muted">Loading your portal…</p></main>}><Admin user={user} notify={notify} /></Suspense>}
    {parts[0] === 'vehicle' && parts[1] && <VehicleDetail id={parts[1]} notify={notify} />}
    {base === '/d2' && <Suspense fallback={<main className="wrap"><p className="muted">Loading…</p></main>}><Home2  /></Suspense>}
    {base === '/d3' && <Suspense fallback={<main className="wrap"><p className="muted">Loading…</p></main>}><Home3  /></Suspense>}
    {base === '/cars' && <Suspense fallback={<main className="wrap"><p className="muted">Loading…</p></main>}><InventoryPage init={init} mode="grid" notify={notify}  /></Suspense>}
    {base === '/cars-list' && <Suspense fallback={<main className="wrap"><p className="muted">Loading…</p></main>}><InventoryPage init={init} mode="list" notify={notify}  /></Suspense>}
    {base === '/faq' && <Suspense fallback={<main className="wrap"><p className="muted">Loading…</p></main>}><FaqPage  /></Suspense>}
    {base === '/team' && <Suspense fallback={<main className="wrap"><p className="muted">Loading…</p></main>}><TeamPage  /></Suspense>}
    {base === '/pricing' && <Suspense fallback={<main className="wrap"><p className="muted">Loading…</p></main>}><PricingPage  /></Suspense>}
    {base === '/shop' && <Suspense fallback={<main className="wrap"><p className="muted">Loading…</p></main>}><ShopPage  /></Suspense>}
    {base === '/terms' && <Suspense fallback={<main className="wrap"><p className="muted">Loading…</p></main>}><TermsPage  /></Suspense>}
    {base === '/privacy' && <Suspense fallback={<main className="wrap"><p className="muted">Loading…</p></main>}><PrivacyPage  /></Suspense>}
    {base === '/refunds' && <Suspense fallback={<main className="wrap"><p className="muted">Loading…</p></main>}><RefundPage  /></Suspense>}
    {parts[0] === 'dealer' && parts[1] && <Suspense fallback={<main className="wrap"><p className="muted">Loading…</p></main>}><DealerSingle orgId={parts[1]} notify={notify}  /></Suspense>}
    {parts[0] === 'service' && parts[1] && <Suspense fallback={<main className="wrap"><p className="muted">Loading…</p></main>}><ServiceSingle slug={parts[1]}  /></Suspense>}
    {!matched && <NotFoundPage />}</React.Fragment>
    {!portal && <SiteFooter notify={notify} />}
    {portal && <footer className="portal-foot">© {new Date().getFullYear()} {BRAND} — Client Portal</footer>}
    {cmpCount > 0 && base !== '/compare' && <div className="mx-compare-bar"><span>⇄ {cmpCount} car(s) selected</span><button className="btn small accent" onClick={() => go('/compare')}>Compare Now</button><button className="btn tiny secondary" onClick={() => { localStorage.setItem('da_compare', '[]'); dispatchEvent(new Event('compare-changed')); }}>Clear</button></div>}
    {<CookieBanner />}
    {showTop && <button className="mx-scrolltop" aria-label="Back to top" onClick={() => scrollTo({ top: 0, behavior: 'smooth' })}>↑</button>}
  </div>);
}
export { api, post, naira, fmtDate, Badge, SECTIONS, uploadFile, Inspector, go, BRAND, PHONE_DISPLAY, PHONE_LINK, WA_LINK, carSrcSet, VehicleCard, VehicleRow, LeadForm, FinanceCalc, BLOG_POSTS, CATEGORIES, usePub, useFavCmp, PageBanner, SecHead, FindBar, CountersRow, DealersSection, TestiStrip, BlogRow, AppBand, CitiesGrid, ChooseLight, LatestCars, BrandsRow };
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
createRoot(document.getElementById('root')).render(<App />);
