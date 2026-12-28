// Domain logic — pure, dependency-free, unit-tested (Q_gate: server is source of truth).
// Money is ALWAYS integer kobo (₦1 = 100). Never float for money.

export const VEHICLE_STATUSES = [
  'draft','submitted','inspection_scheduled','inspection_submitted','under_review',
  'approved','published','confirmation_due','reserved','negotiation','sold','withdrawn',
  'suspended','inspection_failed','rejected',
];
export const DEAL_STATUSES = [
  'new_enquiry','stock_confirmation','qualified','viewing_scheduled','viewed',
  'offer_submitted','negotiation','offer_accepted','payment_pending','payment_confirmed',
  'documentation','handover','completed','cancelled','dispute','reconciliation_required',
];
export const PAYMENT_STATUSES = [
  'created','pending','provider_confirmed','reconciled','settlement_eligible',
  'settlement_submitted','settled','failed','expired','reversed',
  'refund_pending','partially_refunded','refunded','disputed',
];
export const INSPECTION_OUTCOMES = ['pass','pass_with_observations','further_inspection','fail'];

// Allowed transitions. Anything else is rejected server-side (PRD §6).
const VT = {
  draft: ['submitted','withdrawn'],
  submitted: ['inspection_scheduled','withdrawn','rejected','suspended'],
  inspection_scheduled: ['inspection_submitted','withdrawn','suspended'],
  inspection_submitted: ['under_review','inspection_failed','withdrawn'],
  inspection_failed: ['inspection_scheduled','withdrawn'],
  under_review: ['approved','rejected','inspection_scheduled','suspended'],
  approved: ['published','withdrawn','suspended'],
  published: ['confirmation_due','reserved','negotiation','sold','withdrawn','suspended'],
  confirmation_due: ['published','withdrawn','suspended'],
  reserved: ['published','negotiation','sold','withdrawn'],
  negotiation: ['reserved','published','sold','withdrawn'],
  sold: [], withdrawn: ['draft'], rejected: ['draft'], suspended: ['under_review','withdrawn'],
};
export const canTransitionVehicle = (from, to) => (VT[from] || []).includes(to);

const DT = {
  new_enquiry: ['stock_confirmation','cancelled'],
  stock_confirmation: ['qualified','cancelled'],
  qualified: ['viewing_scheduled','cancelled','dispute'],
  viewing_scheduled: ['viewed','qualified','cancelled'],
  viewed: ['offer_submitted','qualified','cancelled'],
  offer_submitted: ['negotiation','offer_accepted','cancelled','viewed'],
  negotiation: ['offer_submitted','offer_accepted','cancelled'],
  offer_accepted: ['payment_pending','cancelled'],
  payment_pending: ['payment_confirmed','cancelled','dispute','reconciliation_required'],
  payment_confirmed: ['documentation','reconciliation_required','dispute'],
  documentation: ['handover','dispute','reconciliation_required'],
  handover: ['completed','dispute'],
  completed: [], cancelled: [], dispute: ['stock_confirmation','reconciliation_required','cancelled'],
  reconciliation_required: ['payment_confirmed','documentation','dispute','cancelled'],
};
export const canTransitionDeal = (from, to) => (DT[from] || []).includes(to);

const PT = {
  created: ['pending','provider_confirmed','expired','failed'],
  pending: ['provider_confirmed','failed','expired'],
  provider_confirmed: ['reconciled','disputed','reversed'],
  reconciled: ['settlement_eligible','disputed'],
  settlement_eligible: ['settlement_submitted','disputed'],
  settlement_submitted: ['settled','disputed','refund_pending'],
  settled: ['refund_pending','disputed'],
  refund_pending: ['partially_refunded','refunded','disputed'],
  partially_refunded: ['refunded','disputed'],
  refunded: [], disputed: ['refund_pending','reconciled','reversed'], failed: [], expired: ['created'], reversed: [],
};
export const canTransitionPayment = (from, to) => (PT[from] || []).includes(to);

// Publication gate (PRD §13): vendor approved + authority docs present +
// acceptable inspection + reviewer approval. Returns list of unmet reasons.
export function publicationBlockers({ vendorStatus, hasAuthorityDoc, inspectionOutcome, inspectionReviewed }) {
  const b = [];
  if (vendorStatus !== 'approved') b.push('Vendor is not approved');
  if (!hasAuthorityDoc) b.push('Authority-to-sell / ownership document missing');
  if (!['pass', 'pass_with_observations'].includes(inspectionOutcome)) b.push('No passing inspection report');
  if (!inspectionReviewed) b.push('Inspection not reviewed by listing manager');
  return b;
}

