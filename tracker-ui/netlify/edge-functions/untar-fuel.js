const source = 'https://www.escapefromtarkov.com/site/api/v1/counter/untar-control';
let pending;

export function parseLiters(template) {
  const counters = template.match(/<div\s+class=["']counter["']\s*>[\s\S]*?<\/div>/gi);
  if (counters?.length !== 1) throw new Error('Missing or ambiguous fuel counter');
  const value = counters[0].replace(/<\/?(?:div|span)\b[^>]*>/gi, '')
    .replace(/&nbsp;/gi, ' ').replace(/^[>\s]+|[<\s]+$/g, '');
  if (!/^(?:\d+|\d{1,3}(?:\s+\d{3})+)$/.test(value)) throw new Error('Invalid fuel counter');
  const liters = Number(value.replace(/\s/g, ''));
  if (!Number.isSafeInteger(liters)) throw new Error('Invalid liters');
  return liters;
}

export async function readCounter() {
  const response = await fetch(source, { headers: { Accept: 'application/json', 'User-Agent': 'InfoTarkov/1.7 (+https://infotarkov.com)' }, signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const { template } = await response.json();
  return { liters: parseLiters(template), checkedAt: Date.now() };
}

export function validateReading(data, now = Date.now()) {
  if (!Number.isSafeInteger(data?.liters) || data.liters < 0 ||
      !Number.isSafeInteger(data.checkedAt) || data.checkedAt <= 0 ||
      data.checkedAt > now + 60000) throw new Error('Invalid fuel reading');
  return { liters: data.liters, checkedAt: data.checkedAt };
}

async function latestReading() {
  const url = 'https://raw.githubusercontent.com/Astur99/Info-Tarkov/untar-fuel-data/reading.json';
  const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const reading = validateReading(await response.json());
  if (Date.now() - reading.checkedAt < 15 * 60000) return reading;
  return readCounter().catch(() => reading);
}

export default async function fuel(request) {
  if (request.method !== 'GET') return new Response(null, { status: 405, headers: { Allow: 'GET' } });
  try {
    pending ??= latestReading().finally(() => { pending = undefined; });
    return Response.json(await pending, { headers: {
      'Cache-Control': 'no-store',
      'Netlify-CDN-Cache-Control': 'public, s-maxage=30'
    } });
  } catch (error) {
    const upstream = /^HTTP [0-9]{3}$/.test(error.message) ? error.message : error.name;
    return Response.json({ error: 'Counter unavailable', upstream }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}

export const config = { path: '/api/untar-fuel', cache: 'manual' };
