import React, { useEffect, useState, useCallback, useRef } from 'react';
import { api, post, naira, fmtDate, Badge, SECTIONS, uploadFile } from './Storefront.jsx';

// Portals (buyer/vendor/inspector/admin) — lazy-loaded chunk, kept out of the public bundle.
function RefAction({ label, cls, ph, act, notify, done, run }) {
  const [open, setOpen] = useState(false); const [val, setVal] = useState('');
  if (!open) return <button className={cls} onClick={() => setOpen(true)}>{label}</button>;
  const go2 = async () => { try { if (act) await act(() => run(val), done); else { await run(val); if (notify) notify(done); } setOpen(false); } catch (e) { if (notify) notify(e.message, 'err'); } };
  return (<span className="row wrap"><input aria-label={ph} placeholder={ph} value={val} onChange={(e) => setVal(e.target.value)} />
    <button className="btn tiny accent" onClick={go2}>Confirm</button><button className="btn tiny secondary" onClick={() => setOpen(false)}>Cancel</button></span>);
}

function DealDocs({ dealId, notify }) {
  const [docs, setDocs] = useState(null); const [hand, setHand] = useState(null);
  useEffect(() => { api('deals/' + dealId + '/documents').then((d) => { setDocs(d.documents || []); setHand(d.handover || null); }).catch((e) => notify && notify(e.message, 'err')); }, [dealId]);
  if (docs === null) return null;
  return (<div><h4>Deal documents</h4>
    {hand && <p className="small">🧾 Handover recorded {fmtDate(hand.created_at)} — vehicle physically transferred.</p>}
    {docs.length === 0 ? <p className="muted small">No documents uploaded yet — staff attach ID/agreement scans during verification.</p> : docs.map((m) => <p key={m.id} className="small"><a href={'/api/v1/media/' + m.id} target="_blank" rel="noreferrer">📄 {m.label || m.kind}</a> <span className="muted">{fmtDate(m.created_at)}</span></p>)}
  </div>);
}

function BuyerViewingForm({ dealId, notify }) {
  const [when, setWhen] = useState(''); const [place, setPlace] = useState('Port Harcourt showroom'); const [done, setDone] = useState(false);
  return (<form className="row wrap" onSubmit={async (e) => { e.preventDefault(); try { await post('deals/' + dealId + '/viewing-requests', { preferred_at: when ? new Date(when).toISOString() : '', location_text: place }); setDone(true); notify('Viewing requested ✓ — operations will confirm shortly.'); } catch (err2) { notify(err2.message, 'err'); } }}>
    <label>Preferred date<input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></label>
    <label>Place<input value={place} onChange={(e) => setPlace(e.target.value)} /></label>
    <button className="btn small accent" disabled={done}>{done ? 'Requested ✓' : 'Request viewing'}</button></form>);
}

function BankChangeForm({ notify }) {
  const [bank, setBank] = useState(''); const [acct, setAcct] = useState(''); const [sent, setSent] = useState(false);
  return (<div className="card"><h3>Change settlement bank</h3>
    <p className="muted small">Bank changes need dual approval (maker–checker) before they apply. Only the last 4 digits are stored; finance verifies ownership before the next settlement.</p>
    <form className="row wrap" onSubmit={async (e) => { e.preventDefault(); try { await post('vendor/bank-change', { bank_name: bank, account_number: acct }); setSent(true); notify('Bank change requested ✓ — finance will review.'); } catch (err2) { notify(err2.message, 'err'); } }}>
      <label>New bank name<input required value={bank} onChange={(e) => setBank(e.target.value)} /></label>
      <label>New account number<input required inputMode="numeric" autoComplete="off" value={acct} onChange={(e) => setAcct(e.target.value.replace(/\D/g, '').slice(0, 10))} /></label>
      <button className="btn secondary" disabled={sent}>{sent ? 'Requested ✓' : 'Request change'}</button></form></div>);
}

