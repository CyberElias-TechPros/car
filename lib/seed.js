// Demo seed — runs when SEED_DEMO=1, or on serverless cold-start (VERCEL=1) when the DB is empty. Clearly flagged is_seed=1 in data (never presented as real stock).
// Password for all demo accounts: Demo1234!  Change/disable before any real deployment.
import { q, qa, run, nowISO, audit } from './db.js';
import { hashPassword } from './security.js';

const PW = process.env.SEED_PASSWORD || 'Demo1234!';
// Deterministic IDs: counter-based instead of random sid(), so EVERY ephemeral
// serverless instance (own /tmp DB) seeds byte-identical IDs — SSR links from one
// container resolve in any other. Creation order above is fixed, so IDs are stable.
let __sidN = 0; const sid = (pp = '') => pp + 'seed' + (++__sidN);
function mkUser(email, role, name) {
  const ex = q(`SELECT * FROM users WHERE email=?`, email); if (ex) return ex;
  const { salt, hash } = hashPassword(PW); const id = sid('u_');
  run(`INSERT INTO users(id,email,phone,password_hash,salt,role,display_name,email_verified,verification_level,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)`,
    id, email, '0800DEMO000', hash, salt, role, name, 1, role === 'buyer' ? 1 : 2, nowISO(), nowISO());
  return q(`SELECT * FROM users WHERE id=?`, id);
}
export function seedIfEmpty() {
  if (q(`SELECT COUNT(*) n FROM users`).n > 0) { console.log('[seed] users exist — skipping'); return; }
  const admin = mkUser('admin@demo.local', 'super_admin', 'Demo Super Admin');
  const ops = mkUser('ops@demo.local', 'operations', 'Demo Operations');
  const listing = mkUser('listing@demo.local', 'listing_manager', 'Demo Listing Manager');
  const finance = mkUser('finance@demo.local', 'finance', 'Demo Finance');
  const inspector = mkUser('inspector@demo.local', 'inspector', 'Demo Inspector (PH)');
  const buyer = mkUser('buyer@demo.local', 'buyer', 'Demo Buyer');
  console.log('[seed] demo accounts created (password from SEED_PASSWORD, default Demo1234!)');

  // Zones: Port Harcourt pilot (Active) + expansion listing-only
  const zoneRows = [
    ['Rivers','Port Harcourt','Obio/Akpor','active','Pilot hub — in-house inspection'],
    ['Rivers','Port Harcourt','Port Harcourt City','active','Pilot hub — in-house inspection'],
    ['Bayelsa','Yenagoa','','listing_only','Expansion phase 2 — no inspection promise yet'],
    ['Akwa Ibom','Uyo','','listing_only','Expansion phase 2'],
    ['Lagos','Lagos','','listing_only','Expansion phase 3'],
    ['FCT','Abuja','','listing_only','Expansion phase 3'],
  ];
  for (const [s,c,l,tier,note] of zoneRows)
    run(`INSERT OR IGNORE INTO zones(id,state,city,lga,tier,capacity_note,created_at) VALUES(?,?,?,?,?,?,?)`, sid('zone_'), s,c,l,tier,note, nowISO());

  // Demo vendor (approved) + dealer
  const mkVendor = (userEmail, name, kind, approved) => {
    const u = q(`SELECT * FROM users WHERE email=?`, userEmail);
    const orgId = sid('org_');
    run(`INSERT INTO organisations(id,type,name,status,created_at,updated_at) VALUES(?,?,?,?,?,?)`, orgId, kind === 'dealer' ? 'dealer' : 'individual', name, approved ? 'approved' : 'draft', nowISO(), nowISO());
    run(`INSERT INTO vendor_profiles(id,org_id,user_id,kind,legal_name,phone,state,city,lga,bank_name,account_last4,bank_verified,agreement_accepted_at,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      sid('vp_'), orgId, u.id, kind, name, '0800DEMO000', 'Rivers','Port Harcourt','Obio/Akpor','Demo Bank','0001', approved?1:0, approved?nowISO():null, approved?'approved':'draft', nowISO(), nowISO());
    return orgId;
  };
  mkUser('vendor@demo.local','dealer_owner','Delgra Partner Dealer');
  const vendorOrg = mkVendor('vendor@demo.local', 'Delgra Autos Partner Centre', 'dealer', true);
  run(`UPDATE vendor_profiles SET plan='premium', plan_expires_at=NULL WHERE org_id=?`, vendorOrg);

  const vehicles = [
    ['Toyota','Camry',2019,'SE','Nigeria-used','Petrol','Automatic','Sedan',1850000000,'2.5L','FWD',5],
    ['Honda','Accord',2018,'EX-L','Nigeria-used','Petrol','CVT','Sedan',1425000000,'1.5T','FWD',5],
    ['Lexus','RX 350',2020,'F Sport','Foreign-used','Petrol','Automatic','SUV',3850000000,'3.5 V6','AWD',5],
    ['Mercedes-Benz','C300',2019,'4MATIC','Foreign-used','Petrol','Automatic','Sedan',3290000000,'2.0T','AWD',5],
    ['Toyota','Highlander',2018,'Limited','Nigeria-used','Petrol','Automatic','SUV',2980000000,'3.5 V6','AWD',7],
    ['Toyota','Corolla',2021,'LE','Nigeria-used','Petrol','CVT','Sedan',1780000000,'1.8L','FWD',5],
    ['Honda','CR-V',2019,'EX','Foreign-used','Petrol','CVT','SUV',2410000000,'1.5T','AWD',5],
    ['Lexus','ES 350',2018,'','Nigeria-used','Petrol','Automatic','Sedan',2260000000,'3.5 V6','FWD',5],
    ['Ford','Edge',2017,'Titanium','Nigeria-used','Petrol','Automatic','SUV',1690000000,'2.0T','AWD',5],
    ['Toyota','RAV4',2020,'XLE','Foreign-used','Hybrid','CVT','SUV',2740000000,'2.5H','AWD',5],
  ];
  const checklist = { vehicle_identity_documents:'ok', engine:'ok', transmission:'ok', electrical:'ok', body:'ok_with_notes', interior:'ok', tyres:'ok', brakes:'ok', steering_suspension:'ok', road_test:'ok' };
  vehicles.forEach(([make, model, year, trim, usage, fuel, trans, bodyT, priceKobo, eng, drive, seats], idx) => {
    const id = sid('veh_');
    const lgas = ['Obio/Akpor','Port Harcourt City','Eleme','Ikot Ekpene'];
    run(`INSERT INTO vehicles(id,ownership_type,vendor_org_id,seller_of_record,make,model,year,trim,vin,engine_no,engine_size,body_type,seating,drivetrain,fuel,transmission,mileage,mileage_source,usage_category,origin,known_owners,service_history,accident_history,repainting,repairs,known_faults,spare_key,state,city,lga,inspection_location,asking_price_kobo,negotiable,description_public,features_json,status,last_confirmed_at,created_by,is_seed,created_at,updated_at)
         VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      id, idx === 9 ? 'company_owned' : 'third_party', idx === 9 ? null : vendorOrg, idx === 9 ? 'Marketplace company (seed-owned)' : 'Delgra Autos Partner Centre',
      make, model, year, trim, `1HGCM82633A${String(100000+idx)}`, `ENG${idx}0001`, eng, bodyT, seats, drive, fuel, trans,
      42000 + idx * 7300, 'Dashboard at inspection (seed)', usage, idx%2?'Japan':'Nigeria', idx%2?'2':'1',
      'Partial (seed)', 'No accident disclosed (seed)', '', 'Minor stone chips noted', 'None known (seed)', 1,
      'Rivers','Port Harcourt', lgas[idx%lgas.length], 'Port Harcourt inspection centre (seed)', priceKobo, 1,
      `Demo seed listing — ${year} ${make} ${model} in Port Harcourt. Inspection-gated pilot example; not real stock.`, JSON.stringify(['Alloy wheels','Reverse camera','Cruise control']),
      'published', nowISO(), admin.id, 1, nowISO(), nowISO());
    run(`INSERT INTO vehicle_media(id,vehicle_id,kind,visibility,label,created_at) VALUES(?,?,?,?,?,?)`, sid('med_'), id, 'document', 'private', 'authority-to-sell (seed)', nowISO());
    const inspId = sid('insp_');
    run(`INSERT INTO inspections(id,vehicle_id,inspector_id,status,outcome,odometer,checklist_json,limitations,diagnostic_notes,location_text,inspected_at,reviewed_by,review_status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      inspId, id, inspector.id, 'submitted','pass_with_observations', 42000+idx*7300, JSON.stringify(checklist), 'Point-in-time record; road test limited to safe public roads (seed).', 'OBD scan: no stored codes (seed).', 'Port Harcourt (seed)', nowISO(), listing.id, 'reviewed', nowISO(), nowISO());
    run(`INSERT INTO availability_confirmations(id,vehicle_id,confirmed_by,result,source,created_at) VALUES(?,?,?,?,?,?)`, sid('av_'), id, admin.id, 'available','admin_publish', nowISO());
    run(`INSERT INTO vehicle_status_events(id,vehicle_id,from_status,to_status,actor_id,created_at) VALUES(?,?,?,?,?,?)`, sid('vs_'), id, 'approved','published', listing.id, nowISO());
  });
  // Completed example deals (so storefront stats / finance show real pipeline history)
  const allVeh = qa(`SELECT * FROM vehicles ORDER BY created_at LIMIT 3`);
  allVeh.forEach((v, i) => {
    const did = sid('deal_'); const code = 'DL-SEED' + (i + 1);
    run(`INSERT INTO deals(id,code,buyer_id,vehicle_id,vendor_org_id,assigned_staff_id,channel,type,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)`,
      did, code, buyer.id, v.id, v.vendor_org_id, ops.id, 'showroom', 'enquiry', 'completed', nowISO(), nowISO());
    const payout = Math.round(v.asking_price_kobo * 0.92); const fee = v.asking_price_kobo - payout;
    run(`INSERT INTO commercial_agreements(id,deal_id,vehicle_id,ownership_type,buyer_price_kobo,vendor_payout_kobo,company_fee_kobo,direct_kobo,status,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)`,
      sid('lock_'), did, v.id, v.ownership_type, v.asking_price_kobo, v.ownership_type === 'company_owned' ? null : payout, v.ownership_type === 'company_owned' ? 0 : fee, 0, 'locked', ops.id, nowISO());
    run(`INSERT INTO ledger_entries(id,deal_id,account,amount_kobo,memo,created_by,created_at) VALUES(?,?,?,?,?,?,?)`,
      sid('led_'), did, v.ownership_type === 'company_owned' ? 'revenue_owned_sale' : 'revenue_commission_spread', v.ownership_type === 'company_owned' ? v.asking_price_kobo : fee, 'seed completed sale', finance.id, nowISO());
  });
  // Example website leads in the ops inbox
  const firstVeh = allVeh[0];
  [['Seed Buyer A','08030000001','viewing','Interested in a test drive this Saturday.', firstVeh?.id],
   ['Seed Buyer B','08030000002','sell','Want to sell a 2018 Honda Accord in PH.', null]].forEach(([n,ph,ty,msg,vid], i) => {
    run(`INSERT INTO leads(id,ref,name,phone,email,vehicle_id,type,message,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)`,
      sid('lead_'), 'LD-SEED' + (i+1), n, ph, '', vid, ty, msg, 'new', nowISO());
  });
  audit(admin.id, 'seed.demo_created', 'system', '', { note: 'SEED_DEMO only; is_seed=1 rows' }, '');
  console.log('[seed] done: 10 seed vehicles (published, inspection-reviewed), zones, demo vendor.');
}
if (import.meta.url === `file://${process.argv[1]}`) seedIfEmpty();
