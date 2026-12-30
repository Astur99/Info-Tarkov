import { loadJsonDataset } from '../../services/tarkovDataApi';
import { BATTLE_PASS_DOCUMENTS } from './seasonalData';

const translate = (translations, key, fallback = '') =>
  translations?.[key] || fallback || key || '';

export const loadSeasonalIntel = async (locale = 'en') => {
  const itemsDataset = await loadJsonDataset({ path: 'pvp-season/items', locale });
  const rawItems = itemsDataset.data?.items || {};
  const documents = BATTLE_PASS_DOCUMENTS.map((document) => {
    const item = rawItems[document.id];
    if (!item) return { ...document, available: false };

    return {
      ...document,
      available: true,
      name: translate(itemsDataset.translations, item.name, document.name),
      shortName: translate(itemsDataset.translations, item.shortName, document.name),
      description: translate(itemsDataset.translations, item.description, ''),
      updated: item.updated || null
    };
  });

  return {
    documents,
    source: itemsDataset.stale ? 'stale-cache' : 'json',
    fetchedAt: itemsDataset.fetchedAt
  };
};