function VendorAnalytics({ notify }) {
  const [data, setData] = useState(null);
  useEffect(() => { api('vendor/analytics').then(setData).catch((e) => notify && notify(e.message, 'err')); }, []);
  if (!data) return null;
  return (<div className="card table-scroll"><h3>Listing performance</h3>
    <p className="muted small">Published: <strong>{data.totals.published}</strong> · Buyer enquiries: <strong>{data.totals.enquiries}</strong> · Saved by buyers: <strong>{data.totals.saves}</strong></p>
    {data.vehicles.length === 0 ? <p className="muted">No listings yet — publish a car to see performance here.</p> : <table className="table"><thead><tr><th>Car</th><th>Status</th><th>Asking</th><th>Enquiries</th><th>Saves</th></tr></thead><tbody>
      {data.vehicles.map((v) => <tr key={v.id}><td>{v.year} {v.make} {v.model}</td><td><Badge>{v.status}</Badge></td><td>{naira(v.asking_price_kobo)}</td><td>{v.enquiries}</td><td>{v.saves}</td></tr>)}</tbody></table>}</div>);
}

function AdminSystemTab({ act }) {
  const [sys, setSys] = useState(null); const [bcs, setBcs] = useState([]); const [bks, setBks] = useState([]);
  const load = () => { api('admin/system').then(setSys).catch(() => {}); api('admin/bank-changes').then((d) => setBcs(d.requests || [])).catch(() => {}); api('admin/inspection-bookings').then((d) => setBks(d.bookings || [])).catch(() => {}); };
  useEffect(() => { load(); }, []);
  return (<><h2>System & operations</h2>
    {sys && <div className="card"><h3>Platform health</h3><p className="small">Uptime {Math.round(sys.uptime_s / 3600)}h · Memory {sys.memory_mb} MB · Users {sys.db.users} · Vehicles {sys.db.vehicles} · Deals {sys.db.deals}<br />
      <span className="muted">Pending reviews {sys.db.pending_reviews} · New finance applications {sys.db.new_finance_applications} · New inspection bookings {sys.db.new_bookings} · Backups {sys.backups.count} (latest {sys.backups.latest || 'none'}) · Demo mode {String(sys.demo_mode)}</span></p>
      <p className="small muted">Providers configured — paystack {sys.providers.paystack ? '✓' : '—'} · flutterwave {sys.providers.flutterwave ? '✓' : '—'} · email {sys.providers.email ? '✓' : '—'} · SMS {sys.providers.sms ? '✓' : '—'} · WhatsApp {sys.providers.whatsapp ? '✓' : '—'} · push {sys.providers.vapid ? '✓' : '—'}</p></div>}
    <div className="card"><h3>Settlement bank changes (maker–checker)</h3>
      {bcs.length === 0 ? <p className="muted">No bank-change requests.</p> : bcs.map((b) => <p key={b.id} className="small"><strong>{b.legal_name || b.org_id}</strong> → {b.bank_name} ••••{b.account_last4} · <Badge>{b.status}</Badge> {b.status === 'pending' && <span><button className="btn tiny accent" onClick={() => act(async () => { await post('admin/bank-changes/' + b.id + '/decision', { decision: 'approve' }); load(); }, 'Bank change approved ✓')}>Approve</button> <button className="btn tiny danger" onClick={() => act(async () => { await post('admin/bank-changes/' + b.id + '/decision', { decision: 'reject' }); load(); }, 'Bank change rejected')}>Reject</button></span>}</p>)}</div>
    <div className="card"><h3>Inspection bookings</h3>
      {bks.length === 0 ? <p className="muted">No bookings yet.</p> : bks.map((b) => <p key={b.id} className="small"><strong>{b.name}</strong> · {b.phone} · {b.vehicle_text || 'vehicle'} · {b.city}{b.preferred_date ? ' · ' + b.preferred_date : ''} · <Badge>{b.status}</Badge></p>)}</div></>);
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
    <KycNinBox notify={notify} /><PhoneOtpBox user={user} notify={notify} />
    <PushBox notify={notify} /><DataRightsBox notify={notify} />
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
      <BuyerViewingForm dealId={open.deal.id} notify={notify} />
      <DealDocs dealId={open.deal.id} notify={notify} />
    </div>}
  </main>);
}

