import { Buffer } from 'node:buffer';
import { generateKeyPairSync, sign } from 'node:crypto';
import { publish } from '../netlify/functions/untar-fuel.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { canisters, parseLiters, validateReading } from '../netlify/shared/fuel.js';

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


test('canister counts must add up to the displayed litres', () => {
  const text = '5L. – 174 016 pcs. 3L. – 258 137 pcs.';
  assert.deepEqual(canisters(text, 1644491), { three: 258137, five: 174016 });
  assert.deepEqual(canisters(text, 1644492), {});
});

test('only signed, fresh and consistent readings can replace the stored total', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const store = { async get() { return this.value; }, async setJSON(_, v) { this.value = v; } };
  const data = { three: 258200, five: 174056, liters: 1644880, checkedAt: Date.now() };
  const send = async (value, signed = value) => {
    const signature = sign(null, Buffer.from(JSON.stringify(signed)), privateKey);
    const req = new Request('https://example.org/', { method: 'POST', body: JSON.stringify(value),
      headers: { 'x-fuel-signature': signature.toString('base64') } });
    return (await publish(req, store, publicKey)).status;
  };
  assert.equal(await send(data), 200);
  assert.equal(await send(data), 409);
  assert.equal(await send({ ...data, liters: 0 }, data), 403);
  assert.equal(await send({ ...data, three: 0 }), 400);
  assert.equal(await send({ ...data, checkedAt: 1 }), 400);
  assert.deepEqual(store.value, data);
});
