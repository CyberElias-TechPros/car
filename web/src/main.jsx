import React, { useEffect, useState, useCallback, useRef, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

// Portals are code-split: loaded only when a signed-in portal route is visited.
const Buyer = lazy(() => import('./portals').then((m) => ({ default: m.Buyer })));
const Vendor = lazy(() => import('./portals').then((m) => ({ default: m.Vendor })));
const Inspector = lazy(() => import('./portals').then((m) => ({ default: m.Inspector })));
const Admin = lazy(() => import('./portals').then((m) => ({ default: m.Admin })));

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
const Badge = ({ children, tone }) => <span className={`badge ${tone || ''}`}>{children}</span>;

function VehicleCard({ v, favs, compares }) {
  const isFav = favs.includes(v.id), isCmp = compares.includes(v.id);
  return (
    <article className="mx-car-card">
      <div className="mx-car-imgwrap">
        <img src={carImage(v)} alt={`${v.year} ${v.make} ${v.model}`} loading="lazy" onClick={() => go('/vehicle/' + v.id)} />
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
    <img src={carImage(v)} alt={`${v.make} ${v.model}`} loading="lazy" onClick={() => go('/vehicle/' + v.id)} />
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
      <img className="mx-hero-bg" src={hero.img} alt="" key={hero.img} />
      <div className="mx-hero-shade" />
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
      <div className="mx-about-img"><img src="/cars/suv-dark.webp" alt="Delgra Autos showroom car" loading="lazy" />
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
        <button key={name} className="mx-cat" onClick={() => applyCat(patch)}><img src={img} alt={name} loading="lazy" /><strong>{name}</strong></button>))}
      </div>
    </section>

    {/* ===== VIDEO ===== */}
    <section className="mx-video" style={{ backgroundImage: 'url(/cars/hero.webp)' }}>
      <button className="mx-play" aria-label="Play showroom tour" onClick={() => setVideoOpen(true)}>▶</button>
      <p>Take a tour of our showroom</p>
    </section>
    {videoOpen && <div className="mx-modal" onClick={() => setVideoOpen(false)}><div className="mx-modal-box" onClick={(e) => e.stopPropagation()}>
      <button className="mx-modal-x" onClick={() => setVideoOpen(false)}>✕</button>
      <img src={['/cars/hero.webp','/cars/suv-white.webp','/cars/luxury-sedan-dark.webp','/cars/sedan-silver.webp'][vSlide]} alt="Delgra Autos showroom" />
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
        <img className="mx-choose-img" src="/cars/suv-white.webp" alt="Quality inspected car" loading="lazy" /></div>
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
        <article className="mx-blog" key={b.id}><img src={b.img} alt={b.title} loading="lazy" />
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
      <img src="/cars/hero.webp" alt="Delgra Autos app" loading="lazy" />
    </div></section>

    <section className="cta-band"><div className="wrap center">
      <h2>Ready To Drive Your Dream Car?</h2><p>Visit our Port Harcourt showroom or call us today — test drives welcome.</p>
      <div className="row center wrap"><a className="btn accent" href={PHONE_LINK}>📞 Call {PHONE_DISPLAY}</a><a className="btn outline-light" href={WA_LINK} target="_blank" rel="noreferrer">💬 WhatsApp Us</a></div>
    </div></section>
  </main>);
}

