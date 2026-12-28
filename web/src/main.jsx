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

function Cover({ v }) {
  const hues = { Toyota: '#17324D', Honda: '#7a2e1d', Lexus: '#3d1d5e', 'Mercedes-Benz': '#23405a', Ford: '#5e3a1d' };
  const bg = hues[v.make] || '#245B83';
  const photo = (v.media || []).find((m) => m.url);
  if (photo) return <div className="cover"><img src={photo.url} alt={`${v.make} ${v.model}`} loading="lazy" /></div>;
  return <div className="cover" style={{ background: `linear-gradient(135deg,${bg},#4878a8)` }}><span className="cover-car">🚗</span><span className="cover-make">{v.make} {v.model}</span></div>;
}
const Badge = ({ children, tone }) => <span className={`badge ${tone || ''}`}>{children}</span>;

function VehicleCard({ v, saved, onSave }) {
  return (
    <article className="card vehicle-card">
      <button className="cover-btn" onClick={() => go('/vehicle/' + v.id)} aria-label={`View ${v.make} ${v.model}`}><Cover v={v} /></button>
      <div className="card-body">
        <div className="row between"><strong>{v.year} {v.make} {v.model}</strong><button className="icon-btn" onClick={() => onSave && onSave(v.id)} aria-label="Save vehicle">{saved ? '❤️' : '🤍'}</button></div>
        <div className="muted">{v.trim} · {v.mileage?.toLocaleString()} km ({v.mileage_source}) · {v.city}, {v.state}</div>
        <div className="row wrap">
          <Badge tone="ok">✓ Inspected {v.inspection_summary?.outcome?.replaceAll('_', ' ')}</Badge>
          <Badge>Avail. confirmed {fmtDate(v.last_availability_confirmed_at)}</Badge>
          <Badge tone="info">{v.ownership_type === 'company_owned' ? 'Company-owned' : 'Third-party · vendor sale'}</Badge>
        </div>
        <div className="row between bottom"><span className="price">{naira(v.asking_price_kobo)}</span><button className="btn small" onClick={() => go('/vehicle/' + v.id)}>View inspection →</button></div>
      </div>
    </article>
  );
}

