import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../server/domain.js';
import { totpCode, verifyTotp } from '../server/security.js';

test('publication gate requires vendor+doc+passing reviewed inspection', () => {
  assert.ok(D.publicationBlockers({ vendorStatus: 'draft', hasAuthorityDoc: false, inspectionOutcome: 'fail', inspectionReviewed: false }).length >= 3);
  assert.equal(D.publicationBlockers({ vendorStatus: 'approved', hasAuthorityDoc: true, inspectionOutcome: 'pass', inspectionReviewed: true }).length, 0);
})
test('state machines reject illegal jumps', () => {
  assert.equal(D.canTransitionVehicle('draft', 'published'), false);
  assert.equal(D.canTransitionVehicle('approved', 'published'), true);
  assert.equal(D.canTransitionDeal('new_enquiry', 'completed'), false);
  assert.equal(D.canTransitionPayment('created', 'settled'), false);
})
test('money: lock reconciles kobo-exact; 20% only on profit pool', () => {
  assert.equal(D.lockReconciles({ buyerPriceKobo: 100000, vendorPayoutKobo: 90000, companyFeeKobo: 8000, directKobo: 2000 }), true);
  assert.equal(D.lockReconciles({ buyerPriceKobo: 100000, vendorPayoutKobo: 90000, companyFeeKobo: 8000, directKobo: 1000 }), false);
  assert.equal(D.partnerAllocation(1_000_000_00), 200_000_00); // 20% of pool
  assert.equal(D.partnerAllocation(-500), 0);
  assert.deepEqual(D.splitAllocation(10001, 5000), { aKobo: 5000, bKobo: 5001 });
  assert.equal(D.thirdPartyContribution({ buyerPriceKobo: 20000000, vendorPayoutKobo: 18500000, directKobo: 500000 }), 1000000);
})
test('staleness: fresh <7d, due at 7d, stale after 9d', () => {
  const now = new Date('2027-01-20T00:00:00Z');
  assert.equal(D.confirmationDue('2027-01-15T00:00:00Z', now), false);
  assert.equal(D.confirmationDue('2027-01-10T00:00:00Z', now), true);
  assert.equal(D.isStale('2027-01-08T00:00:00Z', now), true);
})
test('TOTP matches RFC-ish window verify', () => {
  const secret = 'JBSWY3DPEHPK3PXP';
  assert.equal(verifyTotp(secret, totpCode(secret)), true);
  assert.equal(verifyTotp(secret, '000000'), totpCode(secret) === '000000');
})
test('vin check digit advisory', () => {
  assert.equal(D.vinCheckDigitOk('1HGCM82633A004352'), true); // known-valid example
  assert.equal(D.vinCheckDigitOk('short'), null);
})
