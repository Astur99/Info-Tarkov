const API_BASE_URL = 'https://tarkov.help/api';
const SITE_LOCALE_BY_LOCALE = {
  en: 'en', es: 'es', ru: 'ru', fr: 'fr', it: 'it', pl: 'pl', hu: 'hu',
  ro: 'ro', sk: 'sk', th: 'th', cs: 'cz', id: 'in', ja: 'jp', ko: 'kr',
  pt: 'po', tr: 'tu', zh: 'ch', vn: 'vi'
};
const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = new Map();

const jsonResponse = (statusCode, body, cacheControl = 'no-store') => ({
  statusCode,
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': cacheControl,
    'Netlify-CDN-Cache-Control': cacheControl
  },
  body: JSON.stringify(body)
});

const flattenQuestMap = (roots) => {
  const quests = new Map();
  const visit = (quest) => {
    if (!quest || quest.id == null) return;
    const id = String(quest.id);
    if (quests.has(id)) return;
    quests.set(id, quest);
    (Array.isArray(quest.mapping_quests) ? quest.mapping_quests : []).forEach(visit);
  };

  (Array.isArray(roots) ? roots : []).forEach(visit);
  return [...quests.values()];
};

export const handler = async (event) => {
  const query = event.queryStringParameters || {};
  const requestedLocale = String(query.locale || 'en').toLowerCase().split('-')[0];
  const locale = SITE_LOCALE_BY_LOCALE[requestedLocale] || 'en';
  const cached = cache.get(locale);
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return jsonResponse(200, cached.payload, 'public, max-age=60, s-maxage=300');
  }

  try {
    const response = await fetch(`${API_BASE_URL}/${locale}/quest-map?game_mode=regular`, {
      headers: { Accept: 'application/json' }
    });
    if (!response.ok) throw new Error(`tarkov.help API responded with ${response.status}`);

    const payload = await response.json();
    const quests = flattenQuestMap(payload?.data);
    if (!quests.length) throw new Error('tarkov.help returned an empty quest map');

    const result = {
      quests,
      source: 'tarkov.help',
      locale,
      mode: 'regular',
      fetchedAt: new Date().toISOString()
    };
    cache.set(locale, { cachedAt: Date.now(), payload: result });
    return jsonResponse(200, result, 'public, max-age=60, s-maxage=300');
  } catch (error) {
    if (cached) {
      return jsonResponse(200, {
        ...cached.payload,
        source: 'tarkov.help-stale',
        warning: error.message
      });
    }
    return jsonResponse(502, { error: error.message, source: 'tarkov.help' });
  }
};