// ---------------- Public ----------------
function Home({ user, notify }) {
  const [list, setList] = useState([]); const [meta, setMeta] = useState(null); const [saved, setSaved] = useState([]);
  const [f, setF] = useState({ make: '', max_naira: '', body_type: '', fuel: '', transmission: '', sort: '' });
  const load = useCallback(async () => {
    const q = new URLSearchParams();
    if (f.make) q.set('make', f.make); if (f.body_type) q.set('body_type', f.body_type); if (f.fuel) q.set('fuel', f.fuel);
    if (f.transmission) q.set('transmission', f.transmission); if (f.sort) q.set('sort', f.sort);
    if (f.max_naira) q.set('max_kobo', Math.round(+f.max_naira * 100));
    const [a, b] = await Promise.all([api('public/vehicles?' + q), api('public/meta'), user ? api('buyer/saved').catch(() => ({ saved: [] })) : { saved: [] }]);
    setList(a.vehicles); setMeta(b); setSaved(b.saved || []);
  }, [f, user]);
  useEffect(() => { load().catch((e) => notify(e.message, 'err')); }, [load]);
  const save = async (id) => { if (!user) return go('/login'); await post('buyer/saved/' + id); notify('Saved ✓'); load(); };
  return (<main>
    <section className="hero"><h1>Buy a car with the inspection done first.</h1>
      <p>Port Harcourt pilot · nationwide discovery. Every public vehicle here passed a physical inspection, document review and listing-manager approval — and shows when availability was last reconfirmed.</p>
      <div className="row wrap"><button className="btn light" onClick={() => go('/sell')}>Sell / consign your vehicle</button><button className="btn ghost-light" onClick={() => go('/how')}>How inspection works</button></div>
      <p className="hero-note">Demo seed data is used until pilot stock is onboarded — seeded vehicles are labelled in their records. No vehicle is public before inspection approval.</p>
    </section>
    <section className="wrap">
      <div className="trust-grid">
        <div className="trust">🔍<strong>Inspection-gated</strong><span>Pass / Pass-with-observations only. Summary + scope on every listing.</span></div>
        <div className="trust">🏷️<strong>Clear seller</strong><span>Company-owned vs third-party vendor sale is stated on every vehicle.</span></div>
        <div className="trust">🕐<strong>Fresh stock</strong><span>Weekly + enquiry-time availability reconfirmation; stale listings auto-hide.</span></div>
        <div className="trust">🔒<strong>Private by default</strong><span>No vendor phone, minimum payout or private documents are ever public.</span></div>
      </div>
      <h2>Available now ({list.length})</h2>
      <div className="filters card">
        <label>Make<select value={f.make} onChange={(e) => setF({ ...f, make: e.target.value })}><option value="">All makes</option>{(meta?.makes || []).map((m) => <option key={m}>{m}</option>)}</select></label>
        <label>Body<select value={f.body_type} onChange={(e) => setF({ ...f, body_type: e.target.value })}><option value="">Any</option>{['Sedan','SUV','Hatchback','Pickup','Van','Coupe'].map((m) => <option key={m}>{m}</option>)}</select></label>
        <label>Fuel<select value={f.fuel} onChange={(e) => setF({ ...f, fuel: e.target.value })}><option value="">Any</option>{['Petrol','Diesel','Hybrid','Electric'].map((m) => <option key={m}>{m}</option>)}</select></label>
        <label>Transmission<select value={f.transmission} onChange={(e) => setF({ ...f, transmission: e.target.value })}><option value="">Any</option>{['Automatic','CVT','Manual'].map((m) => <option key={m}>{m}</option>)}</select></label>
        <label>Max price ₦<input inputMode="numeric" placeholder="e.g. 30000000" value={f.max_naira} onChange={(e) => setF({ ...f, max_naira: e.target.value })} /></label>
        <label>Sort<select value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })}><option value="">Newest approved</option><option value="price_asc">Price ↑</option><option value="price_desc">Price ↓</option><option value="year_desc">Year ↓</option><option value="mileage_asc">Mileage ↑</option></select></label>
      </div>
      {list.length === 0 ? <div className="card empty">No published vehicles match. Published = approved inspection + fresh availability. Try clearing filters.</div>
        : <div className="grid">{list.map((v) => <VehicleCard key={v.id} v={v} saved={saved.includes(v.id)} onSave={save} />)}</div>}
      <div className="card muted-box"><strong>Service zones:</strong> {(meta?.zones || []).map((z) => `${z.city}, ${z.state} (${z.tier === 'active' ? '✅ inspection active' : z.tier === 'partner' ? 'partner inspection' : 'registration open — inspection not yet available'})`).join(' · ') || 'Port Harcourt pilot.'} Nationwide browsing is open; physical inspection expands zone by zone.</div>
    </section>
  </main>);
}

