import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLiters, validateReading } from '../netlify/edge-functions/untar-fuel.js';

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
