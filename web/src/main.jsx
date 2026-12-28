import React, { useEffect, useState, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const api = async (path, opts = {}) => {
  const r = await fetch('/api/v1/' + path, { credentials: 'include', headers: { 'Content-Type': 'application/json' }, ...opts });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error + (data.blockers ? ' — ' + data.blockers.join('; ') : ''));
  return data;
};
const post = (p, b) => api(p, { method: 'POST', body: JSON.stringify(b || {}) });
const naira = (k) => '₦' + Math.round((k || 0) / 100).toLocaleString('en-NG');
const fmtDate = (s) => s ? new Date(s).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
const useHash = () => { const [h, setH] = useState(location.hash.slice(1) || '/'); useEffect(() => { const f = () => setH(location.hash.slice(1) || '/'); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []); return h; };
const go = (p) => { location.hash = p; };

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
  if (v.body_type === 'SUV') return (v.model || '').includes('RX') || (v.model || '').includes('Highlander') ? '/cars/suv-white.jpg' : '/cars/suv-dark.jpg';
  if (luxury) return '/cars/luxury-sedan-dark.jpg';
  return '/cars/sedan-silver.jpg';
}
const Badge = ({ children, tone }) => <span className={`badge ${tone || ''}`}>{children}</span>;

function VehicleCard({ v, favs, compares }) {
  const isFav = favs.includes(v.id), isCmp = compares.includes(v.id);
  return (
    <article className="mx-car-card">
      <div className="mx-car-imgwrap">
        <img src={carImage(v)} alt={`${v.year} ${v.make} ${v.model}`} loading="lazy" onClick={() => go('/vehicle/' + v.id)} />
        <span className="mx-status">{v.usage_category?.includes('Foreign') ? 'Foreign Used' : 'Nigeria Used'}</span>
        <span className="mx-seller-badge">{v.seller_badge || 'Partner Verified'}</span>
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
    <div className="calc-out"><span>Estimated monthly</span><strong>{naira(Math.round(monthly * 100))}</strong><small>Illustrative at 24% p.a. over {months} months after deposit. Final terms confirmed with our finance partners.</small></div></div>);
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
  { img: '/cars/hero.jpg', kicker: 'Welcome To Delgra Autos!', title: 'Best Way To Find Your Dream Car', sub: 'Inspected quality cars at honest prices — verified documents, certified condition, nationwide delivery.' },
  { img: '/cars/suv-white.jpg', kicker: 'Family-Ready SUVs', title: 'Space, Power & Peace of Mind', sub: 'From Toyota Highlander to Lexus RX — every SUV on our lot passes a full professional inspection first.' },
  { img: '/cars/luxury-sedan-dark.jpg', kicker: 'Executive Class', title: 'Luxury Sedans, Ready To Drive', sub: 'Mercedes-Benz and Lexus comfort with verified history. Test drive today at our Port Harcourt showroom.' },
];
const BLOG_POSTS = [
  { id: 'inspect-before-you-buy', title: 'Why Every Smart Buyer Inspects Before Paying', img: '/cars/suv-dark.jpg', date: 'Buyer\'s Guide', excerpt: 'The checks that separate a bargain from a money pit — and what our inspectors look for on every car.', body: ['A car can look perfect on the outside and still hide expensive problems. Before you pay for any used car, a physical inspection should cover the engine and transmission, electrics, brakes, steering and suspension, tyres, bodywork and a road test.', 'At Delgra Autos every vehicle is inspected before it is offered for sale, and the conditions are recorded: accident history, repainting, known faults and service history are disclosed to you upfront. Ask for the inspection highlights during your viewing — a confident seller will always share them.', 'Our advice: never rely on photos alone, always see the car (or send someone you trust), confirm the documents match the VIN and engine number, and budget a little for first servicing. Buy the car that was checked, not just the car that photographs well.'] },
  { id: 'nigeria-used-vs-foreign-used', title: 'Nigeria-Used vs Foreign-Used: Which Should You Choose?', img: '/cars/sedan-silver.jpg', date: 'Buying Tips', excerpt: 'Both can be excellent — the difference is condition, not origin. Here is how to judge each one fairly.', body: ['Foreign-used cars (often called Tokunbo) typically arrive with lower mileage and factory-fresh interiors, but shipping and clearing costs are reflected in the price, and their history abroad can be harder to verify.', 'Nigeria-used cars you can inspect in person, meet the owner, and verify every document locally. With a proper inspection and service history, a good Nigeria-used car can outlast a poorly chosen foreign-used one.', 'At Delgra Autos we stock both, and every car — regardless of origin — passes the same inspection and document verification before sale. Judge the individual car, its condition report and its price, not the label.'] },
  { id: 'sell-your-car-faster', title: 'Five Ways To Sell Your Car Faster (Without Dropping Your Price)', img: '/cars/coupe-sport.jpg', date: 'Seller\'s Corner', excerpt: 'Clean photos, honest disclosure and the right price window — what actually moves a car quickly in PH.', body: ['First impressions sell cars: clean the car inside and out, remove clutter, and photograph it in daylight from every angle — including the dashboard with the true mileage.', 'Be upfront about faults. Buyers in Port Harcourt have been burned before, so a seller who discloses a fault and prices fairly earns trust fast — and the right buyer will close quickly.', 'Or let us do the work: Delgra Autos markets your car to ready buyers, handles all enquiries and viewings, and settles your agreed amount when it sells. You focus on your day; we focus on your car.'] },
];
const CATEGORIES = [
  ['Sedan', '/cars/sedan-silver.jpg', { body_type: 'Sedan' }], ['SUV', '/cars/suv-white.jpg', { body_type: 'SUV' }],
  ['Hatchback', '/cars/sedan-silver.jpg', { body_type: 'Hatchback' }], ['Coupe', '/cars/coupe-sport.jpg', { body_type: 'Coupe' }],
  ['Pickup', '/cars/suv-dark.jpg', { body_type: 'Pickup' }], ['Van / MPV', '/cars/suv-white.jpg', { body_type: 'Van' }],
  ['Luxury', '/cars/luxury-sedan-dark.jpg', { premium: '1' }], ['Hybrid', '/cars/sedan-silver.jpg', { fuel: 'Hybrid' }],
  ['Electric', '/cars/coupe-sport.jpg', { fuel: 'Electric' }], ['Sports', '/cars/coupe-sport.jpg', { body_type: 'Coupe' }],
  ['Crossover', '/cars/suv-dark.jpg', { body_type: 'SUV' }], ['Family Cars', '/cars/suv-white.jpg', { body_type: 'SUV' }],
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
      <div className="mx-about-img"><img src="/cars/suv-dark.jpg" alt="Delgra Autos showroom car" loading="lazy" />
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
    <section className="mx-video" style={{ backgroundImage: 'url(/cars/hero.jpg)' }}>
      <button className="mx-play" aria-label="Play showroom tour" onClick={() => setVideoOpen(true)}>▶</button>
      <p>Take a tour of our showroom</p>
    </section>
    {videoOpen && <div className="mx-modal" onClick={() => setVideoOpen(false)}><div className="mx-modal-box" onClick={(e) => e.stopPropagation()}>
      <button className="mx-modal-x" onClick={() => setVideoOpen(false)}>✕</button>
      <img src={['/cars/hero.jpg','/cars/suv-white.jpg','/cars/luxury-sedan-dark.jpg','/cars/sedan-silver.jpg'][vSlide]} alt="Delgra Autos showroom" />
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
        <img className="mx-choose-img" src="/cars/suv-white.jpg" alt="Quality inspected car" loading="lazy" /></div>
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
      <img src="/cars/hero.jpg" alt="Delgra Autos app" loading="lazy" />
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
    </section>
  </main>);
}
function AboutPage() {
  return (<main>
    <section className="page-hero"><div className="wrap"><p className="eyebrow light">★ About Us</p><h1>Port Harcourt's Trusted Car Dealer</h1><p>{BRAND} — inspected quality cars, verified documents, honest prices, nationwide delivery.</p></div></section>
    <section className="wrap split">
      <img className="split-img" src="/cars/hero.jpg" alt="Delgra Autos showroom" loading="lazy" />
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
function ServicesPage() {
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
function DealersPage() {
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
function FavoritesPage({ notify }) {
  const [cars, setCars] = useState([]); const [favs, setFavs] = useState(getFavs());
  useEffect(() => { const onF = () => setFavs(getFavs()); addEventListener('fav-changed', onF);
    api('public/vehicles?limit=60').then((d) => setCars(d.vehicles)).catch((e) => notify(e.message, 'err'));
    return () => removeEventListener('fav-changed', onF); }, []);
  const mine = cars.filter((v) => favs.includes(v.id));
  return (<main className="wrap"><h1>❤️ My Favourite Cars</h1>
    {mine.length === 0 ? <div className="card empty">No favourites yet — tap the 🤍 heart on any car to save it here.</div>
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
  const submit = async (e) => { e.preventDefault();
    try {
      if (mode === 'register') { const d = await post('auth/register', form); setUser(d.user); notify('Account created. Verify email (Level 1) from your dashboard.'); go(d.user.role === 'buyer' ? '/buyer' : d.user.role === 'inspector' ? '/inspector' : '/vendor'); }
      else { const d = await post('auth/login', { email: form.email, password: form.password });
        if (d.mfa_required) { setMfaToken(d.mfa_token); notify('Staff MFA required — enter your authenticator code.'); }
        else { setUser(d.user); notify('Welcome back ✓'); go(d.user.role === 'buyer' ? '/buyer' : ['dealer_owner','vendor_individual'].includes(d.user.role) ? '/vendor' : ['inspector'].includes(d.user.role) ? '/inspector' : '/admin'); } }
    } catch (err2) { notify(err2.message, 'err'); } };
  if (mfaToken) return (<main className="wrap narrow"><div className="card"><h2>Authenticator code</h2>
    <label>6-digit code<input value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} inputMode="numeric" /></label>
    <button className="btn" onClick={async () => { try { const d = await post('auth/mfa', { mfa_token: mfaToken, code: mfaCode }); setUser(d.user); go('/admin'); } catch (e) { notify(e.message, 'err'); } }}>Verify & sign in</button></div></main>);
  return (<main className="wrap narrow"><div className="card"><h1>{mode === 'register' ? 'Create account' : 'Sign in'}</h1>
    <form onSubmit={submit}>
      {mode === 'register' && <><label>Full name<input required value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} /></label>
        <label>Phone<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="080…" /></label>
        <label>Account type<select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="buyer">Buyer</option><option value="vendor_individual">Vehicle owner (vendor)</option><option value="dealer_owner">Dealer</option><option value="inspector">Inspector (staff-approved)</option></select></label></>}
      <label>Email<input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
      <label>Password<input required type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={mode === 'register' ? '10+ chars, upper+lower+digit' : ''} /></label>
      <button className="btn block">{mode === 'register' ? 'Create account' : 'Sign in'}</button></form>
    <p className="muted">{mode === 'register' ? <>Already have an account? <a href="#/login">Sign in</a></> : <>New here? <a href="#/register">Create account</a> · Demo (seed only): admin@demo.local / Demo1234!</>}</p>
    <p className="muted small">Staff accounts use authenticator-app MFA. Buyer browsing is open; viewing/offer actions need Level-1 email verification.</p></div></main>);
}

function VerifyCard({ user, setUser, notify }) {
  const [code, setCode] = useState(''); const [devCode, setDevCode] = useState('');
  if (!user) return null;
  const request = async () => { const d = await post('auth/otp/request', { email: user.email }); setDevCode(d.dev_code || ''); notify(d.dev_code ? 'Dev mode: code shown (no funded email configured)' : 'Code sent by email (check spam). If quota is exhausted it will be queued — in-app account still works.'); };
  const verify = async () => { try { const d = await post('auth/otp/verify', { email: user.email, code }); setUser(d.user); notify('✓ Level 1 verified'); } catch (e) { notify(e.message, 'err'); } };
  return (<div className="card"><h3>Verification</h3><p>Level: <strong>{user.verification_level}</strong> {user.verification_level >= 1 ? '✓ email verified' : '— verify email to request viewings/offers'}</p>
    {user.verification_level < 1 && <><button className="btn secondary" onClick={request}>Email me a 6-digit code</button>
      {devCode && <p className="devnote">Development mode (no email key): code <code>{devCode}</code></p>}
      <div className="row"><input placeholder="123456" value={code} onChange={(e) => setCode(e.target.value)} /><button className="btn" onClick={verify}>Verify</button></div></>}
    <p className="muted small">Level 2 (identity document) is a manual staff review at $0 — request it from the buyer dashboard. No paid KYC/biometric API is used, and raw NIN/biometrics are not stored by this app.</p></div>);
}

// ---------------- Buyer ----------------
function Buyer({ user, setUser, notify }) {
  const [deals, setDeals] = useState([]); const [open, setOpen] = useState(null); const [msg, setMsg] = useState(''); const [docBusy, setDocBusy] = useState(false); const [notifs, setNotifs] = useState([]);
  const load = () => { api('buyer/deals').then((d) => setDeals(d.deals)).catch((e) => notify(e.message, 'err')); api('notifications/mine').then((d) => setNotifs(d.notifications || [])).catch(() => {}); };
  useEffect(() => { load(); }, []);
  const openDeal = (id) => api('deals/' + id).then(setOpen).catch((e) => notify(e.message, 'err'));
  const requestL2 = async (e) => { const f = e.target.files[0]; if (!f) return; setDocBusy(true);
    try { const m = await uploadFile(f, 'document', 'private'); await post('buyer/verifications', { media_id: m.media_id }); notify('✓ Level-2 document submitted for manual staff review.'); }
    catch (err2) { notify(err2.message, 'err'); } setDocBusy(false); };
  if (!user) return <main className="wrap"><div className="card">Please <a href="#/login">sign in</a> as a buyer.</div></main>;
  return (<main className="wrap"><h1>Buyer dashboard</h1>
    {notifs.length > 0 && <div className="card"><h3>🔔 Latest updates</h3>{notifs.slice(0, 6).map((n) => <p key={n.id}><strong>{n.title}</strong> — {n.body} <span className="muted">{fmtDate(n.created_at)}</span></p>)}</div>}
    <VerifyCard user={user} setUser={setUser} notify={notify} />
    <div className="card"><h3>Level-2 identity document (manual review)</h3><p className="muted">Upload a clear ID document photo. It is stored privately, access-logged, and only the outcome is recorded. Required before high-intent progression at staff discretion.</p>
      <input type="file" accept="image/*" onChange={requestL2} disabled={docBusy} />{docBusy && ' Uploading…'}</div>
    <h2>My deals</h2>
    {deals.length === 0 ? <div className="card">No enquiries yet. Browse <a href="#/">vehicles</a> and submit an enquiry — each creates a traceable Deal.</div>
      : deals.map((d) => <div className="card row between" key={d.id}><span><strong>{d.code}</strong> · {d.type} · <Badge>{d.status.replaceAll('_', ' ')}</Badge><br /><span className="muted">{fmtDate(d.created_at)}</span></span><button className="btn secondary" onClick={() => openDeal(d.id)}>Open</button></div>)}
    {open && <div className="card"><h3>Deal {open.deal.code} — {open.deal.status.replaceAll('_', ' ')}</h3>
      <ol className="timeline">{open.events.map((e) => <li key={e.id}>{fmtDate(e.created_at)} — {e.action} {e.note}</li>)}</ol>
      <h4>Messages (staff-mediated)</h4>{open.messages.map((m) => <p key={m.id} className={m.visibility === 'internal' ? 'internal-msg' : ''}><span className="muted">{fmtDate(m.created_at)}</span> {m.body}</p>)}
      <div className="row"><input placeholder="Message operations…" value={msg} onChange={(e) => setMsg(e.target.value)} /><button className="btn" onClick={async () => { await post(`deals/${open.deal.id}/messages`, { body: msg }); setMsg(''); openDeal(open.deal.id); }}>Send</button></div>
      <h4>Offers</h4>{open.offers.map((o) => <p key={o.id}>{o.kind} — <strong>{naira(o.amount_kobo)}</strong> · {o.status} {o.conditions && `· ${o.conditions}`}</p>)}
      <MakeOffer dealId={open.deal.id} notify={notify} refresh={() => openDeal(open.deal.id)} />
      <h4>Viewings</h4>{open.viewings.map((v) => <p key={v.id}>{fmtDate(v.scheduled_at)} · {v.location_text} · {v.status}</p>)}
    </div>}
  </main>);
}
function MakeOffer({ dealId, notify, refresh }) {
  const [amt, setAmt] = useState(''); const [cond, setCond] = useState('');
  return <div className="row wrap"><input placeholder="Offer ₦" inputMode="numeric" value={amt} onChange={(e) => setAmt(e.target.value)} /><input placeholder="Conditions (optional)" value={cond} onChange={(e) => setCond(e.target.value)} /><button className="btn secondary" onClick={async () => { try { await post(`deals/${dealId}/offers`, { amount_naira: amt, conditions: cond }); notify('Offer recorded ✓ (versioned, never silently edited)'); refresh(); } catch (e) { notify(e.message, 'err'); } }}>Submit offer</button></div>;
}

// ---------------- Vendor ----------------
function Vendor({ user, notify }) {
  const [profile, setProfile] = useState(null); const [vehicles, setVehicles] = useState([]); const [mediaIds, setMediaIds] = useState([]); const [docIds, setDocIds] = useState([]); const [busy, setBusy] = useState(''); const [team, setTeam] = useState([]); const [invite, setInvite] = useState({ email: '', display_name: '', role_in_org: 'sales' });
  const [pf, setPf] = useState({ legal_name: '', phone: '', state: 'Rivers', city: 'Port Harcourt', lga: '', bank_name: '', account_number: '', accept_agreement: false, kind: 'individual' });
  const [vf, setVf] = useState({ make: '', model: '', year: '', trim: '', vin: '', engine_no: '', engine_size: '', body_type: 'Sedan', seating: '', drivetrain: '', fuel: 'Petrol', transmission: 'Automatic', mileage: '', mileage_source: 'Dashboard photo', usage_category: 'Nigeria-used', origin: '', known_owners: '', service_history: '', accident_history: '', repainting: '', repairs: '', known_faults: '', spare_key: false, state: 'Rivers', city: 'Port Harcourt', lga: '', inspection_location: '', asking_price_naira: '', negotiable: true, min_payout_naira: '', description_public: '' });
  const load = () => api('vendor/profile').then((d) => { setProfile(d.profile); setVehicles(d.vehicles || []); if (d.profile) setPf((x) => ({ ...x, legal_name: d.profile.legal_name, phone: d.profile.phone, state: d.profile.state, city: d.profile.city, lga: d.profile.lga })); }).catch((e) => notify(e.message, 'err'));
  const loadTeam = () => api('vendor/team').then((d) => setTeam(d.members || [])).catch(() => {});
  useEffect(() => { if (user) { load(); loadTeam(); } }, [user]);
  if (!user) return <main className="wrap"><div className="card">Please <a href="#/register">register/sign in</a> as a vendor.</div></main>;
  const up = async (e, kind, visibility) => { const files = [...(e.target.files || [])]; if (!files.length) return; setBusy(`Uploading ${files.length}…`);
    try { for (const f of files) { const m = await uploadFile(f, kind, visibility); if (kind === 'photo') setMediaIds((x) => [...x, m.media_id]); if (kind === 'document') setDocIds((x) => [...x, m.media_id]); } notify(`Uploaded ${files.length} file(s) ✓ (${visibility})`); } catch (err2) { notify(err2.message, 'err'); } setBusy(''); e.target.value=''; };
  return (<main className="wrap"><h1>Vendor portal</h1>
    <div className="card"><h3>Vendor profile — status: <Badge tone={profile?.status === 'approved' ? 'ok' : 'warn'}>{profile?.status || 'not created'}</Badge></h3>
      <div className="form-grid">
        <label>Legal name / dealer name<input value={pf.legal_name} onChange={(e) => setPf({ ...pf, legal_name: e.target.value })} /></label>
        <label>Phone<input value={pf.phone} onChange={(e) => setPf({ ...pf, phone: e.target.value })} /></label>
        <label>State<input value={pf.state} onChange={(e) => setPf({ ...pf, state: e.target.value })} /></label><label>City<input value={pf.city} onChange={(e) => setPf({ ...pf, city: e.target.value })} /></label>
        <label>LGA<input value={pf.lga} onChange={(e) => setPf({ ...pf, lga: e.target.value })} /></label><label>Bank name<input value={pf.bank_name} onChange={(e) => setPf({ ...pf, bank_name: e.target.value })} /></label>
        <label>Settlement account number<input value={pf.account_number} onChange={(e) => setPf({ ...pf, account_number: e.target.value })} placeholder="Only last 4 stored" /></label>
      </div>
      <label className="check"><input type="checkbox" checked={pf.accept_agreement} onChange={(e) => setPf({ ...pf, accept_agreement: e.target.checked })} /> I accept the vendor agreement & declare authority to sell / truthful disclosure</label>
      <button className="btn" onClick={async () => { try { await post('vendor/profile', pf); notify('Profile saved ✓ (staff approval required before publication)'); load(); } catch (e) { notify(e.message, 'err'); } }}>Save profile</button>
      <p className="muted small">Full account numbers are never stored — only last 4. Bank ownership is verified by staff before first settlement; changes need dual approval.</p></div>

    <div className="card"><h3>👥 Dealer Team</h3><p className="muted">Invite staff to manage stock with you (dealer accounts).</p>
      <div className="row wrap"><input placeholder="Staff email" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} /><input placeholder="Staff name" value={invite.display_name} onChange={(e) => setInvite({ ...invite, display_name: e.target.value })} />
      <select value={invite.role_in_org} onChange={(e) => setInvite({ ...invite, role_in_org: e.target.value })}><option value="sales">Sales</option><option value="manager">Manager</option><option value="accounts">Accounts</option></select>
      <button className="btn small" onClick={async () => { try { await post('vendor/team/invite', invite); notify('Team member added ✓'); setInvite({ email: '', display_name: '', role_in_org: 'sales' }); loadTeam(); } catch (e) { notify(e.message, 'err'); } }}>Add Team Member</button></div>
      {team.map((m) => <p key={m.id}>👤 {m.display_name || m.email} · {m.role_in_org} · <Badge>{m.status}</Badge></p>)}</div>
    <div className="card"><h3>Submit a vehicle (third-party)</h3><p className="muted">Photos become public only after approval + publication. Documents stay private. Confidential minimum payout is staff-only.</p>
      <div className="form-grid">
        {[['make','Make *'],['model','Model *'],['year','Year'],['trim','Trim'],['vin','VIN / chassis'],['engine_no','Engine no.'],['engine_size','Engine size'],['body_type','Body type'],['seating','Seats'],['drivetrain','Drivetrain'],['fuel','Fuel'],['transmission','Transmission'],['mileage','Mileage km'],['usage_category','Nigeria-used / Foreign-used'],['origin','Import origin'],['known_owners','Known owners'],['service_history','Service history'],['accident_history','Accident/flood history'],['repainting','Repainting'],['repairs','Repairs'],['known_faults','Known faults'],['inspection_location','Inspection location'],['asking_price_naira','Asking price ₦ *'],['min_payout_naira','Confidential min payout ₦ (private)'],['lga','LGA'],['video_url','Walkaround video URL (MP4/YouTube)']].map(([k, label]) => (
          <label key={k}>{label}<input value={vf[k] || ''} onChange={(e) => setVf({ ...vf, [k]: e.target.value })} /></label>))}
      </div>
      <label>Public description<textarea rows={2} value={vf.description_public} onChange={(e) => setVf({ ...vf, description_public: e.target.value })} /></label>
      <label className="check"><input type="checkbox" checked={vf.spare_key} onChange={(e) => setVf({ ...vf, spare_key: e.target.checked })} /> Spare key available</label>
      <label className="check"><input type="checkbox" checked={vf.negotiable} onChange={(e) => setVf({ ...vf, negotiable: e.target.checked })} /> Price negotiable</label>
      <div className="row wrap"><label>Public photos (select many)<input type="file" accept="image/*" multiple onChange={(e) => up(e, 'photo', 'public')} /></label>
        <label>Authority documents (private)<input type="file" accept="image/*" multiple onChange={(e) => up(e, 'document', 'private')} /></label><span>{busy}</span><span className="muted">{mediaIds.length} photo(s) + {docIds.length} doc(s) attached to next draft</span></div>
      <p className="muted small">Authority/ownership document uploads attach to this draft on save and satisfy the document step of the publication gate for staff review.</p>
      <button className="btn" onClick={async () => { try { const d = await post('vendor/vehicles', { ...vf, media_ids: [...mediaIds, ...docIds] }); notify(`Draft created ✓ ${d.vin_check_advisory === false ? '(VIN check-digit advisory failed — staff will verify physically)' : ''}`); setMediaIds([]); setDocIds([]); load(); } catch (e) { notify(e.message, 'err'); } }}>Save draft</button>
      <button className="btn secondary" onClick={async () => { notify('Save the draft first, then use Submit on the vehicle row below.'); }}>How to submit ↓</button></div>

    <h2>My vehicles</h2>
    {vehicles.map((v) => <div className="card" key={v.id}><div className="row between"><span><strong>{v.year} {v.make} {v.model}</strong> <Badge>{v.status.replaceAll('_', ' ')}</Badge><br /><span className="muted">{naira(v.asking_price_kobo)} · {v.city} · min payout (private): {v.min_payout_kobo ? naira(v.min_payout_kobo) : '—'}</span></span>
      <span className="row">
        {v.status !== 'published' && v.status !== 'sold' && <button className="btn small accent" onClick={async () => { try { await post(`vendor/vehicles/${v.id}/publish`); notify('🎉 Your car is now LIVE on the website!'); } catch (e) { await post(`vendor/vehicles/${v.id}/submit`).catch(()=>{}); notify('Submitted — our team will inspect & publish it.'); } load(); }}>Publish Now</button>}
        {v.status === 'draft' && <button className="btn small secondary" onClick={async () => { await post(`vendor/vehicles/${v.id}/submit`); notify('Submitted for inspection scheduling'); load(); }}>Submit for Inspection</button>}
        <button className="btn small secondary" onClick={async () => { await post(`vendor/vehicles/${v.id}/availability`, { result: 'available', source: 'vendor_portal' }); notify('✓ Availability reconfirmed ' + new Date().toLocaleString()); load(); }}>Confirm still available</button>
        <button className="btn small secondary" onClick={async () => { await post(`vendor/vehicles/${v.id}/availability`, { result: 'sold', source: 'vendor_portal' }); notify('Marked sold (staff will verify & close listing)'); load(); }}>Mark sold</button>
      </span></div></div>)}
    {vehicles.length === 0 && <div className="card">No vehicles yet — create a draft above.</div>}
  </main>);
}

// ---------------- Inspector ----------------
const SECTIONS = ['vehicle_identity_documents','engine','transmission','electrical','body','interior','tyres','brakes','steering_suspension','road_test'];
function Inspector({ user, notify }) {
  const [list, setList] = useState([]); const [cur, setCur] = useState(null); const [vals, setVals] = useState({}); const [odo, setOdo] = useState(''); const [outcome, setOutcome] = useState('pass'); const [notes, setNotes] = useState(''); const [limit, setLimit] = useState('');
  const load = () => user && api('inspector/assignments').then((d) => setList(d.inspections)).catch((e) => notify(e.message, 'err'));
  useEffect(load, [user]);
  if (!user) return <main className="wrap"><div className="card">Sign in as an inspector.</div></main>;
  const open = async (i) => { const d = await api('inspections/' + i.id); setCur(d); setVals(d.checklist || {}); };
  return (<main className="wrap"><h1>Inspector portal</h1>
    {list.map((i) => <div className="card row between" key={i.id}><span><strong>{i.year} {i.make} {i.model}</strong> · {i.status} · {i.outcome || 'in progress'}<br /><span className="muted">Vehicle status: {i.vstatus}</span></span><button className="btn secondary" onClick={() => open(i)}>{i.status === 'submitted' ? 'View report' : 'Complete checklist'}</button></div>)}
    {list.length === 0 && <div className="card">No assignments yet — an admin schedules inspections from submitted vehicles.</div>}
    {cur && <div className="card"><h3>Checklist — {cur.vehicle.make} {cur.vehicle.model} · VIN {cur.vehicle.vin}</h3>
      {cur.inspection.status === 'submitted' ? <p>Submitted outcome: <strong>{cur.inspection.outcome}</strong> (locked; amendments need a new version via listing manager).</p> : <>
        {SECTIONS.map((s) => <label key={s}>{s.replaceAll('_', ' ')}<select value={vals[s] || ''} onChange={(e) => setVals({ ...vals, [s]: e.target.value })}><option value="">— select —</option><option value="ok">OK</option><option value="ok_with_notes">OK with notes</option><option value="issue">Issue found</option><option value="na">Not applicable / not checked</option></select></label>)}
        <label>Odometer km<input inputMode="numeric" value={odo} onChange={(e) => setOdo(e.target.value)} /></label>
        <label>Diagnostic notes<textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="OBD codes, measurements…" /></label>
        <label>Limitations<textarea rows={2} value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="What was NOT checked and why — shown in summary" /></label>
        <label>Outcome<select value={outcome} onChange={(e) => setOutcome(e.target.value)}><option value="pass">Pass</option><option value="pass_with_observations">Pass with observations</option><option value="further_inspection">Further inspection required</option><option value="fail">Fail</option></select></label>
        <label>📸 Inspection evidence photo (attached to this vehicle)<input type="file" accept="image/*" onChange={async (e) => { const f = e.target.files[0]; if (!f) return; try { await uploadFile(f, 'photo', 'private', cur.vehicle.id); notify('Evidence photo saved ✓'); } catch (err2) { notify(err2.message, 'err'); } }} /></label>
        <button className="btn" onClick={async () => { try { await post(`inspections/${cur.inspection.id}/submit`, { checklist: vals, odometer: odo, outcome, diagnostic_notes: notes, limitations: limit, location_text: cur.vehicle.city }); notify('Report submitted ✓ A listing manager must review it — you cannot approve your own report.'); setCur(null); load(); } catch (e) { notify(e.message, 'err'); } }}>Submit report</button>
        <p className="muted small">Evidence photos: ask the vendor/ops to attach public photos, or note filenames in diagnostic notes for MVP-1. Report language is point-in-time observed condition only.</p></>}
    </div>}
  </main>);
}

// ---------------- Admin ----------------
function Admin({ user, notify }) {
  const [tab, setTab] = useState('overview'); const [data, setData] = useState({}); const [msg, setMsg] = useState(''); const [inspId, setInspId] = useState('');
  const tell = (m) => { setMsg(m); notify(m); };
  const loadAll = async () => {
    const g = async (p) => { try { return await api(p); } catch { return {}; } };
    const [kpis, vehicles, deals, vendors, cases, verifs, fin, auditE, insps, leadsD, usersD, metaD] = await Promise.all([
      g('admin/kpis'), g('admin/vehicles'), g('admin/deals'), g('admin/vendors'), g('admin/cases'), g('admin/verifications'), g('admin/finance/summary'), g('admin/audit').catch(() => ({})), g('admin/inspectors'), g('admin/leads'), g('admin/users'), api('public/meta')]);
    setData({ kpis: kpis || {}, vehicles: vehicles.vehicles || [], deals: deals.deals || [], vendors: vendors.vendors || [], cases: cases.cases || [], verifications: verifs.verifications || [], fin: fin.deals || [], finTotals: fin.ledger_totals || [], audit: (auditE && auditE.events) || [], inspectors: (insps && insps.inspectors) || [], leads: (leadsD && leadsD.leads) || [], users: (usersD && usersD.users) || [], zones: (metaD && metaD.zones) || [], settlements: fin.settlements || [], payments: fin.payments || [] });
  };
  useEffect(() => { if (user) loadAll().catch(() => {}); }, [user, tab]);
  if (!user) return <main className="wrap"><div className="card">Sign in (staff). Demo: admin@demo.local / Demo1234!</div></main>;
  const act = async (fn, ok) => { try { await fn(); tell(ok || 'Done ✓'); loadAll(); } catch (e) { tell(e.message); } };
  const tabs = ['overview','leads','vehicles','vendors','deals','finance','cases','verifications','users','zones','audit'];
  return (<main className="wrap wide"><h1>Admin console — {user.role}</h1>
    <div className="row wrap tabs">{tabs.map((t) => <button key={t} className={tab === t ? 'btn small' : 'btn small secondary'} onClick={() => setTab(t)}>{t}</button>)}</div>
    {msg && <p className="msg">{msg}</p>}
    {tab === 'overview' && <div className="kpis">{Object.entries(data.kpis || {}).map(([k, v]) => <div className="card kpi" key={k}><span>{v}</span><label>{k.replaceAll('_', ' ')}</label></div>)}
      <div className="card"><strong>Launch scope reminder:</strong> Port Harcourt pilot (5–10 vendors, 20–30 inspected vehicles). Payment custody/escrow is BLOCKED until written bank/provider + legal confirmation — this console orchestrates approvals only.</div></div>}
    {tab === 'leads' && <><h2>Sales Leads — website enquiries</h2>{(data.leads||[]).map((l) => <LeadRow key={l.id} l={l} act={act} />)}{(data.leads||[]).length===0 && <div className="card">No leads yet — enquiries from the website will appear here.</div>}</>}
    {tab === 'vehicles' && <><h2>Vehicles & publication gate</h2>
      {data.vehicles.map((v) => <div className="card" key={v.id}><strong>{v.year} {v.make} {v.model}</strong> <Badge>{v.status.replaceAll('_', ' ')}</Badge> <Badge tone="info">{v.ownership_type}</Badge>
        <div className="muted">{naira(v.asking_price_kobo)} · {v.city} · vendor: {v.vendor_org_id || 'company'} · min payout: {v.min_payout_kobo ? naira(v.min_payout_kobo) : '—'} (staff-only)</div>
        {v.blockers?.length > 0 && v.status !== 'published' && <p className="blockers">Gate: {v.blockers.join('; ')}</p>}
        <div className="row wrap">
          <select aria-label="Inspector" value={inspId} onChange={(e) => setInspId(e.target.value)}><option value="">Select inspector…</option>{(data.inspectors||[]).map((i) => <option key={i.id} value={i.id}>{i.display_name} ({i.email})</option>)}</select><button className="btn small secondary" onClick={() => act(() => post(`admin/vehicles/${v.id}/schedule-inspection`, { inspector_id: inspId || undefined }), 'Inspection scheduled')}>Schedule inspection</button>
          <button className="btn small secondary" onClick={() => act(() => post(`admin/vehicles/${v.id}/review`, { action: 'review-inspection' }), 'Inspection reviewed → under review')}>Review inspection</button>
          <button className="btn small" onClick={() => act(() => post(`admin/vehicles/${v.id}/review`, { action: 'approve' }), 'Approved ✓')}>Approve</button>
          <button className="btn small" onClick={() => act(() => post(`admin/vehicles/${v.id}/review`, { action: 'publish' }), 'Published ✓')}>Publish</button>
          <button className="btn small danger" onClick={() => act(() => post(`admin/vehicles/${v.id}/review`, { action: 'reject', note: prompt('Reason') || '' }), 'Rejected')}>Reject</button>
        </div></div>)}
      {data.vehicles.length === 0 && <div className="card">No vehicles.</div>}</>}
    {tab === 'vendors' && <><h2>Vendors</h2>{data.vendors.map((v) => <div className="card row between" key={v.id}><span><strong>{v.legal_name || v.org_name}</strong> · {v.kind} · bank ••••{v.account_last4} {v.bank_verified ? '✓ verified' : '(unverified)'}<br /><span className="muted">{v.city}, {v.state} · agreement: {v.agreement_accepted_at ? 'accepted ' + fmtDate(v.agreement_accepted_at) : 'not accepted'}</span></span>
      <span className="row"><button className="btn small" onClick={() => act(() => post(`admin/vendors/${v.id}`, { status: 'approved', bank_verified: true }), 'Vendor approved + bank marked verified')}>Approve vendor</button>
      <button className="btn small secondary" onClick={() => act(() => post(`admin/vendors/${v.id}`, { status: 'suspended' }), 'Suspended')}>Suspend</button></span></div>)}</>}
    {tab === 'deals' && <><h2>Deal inbox</h2>{data.deals.map((d) => <DealRow key={d.id} d={d} act={act} tell={tell} />)}{data.deals.length === 0 && <div className="card">No deals yet.</div>}</>}
    {tab === 'finance' && <FinanceTab user={user} fin={data.fin} totals={data.finTotals} settlements={data.settlements} payments={data.payments} act={act} tell={tell} />}
    {tab === 'cases' && <><h2>Support / dispute cases</h2><CaseForm act={act} />{data.cases.map((c) => <div className="card" key={c.id}><strong>{c.type}</strong> · {c.status} · {c.severity}<p>{c.summary}</p><p className="muted">{c.evidence_note} {c.resolution}</p></div>)}</>}
    {tab === 'verifications' && <><h2>Level-2 manual verifications</h2>{data.verifications.map((v) => <div className="card row between" key={v.id}><span>{v.display_name} ({v.email}) · {v.status}<br /><span className="muted">{fmtDate(v.created_at)} · {v.provider}</span></span>
      <span className="row"><button className="btn small" onClick={() => act(() => post(`admin/verifications/${v.id}`, { decision: 'approve' }), 'Approved → Level 2')}>Approve</button><button className="btn small danger" onClick={() => act(() => post(`admin/verifications/${v.id}`, { decision: 'reject' }), 'Rejected')}>Reject</button></span></div>)}{data.verifications.length === 0 && <div className="card">None submitted.</div>}</>}
    {tab === 'users' && <><h2>Users & Roles</h2>{data.users.map((u) => <div className="card row between" key={u.id}><span><strong>{u.display_name || u.email}</strong> ({u.role}) · {u.email} · {u.status}{u.totp_enabled ? ' · MFA on' : ''}</span>
      <span className="row wrap"><select defaultValue={u.role} id={'role-'+u.id}>{['buyer','vendor_individual','dealer_owner','dealer_staff','inspector','listing_manager','operations','finance','support','auditor','super_admin'].map((r) => <option key={r}>{r}</option>)}</select>
      <button className="btn small secondary" onClick={() => act(() => post(`admin/users/${u.id}`, { role: document.getElementById('role-'+u.id).value }), 'Role updated ✓')}>Save Role</button>
      <button className="btn small danger" onClick={() => act(() => post(`admin/users/${u.id}`, { status: u.status === 'active' ? 'suspended' : 'active' }), 'User status updated ✓')}>{u.status === 'active' ? 'Suspend' : 'Activate'}</button></span></div>)}
      {data.users.length===0 && <div className="card">User management is available to super admins.</div>}</>}
    {tab === 'zones' && <><h2>Service Zones</h2>{(data.zones||[]).map((z) => <div className="card row between" key={z.id}><span><strong>{z.city}, {z.state}</strong> {z.lga && `· ${z.lga}`}<br /><span className="muted">{z.capacity_note}</span></span><Badge tone={z.tier==='active'?'ok':z.tier==='partner'?'info':'warn'}>{z.tier}</Badge></div>)}
      <ZoneForm act={act} /></>}
    {tab === 'audit' && <><h2>Audit log (append-only)</h2><div className="card"><table className="table"><thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Entity</th></tr></thead><tbody>
      {data.audit.map((a) => <tr key={a.id}><td>{fmtDate(a.created_at)}</td><td>{a.actor_id || 'system'}</td><td>{a.action}</td><td>{a.entity_type} {a.entity_id}</td></tr>)}</tbody></table>
      {data.audit.length === 0 && <p className="muted">No events visible to your role (super_admin/auditor only), or none yet.</p>}</div></>}
  </main>);
}
function DealRow({ d, act, tell }) {
  const [to, setTo] = useState('stock_confirmation'); const [when, setWhen] = useState(''); const [loc, setLoc] = useState('Port Harcourt viewing point');
  const [lock, setLock] = useState({ buyer_price_naira: '', vendor_payout_naira: '', company_fee_naira: '', direct_naira: '' });
  return (<div className="card"><strong>{d.code}</strong> · {d.make} {d.model} · {naira(d.asking_price_kobo)} <Badge>{d.status.replaceAll('_', ' ')}</Badge>
    <div className="muted">{d.type} · {fmtDate(d.created_at)} · buyer {d.buyer_id}</div>
    <div className="row wrap">
      <select value={to} onChange={(e) => setTo(e.target.value)}>{['stock_confirmation','qualified','viewing_scheduled','offer_submitted','negotiation','offer_accepted','payment_pending','payment_confirmed','documentation','handover','completed','cancelled','dispute'].map((s) => <option key={s}>{s}</option>)}</select>
      <button className="btn small secondary" onClick={() => act(() => post(`admin/deals/${d.id}/transition`, { to }), 'Deal → ' + to)}>Move stage</button>
      <button className="btn small secondary" onClick={() => act(() => post(`admin/deals/${d.id}/confirm-availability`, { source: 'ops_phone', note: 'vendor reconfirmed by phone' }), '✓ Fresh availability recorded')}>Reconfirm availability (vendor)</button>
    </div>
    <div className="row wrap"><input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /><input value={loc} onChange={(e) => setLoc(e.target.value)} /><button className="btn small secondary" onClick={() => act(() => post(`admin/deals/${d.id}/viewings`, { scheduled_at: when ? new Date(when).toISOString() : new Date().toISOString(), location_text: loc }), 'Viewing scheduled')}>Book viewing</button></div>
    <details><summary>Commercial lock (must reconcile kobo-exact)</summary>
      <div className="form-grid">
        {Object.keys(lock).map((k) => <label key={k}>{k.replaceAll('_', ' ')} ₦<input inputMode="numeric" value={lock[k]} onChange={(e) => setLock({ ...lock, [k]: e.target.value })} /></label>)}
      </div>
      <button className="btn small" onClick={() => act(() => post(`admin/deals/${d.id}/commercial-lock`, lock), 'Commercial terms locked ✓')}>Lock terms</button>
      <button className="btn small secondary" onClick={async () => { try { const r = await post(`admin/deals/${d.id}/payment-intents`, { purpose: 'vehicle_purchase' }); tell('Payment intent created ✓ ID: ' + r.payment_id + ' — Finance: confirm with bank/provider reference, then reconcile.'); } catch (e) { tell(e.message); } }}>Create payment intent</button>
      <p className="muted small">After locking: Finance confirms provider/bank reference on the payment, then reconciles.</p></details>
    <div className="row wrap">
      <button className="btn small secondary" onClick={() => act(() => post(`admin/deals/${d.id}/settle`, {}), 'Settlement prepared — Finance tab to approve & complete')}>Prepare Settlement</button>
      <HandoverBox dealId={d.id} act={act} />
      <DealMessages dealId={d.id} act={act} />
    </div>
  </div>);
}
function LeadRow({ l, act }) {
  return (<div className="card"><div className="row between wrap"><span><strong>{l.ref}</strong> · {l.name} · <a href={'tel:' + l.phone}><strong>📞 {l.phone}</strong></a> <Badge>{l.type}</Badge> <Badge tone={l.status==='new'?'warn':'ok'}>{l.status}</Badge></span>
    <span className="row wrap">
      {l.vehicle_id && <button className="btn small accent" onClick={() => act(() => post(`admin/leads/${l.id}/convert`, {}), '✓ Converted to a deal — see Deals tab')}>Convert to Deal</button>}
      <button className="btn small secondary" onClick={() => act(() => post(`admin/leads/${l.id}/status`, { status: 'contacted' }), 'Marked contacted ✓')}>Mark Contacted</button>
      <button className="btn small secondary" onClick={() => act(() => post(`admin/leads/${l.id}/status`, { status: 'qualified' }), 'Marked qualified ✓')}>Qualify</button>
      <button className="btn small danger" onClick={() => act(() => post(`admin/leads/${l.id}/status`, { status: 'closed' }), 'Lead closed')}>Close</button>
    </span></div>
    <p>{l.make ? <strong>{l.make} {l.model} — </strong> : null}{l.message}</p><span className="muted">{fmtDate(l.created_at)}</span></div>);
}
function ZoneForm({ act }) {
  const [z, setZ] = useState({ state: 'Rivers', city: '', lga: '', tier: 'listing_only', capacity_note: '' });
  return (<div className="card"><h3>Add / update zone</h3><div className="form-grid">
    <label>State<input value={z.state} onChange={(e) => setZ({ ...z, state: e.target.value })} /></label>
    <label>City<input value={z.city} onChange={(e) => setZ({ ...z, city: e.target.value })} /></label>
    <label>LGA<input value={z.lga} onChange={(e) => setZ({ ...z, lga: e.target.value })} /></label>
    <label>Tier<select value={z.tier} onChange={(e) => setZ({ ...z, tier: e.target.value })}><option value="active">Active (inspection)</option><option value="partner">Partner</option><option value="listing_only">Listing only</option></select></label>
    <label>Note<input value={z.capacity_note} onChange={(e) => setZ({ ...z, capacity_note: e.target.value })} /></label></div>
    <button className="btn small" onClick={() => act(() => post('admin/zones', z), 'Zone saved ✓')}>Save Zone</button></div>);
}
function HandoverBox({ dealId, act }) {
  const [b, setB] = useState(true); const [v, setV] = useState(true);
  return (<span className="row wrap"><label className="check"><input type="checkbox" checked={b} onChange={(e) => setB(e.target.checked)} /> Buyer signed</label>
    <label className="check"><input type="checkbox" checked={v} onChange={(e) => setV(e.target.checked)} /> Vendor signed</label>
    <button className="btn small" onClick={() => act(() => post(`admin/deals/${dealId}/handover`, { complete: true, signed_buyer: b, signed_vendor: v, odometer: 0, checklist: { keys: true, documents: true, accessories: true } }), '🎉 Handover complete — deal completed!')}>Complete Handover</button></span>);
}
function DealMessages({ dealId, act }) {
  const [open, setOpen] = useState(false); const [msgs, setMsgs] = useState([]); const [txt, setTxt] = useState('');
  const load = () => api('deals/' + dealId).then((d) => setMsgs(d.messages || [])).catch(() => {});
  if (!open) return <button className="btn small secondary" onClick={() => { setOpen(true); load(); }}>💬 Messages</button>;
  return (<span className="deal-msgs">{msgs.map((m) => <span key={m.id} className="db-msg">{m.visibility === 'internal' ? '🔒 ' : ''}{m.body}</span>)}
    <span className="row"><input placeholder="Message buyer…" value={txt} onChange={(e) => setTxt(e.target.value)} /><button className="btn tiny" onClick={async () => { await post(`deals/${dealId}/messages`, { body: txt, visibility: 'buyer_visible' }); setTxt(''); load(); }}>Send</button>
    <button className="btn tiny secondary" onClick={() => setOpen(false)}>Close</button></span></span>);
}
function FinanceTab({ user, fin, totals, settlements = [], payments = [], act, tell }) {
  const [led, setLed] = useState({ account: 'direct_expense', amount_naira: '', direction: 'out', memo: '', deal_id: '', period: '' });
  const [alloc, setAlloc] = useState({ period_label: '', profit_base_naira: '', rate_bps: 2000, split_a_bps: 5000 });
  const [payId, setPayId] = useState(''); const [payRef, setPayRef] = useState('');
  return (<><h2>Finance</h2>
    <div className="card"><strong>Ledger totals</strong>{totals.map((t) => <div key={t.account} className="row between"><span>{t.account}</span><span>{naira(t.total)}</span></div>)}{totals.length === 0 && <p className="muted">No entries yet.</p>}</div>
    {fin.map((d) => <div className="card" key={d.deal_id}><strong>{d.code}</strong> · {d.ownership_type} · contribution: <strong>{d.contribution_kobo == null ? '— (no lock)' : naira(d.contribution_kobo)}</strong>
      {d.lock && <div className="muted">Lock: buyer {naira(d.lock.buyer_price_kobo)} · payout {naira(d.lock.vendor_payout_kobo || 0)} · fee {naira(d.lock.company_fee_kobo)} · direct {naira(d.lock.direct_kobo)}</div>}</div>)}
    <div className="card"><h3>Confirm provider payment (finance only)</h3>
      <div className="row wrap"><input placeholder="Payment intent ID (pay_…)" value={payId} onChange={(e) => setPayId(e.target.value)} /><input placeholder="Bank/provider reference (required)" value={payRef} onChange={(e) => setPayRef(e.target.value)} />
      <button className="btn small" onClick={() => act(() => post(`admin/payments/${payId}/confirm`, { provider_ref: payRef }), 'Provider-confirmed ✓')}>Confirm received</button>
      <button className="btn small secondary" onClick={() => act(() => post(`admin/payments/${payId}/reconcile`, {}), 'Reconciled ✓')}>Reconcile</button></div>
      <p className="muted small">Screenshots/SMS are never accepted. Payment IDs are shown in deal audit/payment creation responses; copy from there.</p></div>
    <div className="card"><h3>Ledger entry</h3><div className="form-grid">
      <label>Account<select value={led.account} onChange={(e) => setLed({ ...led, account: e.target.value })}>{['acquisition_cost','reconditioning','inspection_cost','direct_expense','provider_fee','refund','partner_allocation'].map((a) => <option key={a}>{a}</option>)}</select></label>
      <label>Amount ₦<input value={led.amount_naira} onChange={(e) => setLed({ ...led, amount_naira: e.target.value })} /></label>
      <label>Deal ID<input value={led.deal_id} onChange={(e) => setLed({ ...led, deal_id: e.target.value })} /></label>
      <label>Memo<input value={led.memo} onChange={(e) => setLed({ ...led, memo: e.target.value })} /></label></div>
      <button className="btn small" onClick={() => act(() => post('admin/finance/ledger', led), 'Ledger entry saved ✓')}>Save entry</button></div>
    <div className="card"><h3>Combined 20% partner allocation (on defined profit pool ONLY)</h3>
      <div className="form-grid"><label>Period<input value={alloc.period_label} onChange={(e) => setAlloc({ ...alloc, period_label: e.target.value })} placeholder="e.g. 2027-Q1 (after period close)" /></label>
      <label>Profit pool ₦<input value={alloc.profit_base_naira} onChange={(e) => setAlloc({ ...alloc, profit_base_naira: e.target.value })} /></label></div>
      <button className="btn small" onClick={() => act(async () => { const d = await post('admin/finance/allocations', alloc); tell(`Proposed: combined ${naira(d.combined_kobo)} (A ${naira(d.a_kobo)} / B ${naira(d.b_kobo)} at placeholder split). A second finance approver must approve — IDs in audit.`); }, 'Allocation proposed')}>Propose allocation</button>
      <p className="muted small">20% is never 20% of selling price. Individual split/equity stay placeholders until the signed partner agreement defines the pool.</p></div>
    <div className="card"><h3>Settlements</h3>{settlements.map((s) => <div className="row between wrap" key={s.id}><span>Vendor payout <strong>{naira(s.vendor_payable_kobo)}</strong> · fee {naira(s.company_fee_kobo)} · <Badge>{s.status}</Badge></span>
      <span className="row">{s.status==='prepared' && <button className="btn small" onClick={() => act(() => post(`admin/settlements/${s.id}/approve`, {}), 'Settlement approved ✓')}>Approve</button>}
      {s.status==='approved' && <button className="btn small accent" onClick={() => act(() => post(`admin/settlements/${s.id}/complete`, { provider_ref: prompt('Bank settlement reference') || '' }), 'Settlement completed ✓')}>Complete with Bank Ref</button>}</span></div>)}
      {settlements.length===0 && <p className="muted">No settlements yet — prepare one from a deal after payment is confirmed & reconciled.</p>}</div>
    <div className="card"><h3>Payments & Refunds</h3>{payments.map((pm) => <div className="row between wrap" key={pm.id}><span>{naira(pm.amount_kobo)} · <Badge>{pm.status}</Badge> <span className="muted">{pm.provider_ref || ''}</span></span>
      <span className="row">{['provider_confirmed','reconciled','settled'].includes(pm.status) && <button className="btn small danger" onClick={() => act(() => post(`admin/payments/${pm.id}/refund`, { reason: 'customer_request', provider_ref: prompt('Refund bank reference') || 'REFUND' }), 'Refund initiated ✓')}>Refund</button>}
      {pm.status==='refund_pending' && <button className="btn small" onClick={() => act(() => post(`admin/payments/${pm.id}/refund-complete`, { provider_ref: prompt('Completion reference') || 'REFUND' }), 'Refund completed ✓')}>Complete Refund</button>}</span></div>)}
      {payments.length===0 && <p className="muted">No payment intents yet.</p>}</div>
    <div className="card"><h3>Exports</h3><a className="btn secondary" href="/api/v1/admin/export/deals.csv">⬇ Export deals CSV (logged)</a></div>
  </>);
}
function CaseForm({ act }) {
  const [f, setF] = useState({ type: 'complaint', summary: '', severity: 'normal' });
  return <div className="card row wrap"><select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>{['complaint','unavailable_vehicle','vendor_withdrawal','title_document_failure','material_mismatch','failed_inspection','buyer_cancellation','duplicate_payment'].map((t) => <option key={t}>{t}</option>)}</select>
    <input placeholder="Summary…" value={f.summary} onChange={(e) => setF({ ...f, summary: e.target.value })} />
    <button className="btn small secondary" onClick={() => act(() => post('admin/cases', f), 'Case opened ✓')}>Open case</button></div>;
}

// ---------------- App shell ----------------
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
      <div><h4>Quick Links</h4><a href="#/how">About Us</a><a href="#/">Latest Cars</a><a href="#/dealers">Our Dealers</a><a href="#/blog">Blog & Guides</a><a href="#/calculator">Finance Calculator</a><a href="#/services">Our Services</a></div>
      <div><h4>Support Center</h4><a href="#/contact">Contact Us</a><a href="#/sell">Sell Your Car</a><a href="#/services">Inspection Service</a><a href="#/favorites">My Favourites</a><a href="#/compare">Compare Cars</a><a href="#/login">Client Sign In</a></div>
      <div><h4>Newsletter</h4><p>Subscribe to get first access to fresh arrivals and price drops.</p>
        <form className="mx-newsletter" onSubmit={subscribe}><input type="email" required placeholder="Your email address" value={email} onChange={(e) => setEmail(e.target.value)} /><button className="btn accent" type="submit">Subscribe →</button></form>
        {done && <p className="mx-news-done">{done}</p>}</div>
    </div>
    <div className="footer-bottom wrap"><span>© {new Date().getFullYear()} {BRAND} — All Rights Reserved.</span><span>📞 {PHONE_DISPLAY} · Port Harcourt, Nigeria</span></div>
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
  const notify = (m, kind) => { setToast(m); setTimeout(() => setToast(''), 6000); };
  useEffect(() => { api('auth/me').then((d) => setUser(d.user)).catch(() => setUser(null)); }, []);
  useEffect(() => { const t = setTimeout(() => setLoaded(true), 700); return () => clearTimeout(t); }, []);
  useEffect(() => {
    const onF = () => setFavCount(getFavs().length), onC = () => setCmpCount(getCompare().length), onS = () => setShowTop(scrollY > 600);
    addEventListener('fav-changed', onF); addEventListener('compare-changed', onC); addEventListener('scroll', onS);
    return () => { removeEventListener('fav-changed', onF); removeEventListener('compare-changed', onC); removeEventListener('scroll', onS); };
  }, []);
  useEffect(() => { setDrawer(false); }, [base]);
  const logout = async () => { await post('auth/logout'); setUser(null); go('/'); };
  const parts = base.split('/').filter(Boolean);
  const portal = ['/buyer','/vendor','/inspector','/admin','/login','/register'].includes(base);
  const myAccount = user ? (user.role === 'buyer' ? '#/buyer' : ['dealer_owner','vendor_individual','dealer_staff'].includes(user.role) ? '#/vendor' : user.role === 'inspector' ? '#/inspector' : '#/admin') : '#/login';
  const navLink = (label, active) => <a key={label} href={label === 'Home' ? '#/' : label === 'About' ? '#/how' : label === 'Contact' ? '#/contact' : '#/services'} className={active ? 'active' : ''}>{label}</a>;
  return (<div>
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
        <a href="#/" className={base === '/' ? 'active' : ''}>Home</a>
        <a href="#/how" className={base === '/how' ? 'active' : ''}>About</a>
        <span className="mx-drop"><a href="#/">Inventory ▾</a>
          <span className="mx-drop-menu"><a href="#/">All Cars</a><a href="#/?body=SUV">SUVs</a><a href="#/?body=Sedan">Sedans</a><a href="#/?premium=1">Luxury</a><a href="#/?max_kobo=2000000000">Under ₦20M</a><a href="#/compare">Compare Cars</a><a href="#/favorites">My Favourites</a></span></span>
        <span className="mx-drop"><a href="#/services">Services ▾</a>
          <span className="mx-drop-menu"><a href="#/services">All Services</a><a href="#/sell">Sell Your Car</a><a href="#/services">Car Sourcing</a><a href="#/calculator">Finance Calculator</a><a href="#/blog">Buying Guides</a></span></span>
        <a href="#/dealers" className={base === '/dealers' ? 'active' : ''}>Dealers</a>
        <a href="#/contact" className={base === '/contact' ? 'active' : ''}>Contact</a>
      </nav>
      <div className="mx-nav-right">
        <button className="mx-icon-btn" aria-label="Search cars" onClick={() => setSearchOpen(!searchOpen)}>🔍</button>
        <a className="mx-icon-btn" href="#/favorites" aria-label="My favourites">🤍{favCount > 0 && <sup>{favCount}</sup>}</a>
        <a className="mx-icon-btn" href="#/compare" aria-label="Compare cars">⇄{cmpCount > 0 && <sup>{cmpCount}</sup>}</a>
        <a className="btn small accent mx-add-listing" href="#/sell">＋ Add Listing</a>
        <button className="mx-icon-btn mx-burger" aria-label="Open menu" onClick={() => setDrawer(true)}>☰</button>
      </div>
      {searchOpen && <form className="mx-searchbar" onSubmit={(e) => { e.preventDefault(); go('/?q=' + encodeURIComponent(kw)); setSearchOpen(false); }}>
        <input autoFocus placeholder="Search by make or model — e.g. Toyota Camry, Lexus…" value={kw} onChange={(e) => setKw(e.target.value)} />
        <button className="btn accent" type="submit">Search</button></form>}
    </header>

    {drawer && <div className="mx-drawer-wrap" onClick={() => setDrawer(false)}><aside className="mx-drawer" onClick={(e) => e.stopPropagation()}>
      <button className="mx-drawer-x" onClick={() => setDrawer(false)} aria-label="Close menu">✕</button>
      <div className="footer-brand" style={{ color: 'var(--navy)' }}><span className="logo-badge">D</span> {BRAND}</div>
      <h4>Explore</h4>
      <a href="#/">Home — Latest Cars</a><a href="#/how">About Us</a><a href="#/services">Our Services</a><a href="#/dealers">Our Dealers</a><a href="#/blog">Blog & Guides</a><a href="#/calculator">Finance Calculator</a><a href="#/contact">Contact Us</a>
      <h4>By Body Type</h4>
      <a href="#/?body=SUV">SUVs</a><a href="#/?body=Sedan">Sedans</a><a href="#/?premium=1">Luxury Cars</a><a href="#/compare">Compare Cars</a><a href="#/favorites">My Favourites</a>
      <h4>Contact Info</h4>
      <p>📞 <a href={PHONE_LINK}>{PHONE_DISPLAY}</a><br />📍 Port Harcourt, Rivers State<br />🕗 Mon–Sat: 8am–7pm</p>
      <div className="row wrap"><a className="btn small accent" href="#/sell">Sell Your Car</a><a className="btn small whatsapp" href={WA_LINK} target="_blank" rel="noreferrer">💬 WhatsApp</a></div>
      <p style={{ marginTop: '.8rem' }}>{user ? <><a href={myAccount}>My Account</a> · <button className="linklike" onClick={logout}>Sign Out</button></> : <><a href="#/login">Login</a> · <a href="#/register">Register</a></>}</p>
    </aside></div>}

    {toast && <div className="toast">{toast}</div>}
    {base === '/' && <Home notify={notify} init={init} />}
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
    {base === '/buyer' && <Buyer user={user} setUser={setUser} notify={notify} />}
    {base === '/vendor' && <Vendor user={user} notify={notify} />}
    {base === '/inspector' && <Inspector user={user} notify={notify} />}
    {base === '/admin' && <Admin user={user} notify={notify} />}
    {parts[0] === 'vehicle' && parts[1] && <VehicleDetail id={parts[1]} notify={notify} />}
    {!portal && <SiteFooter notify={notify} />}
    {portal && <footer className="portal-foot">© {new Date().getFullYear()} {BRAND} — Client Portal</footer>}
    {cmpCount > 0 && base !== '/compare' && <div className="mx-compare-bar"><span>⇄ {cmpCount} car(s) selected</span><button className="btn small accent" onClick={() => go('/compare')}>Compare Now</button><button className="btn tiny secondary" onClick={() => { localStorage.setItem('da_compare', '[]'); dispatchEvent(new Event('compare-changed')); }}>Clear</button></div>}
    {showTop && <button className="mx-scrolltop" aria-label="Back to top" onClick={() => scrollTo({ top: 0, behavior: 'smooth' })}>↑</button>}
  </div>);
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
createRoot(document.getElementById('root')).render(<App />);
