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

import * as kord from '../src/modules/seasonal/kordData.js';

test('KORD archive keeps the original pages, documents and reward IDs', () => {
  assert.equal(kord.BATTLE_PASS_PAGES.length, 12);
  const rewards = kord.BATTLE_PASS_PAGES.flatMap(page => page.rewards);
  assert.equal(new Set(rewards.map(r => r.id)).size, 53);
  const docs = new Set(kord.BATTLE_PASS_DOCUMENTS.map(d => d.id));
  for (const reward of rewards) {
    for (const req of reward.requirements || []) assert.ok(docs.has(req.documentId));
  }
});

test('KORD claims reduce cumulative costs independently of UNTAR', () => {
  const first = 'overview-bp-001';
  const route = kord.getBattlePassProgressRequirements;
  assert.equal(route([first], new Set(['bp-001'])).knownTotal, 1);
  assert.equal(route([first], new Set([first])).knownTotal, 0);
  assert.equal(route(['overview-bp-002'], new Set([first])).knownTotal,
    route(['overview-bp-002']).knownTotal - 1);
});
