import test from 'node:test';
import assert from 'node:assert/strict';
import { budget, cleanPlan, conflicts, encodePlan, exclusions, goals, perks, presets, progress, randomPlan } from '../src/modules/seasonal/perkRules.js';

test('all 56 perks block only the 47 documented pairs, in either order', () => {
  assert.equal(perks.size, 56);
  assert.equal(new Set(exclusions.map(pair => [...pair].sort().join(','))).size, 47);
  for (const id of perks.keys()) {
    for (const other of perks.keys()) {
      if (id === other) continue;
      const blocked = exclusions.some(pair => pair.includes(id) && pair.includes(other));
      assert.equal(conflicts(id, new Set([other])).length, Number(blocked));
      assert.deepEqual(cleanPlan([other, id]).ids, blocked ? [other] : [other, id]);
    }
  }
  assert.deepEqual(cleanPlan(['introvert','extrovert','introvert','bogus']).ids, ['introvert']);
  assert.deepEqual(conflicts('extrovert', new Set()), []);
});

test('all play styles round trip through plan links with the correct budget', () => {
  assert.deepEqual(Object.values(presets).map(plan => budget(plan).spent), [9,10,8,8,11,9]);
  for (const plan of Object.values(presets)) {
    assert.equal(budget(plan).balance, 0);
    assert.deepEqual(cleanPlan(encodePlan(plan).split(',')).ids, plan);
  }
  assert.equal(budget(['lucky','lucky']).balance, -1);
});

test('random plans are compatible and affordable', () => {
  for (let i = 0; i < 500; i++) {
    const plan = randomPlan();
    assert.deepEqual(cleanPlan(plan).ids, plan);
    assert.ok(budget(plan).balance >= 0 && budget(plan).spent > 0);
  }
});

test('achievement eligibility uses exceptions and exclusions, not completion flags', () => {
  assert.equal(goals.length, 18);
  const check = (slug, ids) => progress(goals.find(g => g.slug === slug), new Set(ids));
  assert.equal(check('fit-for-duty', ['hemophilia','schizo','polydipsia','osteoporosis','three-fingered']).matches, true);
  assert.equal(check('fit-for-duty', ['thrombophilia','sturdy-bones']).blocked, true);
  assert.equal(check('true-hardcore', ['lucky']).blocked, true);
  assert.equal(check('a-seasons-journey', presets.close).matches, true);
  assert.equal(check('a-seasons-journey', presets.squad).count, 7);
  assert.equal(check('arena-champion', ['introvert']).blocked, true);
  assert.equal(check('keymaster', ['lockpicker','safecracker']).matches, true);
});
