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

// ---------------- Public storefront (dealership prototype) ----------------
const BRAND = 'Prime Auto Motors';
const PHONE_DISPLAY = '+234 800 000 0000';
const PHONE_LINK = 'tel:+2348000000000';
const WA_LINK = 'https://wa.me/2348000000000?text=' + encodeURIComponent('Hello Prime Auto Motors, I saw a car on your website and I would like to enquire.');

function carImage(v) {
  const up = (v.media || []).find((m) => m.url);
  if (up) return up.url;
  const luxury = ['Mercedes-Benz', 'Lexus'].includes(v.make);
  if (v.body_type === 'SUV') return (v.model || '').includes('RX') || (v.model || '').includes('Highlander') ? '/cars/suv-white.jpg' : '/cars/suv-dark.jpg';
  if (luxury) return '/cars/luxury-sedan-dark.jpg';
  return '/cars/sedan-silver.jpg';
}
const Badge = ({ children, tone }) => <span className={`badge ${tone || ''}`}>{children}</span>;

function VehicleCard({ v }) {
  return (
    <article className="car-card">
      <button className="car-img-btn" onClick={() => go('/vehicle/' + v.id)} aria-label={`View ${v.make} ${v.model}`}>
        <img src={carImage(v)} alt={`${v.year} ${v.make} ${v.model}`} loading="lazy" />
        <span className="car-badge seller">{v.seller_badge || (v.ownership_type === 'company_owned' ? 'Showroom Stock' : 'Partner Verified')}</span>
        <span className="car-badge inspected">✓ Inspected</span>
      </button>
      <div className="car-body">
        <div className="stars">★★★★★ <span>· Inspected {fmtDate(v.inspection_summary?.inspected_at)}</span></div>
        <button className="car-title" onClick={() => go('/vehicle/' + v.id)}>{v.year} {v.make} {v.model} {v.trim}</button>
        <ul className="car-specs">
          <li>⚙️ {v.transmission}</li><li>🛣️ {v.mileage?.toLocaleString()} km</li><li>⛽ {v.fuel}</li><li>📍 {v.city}</li>
        </ul>
        <div className="car-foot">
          <span className="car-price">{naira(v.asking_price_kobo)}</span>
          <span className="row">
            <a className="icon-call" href={PHONE_LINK} aria-label="Call sales">📞</a>
            <button className="btn small" onClick={() => go('/vehicle/' + v.id)}>Details →</button>
          </span>
        </div>
      </div>
    </article>
  );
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
    <label>Message<textarea rows={3} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder={vehicle ? `Hi, I'm interested in the ${vehicle.year} ${vehicle.make} ${vehicle.model}…` : 'How can we help?'} /></label>
    <button className="btn block" disabled={busy}>{busy ? 'Sending…' : 'Send Enquiry →'}</button>
    <p className="form-note">No account needed — we only use your number to call you back about this car.</p>
  </form>);
}

