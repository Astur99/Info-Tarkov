import snapshot from '../../src/modules/seasonal/fuelSnapshot.js';
import { getStore } from '@netlify/blobs';
import { readCounter, validateReading } from '../shared/fuel.js';

let pending;

export async function latestReading(store, read = readCounter) {
  try {
    const current = validateReading(await read());
    await store.setJSON('latest', current).catch(() => {});
    return current;
  } catch {
    const data = await store.get('latest', { type: 'json' }).catch(() => null);
    const previous = data?.checkedAt >= snapshot.checkedAt ? validateReading(data) : snapshot;
    return { ...previous, archived: true };
  }
}

export default async function fuel(request, context) {
  if (request.method !== 'GET') return new Response(null, { status: 405 });
  try {
    pending ??= (context ? latestReading(getStore('untar-control')) : readCounter()).finally(() => { pending = undefined; });
    return Response.json(await pending, { headers: {
      'Cache-Control': 'no-store',
      'Netlify-CDN-Cache-Control': 'no-store'
    } });
  } catch {
    return Response.json({ error: 'Reading unavailable' }, { status: 503 });
  }
}

export const config = { path: '/api/untar-fuel' };
