import { Buffer } from 'node:buffer';
import { verify } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import snapshot from '../../src/modules/seasonal/fuelSnapshot.js';
import { readCounter, validateReading } from '../shared/fuel.js';

const publicKey = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAY0PJ9HzWyLb5Vw3E3OvPx9ogD1hqpKhgvJUyQCZXKIo=
-----END PUBLIC KEY-----`;

export async function publish(request, store, key = publicKey) {
  const signature = request.headers.get('x-fuel-signature');
  if (!signature || signature.length !== 88) return new Response(null, { status: 401 });
  const body = await request.text();
  if (body.length > 512 || !verify(null, Buffer.from(body), key, Buffer.from(signature, 'base64'))) {
    return new Response(null, { status: 403 });
  }
  let reading;
  try {
    reading = validateReading(JSON.parse(body));
    if (reading.three == null || Date.now() - reading.checkedAt > 300000) throw Error();
  } catch {
    return new Response(null, { status: 400 });
  }
  const last = await store.get('latest', { type: 'json' });
  if (last && last.checkedAt >= reading.checkedAt) return new Response(null, { status: 409 });
  await store.setJSON('latest', reading);
  return Response.json(reading, { headers: { 'Cache-Control': 'no-store' } });
}

export default async function fuel(request, context) {
  try {
    const store = context && getStore({ name: 'untar-control', consistency: 'strong' });
    if (store && request.method === 'POST') return await publish(request, store);
    if (request.method !== 'GET') return new Response(null, { status: 405 });
    const data = store ? await store.get('latest', { type: 'json' }) : await readCounter();
    const reading = data ? validateReading(data) : { ...snapshot, archived: true };
    return Response.json(reading, { headers: {
      'Cache-Control': 'no-store',
      'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=60'
    } });
  } catch {
    return Response.json({ error: 'Reading unavailable' }, { status: 503 });
  }
}

export const config = { path: '/api/untar-fuel' };