function VehicleDetail({ id, user, notify }) {
  const [v, setV] = useState(null); const [type, setType] = useState('enquiry'); const [note, setNote] = useState('');
  useEffect(() => { api('public/vehicles/' + id).then((d) => setV(d.vehicle)).catch((e) => notify(e.message, 'err')); }, [id]);
  if (!v) return <main className="wrap"><div className="card">Loading / not publicly available…</div></main>;
  const act = async () => {
    if (!user) return go('/login');
    try { const d = await post('deals', { vehicle_id: v.id, type, note }); notify(`✓ ${type === 'enquiry' ? 'Enquiry' : type} created — Deal ${d.code}. Operations will reconfirm availability with the vendor first.`); go('/buyer'); }
    catch (e) { notify(e.message, 'err'); }
  };
  const insp = v.inspection_summary || {};
  return (<main className="wrap">
    <button className="btn secondary small" onClick={() => go('/')}>← All vehicles</button>
    <div className="detail-grid">
      <div>{(v.media || []).filter((m) => m.url).length ? (v.media.filter((m) => m.url).map((m) => <img key={m.id} className="detail-img" src={m.url} alt={m.label || 'Vehicle photo'} />)) : <Cover v={v} />}
        <div className="card"><h3>Disclosures (seller-provided, labelled)</h3>
          <dl className="specs">
            <dt>Usage / origin</dt><dd>{v.usage_category} · {v.origin}</dd>
            <dt>Known owners / service history</dt><dd>{v.known_owners || '—'} · {v.service_history || '—'}</dd>
            <dt>Accident / flood history</dt><dd>{v.accident_history || 'None disclosed'}</dd><dt>Repainting / repairs</dt><dd>{v.repainting || '—'} · {v.repairs || '—'}</dd>
            <dt>Known faults</dt><dd>{v.known_faults || 'None disclosed'}</dd><dt>Spare key</dt><dd>{v.spare_key ? 'Yes' : 'No'}</dd>
            <dt>VIN (masked)</dt><dd>{v.vin_masked}</dd><dt>Location</dt><dd>{v.city}, {v.lga}, {v.state} (exact address shared only for an approved appointment)</dd>
          </dl></div>
      </div>
      <div>
        <div className="card"><h1>{v.year} {v.make} {v.model} {v.trim}</h1><div className="price big">{naira(v.asking_price_kobo)} {v.negotiable ? <Badge>Negotiable</Badge> : <Badge>Fixed</Badge>}</div>
          <p><strong>Seller:</strong> {v.seller_label}</p>
          <p className="muted">{v.body_type} · {v.engine_size} · {v.transmission} · {v.fuel} · {v.drivetrain} · {v.seating} seats · {v.mileage?.toLocaleString()} km ({v.mileage_source})</p>
          <p>{v.description_public}</p>
          <div className="row wrap"><Badge tone="ok">✓ Availability confirmed {fmtDate(v.last_availability_confirmed_at)}</Badge><Badge tone="info">Inspected {fmtDate(insp.inspected_at)}</Badge></div>
          {(v.features || []).length > 0 && <p className="muted">Features: {v.features.join(' · ')}</p>}
        </div>
        <div className="card insp"><h3>🔍 Inspection summary</h3>
          <p><strong>Outcome:</strong> {String(insp.outcome || '—').replaceAll('_', ' ')} · <strong>Odometer at inspection:</strong> {insp.odometer?.toLocaleString()} km</p>
          <p><strong>Scope & limitations:</strong> {insp.limitations || '—'}</p><p className="muted">{insp.scope_note}</p>
          <p className="muted">Private documents and evidence photos are never public. You may request an independent second inspection during the viewing step.</p></div>
        <div className="card"><h3>Next step</h3>
          <label>Action<select value={type} onChange={(e) => setType(e.target.value)}><option value="enquiry">Ask a question</option><option value="viewing">Request a viewing</option><option value="offer">Make an offer</option><option value="callback">Request a callback</option></select></label>
          <label>Message<textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Questions, preferred viewing time, budget notes…" /></label>
          <button className="btn" onClick={act}>{user ? 'Submit securely' : 'Sign in to continue'} →</button>
          <p className="muted small">Viewing/offer requests need Level-1 email verification. Operations reconfirms stock & price with the vendor before any viewing is confirmed — your contact details stay private.</p></div>
      </div>
    </div>
  </main>);
}

