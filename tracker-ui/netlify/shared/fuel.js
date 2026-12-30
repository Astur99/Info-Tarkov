const source = 'https://www.escapefromtarkov.com/site/api/v1/counter/untar-control';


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


export async function refresh(store, read = readCounter) {
  const reading = validateReading(await read());
  await store.setJSON('latest', reading);
  return reading;
}
