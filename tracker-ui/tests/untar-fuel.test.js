import { latestReading } from '../netlify/functions/untar-fuel.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { canisters, parseLiters, validateReading, refresh } from '../netlify/shared/fuel.js';

test('reads only the fuel total, including the official decorative arrows', () => {
  const markup = '<div class="counter"><span>></span>1 596 100<span><</span></div>';
  assert.equal(parseLiters('Season 2' + markup + '<style>font-size:96px</style>'), 1596100);
  assert.equal(parseLiters('<div class="counter">0</div>'), 0);
  assert.throws(() => parseLiters(markup + markup));
  assert.throws(() => parseLiters('<div class="counter">1 200 / 8 000</div>'));
  assert.throws(() => parseLiters('<div class="counter">Unavailable</div>'));
});

test('preserves the source timestamp and rejects invalid stored readings', () => {
  const reading = { liters: 1643676, checkedAt: 1798635847318 };
  assert.deepEqual(validateReading(reading, reading.checkedAt + 900000), reading);
  assert.throws(() => validateReading({ ...reading, liters: -1 }));
  assert.throws(() => validateReading(reading, reading.checkedAt - 90000));
  assert.throws(() => validateReading({ liters: 10 }));
});

test('failed upstream refresh leaves the previous reading intact', async () => {
  const store = { setJSON(key, value) { this[key] = value; } };
  const sample = { liters: 100, checkedAt: Date.now() };
  await refresh(store, async () => sample);
  await assert.rejects(refresh(store, async () => { throw Error('HTTP 403'); }));
  await assert.rejects(refresh(store, async () => ({ liters: -1 })));
  assert.deepEqual(store.latest, sample);
});

test('canister counts must add up to the displayed litres', () => {
  const text = '5L. – 174 016 pcs. 3L. – 258 137 pcs.';
  assert.deepEqual(canisters(text, 1644491), { three: 258137, five: 174016 });
  assert.deepEqual(canisters(text, 1644492), {});
});

test('each request refreshes both canister counts and litres as one reading', async () => {
  const store = { async get() { return this.value; }, async setJSON(_, v) { this.value = v; } };
  const now = Date.now();
  for (const n of [0, 1]) {
    const data = { three: 258200+n, five: 174056+n, liters: 1644880+8*n, checkedAt: now+n };
    assert.deepEqual(await latestReading(store, async () => data), data);
  }
  assert.deepEqual(await latestReading(store, async () => { throw Error('HTTP 403'); }),
    { ...store.value, archived: true });
});