function HowItWorks() {
  return (<main className="wrap"><h1>Inspection-first buying, step by step</h1>
    {[['1 · Vendor submits', 'Structured specs, history disclosures, documents and photos. Confidential minimum payout is stored separately and never shown publicly.'],
      ['2 · Identity & authority check', 'Vendor identity and authority-to-sell are reviewed. No self-certification.'],
      ['3 · Physical inspection', 'VIN/engine vs documents, engine, transmission, electrical, body, interior, tyres, brakes, steering/suspension and road test where safe. Photos + odometer recorded.'],
      ['4 · Independent review & publish', 'A listing manager (not the inspector) reviews the report. Only Pass / Pass-with-observations can publish.'],
      ['5 · Fresh availability', 'Weekly vendor reconfirmation + a fresh check at enquiry, viewing and offer stages. Stale listings auto-hide.'],
      ['6 · Viewing → offer → locked terms', 'Offers are versioned. Acceptance locks buyer price, vendor payout, fees and expiry — changes need a new version.'],
      ['7 · Payment & handover', 'Payment is verified through bank/provider records (never screenshots). This platform coordinates approvals only — it does not hold buyer money as an unlicensed escrow.']].map(([t, b]) => <div className="card" key={t}><strong>{t}</strong><p>{b}</p></div>)}
    <div className="card warn"><strong>Honest wording:</strong> an inspection report records checks performed and observed condition at a point in time. It is not a guarantee that a vehicle is defect-free.</div>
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
  const [deals, setDeals] = useState([]); const [open, setOpen] = useState(null); const [msg, setMsg] = useState(''); const [docBusy, setDocBusy] = useState(false);
  const load = () => api('buyer/deals').then((d) => setDeals(d.deals)).catch((e) => notify(e.message, 'err'));
  useEffect(() => { load(); }, []);
  const openDeal = (id) => api('deals/' + id).then(setOpen).catch((e) => notify(e.message, 'err'));
  const requestL2 = async (e) => { const f = e.target.files[0]; if (!f) return; setDocBusy(true);
    try { const m = await uploadFile(f, 'document', 'private'); await post('buyer/verifications', { media_id: m.media_id }); notify('✓ Level-2 document submitted for manual staff review.'); }
    catch (err2) { notify(err2.message, 'err'); } setDocBusy(false); };
  if (!user) return <main className="wrap"><div className="card">Please <a href="#/login">sign in</a> as a buyer.</div></main>;
  return (<main className="wrap"><h1>Buyer dashboard</h1><VerifyCard user={user} setUser={setUser} notify={notify} />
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
  const [profile, setProfile] = useState(null); const [vehicles, setVehicles] = useState([]); const [mediaIds, setMediaIds] = useState([]); const [docIds, setDocIds] = useState([]); const [busy, setBusy] = useState('');
  const [pf, setPf] = useState({ legal_name: '', phone: '', state: 'Rivers', city: 'Port Harcourt', lga: '', bank_name: '', account_number: '', accept_agreement: false, kind: 'individual' });
  const [vf, setVf] = useState({ make: '', model: '', year: '', trim: '', vin: '', engine_no: '', engine_size: '', body_type: 'Sedan', seating: '', drivetrain: '', fuel: 'Petrol', transmission: 'Automatic', mileage: '', mileage_source: 'Dashboard photo', usage_category: 'Nigeria-used', origin: '', known_owners: '', service_history: '', accident_history: '', repainting: '', repairs: '', known_faults: '', spare_key: false, state: 'Rivers', city: 'Port Harcourt', lga: '', inspection_location: '', asking_price_naira: '', negotiable: true, min_payout_naira: '', description_public: '' });
  const load = () => api('vendor/profile').then((d) => { setProfile(d.profile); setVehicles(d.vehicles || []); if (d.profile) setPf((x) => ({ ...x, legal_name: d.profile.legal_name, phone: d.profile.phone, state: d.profile.state, city: d.profile.city, lga: d.profile.lga })); }).catch((e) => notify(e.message, 'err'));
  useEffect(() => { if (user) load(); }, [user]);
  if (!user) return <main className="wrap"><div className="card">Please <a href="#/register">register/sign in</a> as a vendor.</div></main>;
  const up = async (e, kind, visibility) => { const f = e.target.files[0]; if (!f) return; setBusy('Uploading…');
    try { const m = await uploadFile(f, kind, visibility); if (kind === 'photo') setMediaIds((x) => [...x, m.media_id]); if (kind === 'document') setDocIds((x) => [...x, m.media_id]); notify(`Uploaded ✓ (${visibility})`); } catch (err2) { notify(err2.message, 'err'); } setBusy(''); };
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

    <div className="card"><h3>Submit a vehicle (third-party)</h3><p className="muted">Photos become public only after approval + publication. Documents stay private. Confidential minimum payout is staff-only.</p>
      <div className="form-grid">
        {[['make','Make *'],['model','Model *'],['year','Year'],['trim','Trim'],['vin','VIN / chassis'],['engine_no','Engine no.'],['engine_size','Engine size'],['body_type','Body type'],['seating','Seats'],['drivetrain','Drivetrain'],['fuel','Fuel'],['transmission','Transmission'],['mileage','Mileage km'],['usage_category','Nigeria-used / Foreign-used'],['origin','Import origin'],['known_owners','Known owners'],['service_history','Service history'],['accident_history','Accident/flood history'],['repainting','Repainting'],['repairs','Repairs'],['known_faults','Known faults'],['inspection_location','Inspection location'],['asking_price_naira','Asking price ₦ *'],['min_payout_naira','Confidential min payout ₦ (private)'],['lga','LGA']].map(([k, label]) => (
          <label key={k}>{label}<input value={vf[k] || ''} onChange={(e) => setVf({ ...vf, [k]: e.target.value })} /></label>))}
      </div>
      <label>Public description<textarea rows={2} value={vf.description_public} onChange={(e) => setVf({ ...vf, description_public: e.target.value })} /></label>
      <label className="check"><input type="checkbox" checked={vf.spare_key} onChange={(e) => setVf({ ...vf, spare_key: e.target.checked })} /> Spare key available</label>
      <label className="check"><input type="checkbox" checked={vf.negotiable} onChange={(e) => setVf({ ...vf, negotiable: e.target.checked })} /> Price negotiable</label>
      <div className="row wrap"><label>Public photos<input type="file" accept="image/*" onChange={(e) => up(e, 'photo', 'public')} /></label>
        <label>Authority document (private)<input type="file" accept="image/*" onChange={(e) => up(e, 'document', 'private')} /></label><span>{busy}</span></div>
      <p className="muted small">Authority/ownership document uploads attach to this draft on save and satisfy the document step of the publication gate for staff review.</p>
      <button className="btn" onClick={async () => { try { const d = await post('vendor/vehicles', { ...vf, media_ids: [...mediaIds, ...docIds] }); notify(`Draft created ✓ ${d.vin_check_advisory === false ? '(VIN check-digit advisory failed — staff will verify physically)' : ''}`); setMediaIds([]); setDocIds([]); load(); } catch (e) { notify(e.message, 'err'); } }}>Save draft</button>
      <button className="btn secondary" onClick={async () => { notify('Save the draft first, then use Submit on the vehicle row below.'); }}>How to submit ↓</button></div>

    <h2>My vehicles</h2>
    {vehicles.map((v) => <div className="card" key={v.id}><div className="row between"><span><strong>{v.year} {v.make} {v.model}</strong> <Badge>{v.status.replaceAll('_', ' ')}</Badge><br /><span className="muted">{naira(v.asking_price_kobo)} · {v.city} · min payout (private): {v.min_payout_kobo ? naira(v.min_payout_kobo) : '—'}</span></span>
      <span className="row">
        {v.status === 'draft' && <button className="btn small" onClick={async () => { await post(`vendor/vehicles/${v.id}/submit`); notify('Submitted for inspection scheduling'); load(); }}>Submit</button>}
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
    const [kpis, vehicles, deals, vendors, cases, verifs, fin, auditE, insps] = await Promise.all([
      g('admin/kpis'), g('admin/vehicles'), g('admin/deals'), g('admin/vendors'), g('admin/cases'), g('admin/verifications'), g('admin/finance/summary'), g('admin/audit').catch(() => ({})), g('admin/inspectors')]);
    setData({ kpis: kpis || {}, vehicles: vehicles.vehicles || [], deals: deals.deals || [], vendors: vendors.vendors || [], cases: cases.cases || [], verifications: verifs.verifications || [], fin: fin.deals || [], finTotals: fin.ledger_totals || [], audit: (auditE && auditE.events) || [], inspectors: (insps && insps.inspectors) || [] });
  };
  useEffect(() => { if (user) loadAll().catch(() => {}); }, [user, tab]);
  if (!user) return <main className="wrap"><div className="card">Sign in (staff). Demo: admin@demo.local / Demo1234!</div></main>;
  const act = async (fn, ok) => { try { await fn(); tell(ok || 'Done ✓'); loadAll(); } catch (e) { tell(e.message); } };
  const tabs = ['overview','vehicles','vendors','deals','finance','cases','verifications','audit'];
  return (<main className="wrap wide"><h1>Admin console — {user.role}</h1>
    <div className="row wrap tabs">{tabs.map((t) => <button key={t} className={tab === t ? 'btn small' : 'btn small secondary'} onClick={() => setTab(t)}>{t}</button>)}</div>
    {msg && <p className="msg">{msg}</p>}
    {tab === 'overview' && <div className="kpis">{Object.entries(data.kpis || {}).map(([k, v]) => <div className="card kpi" key={k}><span>{v}</span><label>{k.replaceAll('_', ' ')}</label></div>)}
      <div className="card"><strong>Launch scope reminder:</strong> Port Harcourt pilot (5–10 vendors, 20–30 inspected vehicles). Payment custody/escrow is BLOCKED until written bank/provider + legal confirmation — this console orchestrates approvals only.</div></div>}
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
    {tab === 'finance' && <FinanceTab user={user} fin={data.fin} totals={data.finTotals} act={act} tell={tell} />}
    {tab === 'cases' && <><h2>Support / dispute cases</h2><CaseForm act={act} />{data.cases.map((c) => <div className="card" key={c.id}><strong>{c.type}</strong> · {c.status} · {c.severity}<p>{c.summary}</p><p className="muted">{c.evidence_note} {c.resolution}</p></div>)}</>}
    {tab === 'verifications' && <><h2>Level-2 manual verifications</h2>{data.verifications.map((v) => <div className="card row between" key={v.id}><span>{v.display_name} ({v.email}) · {v.status}<br /><span className="muted">{fmtDate(v.created_at)} · {v.provider}</span></span>
      <span className="row"><button className="btn small" onClick={() => act(() => post(`admin/verifications/${v.id}`, { decision: 'approve' }), 'Approved → Level 2')}>Approve</button><button className="btn small danger" onClick={() => act(() => post(`admin/verifications/${v.id}`, { decision: 'reject' }), 'Rejected')}>Reject</button></span></div>)}{data.verifications.length === 0 && <div className="card">None submitted.</div>}</>}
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
      <p className="muted small">After locking: Finance confirms provider/bank reference on the payment, then reconciles. The app never holds the money.</p></details>
  </div>);
}
function FinanceTab({ user, fin, totals, act, tell }) {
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
function App() {
  const route = useHash(); const [user, setUser] = useState(undefined); const [toast, setToast] = useState('');
  const notify = (m, kind) => { setToast(m); setTimeout(() => setToast(''), 6000); };
  const loadMe = () => api('auth/me').then((d) => setUser(d.user)).catch(() => setUser(null));
  useEffect(() => { loadMe(); }, []);
  const logout = async () => { await post('auth/logout'); setUser(null); go('/'); };
  const parts = route.split('/').filter(Boolean);
  return (<div>
    <header className="topbar"><button className="brand" onClick={() => go('/')}><span className="logo">🚙</span><span>Managed Vehicle Marketplace<small>Port Harcourt pilot · inspection-first</small></span></button>
      <nav>
        <a href="#/">Buy</a><a href="#/how">Inspection</a><a href="#/sell">Sell</a>
        {user ? <><a href={user.role === 'buyer' ? '#/buyer' : ['dealer_owner','vendor_individual'].includes(user.role) ? '#/vendor' : user.role === 'inspector' ? '#/inspector' : '#/admin'}>{user.display_name || user.email} ({user.role})</a><button className="btn tiny secondary" onClick={logout}>Sign out</button></>
          : <><a href="#/login">Sign in</a><a className="btn tiny" href="#/register">Register</a></>}
      </nav></header>
    {toast && <div className="toast">{toast}</div>}
    {route === '/' && <Home user={user} notify={notify} />}
    {route === '/how' && <HowItWorks />}
    {route === '/sell' && <Vendor user={user} notify={notify} />}
    {route === '/login' && <Auth mode="login" user={user} setUser={setUser} notify={notify} />}
    {route === '/register' && <Auth mode="register" user={user} setUser={setUser} notify={notify} />}
    {route === '/buyer' && <Buyer user={user} setUser={setUser} notify={notify} />}
    {route === '/vendor' && <Vendor user={user} notify={notify} />}
    {route === '/inspector' && <Inspector user={user} notify={notify} />}
    {route === '/admin' && <Admin user={user} notify={notify} />}
    {parts[0] === 'vehicle' && parts[1] && <VehicleDetail id={parts[1]} user={user} notify={notify} />}
    <footer><p>Managed Vehicle Marketplace — MVP-1 pilot software ($0 stack, see docs/COST_AND_QUOTA_LEDGER.md). This platform coordinates transactions; it does not hold customer funds or guarantee vehicle condition. Inspection reports record observed condition at a point in time.</p>
      <p className="muted">Port Harcourt hub · Rivers State → South-South expansion. Demo seed data (SEED_DEMO=1) must never be used in production.</p></footer>
  </div>);
}
createRoot(document.getElementById('root')).render(<App />);
