import { getStore } from '@netlify/blobs';
import { readCounter, refresh, validateReading } from '../shared/fuel.js';

let pending;

async function latestReading() {
  const store = getStore('untar-control');
  const data = await store.get('latest', { type: 'json' });
  if (data) return validateReading(data);
  const initial = await store.get('initial', { type: 'json' });
  if (initial) return { ...validateReading(initial), archived: true };
  try {
    return await refresh(store);
  } catch {
    const snapshot = { liters: 1643676, checkedAt: 1798635847318 };
    await store.setJSON('initial', snapshot);
    return { ...snapshot, archived: true };
  }
}

export default async function fuel(request, context) {
  if (request.method !== 'GET') return new Response(null, { status: 405 });
  try {
    pending ??= (context ? latestReading() : readCounter()).finally(() => { pending = undefined; });
    return Response.json(await pending, { headers: {
      'Cache-Control': 'no-store',
      'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=30'
    } });
  } catch {
    return Response.json({ error: 'Reading unavailable' }, { status: 503 });
  }
}

export const config = { path: '/api/untar-fuel' };