function VehicleDetail({ id, notify }) {
  const [v, setV] = useState(null); const [similar, setSimilar] = useState([]);
  const [qty, setQty] = useState(0); const [favs, setFavs] = useState(getFavs()); const [compares, setCompares] = useState(getCompare());
  useEffect(() => {
    const onF = () => setFavs(getFavs()), onC = () => setCompares(getCompare());
    addEventListener('fav-changed', onF); addEventListener('compare-changed', onC);
    api('public/vehicles/' + id).then(async (d) => { setV(d.vehicle);
      try { const s = await api('public/vehicles?limit=12'); setSimilar(s.vehicles.filter((x) => x.id !== d.vehicle.id && (x.body_type === d.vehicle.body_type || x.make === d.vehicle.make)).slice(0, 3)); } catch {}
    }).catch((e) => notify(e.message, 'err'));
    return () => { removeEventListener('fav-changed', onF); removeEventListener('compare-changed', onC); };
  }, [id]);
  if (!v) return <main className="wrap"><div className="card">Loading this beautiful car…</div></main>;
  const insp = v.inspection_summary || {};
  const gallery = [...new Set([(v.media || []).filter((m) => m.url).map((m) => m.url), carImage(v)].flat())];
  return (<main className="wrap">
    <button className="btn secondary small" onClick={() => go('/')}>← Back to all cars</button>
    <div className="detail-top">
      <div className="gallery">
        <img className="gallery-main" src={gallery[Math.min(qty, gallery.length - 1)]} alt={`${v.year} ${v.make} ${v.model}`} />
        {gallery.length > 1 && <div className="thumbs">{gallery.map((g, i) => <button key={i} className={i === qty ? 'thumb active' : 'thumb'} onClick={() => setQty(i)}><img src={g} alt="" /></button>)}</div>}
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
function AboutPage() {
  return (<main>
    <section className="page-hero"><div className="wrap"><p className="eyebrow light">★ About Us</p><h1>Port Harcourt's Trusted Car Dealer</h1><p>{BRAND} — inspected quality cars, verified documents, honest prices, nationwide delivery.</p></div></section>
    <section className="wrap split">
      <img className="split-img" src="/cars/hero.webp" alt="Delgra Autos showroom" loading="lazy" />
      <div><h2>Buy With Total Confidence</h2>
        <p>Buying a car shouldn't be a gamble. That's why every vehicle we sell passes a professional physical inspection and document verification before it reaches you — and why we show you the report.</p>
        <ul className="tick-list">
          <li>Physical inspection by trained inspectors (engine to road test)</li>
          <li>Ownership & customs document verification</li>
          <li>Availability reconfirmed before every viewing</li>
          <li>Guided paperwork, payment and delivery to your doorstep</li>
        </ul>
        <p><strong>Visit us:</strong> Port Harcourt, Rivers State<br /><strong>Call / WhatsApp:</strong> <a href={PHONE_LINK}>{PHONE_DISPLAY}</a><br /><strong>Open:</strong> Mon–Sat, 8am–7pm</p>
        <button className="btn accent" onClick={() => go('/')}>Browse Cars →</button></div>
    </section>
  </main>);
}
function ServicesPageLegacy() {
  const services = [
    ['🚗', 'Buy Inspected Cars', 'Every car on our lot is inspected, certified and ready to drive. Browse online, test drive in Port Harcourt, drive home.', 'Browse Cars', () => go('/')],
    ['💰', 'Sell Your Car', 'Free valuation, professional photography and marketing — we handle buyers and viewings, you get paid when it sells.', 'Get Valuation', () => go('/sell')],
    ['🎯', 'Car Sourcing', 'Tell us the exact make, model and budget you want. We find it, inspect it, and bring it to your doorstep anywhere in Nigeria.', 'Chat On WhatsApp', null],
    ['🔍', 'Pre-Purchase Inspection', 'Buying elsewhere? Our inspectors can check the car first — engine, transmission, body, electrics and road test, with a written report.', 'Book Inspection', null],
    ['🚚', 'Nationwide Delivery', 'Bought from us and live in Lagos, Abuja or anywhere Nigeria? We coordinate insured transport to your city.', 'Call Sales', null],
    ['💳', 'Finance Guidance', 'Use our calculator on any car page to plan your deposit and monthly payments, then talk to us — we will guide you to the right finance option.', 'Try Calculator', () => go('/calculator')],
  ];
  return (<main><section className="page-hero"><div className="wrap"><p className="eyebrow light">★ Our Services</p><h1>Everything Your Car Journey Needs</h1><p>From first search to keys-in-hand — and selling your current car along the way.</p></div></section>
    <section className="wrap"><div className="why-grid three">{services.map(([ic, t, b, cta, fn]) => (
      <div className="why-card" key={t}><span>{ic}</span><h3>{t}</h3><p>{b}</p>
      {fn ? <button className="btn small accent" onClick={fn}>{cta} →</button> : <a className="btn small accent" href={cta.includes('WhatsApp') ? WA_LINK : PHONE_LINK}>{cta} →</a>}</div>))}
    </div></section></main>);
}
function ContactPage() {
  return (<main><section className="page-hero"><div className="wrap"><p className="eyebrow light">★ Contact Us</p><h1>Talk To Delgra Autos</h1><p>We reply fast — call, WhatsApp, or send the form and we will call you back.</p></div></section>
    <section className="wrap split">
      <div>
        <div className="card"><h3>📞 Call / WhatsApp</h3><p className="price big" style={{ fontSize: '1.5rem' }}><a href={PHONE_LINK}>{PHONE_DISPLAY}</a></p>
          <div className="row wrap"><a className="btn accent" href={PHONE_LINK}>📞 Call Now</a><a className="btn whatsapp" href={WA_LINK} target="_blank" rel="noreferrer">💬 WhatsApp</a></div></div>
        <div className="card"><h3>📍 Showroom</h3><p>Port Harcourt, Rivers State, Nigeria<br />🕗 Monday – Saturday, 8:00am – 7:00pm</p>
          <p className="muted">Nationwide delivery available across all 36 states.</p></div>
      </div>
      <div className="card"><LeadForm title="Send us a message" /></div>
    </section></main>);
}
function BlogPage() {
  return (<main><section className="page-hero"><div className="wrap"><p className="eyebrow light">★ Our Blog</p><h1>News & Buying Guides</h1><p>Smart car buying advice from the Delgra Autos team.</p></div></section>
    <section className="wrap"><div className="why-grid three">{BLOG_POSTS.map((b) => (
      <article className="mx-blog" key={b.id}><img src={b.img} alt={b.title} loading="lazy" />
        <div className="mx-blog-body"><span className="muted">✍️ Delgra Autos · {b.date}</span><h4>{b.title}</h4><p>{b.excerpt}</p>
        <button className="btn small accent" onClick={() => go('/blog/' + b.id)}>Read More →</button></div></article>))}
    </div></section></main>);
}
function ArticlePage({ id }) {
  const b = BLOG_POSTS.find((x) => x.id === id) || BLOG_POSTS[0];
  return (<main className="wrap narrow" style={{ maxWidth: 820 }}>
    <button className="btn secondary small" onClick={() => go('/blog')}>← All articles</button>
    <img className="gallery-main" src={b.img} alt={b.title} style={{ marginTop: '1rem' }} />
    <p className="muted" style={{ marginTop: '.8rem' }}>✍️ Delgra Autos · {b.date}</p><h1>{b.title}</h1>
    {b.body.map((para, i) => <p key={i}>{para}</p>)}
    <div className="card center"><h3>Looking for a car?</h3><p>Browse our inspected showroom stock today.</p>
      <button className="btn accent" onClick={() => go('/')}>Browse Cars →</button> <a className="btn whatsapp" href={WA_LINK} target="_blank" rel="noreferrer">💬 Ask Us</a></div>
  </main>);
}
function CalculatorPage() {
  return (<main><section className="page-hero"><div className="wrap"><p className="eyebrow light">★ Finance Calculator</p><h1>Plan Your Car Purchase</h1><p>Set your budget, deposit and repayment period — see your estimated monthly payment instantly.</p></div></section>
    <section className="wrap narrow"><FinanceCalc priceKobo={2000000000} />
      <div className="card center"><p>Found a car you love? Our team will walk you through the finance options.</p>
      <a className="btn accent" href={PHONE_LINK}>📞 Call {PHONE_DISPLAY}</a></div></section></main>);
}
function DealersPageLegacy() {
  const [meta, setMeta] = useState(null);
  useEffect(() => { api('public/meta').then(setMeta).catch(() => {}); }, []);
  return (<main><section className="page-hero"><div className="wrap"><p className="eyebrow light">★ Car Dealers</p><h1>Best Dealers In Your City</h1><p>Delgra Autos showroom plus our verified partner dealers.</p></div></section>
    <section className="wrap"><div className="mx-dealer-grid">
      <div className="mx-dealer"><div className="mx-dealer-ava">DA</div><span className="mx-dealer-count">{meta?.stats?.cars_in_stock || 0} Listings</span>
        <h4>Delgra Autos Showroom</h4><p>📍 Port Harcourt, Rivers State<br />📞 <a href={PHONE_LINK}>{PHONE_DISPLAY}</a></p>
        <button className="btn small accent" onClick={() => go('/')}>View Our Cars →</button></div>
      {(meta?.dealers || []).map((d) => (<div className="mx-dealer" key={d.org_id}><div className="mx-dealer-ava">{(d.name || 'PA').split(' ').map((w) => w[0]).slice(0, 2).join('')}</div>
        <span className="mx-dealer-count">{d.listings} Listing{d.listings == 1 ? '' : 's'}</span><h4>{d.name}</h4><p>📍 {d.city}, {d.state}</p>
        <button className="btn small secondary" onClick={() => go('/?vendor=' + d.org_id)}>View Stock →</button></div>))}
    </div></section></main>);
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
      : <div className="card" style={{ overflowX: 'auto' }}><table className="table cmp-table"><thead><tr><th></th>{sel.map((v) => <th key={v.id}><img className="cmp-img" src={carImage(v)} alt="" /><br />{v.year} {v.make} {v.model}<br /><button className="btn tiny secondary" onClick={() => toggleCompare(v.id)}>Remove</button></th>)}</tr></thead>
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
    <img src="/cars/hero.webp" alt="" />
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
        <img src={p.img} alt="" loading="lazy" />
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
    <img src="/cars/suv-dark.webp" alt="Delgra Autos SUV" loading="lazy" />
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
        <img src={imgs[i % imgs.length]} alt="" loading="lazy" /><span className="mx2-city-label"><strong>{city}</strong><small>{n} Car{n == 1 ? '' : 's'} →</small></span>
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
      <img className="mx2-choose-img" src="/cars/suv-white.webp" alt="Quality inspected SUV" loading="lazy" /></div>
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
function Home2() {
  const { list, meta } = usePub('');
  const { favs, compares } = useFavCmp();
  const stats = meta?.stats || {};
  return (<main>
    <section className="mx2-hero2">
      <img src="/cars/hero.webp" alt="" />
      <div className="mx2-hero2-shade" />
      <div className="wrap mx2-hero2-inner">
        <p className="hero-eyebrow">Welcome To Delgra Autos!</p>
        <h1>We Offer The Best Way To <span>Find Your Dream Car</span></h1>
        <p>Inspected quality cars at honest prices, with verified documents and nationwide delivery — from our Port Harcourt showroom to your doorstep, anywhere in Nigeria.</p>
        <div className="hero-ctas center-btns"><button className="btn accent big" onClick={() => go('/how')}>About More →</button><button className="btn outline-light big" onClick={() => go('/cars')}>Learn More</button></div>
      </div>
    </section>
    <section className="wrap mx-find-wrap"><FindBar /></section>
    <section className="wrap"><SecHead eyebrow="Let's Find Your Perfect Car" title="Car By Body Types" />
      <div className="mx-cat-grid">{CATEGORIES.map(([label, img, patch]) => (
        <button className="mx-cat" key={label} onClick={() => go('/cars?' + new URLSearchParams(patch).toString())}><img src={img} alt="" loading="lazy" /><strong>{label}</strong></button>))}
      </div></section>
    <LatestCars list={list} favs={favs} compares={compares} />
    <section className="wrap mx-about">
      <div className="mx-about-img"><img src="/cars/suv-white.webp" alt="Delgra Autos inspected SUV" loading="lazy" />
        <div className="mx-about-badge"><span>🏆</span><div><strong>10+ Years Of</strong><br />Quality Service</div></div></div>
      <div><p className="eyebrow">About Us</p><h2>Port Harcourt&apos;s Trusted <span>Car Dealer Marketplace</span></h2>
        <p className="muted">Delgra Autos brings buyers, verified dealers and professional inspectors together — so you can buy a car that has been checked, graded and documented before money changes hands.</p>
        <ul className="mx2-ticks"><li>Every car inspected &amp; condition-graded before sale</li><li>Verified ownership documents on every listing</li><li>Serving Port Harcourt, Bayelsa, Akwa Ibom, Lagos &amp; Abuja</li></ul>
        <button className="btn accent" onClick={() => go('/how')}>Discover More →</button></div>
    </section>
    <CountersRow meta={meta} />
    <DealersSection meta={meta} />
    <section className="wrap"><div className="mx2-cta-band">
      <div><p className="eyebrow light">Simple &amp; Affordable</p><h2>Get Your Dream Car — It&apos;s Simple And Affordable</h2>
        <p>Browse inspected cars online, book a viewing in Port Harcourt, confirm your price and drive home. Buying from another city? We deliver nationwide.</p></div>
      <div className="mx2-cta-side"><a className="mx2-cta-phone" href={PHONE_LINK}>📞 {PHONE_DISPLAY}</a>
        <button className="btn accent big" onClick={() => go('/cars')}>Buy Your Car →</button></div>
    </div></section>
    <CitiesGrid list={list} />
    <ChooseLight />
    <BrandsRow meta={meta} />
    <TestiStrip meta={meta} />
    <BlogRow />
    <AppBand />
    <section className="wrap center" style={{ paddingBottom: '1.6rem' }}>
      <p className="eyebrow">Design Preview</p>
      <p className="muted">You are viewing Homepage Design 2. Switch to <a href="#/">Design 1</a> · <a href="#/d3">Design 3</a> · <a href="#/cars">Cars Grid</a> · <a href="#/cars-list">Cars List</a></p>
    </section>
  </main>);
}

// ---------------- Homepage Design 3 (Motex index-3 layout) ----------------
function Home3() {
  const { list, meta } = usePub('');
  const { favs, compares } = useFavCmp();
  const stats = meta?.stats || {};
  return (<main>
    <section className="mx2-hero3">
      <div className="wrap mx2-hero3-grid">
        <div className="mx2-hero3-text">
          <p className="hero-eyebrow dark">Welcome To Delgra Autos!</p>
          <h1>Best Way To Find <span>Your Dream Car</span></h1>
          <p>Browse {stats.cars_in_stock || 'inspected'} quality cars checked by professional inspectors — verified documents, honest condition reports and delivery to your city.</p>
          <div className="hero-ctas"><button className="btn accent big" onClick={() => go('/cars')}>Browse Cars →</button><button className="btn secondary big" onClick={() => go('/sell')}>Sell Your Car</button></div>
          <div className="mx2-hero3-proof"><span>✓ Inspected Cars</span><span>✓ Verified Documents</span><span>✓ Nationwide Delivery</span></div>
        </div>
        <div className="mx2-hero3-img">
          <img src="/cars/luxury-sedan-dark.webp" alt="Luxury sedan at Delgra Autos" />
          <div className="mx2-hero3-badge"><strong>{stats.cars_in_stock || 0}+</strong><span>Quality Cars In Stock</span></div>
        </div>
      </div>
    </section>
    <section className="wrap mx-find-wrap"><FindBar /></section>
    <BrandsRow meta={meta} />
    <section className="wrap mx-about">
      <div><p className="eyebrow">About Us</p><h2>The Car Dealer Marketplace <span>Built On Trust</span></h2>
        <p className="muted">Delgra Autos connects you to inspected cars from our own showroom and verified partner dealers. Every vehicle is checked before sale and sold with coordinated support until handover.</p>
        <ul className="mx2-ticks"><li>Professional inspection on every car</li><li>Transparent condition &amp; accident history disclosure</li><li>Secure payment and full documentation support</li></ul>
        <button className="btn accent" onClick={() => go('/how')}>Discover More →</button></div>
      <div className="mx-about-img"><img src="/cars/suv-dark.webp" alt="Inspected SUV at Delgra Autos" loading="lazy" />
        <div className="mx-about-badge"><span>🛡️</span><div><strong>Inspected &amp; Certified</strong><br />Every Single Car</div></div></div>
    </section>
    <LatestCars list={list} favs={favs} compares={compares} />
    <CountersRow meta={meta} />
    <section className="wrap"><SecHead eyebrow="Car Category" title="Car By Body Types" />
      <div className="mx-cat-grid">{CATEGORIES.map(([label, img, patch]) => (
        <button className="mx-cat" key={label} onClick={() => go('/cars?' + new URLSearchParams(patch).toString())}><img src={img} alt="" loading="lazy" /><strong>{label}</strong></button>))}
      </div></section>
    <DealersSection meta={meta} />
    <ChooseLight />
    <TestiStrip meta={meta} />
    <BlogRow />
    <AppBand />
    <section className="wrap center" style={{ paddingBottom: '1.6rem' }}>
      <p className="eyebrow">Design Preview</p>
      <p className="muted">You are viewing Homepage Design 3. Switch to <a href="#/">Design 1</a> · <a href="#/d2">Design 2</a> · <a href="#/cars">Cars Grid</a> · <a href="#/cars-list">Cars List</a></p>
    </section>
  </main>);
}

// ---------------- Inventory pages (Motex car-grid / car-list designs) ----------------
function InventoryPage({ init = {}, mode = 'grid', notify }) {
  const { favs, compares } = useFavCmp();
  const [meta, setMeta] = useState(null); const [allCars, setAllCars] = useState([]);
  const [list, setList] = useState([]); const [showAll, setShowAll] = useState(false);
  const [f, setF] = useState({
    q: init.q || '', usage_category: '', make: init.make || '', model: init.model || '', body_type: init.body_type || init.body || '',
    fuel: init.fuel || '', transmission: '', sort: '', year_from: init.year_from || '', max_mileage: init.max_mileage || '',
    max_naira: init.max_kobo ? Math.round(init.max_kobo / 100) : '', city: init.city || '', premium: init.premium || '', vendor_org_id: init.vendor_org_id || '',
  });
  useEffect(() => { api('public/meta').then(setMeta).catch(() => {}); api('public/vehicles?limit=60').then((d) => setAllCars(d.vehicles || [])).catch(() => {}); }, []);
  const load = useCallback(async () => {
    const qs = new URLSearchParams();
    if (f.q) qs.set('q', f.q); if (f.make) qs.set('make', f.make); if (f.model) qs.set('model', f.model);
    if (f.body_type) qs.set('body_type', f.body_type); if (f.fuel) qs.set('fuel', f.fuel); if (f.transmission) qs.set('transmission', f.transmission);
    if (f.usage_category) qs.set('usage_category', f.usage_category); if (f.sort) qs.set('sort', f.sort);
    if (f.year_from) qs.set('year_from', f.year_from); if (f.max_mileage) qs.set('max_mileage', f.max_mileage);
    if (f.max_naira) qs.set('max_kobo', Math.round(+f.max_naira * 100)); if (f.city) qs.set('city', f.city);
    if (f.vendor_org_id) qs.set('vendor_org_id', f.vendor_org_id);
    const d = await api('public/vehicles?' + qs.toString() + '&limit=60');
    let vehicles = d.vehicles || [];
    if (f.premium) vehicles = vehicles.filter((v) => ['Lexus', 'Mercedes-Benz'].includes(v.make));
    setList(vehicles); setShowAll(false);
  }, [f]);
  useEffect(() => { load().catch((e) => notify && notify(e.message, 'err')); }, [load]);
  const models = (meta?.models_by_make || {})[f.make] || [];
  const bodyCounts = {}; allCars.forEach((v) => { bodyCounts[v.body_type] = (bodyCounts[v.body_type] || 0) + 1; });
  const cities = [...new Set(allCars.map((v) => v.city).filter(Boolean))];
  const set = (patch) => setF((x) => ({ ...x, ...patch }));
  const clearAll = () => setF({ q: '', usage_category: '', make: '', model: '', body_type: '', fuel: '', transmission: '', sort: '', year_from: '', max_mileage: '', max_naira: '', city: '', premium: '', vendor_org_id: '' });
  const preserved = () => { const qs = new URLSearchParams(); Object.entries(f).forEach(([k, v]) => { if (v && k !== 'sort') qs.set(k === 'max_naira' ? 'max_kobo' : k, k === 'max_naira' && v ? Math.round(+v * 100) : v); }); return qs.toString(); };
  const shown = showAll ? list : list.slice(0, 9);
  const chips = [['q', f.q && `“${f.q}”`], ['usage_category', f.usage_category], ['make', f.make], ['model', f.model], ['body_type', f.body_type], ['fuel', f.fuel], ['transmission', f.transmission], ['year_from', f.year_from && `${f.year_from}+`], ['max_mileage', f.max_mileage && `≤ ${(+f.max_mileage).toLocaleString()} km`], ['max_naira', f.max_naira && `≤ ₦${(+f.max_naira).toLocaleString()}`], ['city', f.city], ['premium', f.premium && 'Luxury']].filter(([, v]) => v);
  return (<main>
    <PageBanner title={mode === 'list' ? 'Car List' : 'Car Grid'} crumb="Inventory" />
    <section className="wrap mx2-inv-layout">
      <aside className="mx2-side">
        <div className="mx2-side-card"><h4>🔍 Search Cars</h4>
          <input placeholder="Keyword — make, model…" value={f.q} onChange={(e) => set({ q: e.target.value })} />
          <label>Condition<select value={f.usage_category} onChange={(e) => set({ usage_category: e.target.value })}><option value="">All Cars</option><option value="Nigeria-used">Nigeria Used</option><option value="Foreign-used">Foreign Used</option></select></label>
          <label>Brand<select value={f.make} onChange={(e) => set({ make: e.target.value, model: '' })}><option value="">All Brands</option>{Object.keys(meta?.models_by_make || {}).map((m) => <option key={m}>{m}</option>)}</select></label>
          <label>Model<select value={f.model} onChange={(e) => set({ model: e.target.value })} disabled={!f.make}><option value="">All Models</option>{models.map((m) => <option key={m}>{m}</option>)}</select></label>
          <label>City<select value={f.city} onChange={(e) => set({ city: e.target.value })}><option value="">All Cities</option>{cities.map((c) => <option key={c}>{c}</option>)}</select></label>
        </div>
        <div className="mx2-side-card"><h4>Body Types</h4>
          <button className={'mx2-side-link' + (!f.body_type ? ' on' : '')} onClick={() => set({ body_type: '' })}>All Body Types <span>{allCars.length}</span></button>
          {Object.entries(bodyCounts).sort((a, b) => a[0].localeCompare(b[0])).map(([b, n]) => (
            <button key={b} className={'mx2-side-link' + (f.body_type === b ? ' on' : '')} onClick={() => set({ body_type: b })}>{b} <span>{n}</span></button>))}
        </div>
        <div className="mx2-side-card"><h4>More Filters</h4>
          <label>Fuel<select value={f.fuel} onChange={(e) => set({ fuel: e.target.value })}><option value="">All Fuels</option><option>Petrol</option><option>Diesel</option><option>Hybrid</option><option>Electric</option></select></label>
          <label>Transmission<select value={f.transmission} onChange={(e) => set({ transmission: e.target.value })}><option value="">All</option><option>Auto</option><option>Manual</option></select></label>
          <label>Year From<select value={f.year_from} onChange={(e) => set({ year_from: e.target.value })}><option value="">Any Year</option>{[2024, 2023, 2022, 2021, 2020, 2019, 2018, 2016, 2014].map((y) => <option key={y} value={y}>{y} &amp; Above</option>)}</select></label>
          <label>Max Mileage (km)<input type="number" placeholder="e.g. 150000" value={f.max_mileage} onChange={(e) => set({ max_mileage: e.target.value })} /></label>
          <label>Max Price (₦)<input type="number" placeholder="e.g. 20000000" value={f.max_naira} onChange={(e) => set({ max_naira: e.target.value })} /></label>
          <div className="row wrap"><button type="button" className={'btn tiny ' + (f.premium ? 'accent' : 'secondary')} onClick={() => set({ premium: f.premium ? '' : '1' })}>👑 Luxury Only</button></div>
          <button className="btn small secondary block" onClick={clearAll}>Clear All Filters</button>
        </div>
        <div className="mx2-side-card mx2-help-card"><h4>Need Help Finding A Car?</h4><p>Call or WhatsApp our sales team — we will shortlist inspected cars within your budget.</p>
          <a className="btn accent block" href={PHONE_LINK}>📞 {PHONE_DISPLAY}</a></div>
      </aside>
      <div className="mx2-inv-main">
        <div className="mx2-resultsbar">
          <span>Showing <strong>1–{shown.length}</strong> of <strong>{list.length}</strong> Results</span>
          <div className="row"><label className="mx2-sort">Sort By<select value={f.sort} onChange={(e) => set({ sort: e.target.value })}><option value="">Default</option><option value="price_asc">Low Price</option><option value="price_desc">High Price</option><option value="year_desc">Latest Year</option><option value="mileage_asc">Lowest Mileage</option></select></label>
            <span className="view-toggle"><button aria-label="Grid view" className={mode === 'grid' ? 'on' : ''} onClick={() => go('/cars?' + preserved())}>▦</button><button aria-label="List view" className={mode === 'list' ? 'on' : ''} onClick={() => go('/cars-list?' + preserved())}>☰</button></span></div>
        </div>
        {chips.length > 0 && <div className="row wrap mx2-chips">{chips.map(([k, v]) => <button key={k} className="mx2-chip" onClick={() => set({ [k]: '' })}>{v} ✕</button>)}<button className="linklike" onClick={clearAll}>Clear all</button></div>}
        {list.length === 0 ? <div className="card empty">No cars match those filters yet. <button className="linklike" onClick={clearAll}>Clear filters</button> or <a href={WA_LINK} target="_blank" rel="noreferrer">WhatsApp us</a> — we can source your exact car.</div>
          : mode === 'grid' ? <div className="car-grid">{shown.map((v) => <VehicleCard key={v.id} v={v} favs={favs} compares={compares} />)}</div>
          : <div className="mx-rows">{shown.map((v) => <VehicleRow key={v.id} v={v} favs={favs} compares={compares} />)}</div>}
        {!showAll && list.length > 9 && <div className="center" style={{ marginTop: '1.2rem' }}><button className="btn accent" onClick={() => setShowAll(true)}>Load More Cars →</button></div>}
      </div>
    </section>
  </main>);
}

// ---------------- Dealer single page (Motex dealer-single design) ----------------
function DealerSingle({ orgId, notify }) {
  const [meta, setMeta] = useState(null); const [cars, setCars] = useState([]);
  const { favs, compares } = useFavCmp();
  useEffect(() => {
    api('public/meta').then(setMeta).catch(() => {});
    api('public/vehicles?vendor_org_id=' + encodeURIComponent(orgId) + '&limit=60').then((d) => setCars(d.vehicles || [])).catch((e) => notify && notify(e.message, 'err'));
  }, [orgId]);
  const [agg, setAgg] = useState(null);
  useEffect(() => { api('public/dealers/' + encodeURIComponent(orgId)).then(setAgg).catch(() => {}); }, [orgId]);
  const dealer = (meta?.dealers || []).find((d) => d.org_id === orgId);
  const name = dealer?.name || 'Delgra Partner Dealer';
  const initials = name.split(' ').map((w) => w[0]).slice(0, 2).join('');
  return (<main>
    <section className="mx2-dealer-banner"><img src="/cars/hero.webp" alt="" /><div className="mx2-banner-shade" /></section>
    <section className="wrap mx2-dealer-layout">
      <div className="mx2-dealer-main">
        {agg && <div className="card"><p className="small" style={{ margin: 0 }}>★ <strong>{agg.avg_rating ? Number(agg.avg_rating).toFixed(1) : '—'}</strong> · {agg.reviews} verified buyer review{agg.reviews === 1 ? '' : 's'} · {agg.listings} published listing{agg.listings === 1 ? '' : 's'} on Delgra</p></div>}
        <div className="mx2-dealer-head">
          <div className="mx2-dealer-logo">{initials}</div>
          <div><h1>{name}</h1><p className="muted">📍 {dealer?.city || 'Port Harcourt'}, {dealer?.state || 'Rivers State'} · <strong>{dealer ? dealer.listings : cars.length} Cars Listed</strong> · ✓ Verified Partner</p></div>
        </div>
        <div className="mx2-resultsbar"><span>Showing <strong>1–{cars.length}</strong> of <strong>{cars.length}</strong> Results</span>
          <a className="btn small secondary" href="#/dealers">← All Dealers</a></div>
        {cars.length === 0 ? <div className="card empty">This dealer has no cars in stock right now — check back soon or browse all cars.</div>
          : <div className="car-grid">{cars.map((v) => <VehicleCard key={v.id} v={v} favs={favs} compares={compares} />)}</div>}
      </div>
      <aside className="mx2-side">
        <div className="mx2-side-card mx2-contact-card">
          <div className="mx2-contact-ava">{initials}</div>
          <h4>Delgra Advisor</h4><p className="muted small">Customer Advisor — bookings &amp; enquiries</p>
          <h5>Contact Details</h5>
          <p>📞 <a href={PHONE_LINK}>{PHONE_DISPLAY}</a><br />📍 {dealer?.city || 'Port Harcourt'}, {dealer?.state || 'Rivers State'}<br />🕗 Mon–Sat: 8:00am – 7:00pm</p>
          <a className="btn whatsapp block" href={WA_LINK} target="_blank" rel="noreferrer">💬 Chat on WhatsApp</a>
          <a className="btn accent block" href="#/contact">Send A Message →</a>
        </div>
      </aside>
    </section>
  </main>);
}

// ---------------- Dealers page (Motex dealer.html design) ----------------
function DealersPage() {
  const [meta, setMeta] = useState(null); const [sort, setSort] = useState('default');
  useEffect(() => { api('public/meta').then(setMeta).catch(() => {}); }, []);
  const dealers = [...(meta?.dealers || [])];
  if (sort === 'listings_desc') dealers.sort((a, b) => b.listings - a.listings);
  if (sort === 'listings_asc') dealers.sort((a, b) => a.listings - b.listings);
  if (sort === 'name') dealers.sort((a, b) => a.name.localeCompare(b.name));
  const total = dealers.length + 1;
  return (<main>
    <PageBanner title="Car Dealers" crumb="Dealer" />
    <section className="wrap">
      <div className="mx2-resultsbar"><span>Showing <strong>1–{total}</strong> of <strong>{total}</strong> Results</span>
        <label className="mx2-sort">Sort By<select value={sort} onChange={(e) => setSort(e.target.value)}><option value="default">Default</option><option value="listings_desc">Most Listings</option><option value="listings_asc">Fewest Listings</option><option value="name">Name A–Z</option></select></label></div>
      <div className="mx-dealer-grid">
        <div className="mx-dealer mx2-dealer-card"><div className="mx-dealer-ava">DA</div><span className="mx-dealer-count">{meta?.stats?.cars_in_stock || 0} Listings</span>
          <h4>Delgra Autos Showroom</h4>
          <p>📍 Port Harcourt, Rivers State<br />📞 <a href={PHONE_LINK}>{PHONE_DISPLAY}</a></p>
          <div className="row center"><button className="btn small accent" onClick={() => go('/cars')}>View Cars →</button><a className="icon-call" href={PHONE_LINK} aria-label="Call Delgra Autos">📞</a></div></div>
        {dealers.map((d) => (<div className="mx-dealer mx2-dealer-card" key={d.org_id}><div className="mx-dealer-ava">{d.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</div>
          <span className="mx-dealer-count">{d.listings} Listing{d.listings == 1 ? '' : 's'}</span>
          <h4><a href={'#/dealer/' + d.org_id} className="mx2-dealer-name">{d.name}</a></h4>
          <p>📍 {d.city}, {d.state}<br />📞 <a href={PHONE_LINK}>{PHONE_DISPLAY}</a></p>
          <div className="row center"><button className="btn small secondary" onClick={() => go('/dealer/' + d.org_id)}>View Dealer →</button><a className="icon-call" href={PHONE_LINK} aria-label="Call dealer">📞</a></div></div>))}
      </div>
    </section>
  </main>);
}

// ---------------- Services (Motex service + service-single designs) ----------------
const SERVICES2 = [
  { slug: 'inspection', icon: '🔍', title: 'Pre-Purchase Inspection', img: '/cars/suv-white.webp', short: 'Buying a car elsewhere? Our certified inspectors check engine, transmission, body, electrics and road-worthiness — with a written report before you pay.',
    body: ['A professional inspection is the difference between a bargain and a money pit. Our inspectors physically examine the car: engine and transmission health, cooling system, brakes, steering and suspension, tyres, electrics, bodywork and paint, accident-damage signs, and a road test.', 'You receive a clear written report covering accident history, repainting, known faults, service history and an honest condition grade — everything you need to negotiate fairly and buy with confidence, whether the car is ours or another seller\'s.'],
    points: ['Engine & transmission diagnostics', 'Accident damage & repaint checks', 'Electrical system full scan', 'Brake, steering & suspension test', 'Road test with written report'],
    process: [['Book', 'Call or WhatsApp with the car\'s location and details.'], ['Inspect', 'Our inspector attends, tests and photographs everything.'], ['Report', 'You get the full written report — then decide with confidence.']] },
  { slug: 'engine-service', icon: '🔧', title: 'Engine & Transmission Service', img: '/cars/luxury-sedan-dark.webp', short: 'Servicing, diagnostics and repairs through our trusted workshop partners — keep your car healthy long after purchase day.',
    body: ['Beyond buying and selling, Delgra Autos supports owners with servicing and repair coordination through vetted workshop partners: routine maintenance, engine diagnostics, transmission service and fault rectification.', 'Every job is scoped in writing before work begins, with parts and labour itemised — the same transparency you get on our car inspections, applied to keeping your car on the road.'],
    points: ['Full servicing & oil changes', 'Engine diagnostics & fault finding', 'Transmission service & repairs', 'Suspension & brake overhaul', 'Genuine parts, itemised billing'],
    process: [['Diagnose', 'We identify the fault and quote in writing first.'], ['Approve', 'You approve the itemised quote before any work.'], ['Drive', 'Collect your serviced car, road-tested and washed.']] },
  { slug: 'sourcing', icon: '🎯', title: 'Special Car Sourcing', img: '/cars/coupe-sport.webp', short: 'Tell us the exact make, model and budget you want. We find it, inspect it, verify the documents and bring it to your doorstep anywhere in Nigeria.',
    body: ['Looking for a specific car that is not on our lot today? Our sourcing team searches our dealer network and private sellers, then puts any candidate through the same inspection and document verification as our own stock.', 'You approve the car only after seeing the inspection report and full details — and payment is coordinated securely through Delgra Autos until handover.'],
    points: ['Exact make, model & trim search', 'Inspection before you commit', 'Document & ownership verification', 'Secure coordinated payment', 'Delivery to your city'],
    process: [['Brief us', 'Share the car, budget and must-haves on WhatsApp.'], ['We find & inspect', 'Candidates are inspected and fully documented.'], ['You approve', 'Approve the report, pay, and we deliver.']] },
  { slug: 'sell', icon: '💰', title: 'Sell Your Car', img: '/cars/sedan-silver.webp', short: 'Free valuation, professional photography and marketing to ready buyers. We handle enquiries and viewings — you get paid when your car sells.',
    body: ['Selling privately means endless calls, unqualified buyers and wasted weekends. Delgra Autos markets your car to verified buyers, handles all enquiries and viewing appointments, and negotiates within your agreed price.', 'Your car is photographed professionally, listed across our channels with an honest condition summary, and every serious buyer is qualified before any viewing. When it sells, settlement is coordinated securely.'],
    points: ['Free written valuation', 'Professional photos & marketing', 'Qualified buyers only', 'We handle all viewings', 'Secure settlement on sale'],
    process: [['Valuation', 'Tell us about your car — get a fair price guide free.'], ['List & market', 'Professional photos, listing and buyer outreach.'], ['Sold & settled', 'We close the sale and settle your agreed amount.']] },
  { slug: 'delivery', icon: '🚚', title: 'Nationwide Delivery', img: '/cars/suv-dark.webp', short: 'Bought from us and live in Lagos, Abuja or anywhere in Nigeria? We coordinate insured transport of your car to your city, documented door-to-door.',
    body: ['Distance should never stop you buying the right car. Delgra Autos coordinates insured vehicle transport from Port Harcourt to Lagos, Abuja, Bayelsa, Akwa Ibom and other cities across Nigeria.', 'Your car is inspected and photographed before dispatch, transported by vetted carriers, and handed over against a signed delivery note with all documents.'],
    points: ['Insured transport partners', 'Pre-dispatch inspection & photos', 'Lagos, Abuja & nationwide', 'Signed delivery documentation', 'Live updates while in transit'],
    process: [['Confirm', 'Approve your car and delivery address.'], ['Dispatch', 'Inspected, photographed and loaded for transport.'], ['Handover', 'Signed delivery at your doorstep, documents included.']] },
  { slug: 'finance', icon: '💳', title: 'Finance Guidance', img: '/cars/hero.webp', short: 'Plan your purchase properly: use our calculator on any car page to work out deposit and monthly payments, then talk to us about financing options.',
    body: ['Most buyers do not need to pay the full price upfront. Our finance calculator shows realistic monthly estimates for any car on our lot, so you can choose a deposit and repayment period that fit your budget.', 'Speak to our team after running your numbers — we will guide you on the practical next steps, required documents and total cost, with no hidden charges.'],
    points: ['Instant monthly payment estimates', 'Flexible deposit & term options', 'Clear total-cost breakdown', 'Document checklist guidance', 'No hidden charges, ever'],
    process: [['Calculate', 'Use the calculator on any car page.'], ['Talk to us', 'We explain options against your budget.'], ['Drive sooner', 'Finance your car and spread the cost monthly.']] },
];
function ServicesPage() {
  return (<main>
    <PageBanner title="Our Services" crumb="Services" />
    <section className="wrap"><SecHead eyebrow="Services" title="What We Offer" />
      <div className="car-grid">{SERVICES2.map((s) => (
        <article className="mx2-svc-card" key={s.slug}>
          <img src={s.img} alt="" loading="lazy" onClick={() => go('/service/' + s.slug)} />
          <div className="mx-blog-body"><span className="mx2-svc-icon">{s.icon}</span>
            <h4>{s.title}</h4><p className="muted small">{s.short}</p>
            <button className="btn tiny accent" onClick={() => go('/service/' + s.slug)}>Read More →</button></div>
        </article>))}
      </div></section>
  </main>);
}
function ServiceSingle({ slug }) {
  const svc = SERVICES2.find((s) => s.slug === slug) || SERVICES2[0];
  return (<main>
    <PageBanner title={svc.title} crumb="Service Details" />
    <section className="wrap mx2-svc-layout">
      <article className="mx2-svc-article">
        <img className="mx2-svc-hero" src={svc.img} alt={svc.title} />
        <h2>{svc.icon} {svc.title}</h2>
        {svc.body.map((p, i) => <p key={i} className="muted">{p}</p>)}
        <div className="mx2-svc-imgrow"><img src="/cars/sedan-silver.webp" alt="" loading="lazy" /><img src="/cars/suv-dark.webp" alt="" loading="lazy" /></div>
        <h3>Our Work Process</h3>
        <div className="mx2-process">{svc.process.map(([t, b], i) => (
          <div className="mx2-process-step" key={t}><span>0{i + 1}</span><h4>{t}</h4><p>{b}</p></div>))}
        </div>
        <h3>Service Features</h3>
        <ul className="mx2-ticks">{svc.points.map((p) => <li key={p}>{p}</li>)}</ul>
        <div className="row wrap"><a className="btn accent" href={PHONE_LINK}>📞 Talk To Us — {PHONE_DISPLAY}</a><a className="btn whatsapp" href={WA_LINK} target="_blank" rel="noreferrer">💬 WhatsApp</a></div>
      </article>
      <aside className="mx2-side">
        <div className="mx2-side-card"><h4>All Services</h4>
          {SERVICES2.map((s) => <button key={s.slug} className={'mx2-side-link' + (s.slug === svc.slug ? ' on' : '')} onClick={() => go('/service/' + s.slug)}>{s.icon} {s.title}</button>)}
        </div>
        <div className="mx2-side-card mx2-help-card"><h4>Need Help?</h4><p>Questions about this service? Our Port Harcourt team replies fast.</p>
          <a className="btn accent block" href={PHONE_LINK}>📞 {PHONE_DISPLAY}</a>
          <a className="btn whatsapp block" href={WA_LINK} target="_blank" rel="noreferrer">💬 WhatsApp Us</a></div>
      </aside>
    </section>
  </main>);
}

// ---------------- FAQ page (Motex faq design) ----------------
const FAQS = [
  ['How does buying a car from Delgra Autos work?', 'Browse inspected cars online, then book a viewing at our Port Harcourt showroom or request a video walkaround. When you find your car, we confirm the final price in writing, you pay securely through Delgra Autos, and we handle documentation and handover — driving delivery or transporting the car to your city if you are outside Port Harcourt.'],
  ['Are the cars really inspected?', 'Yes. Every car we sell is physically inspected by a trained inspector covering the engine, transmission, electrics, brakes, steering, suspension, tyres, bodywork and a road test. Accident history, repainting, known faults and service records are checked and summarised on the listing, so you buy with eyes open.'],
  ['Can I buy if I am not in Port Harcourt?', 'Absolutely. Most of our buyers are outside Rivers State. We send detailed photos, inspection highlights and walkaround videos, coordinate secure payment, and arrange insured transport to Lagos, Abuja, Bayelsa, Akwa Ibom and other cities with signed delivery documentation.'],
  ['What payment methods do you accept?', 'Payment for cars is coordinated through Delgra Autos so both sides are protected. Talk to our team for the current confirmed payment channels for your purchase — never send money to an unknown personal account when buying a car.'],
  ['Can I pay in instalments or use finance?', 'Use the finance calculator on any car page to estimate monthly payments for your chosen deposit and term, then speak with our team. We will explain the reality of each option against your budget, including total cost — no hidden charges.'],
  ['How do I sell my car through Delgra Autos?', 'Send us your car details for a free valuation. We photograph and market your car to qualified buyers, handle all enquiries and viewings, and coordinate secure settlement when it sells. Getting started takes two minutes on our Sell Your Car page.'],
  ['Which documents do I receive with the car?', 'You receive the full ownership document set for the car — vehicle licence papers, proof of ownership transfer documents and our sale documentation. Our team verifies document details against the car (including VIN/chassis matching) before handover.'],
];
function FaqPage() {
  const [open, setOpen] = useState(0);
  return (<main>
    <PageBanner title="Frequently Asked Questions" crumb="Faq" />
    <section className="wrap mx2-faq-layout">
      <div className="mx2-faq-side">
        <img src="/cars/suv-dark.webp" alt="Delgra Autos customer car" loading="lazy" />
        <div className="mx2-side-card mx2-help-card"><h4>Still Have Questions?</h4><p>Call or WhatsApp our Port Harcourt sales team — Mon–Sat, 8am–7pm.</p>
          <a className="btn accent block" href={PHONE_LINK}>📞 {PHONE_DISPLAY}</a></div>
      </div>
      <div>
        <p className="eyebrow">Faq&apos;s</p><h2>General Frequently Asked Questions</h2>
        <p className="muted">Everything buyers and sellers usually ask before dealing with Delgra Autos. Your question is not here? Call {PHONE_DISPLAY}.</p>
        {FAQS.map(([q, a], i) => (
          <div className={'mx2-faq-item' + (open === i ? ' open' : '')} key={q}>
            <button className="mx2-faq-q" onClick={() => setOpen(open === i ? -1 : i)}>{q}<span>{open === i ? '−' : '+'}</span></button>
            {open === i && <p className="mx2-faq-a">{a}</p>}
          </div>))}
      </div>
    </section>
  </main>);
}

// ---------------- Team page (Motex team design) ----------------
function TeamPage() {
  const team = [
    ['CO', 'Founder & CEO', 'Vision, partnerships and customer trust. Oversees every major deal so standards never slip.'],
    ['HS', 'Head of Sales', 'Showroom advisory, fair pricing guidance and viewing bookings. Your first call when buying.'],
    ['LI', 'Lead Inspector', 'Certified inspections and honest condition grading — the reason our cars sell with confidence.'],
    ['ST', 'Service Technician', 'Servicing, detailing and delivery preparation, so every car leaves the lot road-ready.'],
  ];
  return (<main>
    <PageBanner title="Our Team" crumb="Our Team" />
    <section className="wrap"><SecHead eyebrow="Team" title="Meet With Our Team" />
      <div className="mx2-team-grid">{team.map(([ini, role, bio]) => (
        <article className="mx2-team-card" key={role}>
          <div className="mx2-team-ava">{ini}</div><h4>{role}</h4><p className="muted small">{bio}</p>
          <div className="row center"><a className="icon-call" href={PHONE_LINK} aria-label="Call Delgra Autos">📞</a><a className="icon-call" href={WA_LINK} target="_blank" rel="noreferrer" aria-label="WhatsApp Delgra Autos">💬</a></div>
        </article>))}
      </div>
      <div className="mx2-side-card mx2-help-card center" style={{ maxWidth: 640, margin: '1.4rem auto' }}>
        <h4>Talk To The Team</h4><p>Buying, selling or sourcing a car? One call covers it all.</p>
        <a className="btn accent" href={PHONE_LINK}>📞 {PHONE_DISPLAY}</a></div>
    </section>
  </main>);
}

// ---------------- Pricing page (Motex pricing design) ----------------
function PricingPage() {
  const plans = [
    { name: 'Launch Plan', price: '₦0', dur: 'First listing free', cta: 'Start Selling →', to: '/sell', feats: ['1 active car listing', 'Search all marketplace listings', 'Full listing info page', 'Save favourite cars', 'Showroom support (Mon–Sat)'] },
    { name: 'Standard Plan', price: '₦25,000', dur: 'Duration: 15 Days', cta: 'Choose Plan', to: '/register', feats: ['Up to 3 active listings', 'Search all marketplace listings', 'Full listing info & enquiry alerts', 'Create favourite lists', 'Priority enquiry handling'] },
    { name: 'Featured Plan', price: '₦45,000', dur: 'Duration: 1 Month', popular: true, cta: 'Choose Plan', to: '/register', feats: ['Up to 10 active listings', 'Featured on homepage & categories', 'Full listing info & enquiry alerts', 'Create favourite lists', 'Professional photo guidance'] },
    { name: 'Premium Dealer', price: '₦120,000', dur: 'Duration: 2 Months', cta: 'Choose Plan', to: '/register', feats: ['Unlimited active listings', 'Your own dealer page', 'Team accounts for staff', 'Featured placement priority', 'Dedicated account support'] },
  ];
  return (<main>
    <PageBanner title="Pricing Plan" crumb="Pricing Plan" />
    <section className="wrap"><SecHead eyebrow="Pricing" title="Our Pricing Plan" />
      <div className="mx2-plan-grid">{plans.map((p) => (
        <article className={'mx2-plan' + (p.popular ? ' popular' : '')} key={p.name}>
          {p.popular && <span className="mx2-plan-badge">Most Popular</span>}
          <h4>{p.name}</h4><p className="muted small">Duration: {p.dur.replace('Duration: ', '')}</p>
          <div className="mx2-plan-price">{p.price}</div>
          <ul className="mx2-plan-feats">{p.feats.map((f) => <li key={f}>✓ {f}</li>)}</ul>
          <button className={'btn block ' + (p.popular ? 'accent' : 'secondary')} onClick={() => go(p.to)}>{p.cta}</button>
        </article>))}
      </div>
      <p className="center muted">Plans are for dealers &amp; vehicle owners listing cars for sale. <strong>Car buyers always browse, enquire and buy completely free.</strong></p>
    </section>
  </main>);
}

// ---------------- Shop page (Motex shop design) ----------------
const PARTS = [
  { id: 1, name: 'Engine Oil & Filter Service Kit', cat: 'Engine', img: '/parts/engine.webp', price: 45000, was: 55000 },
  { id: 2, name: 'Turbocharger Assembly — Petrol', cat: 'Engine', img: '/parts/engine.webp', price: 390000 },
  { id: 3, name: 'Alloy Wheel Set — 17" (Set of 4)', cat: 'Wheels & Tyres', img: '/parts/tyres.webp', price: 320000, was: 380000 },
  { id: 4, name: 'Premium SUV Tyres — Pair', cat: 'Wheels & Tyres', img: '/parts/tyres.webp', price: 180000 },
  { id: 5, name: 'Car Battery 70Ah — Heavy Duty', cat: 'Electrical', img: '/parts/battery.webp', price: 95000, was: 115000 },
  { id: 6, name: 'Alternator & Starter Service Kit', cat: 'Electrical', img: '/parts/battery.webp', price: 145000 },
  { id: 7, name: 'Full Detailing & Car Care Kit', cat: 'Car Care', img: '/parts/care-kit.webp', price: 38000 },
  { id: 8, name: 'Interior Care Bundle — Leather & Trim', cat: 'Car Care', img: '/parts/care-kit.webp', price: 52000, was: 64000 },
];
function ShopPage() {
  const [cat, setCat] = useState('All'); const [sort, setSort] = useState('default');
  const cats = ['All', ...new Set(PARTS.map((p) => p.cat))];
  let items = PARTS.filter((p) => cat === 'All' || p.cat === cat);
  if (sort === 'price_asc') items = [...items].sort((a, b) => a.price - b.price);
  if (sort === 'price_desc') items = [...items].sort((a, b) => b.price - a.price);
  if (sort === 'name') items = [...items].sort((a, b) => a.name.localeCompare(b.name));
  return (<main>
    <PageBanner title="Our Shop" crumb="Shop" />
    <section className="wrap">
      <div className="mx2-resultsbar"><span>Showing <strong>1–{items.length}</strong> of <strong>{items.length}</strong> Results</span>
        <label className="mx2-sort">Sort By<select value={sort} onChange={(e) => setSort(e.target.value)}><option value="default">Default</option><option value="price_asc">Low Price</option><option value="price_desc">High Price</option><option value="name">Name A–Z</option></select></label></div>
      <div className="row wrap mx2-chips">{cats.map((c) => <button key={c} className={'mx2-chip-btn' + (cat === c ? ' on' : '')} onClick={() => setCat(c)}>{c}</button>)}</div>
      <div className="car-grid">{items.map((p) => (
        <article className="mx2-shop-card" key={p.id}>
          <div className="mx-car-imgwrap"><img src={p.img} alt={p.name} loading="lazy" />
            {p.was && <span className="mx-status">Sale</span>}<span className="mx-seller-badge">{p.cat}</span></div>
          <div className="mx-car-body"><h4>{p.name}</h4><div className="stars">★★★★★ <span>Delgra service partners</span></div>
            <div className="mx2-shop-price">{p.was && <s>{naira(p.was * 100)}</s>} <strong>{naira(p.price * 100)}</strong></div>
            <div className="row"><a className="btn small whatsapp flex1" target="_blank" rel="noreferrer" href={WA_LINK + '?text=' + encodeURIComponent(`Hello Delgra Autos, I want to order: ${p.name} (${naira(p.price * 100)}). Is it available?`)}>🛒 Order on WhatsApp</a><a className="icon-call" href={PHONE_LINK} aria-label="Call to order">📞</a></div>
          </div>
        </article>))}
      </div>
      <p className="center muted small">Parts are supplied &amp; fitted through Delgra service partners in Port Harcourt. Payment confirmed before fitting — always.</p>
    </section>
  </main>);
}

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
function LegalShell({ title, children }) {
  return (<main><PageBanner title={title} crumb={title} />
    <article className="wrap mx3-legal">{children}
      <p className="muted small" style={{ marginTop: '2rem' }}>Delgra Autos · Port Harcourt, Rivers State · 📞 <a href={PHONE_LINK}>{PHONE_DISPLAY}</a> · Mon–Sat 8:00am–7:00pm</p>
    </article></main>);
}
function TermsPage() {
  return (<LegalShell title="Terms of Service">
    <h2>1. About Delgra Autos</h2><p>Delgra Autos operates an inspection-first vehicle marketplace in Port Harcourt, Nigeria. We list company-owned stock and verified partner-dealer stock, arrange independent inspections, coordinate viewings, secure payment through bank/payment-provider channels, and support delivery and handover. Delgra Autos is an intermediary and coordinator: purchase funds move through the validated bank/provider route named at checkout — this platform never holds buyer funds in an in-app wallet.</p>
    <h2>2. Accounts &amp; verification</h2><p>You must provide accurate information when registering. Buyers progress through verification levels: Level 1 by email/phone code, Level 2 by identity-document or NIN verification. Accounts used fraudulently, or to misrepresent a vehicle, may be suspended.</p>
    <h2>3. Listings, inspections &amp; accuracy</h2><p>Every vehicle offered on this platform is physically inspected before publication where it is partner or showroom stock. Listings disclose known accident history, repainting, faults and service history as recorded at inspection. Inspection findings describe the vehicle at the time of inspection and are not a guarantee against future mechanical failure. Mileage is recorded from the odometer and vehicle documents.</p>
    <h2>4. Prices, offers &amp; payments</h2><p>Advertised prices are in Nigerian Naira (NGN). An offer becomes binding only when both parties accept commercial terms and they are locked in the system. Payment instructions are issued only through Delgra-coordinated bank/provider channels — never pay a stranger's personal account for a vehicle arranged through us. Seller settlement occurs after provider confirmation and reconciliation.</p>
    <h2>5. Delivery &amp; handover</h2><p>Vehicles can be collected at our Port Harcourt showroom or transported to your city by insured carrier against a signed delivery note. Ownership documents are transferred at handover. Please inspect the vehicle on delivery and report discrepancies within 24 hours.</p>
    <h2>6. Prohibited conduct</h2><p>You may not: list stolen, encumbered or misdescribed vehicles; falsify documents, identities or inspection evidence; contact parties to transact off-platform in order to evade agreed fees on platform-introduced deals; or misuse another user's personal data.</p>
    <h2>7. Liability</h2><p>To the extent permitted by Nigerian law, Delgra Autos is not liable for indirect losses arising from vehicle defects beyond those recorded in the inspection report, or for delays caused by carriers, banks or government registries. Nothing in these terms limits liability that cannot be limited by law.</p>
    <h2>8. Changes &amp; governing law</h2><p>We may update these terms; material changes will be posted on this page with a new date. These terms are governed by the laws of the Federal Republic of Nigeria. Questions: call {PHONE_DISPLAY}.</p>
  </LegalShell>);
}
function PrivacyPage() {
  return (<LegalShell title="Privacy Policy">
    <h2>How we handle your personal data (Nigeria Data Protection Act 2023)</h2>
    <p>Delgra Autos (Port Harcourt, Rivers State) is the data controller for personal data processed through this marketplace. You can reach our privacy contact by phone or WhatsApp on {PHONE_DISPLAY}, Mon–Sat 8:00am–7:00pm.</p>
    <h2>What we collect</h2><p>Account data (name, email, phone, password — stored hashed); verification data (email/phone codes; NIN is processed and stored only as a cryptographic hash plus last four digits); enquiry and deal records; vehicle documents uploaded by sellers; inspection evidence; payment references (never card numbers — payments are processed by the payment provider); and basic device/usage data needed to run and secure the service.</p>
    <h2>Why we process it</h2><p>To operate accounts and verification, match buyers with inspected cars, coordinate viewings, payments, delivery and settlement, prevent fraud and stolen-vehicle listings, comply with legal obligations, and improve the service. We process data on the basis of contract performance, legitimate interests (fraud prevention, security) and legal obligation.</p>
    <h2>Who we share it with</h2><p>Only as needed: the selling dealer and assigned inspector for a transaction you enter; the payment provider/bank for your payment; delivery carriers for your vehicle; and regulators or law enforcement where legally required. We do not sell personal data.</p>
    <h2>Retention &amp; security</h2><p>Transaction records are retained as required for tax, accounting and dispute resolution. Passwords are hashed (scrypt), sessions are HttpOnly cookies, private documents are access-controlled and audit-logged, and staff authenticator secrets are encrypted at rest. No system is perfectly secure, but we apply layered controls appropriate to the risk.</p>
    <h2>Your rights</h2><p>Under the NDPA you may request access to, correction of, or deletion of your personal data (subject to legal retention duties), and object to certain processing. Contact us on {PHONE_DISPLAY} and we will respond within the statutory period.</p>
    <h2>Cookies</h2><p>We use only essential cookies (sign-in session) and local storage for preferences such as favourites, comparisons and this consent choice. We run no advertising trackers.</p>
  </LegalShell>);
}
function RefundPage() {
  return (<LegalShell title="Refund Policy">
    <h2>Our refund promise</h2><p>Because every Delgra car is inspected before sale and funds move only through confirmed bank/payment-provider channels, refunds are straightforward — money flows back through the same channel it arrived by.</p>
    <h2>Before handover</h2><p>If a purchase is cancelled before vehicle handover (for example the vehicle becomes unavailable, documents cannot be verified, or a locked deal is mutually cancelled), any amount held by the provider/bank for that purchase is refunded to the original payment method. Provider processing timelines (typically 3–10 business days depending on the bank) apply.</p>
    <h2>Reservation/inspection fees</h2><p>Fees paid for sourcing or pre-purchase inspection services are refundable where the service was not performed. Where an inspection was completed, the report is yours to keep and that service fee is earned.</p>
    <h2>After handover</h2><p>Vehicles are sold with their inspection condition disclosed upfront. If the delivered vehicle materially differs from its inspection record (identity, documents or undisclosed major accident damage), contact us within 24 hours of delivery at {PHONE_DISPLAY} — we will investigate and, where the claim is valid, agree rescission and a full refund against return of the vehicle and documents.</p>
    <h2>How to request a refund</h2><p>Call or WhatsApp {PHONE_DISPLAY} with your deal reference. Finance verifies the payment reference, processes the reversal through the original provider/bank, and confirms completion to you. Partial refunds (e.g. agreed price adjustments) are recorded against the same reference.</p>
  </LegalShell>);
}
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
    const onF = () => setFavCount(getFavs().length), onC = () => setCmpCount(getCompare().length), onS = () => { setShowTop(scrollY > 600); scrollCacheRef.current[rawRouteRef.current] = scrollY; };
    addEventListener('fav-changed', onF); addEventListener('compare-changed', onC); addEventListener('scroll', onS);
    return () => { removeEventListener('fav-changed', onF); removeEventListener('compare-changed', onC); removeEventListener('scroll', onS); };
  }, []);
  useEffect(() => { setDrawer(false); }, [base]);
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
        <button className="mx-icon-btn" aria-label="Search cars" onClick={() => setSearchOpen(!searchOpen)}>🔍</button>
        <a className="mx-icon-btn" href="#/favorites" aria-label="My favourites">🤍{favCount > 0 && <sup>{favCount}</sup>}</a><NotifBell user={user} />
        <a className="mx-icon-btn" href="#/compare" aria-label="Compare cars">⇄{cmpCount > 0 && <sup>{cmpCount}</sup>}</a>
        <a className="btn small accent mx-add-listing" href="#/sell">＋ Add Listing</a>
        <button className="mx-icon-btn mx-burger" aria-label="Open menu" onClick={() => setDrawer(true)}>☰</button>
      </div>
      {searchOpen && <form className="mx-searchbar" onSubmit={(e) => { e.preventDefault(); go('/?q=' + encodeURIComponent(kw)); setSearchOpen(false); }}>
        <input autoFocus placeholder="Search by make or model — e.g. Toyota Camry, Lexus…" value={kw} onChange={(e) => setKw(e.target.value)} />
        <button className="btn accent" type="submit">Search</button></form>}
    </header>

    {drawer && <div className="mx-drawer-wrap" onClick={() => setDrawer(false)}><aside className="mx-drawer" role="dialog" aria-modal="true" aria-label="Menu" onClick={(e) => e.stopPropagation()}>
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
    {base === '/how' && <AboutPage />}
    {base === '/services' && <ServicesPage />}
    {base === '/contact' && <ContactPage />}
    {base === '/blog' && <BlogPage />}
    {parts[0] === 'blog' && parts[1] && <ArticlePage id={parts[1]} />}
    {base === '/calculator' && <CalculatorPage />}
    {base === '/dealers' && <DealersPage />}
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
    {base === '/d2' && <Home2 />}
    {base === '/d3' && <Home3 />}
    {base === '/cars' && <InventoryPage init={init} mode="grid" notify={notify} />}
    {base === '/cars-list' && <InventoryPage init={init} mode="list" notify={notify} />}
    {base === '/faq' && <FaqPage />}
    {base === '/team' && <TeamPage />}
    {base === '/pricing' && <PricingPage />}
    {base === '/shop' && <ShopPage />}
    {base === '/terms' && <TermsPage />}
    {base === '/privacy' && <PrivacyPage />}
    {base === '/refunds' && <RefundPage />}
    {parts[0] === 'dealer' && parts[1] && <DealerSingle orgId={parts[1]} notify={notify} />}
    {parts[0] === 'service' && parts[1] && <ServiceSingle slug={parts[1]} />}
    {!matched && <NotFoundPage />}</React.Fragment>
    {!portal && <SiteFooter notify={notify} />}
    {portal && <footer className="portal-foot">© {new Date().getFullYear()} {BRAND} — Client Portal</footer>}
    {cmpCount > 0 && base !== '/compare' && <div className="mx-compare-bar"><span>⇄ {cmpCount} car(s) selected</span><button className="btn small accent" onClick={() => go('/compare')}>Compare Now</button><button className="btn tiny secondary" onClick={() => { localStorage.setItem('da_compare', '[]'); dispatchEvent(new Event('compare-changed')); }}>Clear</button></div>}
    {<CookieBanner />}
    {showTop && <button className="mx-scrolltop" aria-label="Back to top" onClick={() => scrollTo({ top: 0, behavior: 'smooth' })}>↑</button>}
  </div>);
}
export { api, post, naira, fmtDate, Badge, SECTIONS, uploadFile };
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
createRoot(document.getElementById('root')).render(<App />);