function MakeOffer({ dealId, notify, refresh }) {
  const [amt, setAmt] = useState(''); const [cond, setCond] = useState('');
  return <div className="row wrap"><input placeholder="Offer ₦" inputMode="numeric" value={amt} onChange={(e) => setAmt(e.target.value)} /><input placeholder="Conditions (optional)" value={cond} onChange={(e) => setCond(e.target.value)} /><button className="btn secondary" onClick={async () => { try { await post(`deals/${dealId}/offers`, { amount_naira: amt, conditions: cond }); notify('Offer recorded ✓ (versioned, never silently edited)'); refresh(); } catch (e) { notify(e.message, 'err'); } }}>Submit offer</button></div>;
}

function Vendor({ user, notify }) {
  const [profile, setProfile] = useState(null); const [vehicles, setVehicles] = useState([]); const [mediaIds, setMediaIds] = useState([]); const [docIds, setDocIds] = useState([]); const [busy, setBusy] = useState(''); const [team, setTeam] = useState([]); const [invite, setInvite] = useState({ email: '', display_name: '', role_in_org: 'sales' }); const [editingId, setEditingId] = useState('');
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
      <BankChangeForm notify={notify} />

    <PlanBox notify={notify} />
    <VendorAnalytics notify={notify} />
    <VendorDelivery notify={notify} />
    <DataRightsBox notify={notify} />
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
      <button className="btn" onClick={async () => { try { if (editingId) { await post(`vendor/vehicles/${editingId}/update`, vf); notify('Vehicle updated ✓'); setEditingId(''); } else { const d = await post('vendor/vehicles', { ...vf, media_ids: [...mediaIds, ...docIds] }); notify(`Draft created ✓ ${d.vin_check_advisory === false ? '(VIN check-digit advisory failed — staff will verify physically)' : ''}`); setMediaIds([]); setDocIds([]); } load(); } catch (e) { notify(e.message, 'err'); } }}>{editingId ? 'Save changes' : 'Save draft'}</button>{editingId && <button className="btn secondary" onClick={() => setEditingId('')}>Cancel edit</button>}
      <button className="btn secondary" onClick={async () => { notify('Save the draft first, then use Submit on the vehicle row below.'); }}>How to submit ↓</button></div>

    <h2>My vehicles</h2>
    {vehicles.map((v) => <div className="card" key={v.id}><div className="row between"><span><strong>{v.year} {v.make} {v.model}</strong> <Badge>{v.status.replaceAll('_', ' ')}</Badge><br /><span className="muted">{naira(v.asking_price_kobo)} · {v.city} · min payout (private): {v.min_payout_kobo ? naira(v.min_payout_kobo) : '—'}</span></span>
      <span className="row">
        {['draft', 'submitted'].includes(v.status) && <button className="btn small secondary" onClick={() => { setEditingId(v.id); setVf({ make: v.make || '', model: v.model || '', year: String(v.year || ''), trim: v.trim || '', vin: v.vin || '', engine_no: v.engine_no || '', engine_size: v.engine_size || '', body_type: v.body_type || 'Sedan', seating: String(v.seating || ''), drivetrain: v.drivetrain || '', fuel: v.fuel || 'Petrol', transmission: v.transmission || 'Automatic', mileage: String(v.mileage || ''), mileage_source: v.mileage_source || 'Dashboard photo', usage_category: v.usage_category || 'Nigeria-used', origin: v.origin || '', known_owners: v.known_owners || '', service_history: v.service_history || '', accident_history: v.accident_history || '', repainting: v.repainting || '', repairs: v.repairs || '', known_faults: v.known_faults || '', spare_key: !!v.spare_key, state: v.state || 'Rivers', city: v.city || 'Port Harcourt', lga: v.lga || '', inspection_location: v.inspection_location || '', asking_price_naira: String(Math.round((v.asking_price_kobo || 0) / 100)), negotiable: v.negotiable === false ? false : true, min_payout_naira: v.min_payout_kobo ? String(Math.round(v.min_payout_kobo / 100)) : '', description_public: v.description_public || '' }); scrollTo({ top: 0, behavior: 'smooth' }); notify('Editing — update the fields above, then Save changes.'); }}>✏️ Edit</button>}
        {v.status !== 'published' && v.status !== 'sold' && <button className="btn small accent" onClick={async () => { try { await post(`vendor/vehicles/${v.id}/publish`); notify('🎉 Your car is now LIVE on the website!'); } catch (e) { await post(`vendor/vehicles/${v.id}/submit`).catch(()=>{}); notify('Submitted — our team will inspect & publish it.'); } load(); }}>Publish Now</button>}
        {v.status === 'draft' && <button className="btn small secondary" onClick={async () => { await post(`vendor/vehicles/${v.id}/submit`); notify('Submitted for inspection scheduling'); load(); }}>Submit for Inspection</button>}
        <button className="btn small secondary" onClick={async () => { await post(`vendor/vehicles/${v.id}/availability`, { result: 'available', source: 'vendor_portal' }); notify('✓ Availability reconfirmed ' + new Date().toLocaleString()); load(); }}>Confirm still available</button>
        <button className="btn small secondary" onClick={async () => { await post(`vendor/vehicles/${v.id}/availability`, { result: 'sold', source: 'vendor_portal' }); notify('Marked sold (staff will verify & close listing)'); load(); }}>Mark sold</button>
      </span></div></div>)}
    {vehicles.length === 0 && <div className="card">No vehicles yet — create a draft above.</div>}
  </main>);
}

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
  const tabs = ['overview','leads','vehicles','vendors','deals','finance','cases','verifications','users','zones','system','audit'];
  return (<main className="wrap wide"><h1>Admin console — {user.role}</h1>
    <div className="row wrap tabs">{tabs.map((t) => <button key={t} className={tab === t ? 'btn small' : 'btn small secondary'} onClick={() => setTab(t)}>{t}</button>)}</div>
    {msg && <p className="msg">{msg}</p>}
    {tab === 'overview' && <div className="kpis">{Object.entries(data.kpis || {}).map(([k, v]) => <div className="card kpi" key={k}><span>{v}</span><label>{k.replaceAll('_', ' ')}</label></div>)}
      <div className="card"><strong>Launch scope reminder:</strong> Port Harcourt pilot (5–10 vendors, 20–30 inspected vehicles). Payment custody/escrow is BLOCKED until written bank/provider + legal confirmation — this console orchestrates approvals only.</div></div>}
    {tab === 'overview' && <><AdminAnalytics notify={notify} /><AdminFinanceApps notify={notify} /></>}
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
          <RefAction label="Reject" cls="btn small danger" ph="Reason for rejection" act={act} done="Rejected ✓" run={(note) => post(`admin/vehicles/${v.id}/review`, { action: 'reject', note })} />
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
      <button className="btn small danger" onClick={() => act(() => post(`admin/users/${u.id}`, { status: u.status === 'active' ? 'suspended' : 'active' }), 'User status updated ✓')}>{u.status === 'active' ? 'Suspend' : 'Activate'}</button><button className="btn small secondary" onClick={() => act(() => post(`admin/users/${u.id}/reset-password`, {}), 'Password reset code sent ✓')}>Send password reset</button></span></div>)}
      {data.users.length===0 && <div className="card">User management is available to super admins.</div>}</>}
    {tab === 'system' && <AdminSystemTab act={act} />}
    {tab === 'zones' && <><h2>Service Zones</h2>{(data.zones||[]).map((z) => <div className="card row between" key={z.id}><span><strong>{z.city}, {z.state}</strong> {z.lga && `· ${z.lga}`}<br /><span className="muted">{z.capacity_note}</span></span><Badge tone={z.tier==='active'?'ok':z.tier==='partner'?'info':'warn'}>{z.tier}</Badge></div>)}
      <ZoneForm act={act} /></>}
    {tab === 'audit' && <><h2>Audit log (append-only)</h2><div className="card table-scroll"><table className="table"><thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Entity</th></tr></thead><tbody>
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
      {s.status==='approved' && <RefAction label="Complete with Bank Ref" cls="btn small accent" ph="Bank settlement reference" act={act} done="Settlement completed ✓" run={(ref) => post(`admin/settlements/${s.id}/complete`, { provider_ref: ref })} />}</span></div>)}
      {settlements.length===0 && <p className="muted">No settlements yet — prepare one from a deal after payment is confirmed & reconciled.</p>}</div>
    <AdminPlanPurchases notify={notify} /><AdminReviews notify={notify} />
    <div className="card"><h3>Payments & Refunds</h3>{payments.map((pm) => <div className="row between wrap" key={pm.id}><span>{naira(pm.amount_kobo)} · <Badge>{pm.status}</Badge> <span className="muted">{pm.provider_ref || ''}</span></span>
      <span className="row">{['provider_confirmed','reconciled','settled'].includes(pm.status) && <RefAction label="Refund" cls="btn small danger" ph="Refund bank reference" act={act} done="Refund initiated ✓" run={(ref) => post(`admin/payments/${pm.id}/refund`, { reason: 'customer_request', provider_ref: ref || 'REFUND' })} />}
      {pm.status==='refund_pending' && <RefAction label="Complete Refund" cls="btn small" ph="Completion reference" act={act} done="Refund completed ✓" run={(ref) => post(`admin/payments/${pm.id}/refund-complete`, { provider_ref: ref || 'REFUND' })} />}</span></div>)}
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