// Deal contribution (Business Plan §9.1). All inputs integer kobo.
export function ownedContribution({ saleKobo, acquisitionKobo, reconditioningKobo, inspectionKobo, directKobo }) {
  return saleKobo - acquisitionKobo - reconditioningKobo - inspectionKobo - directKobo;
}
export function thirdPartyContribution({ buyerPriceKobo, vendorPayoutKobo, directKobo }) {
  // Company revenue on third-party = buyer price − vendor payout (commission/spread), minus direct costs.
  return buyerPriceKobo - vendorPayoutKobo - directKobo;
}
// Commercial lock must reconcile: buyer price = vendor payout + company fee + direct expenses (+tax if any).
export function lockReconciles({ buyerPriceKobo, vendorPayoutKobo, companyFeeKobo, directKobo, taxKobo = 0 }) {
  return buyerPriceKobo === vendorPayoutKobo + companyFeeKobo + directKobo + taxKobo;
}
// Combined 20% partner allocation on a DEFINED distributable profit pool only (never on gross price).
export function partnerAllocation(profitPoolKobo, rateBps = 2000) {
  if (!Number.isInteger(profitPoolKobo)) throw new Error('profit pool must be integer kobo');
  const pool = Math.max(0, profitPoolKobo);
  return Math.floor((pool * rateBps) / 10000);
}
export function splitAllocation(combinedKobo, bpsA) {
  const a = Math.floor((combinedKobo * bpsA) / 10000);
  return { aKobo: a, bKobo: combinedKobo - a };
}

// Freshness: published listing auto-hides after confirmation window + grace (PRD §5.6/§6.1).
export const CONFIRM_WINDOW_DAYS = 7, CONFIRM_GRACE_DAYS = 2;
export function isStale(lastConfirmedAtISO, now = new Date()) {
  if (!lastConfirmedAtISO) return true;
  const ageMs = now - new Date(lastConfirmedAtISO);
  return ageMs > (CONFIRM_WINDOW_DAYS + CONFIRM_GRACE_DAYS) * 86400000;
}
export function confirmationDue(lastConfirmedAtISO, now = new Date()) {
  if (!lastConfirmedAtISO) return true;
  return (now - new Date(lastConfirmedAtISO)) > CONFIRM_WINDOW_DAYS * 86400000;
}

// VIN check-digit (ISO 3779) — advisory only; many non-NA VINs differ. Returns true/false/null(unknown format).
const VIN_VALUES = { A:1,B:2,C:3,D:4,E:5,F:6,G:7,H:8,J:1,K:2,L:3,M:4,N:5,P:7,R:9,S:2,T:3,U:4,V:5,W:6,X:7,Y:8,Z:9 };
export function vinCheckDigitOk(vin) {
  if (!/^[A-HJ-NPR-Z0-9]{17}$/i.test(vin || '')) return null;
  const weights = [8,7,6,5,4,3,2,10,0,9,8,7,6,5,4,3,2];
  let sum = 0;
  const s = vin.toUpperCase();
  for (let i = 0; i < 17; i++) { const ch = s[i]; const v = /\d/.test(ch) ? +ch : VIN_VALUES[ch]; if (v == null) return null; sum += v * weights[i]; }
  const r = sum % 11;
  return s[8] === (r === 10 ? 'X' : String(r));
}
export const maskVin = (vin) => (!vin ? '' : '••••••' + vin.slice(-6));
export const maskAccount = (a) => (!a ? '' : '••••' + String(a).slice(-4));

export function validatePassword(pw) {
  if (!pw || pw.length < 10) return 'Password must be at least 10 characters';
  if (!/[A-Z]/.test(pw) || !/[a-z]/.test(pw) || !/\d/.test(pw)) return 'Password needs upper, lower and a digit';
  return null;
}
export const ROLES = ['public','buyer','vendor_individual','dealer_owner','dealer_staff','inspector','listing_manager','operations','finance','support','auditor','super_admin'];
export const STAFF_ROLES = ['inspector','listing_manager','operations','finance','support','auditor','super_admin'];
export const CHECKLIST_SECTIONS = [
  'vehicle_identity_documents','engine','transmission','electrical','body','interior',
  'tyres','brakes','steering_suspension','road_test',
];
export const parseNairaToKobo = (s) => {
  if (s == null || s === '') return null;
  const n = Number(String(s).replace(/[,₦\s]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
};
export const formatNaira = (kobo) => '₦' + (Math.round((kobo || 0) / 100)).toLocaleString('en-NG');