function Home({ notify }) {
  const [list, setList] = useState([]); const [meta, setMeta] = useState(null);
  const [f, setF] = useState({ make: '', max_naira: '', body_type: '', fuel: '', transmission: '', sort: '', year_from: '', max_mileage: '' });
  const [showAll, setShowAll] = useState(false);
  const load = useCallback(async () => {
    const qs = new URLSearchParams();
    if (f.make) qs.set('make', f.make); if (f.body_type) qs.set('body_type', f.body_type); if (f.fuel) qs.set('fuel', f.fuel);
    if (f.transmission) qs.set('transmission', f.transmission); if (f.sort) qs.set('sort', f.sort);
    if (f.max_naira) qs.set('max_kobo', Math.round(+f.max_naira * 100));
    if (f.year_from) qs.set('year_from', f.year_from); if (f.max_mileage) qs.set('max_mileage', f.max_mileage);
    const [a, b] = await Promise.all([api('public/vehicles?' + qs + '&limit=60'), api('public/meta')]);
    setList(a.vehicles); setMeta(b);
  }, [f]);
  useEffect(() => { load().catch((e) => notify(e.message, 'err')); }, [load]);
  const shown = showAll ? list : list.slice(0, 6);
  const jumpToCars = () => document.getElementById('inventory')?.scrollIntoView({ behavior: 'smooth' });
  return (<main>
    <section className="hero">
      <div className="hero-inner">
        <p className="hero-eyebrow">★ Port Harcourt's trusted car destination</p>
        <h1>Find Your Perfect Car</h1>
        <p className="hero-sub">Every car on our lot is inspected, certified and ready to drive away. Fair prices, verified history, nationwide delivery.</p>
        <div className="hero-ctas"><button className="btn accent" onClick={jumpToCars}>Browse Cars ↓</button><button className="btn outline-light" onClick={() => go('/sell')}>Sell Your Car</button></div>
      </div>
      <div className="search-panel" id="topsearch">
        <h3>🔎 Let's Find Your Perfect Car</h3>
        <div className="search-grid">
          <label>Make<select value={f.make} onChange={(e) => setF({ ...f, make: e.target.value })}><option value="">All Makes</option>{(meta?.makes || []).map((m) => <option key={m}>{m}</option>)}</select></label>
          <label>Body Type<select value={f.body_type} onChange={(e) => setF({ ...f, body_type: e.target.value })}><option value="">All Types</option>{['Sedan','SUV','Hatchback','Pickup','Van','Coupe'].map((m) => <option key={m}>{m}</option>)}</select></label>
          <label>Fuel<select value={f.fuel} onChange={(e) => setF({ ...f, fuel: e.target.value })}><option value="">Any Fuel</option>{['Petrol','Diesel','Hybrid','Electric'].map((m) => <option key={m}>{m}</option>)}</select></label>
          <label>Min Year<input inputMode="numeric" placeholder="e.g. 2019" value={f.year_from} onChange={(e) => setF({ ...f, year_from: e.target.value })} /></label>
          <label>Max Mileage (km)<input inputMode="numeric" placeholder="e.g. 80000" value={f.max_mileage} onChange={(e) => setF({ ...f, max_mileage: e.target.value })} /></label>
          <label>Max Budget (₦)<input inputMode="numeric" placeholder="e.g. 30000000" value={f.max_naira} onChange={(e) => setF({ ...f, max_naira: e.target.value })} /></label>
          <button className="btn accent search-go" onClick={jumpToCars}>Search Cars →</button>
        </div>
      </div>
    </section>

    <section className="stats-bar"><div className="wrap stats-grid">
      <div><strong>{meta?.stats?.cars_in_stock ?? list.length}</strong><span>Quality Cars In Stock</span></div>
      <div><strong>{meta?.stats?.happy_clients ?? 0}+</strong><span>Happy Clients</span></div>
      <div><strong>{meta?.stats?.partner_dealers ?? 0}</strong><span>Verified Partner Dealers</span></div>
      <div><strong>{meta?.stats?.vehicles_sold ?? 0}</strong><span>Cars Delivered & Counting</span></div>
    </div></section>

    <section className="wrap" id="inventory">
      <div className="section-head"><p className="eyebrow">New Arrivals</p><h2>Latest Cars In Our Showroom</h2><p className="muted">Inspected, certified and priced to sell — updated as stock confirms.</p></div>
      <div className="quick-filters">
        <button className={!f.body_type ? 'chip active' : 'chip'} onClick={() => setF({ ...f, body_type: '' })}>All Cars</button>
        {['SUV','Sedan'].map((b) => <button key={b} className={f.body_type === b ? 'chip active' : 'chip'} onClick={() => setF({ ...f, body_type: b })}>{b}s</button>)}
        <select aria-label="Sort cars" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })}><option value="">Sort: Newest</option><option value="price_asc">Price: Low → High</option><option value="price_desc">Price: High → Low</option><option value="year_desc">Year: Newest</option><option value="mileage_asc">Lowest Mileage</option></select>
      </div>
      {list.length === 0 ? <div className="card empty">No cars match your search yet — <a href={PHONE_LINK}>call us</a> and we'll source one for you.</div>
        : <><div className="car-grid">{shown.map((v) => <VehicleCard key={v.id} v={v} />)}</div>
          {list.length > 6 && <div className="center"><button className="btn secondary" onClick={() => setShowAll(!showAll)}>{showAll ? 'Show Less ↑' : `Load More Cars (${list.length - 6} more) ↓`}</button></div>}</>}
    </section>

    <section className="wrap">
      <div className="section-head"><p className="eyebrow">Car Category</p><h2>Browse By Body Type</h2></div>
      <div className="body-grid">
        {[['Sedan','🚗'],['SUV','🚙'],['Hatchback','🚘'],['Coupe','🏎️'],['Pickup','🛻'],['Van','🚐']].map(([b, icon]) => (
          <button key={b} className="body-card" onClick={() => { setF({ ...f, body_type: b }); jumpToCars(); }}><span>{icon}</span><strong>{b}</strong></button>))}
      </div>
    </section>

    <section className="band">
      <div className="wrap split">
        <img className="split-img" src="/cars/suv-white.jpg" alt="Certified inspected SUV" loading="lazy" />
        <div>
          <p className="eyebrow">Why Buy From Us</p><h2>Every Car Inspected. Every Seller Verified.</h2>
          <p>We don't just list cars — we stand behind them. Each vehicle passes a full professional inspection and document check before it reaches our showroom floor, so you buy with confidence.</p>
          <ul className="tick-list">
            <li><strong>120-point inspection</strong> — engine, transmission, electrics, body, brakes, tyres & road test</li>
            <li><strong>Verified documents & history</strong> — ownership, customs and accident disclosures checked</li>
            <li><strong>Honest pricing</strong> — the price you see is the price we discuss, no surprises</li>
            <li><strong>Nationwide delivery</strong> — we coordinate safe transport to your doorstep in all 36 states</li>
          </ul>
          <button className="btn accent" onClick={jumpToCars}>See Inspected Cars →</button>
        </div>
      </div>
    </section>

    <section className="wrap">
      <div className="section-head"><p className="eyebrow">Our Services</p><h2>More Than Just Selling Cars</h2></div>
      <div className="why-grid">
        <div className="why-card"><span>🔑</span><h3>Buy With Confidence</h3><p>Test drive any car at our Port Harcourt showroom. Inspection reports available on every vehicle.</p></div>
        <div className="why-card"><span>💰</span><h3>Sell Your Car Fast</h3><p>We handle pricing, marketing and buyers for you — and pay the agreed amount when your car sells.</p><button className="btn small secondary" onClick={() => go('/sell')}>Get a Valuation →</button></div>
        <div className="why-card"><span>🎯</span><h3>We Source For You</h3><p>Can't find the exact car you want? Tell us your make, model and budget — our team will find and inspect it.</p><a className="btn small secondary" href={WA_LINK} target="_blank" rel="noreferrer">Chat On WhatsApp</a></div>
        <div className="why-card"><span>🚚</span><h3>Nationwide Delivery</h3><p>Buying from Lagos, Abuja or anywhere in Nigeria? We arrange insured transport to your city.</p></div>
      </div>
    </section>

    <section className="band-light">
      <div className="wrap">
        <div className="section-head"><p className="eyebrow">Recent Deliveries</p><h2>Keys Handed Over, Smiles Delivered</h2></div>
        <div className="why-grid three">
          {(meta?.recent_sold || []).map((s, i) => (
            <div className="quote-card" key={i}><div className="stars">★★★★★</div><p><strong>{s.year} {s.make} {s.model}</strong> — delivered to its new owner in {s.city}, {s.state}.</p><span className="muted">{fmtDate(s.sold_at)}</span></div>))}
          {(meta?.recent_sold || []).length === 0 && ['Inspected & certified cars','Verified documents & history','Nationwide delivery to your door'].map((x) => (
            <div className="quote-card" key={x}><div className="stars">★★★★★</div><p><strong>{x}</strong></p><span className="muted">The {BRAND} promise</span></div>))}
        </div>
      </div>
    </section>

    <section className="wrap brands" aria-label="Makes we stock">
      {['TOYOTA','HONDA','LEXUS','MERCEDES-BENZ','FORD','NISSAN'].map((b) => <span key={b}>{b}</span>)}
    </section>

    <section className="cta-band"><div className="wrap center">
      <h2>Ready To Drive Your Dream Car?</h2><p>Visit our Port Harcourt showroom or call us today — test drives welcome.</p>
      <div className="row center wrap"><a className="btn accent" href={PHONE_LINK}>📞 Call {PHONE_DISPLAY}</a><a className="btn outline-light" href={WA_LINK} target="_blank" rel="noreferrer">💬 WhatsApp Us</a></div>
    </div></section>
  </main>);
}

