import { Buffer } from 'node:buffer';
import { sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readCounter, validateReading } from '../netlify/shared/fuel.js';

const reading = validateReading(await readCounter());
if (reading.three == null) throw Error('Missing or inconsistent tank counts');
const body = JSON.stringify(reading);
const key = readFileSync(join(process.env.LOCALAPPDATA, 'InfoTarkov', 'Fuel', 'key.pem'));
const response = await fetch('https://infotarkov.com/api/untar-fuel', {
  method: 'POST', redirect: 'error', body, signal: AbortSignal.timeout(20000),
  headers: {
    'Content-Type': 'application/json',
    'X-Fuel-Signature': sign(null, Buffer.from(body), key).toString('base64')
  }
});
if (!response.ok) throw Error('Upload failed: ' + response.status);
const saved = await response.json();
if (saved.checkedAt !== reading.checkedAt || saved.liters !== reading.liters) {
  throw Error('Unexpected response');
}
console.log(saved);