function KycNinBox({ notify }) {
  const [nin, setNin] = useState(''); const [msg, setMsg] = useState(''); const [done, setDone] = useState(false);
  const submit = async (e) => { e.preventDefault(); try { const d = await post('buyer/kyc/nin', { nin: nin.replace(/\D/g, '') }); setMsg(d.message || d.status); if (d.status === 'verified') setDone(true); notify && notify(d.message || 'NIN submitted ✓'); } catch (err2) { setMsg(err2.message); } };
  return (<div className="card mx3-box"><h3>🪪 Verify identity with NIN (Level 2)</h3>
    <p className="muted small">Faster Level-2 verification for higher-intent deals. Your NIN is never stored in plain text — only a secure hash and the last 4 digits are kept.</p>
    {done ? <p>✓ <strong>Level 2 verified.</strong></p> : (<form onSubmit={submit}>
      <label>11-digit National Identification Number<input inputMode="numeric" required value={nin} onChange={(e) => setNin(e.target.value)} placeholder="e.g. 1234 567 8901" /></label>
      <button className="btn small accent">Verify NIN</button></form>)}
    {msg && <p className="muted small">{msg}</p>}</div>);
}

function PhoneOtpBox({ user, notify }) {
  const [phone, setPhone] = useState((user && user.phone) || ''); const [code, setCode] = useState(''); const [dev, setDev] = useState(''); const [ver, setVer] = useState(!!(user && user.phone_verified));
  const request = async () => { try { const d = await post('auth/otp/phone/request', { phone }); setDev(d.dev_code || ''); notify && notify('Code sent by SMS/WhatsApp ✓'); } catch (e) { notify && notify(e.message, 'err'); } };
  const verify = async () => { try { const d = await post('auth/otp/phone/verify', { phone, code }); setVer(true); notify && notify('✓ Phone verified'); } catch (e) { notify && notify(e.message, 'err'); } };
  if (ver) return <div className="card"><h3>📱 Phone</h3><p>✓ Phone number verified.</p></div>;
  return (<div className="card mx3-box"><h3>📱 Verify phone number</h3>
    <label>Phone<input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="080…" /></label>
    <div className="row wrap"><button className="btn small secondary" onClick={request}>Send Code (SMS/WhatsApp)</button></div>
    {dev && <p className="devnote">Dev mode code: <code>{dev}</code></p>}
    <div className="row" style={{ marginTop: '.6rem' }}><input placeholder="6-digit code" value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" /><button className="btn small accent" onClick={verify}>Verify</button></div></div>);
}

function AdminAnalytics({ notify }) {
  const [a, setA] = useState(null);
  useEffect(() => { api('admin/analytics').then((d) => setA(d.analytics)).catch(() => {}); }, []);
  if (!a) return null;
  const lines = [...(a.vehicles_by_status || []).map((r) => `Vehicles · ${r.status}: ${r.n}`), ...(a.deals_by_status || []).map((r) => `Deals · ${r.status}: ${r.n}`)];
  return (<div className="card" style={{ marginBottom: '1rem' }}><h3>📊 Analytics</h3>
    <div className="mx3-stat-grid">
      <div><strong>{a.published_cars}</strong><span>Cars live</span></div>
      <div><strong>{a.completed_deals}/{a.total_deals}</strong><span>Deals completed</span></div>
      <div><strong>{naira(a.revenue_kobo || 0)}</strong><span>Revenue recorded</span></div>
      <div><strong>{a.leads}</strong><span>Website leads</span></div>
      <div><strong>{a.pending_reviews}</strong><span>Reviews pending</span></div>
      <div><strong>{a.new_finance_applications}</strong><span>Finance apps new</span></div>
    </div>
    <p className="muted small">{lines.join(' · ')}{(a.active_plans || []).length ? ` · Plans: ${(a.active_plans || []).map((r) => `${r.plan} ×${r.n}`).join(', ')}` : ''}</p>
  </div>);
}

function AdminFinanceApps({ notify }) {
  const [rows, setRows] = useState([]);
  const load = () => api('admin/finance-applications').then((d) => setRows(d.applications || [])).catch(() => {});
  useEffect(load, []);
  if (!rows.length) return null;
  const setStatus = async (id, status) => { try { await post(`admin/finance-applications/${id}/status`, { status }); notify('Application marked ' + status); load(); } catch (e) { notify(e.message, 'err'); } };
  return (<div className="card"><h3>📋 Finance Applications ({rows.length})</h3>
    {rows.map((r) => (<div className="row between wrap" key={r.id} style={{ borderBottom: '1px solid var(--line)', padding: '.45rem 0' }}>
      <span><strong>{r.name}</strong> · {r.phone}<br /><span className="muted small">Wants {naira(r.amount_kobo || 0)} · deposit {naira(r.deposit_kobo || 0)} · {r.months || '—'} mo · ~{naira(r.monthly_kobo || 0)}/mo · <Badge>{r.status}</Badge></span></span>
      <span className="row"><button className="btn tiny secondary" onClick={() => setStatus(r.id, 'contacted')}>Mark Contacted</button><button className="btn tiny accent" onClick={() => setStatus(r.id, 'approved')}>Approve</button><button className="btn tiny danger" onClick={() => setStatus(r.id, 'declined')}>Decline</button></span>
    </div>))}
  </div>);
}

function VendorDelivery({ notify }) {
  const [deals, setDeals] = useState([]); const [sel, setSel] = useState({});
  const load = () => api('vendor/deals').then((d) => setDeals(d.deals || [])).catch(() => {});
  useEffect(load, []);
  if (!deals.length) return null;
  const upd = async (id) => { const s = sel[id]; if (!s) return; try { await post(`deals/${id}/delivery`, { status: s }); notify('Delivery updated ✓'); load(); } catch (e) { notify(e.message, 'err'); } };
  return (<div className="card"><h3>🚚 My Deals &amp; Delivery</h3>
    {deals.map((d) => (<div className="row between wrap" key={d.id} style={{ borderBottom: '1px solid var(--line)', padding: '.45rem 0' }}>
      <span><strong>{d.code}</strong> · {d.year} {d.make} {d.model} · <Badge>{d.status.replaceAll('_', ' ')}</Badge> · delivery: <strong>{(d.delivery_status || 'not started').replaceAll('_', ' ')}</strong></span>
      <span className="row"><select aria-label="Delivery status" value={sel[d.id] || ''} onChange={(e) => setSel({ ...sel, [d.id]: e.target.value })}><option value="">Update delivery…</option><option value="dispatched">Dispatched</option><option value="in_transit">In transit</option><option value="delivered">Delivered</option></select>
      <button className="btn tiny accent" onClick={() => upd(d.id)}>Update</button></span>
    </div>))}
  </div>);
}

function DataRightsBox({ notify }) {
  const exp = async () => { try { const d = await api('buyer/data-export'); const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'delgra-my-data.json'; a.click(); URL.revokeObjectURL(a.href); notify('Your data export downloaded ✓'); } catch (e) { notify(e.message, 'err'); } };
  const close = async () => { if (!confirm('Close your account? Your profile data will be scrubbed immediately. This cannot be undone.')) return; try { const d = await post('buyer/account/close', { confirm: true }); notify(d.message); setTimeout(() => { location.hash = '#/'; location.reload(); }, 1200); } catch (e) { notify(e.message, 'err'); } };
  return (<div className="card"><h3>🔐 Your Data Rights</h3>
    <p className="muted small">Under the Nigeria Data Protection Act you can export or delete your personal data at any time.</p>
    <div className="row wrap"><button className="btn small secondary" onClick={exp}>⬇ Export My Data (JSON)</button><button className="btn small danger" onClick={close}>Close &amp; Delete My Account</button></div>
  </div>);
}

function PushBox({ notify }) {
  const [on, setOn] = useState(false);
  const enable = async () => {
    try {
      if (!('Notification' in window) || !('serviceWorker' in navigator)) { notify('Push notifications are not supported on this browser.', 'err'); return; }
      const { public_key } = await api('public/push-key');
      if (!public_key) { notify('Push notifications are not configured on the server yet.', 'err'); return; }
      const perm = await Notification.requestPermission(); if (perm !== 'granted') { notify('Notification permission denied.', 'err'); return; }
      const reg = await navigator.serviceWorker.ready;
      const key = Uint8Array.from(atob(public_key.replace(/-/g, '+').replace(/_/g, '/')).split('').map((c) => c.charCodeAt(0)));
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      await post('buyer/push/subscriptions', { subscription: sub.toJSON() });
      setOn(true); notify('✓ Push notifications enabled');
    } catch (e) { notify(e.message, 'err'); }
  };
  return (<div className="card"><h3>🔔 Push Notifications</h3>
    {on ? <p>✓ Enabled — deal and delivery updates will arrive as push notifications.</p> : <><p className="muted small">Get instant alerts for deal progress, delivery and plan expiry.</p><button className="btn small accent" onClick={enable}>Enable Push Notifications</button></>}
  </div>);
}

function PlanBox({ notify }) {
  const [data, setData] = useState(null); const [autoRenew, setAutoRenew] = useState(false);
  const load = () => api('vendor/plan').then(setData).catch(() => {});
  useEffect(load, []);
  if (!data) return null;
  const buy = async (plan) => { try { const d = await post('vendor/plan/purchase', { plan, provider: 'paystack', auto_renew: autoRenew }); if (d.authorization_url) { notify('Opening secure checkout…'); open(d.authorization_url, '_blank'); } else notify(d.activated ? `✓ ${plan} plan active` : 'Plan reserved — complete payment or wait for finance confirmation.'); load(); } catch (e) { notify(e.message, 'err'); } };
  const names = { launch: 'Launch (Free)', standard: 'Standard — ₦25,000/15 days', featured: 'Featured — ₦45,000/30 days', premium: 'Premium Dealer — ₦120,000/60 days' };
  return (<div className="card"><h3>💎 Dealer Plan</h3>
    <p>Current: <strong>{names[data.plan.plan] || data.plan.plan}</strong> · up to {data.plan.limit} published cars{data.plan.expires_at ? ` · renews/expires ${fmtDate(data.plan.expires_at)}` : ''}{data.plan.auto_renew ? ' · 🔁 auto-renew ON' : ''}</p>
    <label className="row" style={{ alignItems: 'center', gap: '.4rem', margin: '.7rem 0' }}><input type="checkbox" checked={autoRenew} onChange={(e) => setAutoRenew(e.target.checked)} /> Auto-renew monthly via gateway subscription</label>
    <div className="row wrap">{['standard', 'featured', 'premium'].map((pl) => <button key={pl} className={'btn small ' + (data.plan.plan === pl ? 'secondary' : 'accent')} onClick={() => buy(pl)}>{data.plan.plan === pl ? '✓ Current' : 'Upgrade: ' + names[pl]}</button>)}</div>
    {(data.purchases || []).filter((x) => x.status === 'created').length > 0 && <p className="muted small">⏳ {data.purchases.filter((x) => x.status === 'created').length} purchase(s) awaiting payment confirmation.</p>}
  </div>);
}

function AdminPlanPurchases({ notify }) {
  const [rows, setRows] = useState([]);
  const load = () => api('admin/plan-purchases').then((d) => setRows(d.purchases || [])).catch(() => {});
  useEffect(load, []);
  if (!rows.length) return null;
  return (<div className="card"><h3>Dealer Plan Purchases</h3>{rows.map((x) => (
    <div className="row between wrap" key={x.id}><span><strong>{x.legal_name}</strong> · {x.plan} · {naira(x.amount_kobo)} · <Badge>{x.status}</Badge> <span className="muted">{x.provider_ref || ''}</span></span>
    {x.status === 'created' && <RefAction label="Confirm Payment" cls="btn tiny accent" ph="Bank/gateway confirmation reference" notify={notify} done="Plan activated ✓" run={async (ref) => { await post(`admin/plan-purchases/${x.id}/confirm`, { provider_ref: ref }); load(); }} />}</div>))}
  </div>);
}

function AdminReviews({ notify }) {
  const [rows, setRows] = useState([]);
  const load = () => api('admin/reviews').then((d) => setRows(d.reviews || [])).catch(() => {});
  useEffect(load, []);
  const pending = rows.filter((r) => r.status === 'pending');
  if (!pending.length) return null;
  const act = async (id, decision) => { try { await post(`admin/reviews/${id}`, { decision }); notify('Review ' + decision + 'd ✓'); load(); } catch (e) { notify(e.message, 'err'); } };
  return (<div className="card"><h3>⭐ Pending Reviews ({pending.length})</h3>{pending.map((r) => (
    <div className="row between wrap" key={r.id}><span>{'★'.repeat(r.rating)} <strong>{r.display_name}</strong> — {r.comment}</span>
    <span className="row"><button className="btn tiny accent" onClick={() => act(r.id, 'approve')}>Approve</button><button className="btn tiny danger" onClick={() => act(r.id, 'reject')}>Reject</button></span></div>))}
  </div>);
}

export { Buyer, Vendor, Inspector, Admin };
