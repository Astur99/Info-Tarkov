import test from 'node:test';
import assert from 'node:assert/strict';
import { getBattlePassProgressRequirements as plan } from '../src/modules/seasonal/seasonalData.js';

test('page two includes four prerequisite claims, sharing repeated targets', () => {
  assert.equal(plan(['bp-006','bp-006']).knownTotal,11);
  assert.equal(plan(['bp-006'],new Set(['bp-001'])).knownTotal,10);
  assert.equal(plan(['bp-006'],new Set(['bp-006'])).knownTotal,0);
});
test('unknown costs stay flagged separately from the known route', () => {
  const route = plan(['bp-009']);
  assert.equal(route.unverifiedRewards.length,1);
  assert.equal(route.knownTotal,4);
});