function FinanceCalc({ priceKobo }) {
  const price = priceKobo / 100;
  const [depPct, setDepPct] = useState(30); const [months, setMonths] = useState(36);
  const principal = price * (1 - depPct / 100); const r = 0.24 / 12;
  const monthly = principal * r / (1 - Math.pow(1 + r, -months));
  return (<div className="calc-box"><h4>💳 Finance Calculator</h4>
    <label>Deposit: {depPct}% ({naira(price * depPct / 100)})<input type="range" min="10" max="80" step="5" value={depPct} onChange={(e) => setDepPct(+e.target.value)} /></label>
    <label>Repayment period<select value={months} onChange={(e) => setMonths(+e.target.value)}>{[12,24,36,48,60].map((m) => <option key={m} value={m}>{m} months</option>)}</select></label>
    <div className="calc-out"><span>Estimated monthly</span><strong>{naira(Math.round(monthly * 100))}</strong><small>Illustrative at 24% p.a. over {months} months after deposit. Final terms confirmed with our finance partners.</small></div></div>);
}
function VehicleDetail({ id, notify }) {
  const [v, setV] = useState(null); const [similar, setSimilar] = useState([]);
  useEffect(() => {
    api('public/vehicles/' + id).then(async (d) => { setV(d.vehicle);
      try { const s = await api('public/vehicles?limit=12'); setSimilar(s.vehicles.filter((x) => x.id !== d.vehicle.id && (x.body_type === d.vehicle.body_type || x.make === d.vehicle.make)).slice(0, 3)); } catch {}
    }).catch((e) => notify(e.message, 'err'));
  }, [id]);
  const [qty, setQty] = useState(0);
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
    {similar.length > 0 && <section><h2>You May Also Like</h2><div className="car-grid three-col">{similar.map((s) => <VehicleCard key={s.id} v={s} />)}</div></section>}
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
    <section className="page-hero"><div className="wrap"><h1>The Smart Way To Buy A Car In Nigeria</h1><p>{BRAND} — Port Harcourt's inspection-first dealership. Nationwide delivery, verified cars, honest prices.</p></div></section>
    <section className="wrap split">
      <img className="split-img" src="/cars/hero.jpg" alt="Our showroom" loading="lazy" />
      <div><h2>Buy With Total Confidence</h2>
        <p>Buying a car shouldn't be a gamble. That's why every vehicle we sell passes a professional physical inspection and document verification before it reaches you — and why we show you the report.</p>
        <ul className="tick-list">
          <li>Physical inspection by trained inspectors (engine to road test)</li>
          <li>Ownership & customs document verification</li>
          <li>Availability reconfirmed before every viewing</li>
          <li>Guided paperwork, payment and delivery to your doorstep</li>
        </ul>
        <p><strong>Visit us:</strong> Aba Road, Port Harcourt, Rivers State<br /><strong>Call / WhatsApp:</strong> <a href={PHONE_LINK}>{PHONE_DISPLAY}</a><br /><strong>Open:</strong> Mon–Sat, 8am–7pm</p>
        <button className="btn accent" onClick={() => go('/')}>Browse Cars →</button></div>
    </section>
  </main>);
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
function SiteFooter() {
  return (<footer className="site-footer">
    <div className="wrap footer-grid">
      <div><div className="footer-brand">🚗 {BRAND}</div><p>Port Harcourt's inspection-first car dealership. Quality inspected cars, honest prices, nationwide delivery.</p>
        <div className="row"><a className="btn tiny accent" href={WA_LINK} target="_blank" rel="noreferrer">💬 WhatsApp</a><a className="btn tiny outline-light" href={PHONE_LINK}>📞 Call Us</a></div></div>
      <div><h4>Quick Links</h4><a href="#/">Buy a Car</a><a href="#/sell">Sell Your Car</a><a href="#/how">Why Buy From Us</a><a href="#/login">Client Sign In</a></div>
      <div><h4>Popular Makes</h4><a href="#/">Toyota</a><a href="#/">Honda</a><a href="#/">Lexus</a><a href="#/">Mercedes-Benz</a></div>
      <div><h4>Visit Our Showroom</h4><p>📍 Aba Road, Port Harcourt<br />Rivers State, Nigeria</p><p>📞 <a href={PHONE_LINK}>{PHONE_DISPLAY}</a><br />🕗 Mon–Sat: 8:00am – 7:00pm</p></div>
    </div>
    <div className="footer-bottom wrap"><span>© {new Date().getFullYear()} {BRAND}. All rights reserved.</span></div>
  </footer>);
}
function App() {
  const route = useHash(); const [user, setUser] = useState(undefined); const [toast, setToast] = useState('');
  const notify = (m, kind) => { setToast(m); setTimeout(() => setToast(''), 6000); };
  useEffect(() => { api('auth/me').then((d) => setUser(d.user)).catch(() => setUser(null)); }, []);
  const logout = async () => { await post('auth/logout'); setUser(null); go('/'); };
  const parts = route.split('/').filter(Boolean);
  const portal = ['/buyer','/vendor','/inspector','/admin','/login','/register'].includes(route);
  return (<div>
    <div className="util-bar"><div className="wrap util-inner">
      <span>📍 Aba Road, Port Harcourt</span><span className="hide-sm">🕗 Mon–Sat: 8am–7pm</span>
      <span className="util-links"><a href={PHONE_LINK}>📞 {PHONE_DISPLAY}</a><a href={WA_LINK} target="_blank" rel="noreferrer">💬 WhatsApp</a></span>
    </div></div>
    <header className="topbar storefront">
      <button className="brand" onClick={() => go('/')}><span className="logo-badge">P</span><span>{BRAND}<small>Port Harcourt · Nigeria</small></span></button>
      <nav>
        <a href="#/">Buy a Car</a><a href="#/sell">Sell Your Car</a><a href="#/how">Why Us</a>
        {user ? <><a href={user.role === 'buyer' ? '#/buyer' : ['dealer_owner','vendor_individual'].includes(user.role) ? '#/vendor' : user.role === 'inspector' ? '#/inspector' : '#/admin'}>My Account</a><button className="btn tiny secondary" onClick={logout}>Sign Out</button></>
          : <a href="#/login">Sign In</a>}
        <a className="btn small accent nav-call" href={PHONE_LINK}>📞 Call Sales</a>
      </nav>
    </header>
    {toast && <div className="toast">{toast}</div>}
    {route === '/' && <Home notify={notify} />}
    {route === '/how' && <AboutPage />}
    {route === '/sell' && <SellPage />}
    {route === '/login' && <Auth mode="login" user={user} setUser={setUser} notify={notify} />}
    {route === '/register' && <Auth mode="register" user={user} setUser={setUser} notify={notify} />}
    {route === '/buyer' && <Buyer user={user} setUser={setUser} notify={notify} />}
    {route === '/vendor' && <Vendor user={user} notify={notify} />}
    {route === '/inspector' && <Inspector user={user} notify={notify} />}
    {route === '/admin' && <Admin user={user} notify={notify} />}
    {parts[0] === 'vehicle' && parts[1] && <VehicleDetail id={parts[1]} notify={notify} />}
    {!portal && <SiteFooter />}
    {portal && <footer className="portal-foot">© {new Date().getFullYear()} {BRAND} — Client Portal</footer>}
  </div>);
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
createRoot(document.getElementById('root')).render(<App />);
