const TRADER_NAMES = {
  prapor: 'Prapor',
  therapist: 'Therapist',
  fence: 'Fence',
  skier: 'Skier',
  peacemaker: 'Peacekeeper',
  mechanic: 'Mechanic',
  ragman: 'Ragman',
  jaeger: 'Jaeger',
  lightkeeper: 'Lightkeeper',
  ref: 'Ref',
  btr_driver: 'BTR Driver',
  storyteller: 'Storyteller'
};

const normalizeSlug = (value) => String(value || '').trim().toLowerCase();
const normalizeTitle = (value) => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/&/g, ' and ')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim()
  .replace(/\s+/g, ' ');

export const normalizeTarkovHelpTasks = (quests = [], legacyTasks = [], locale = 'en') => {
  const legacyBySlugAndTrader = new Map();
  const legacyByTitleAndTrader = new Map();
  legacyTasks.forEach((task) => {
    if (!task?.trader?.name) return;
    const trader = normalizeSlug(task.trader.name);
    if (task.normalizedName) {
      legacyBySlugAndTrader.set(`${trader}:${normalizeSlug(task.normalizedName)}`, task);
    }
    if (task.name) {
      legacyByTitleAndTrader.set(`${trader}:${normalizeTitle(task.name)}`, task);
    }
  });

  const normalizedQuests = quests.filter((quest) => quest?.id != null);
  const taskIdByHelpId = new Map();
  const findLegacyTask = (quest, traderName) =>
    legacyBySlugAndTrader.get(`${normalizeSlug(traderName)}:${normalizeSlug(quest.seo_link)}`)
    || legacyByTitleAndTrader.get(`${normalizeSlug(traderName)}:${normalizeTitle(quest.name)}`);

  normalizedQuests.forEach((quest) => {
    const traderName = TRADER_NAMES[normalizeSlug(quest.trader_slug)] || quest.trader_slug || 'Unknown';
    const legacy = findLegacyTask(quest, traderName);
    taskIdByHelpId.set(String(quest.id), legacy?.id || `tarkovhelp-${quest.id}`);
  });

  return normalizedQuests.map((quest) => {
    const traderName = TRADER_NAMES[normalizeSlug(quest.trader_slug)] || quest.trader_slug || 'Unknown';
    const legacy = findLegacyTask(quest, traderName);
    const taskRequirements = (Array.isArray(quest.parent_quests) ? quest.parent_quests : [])
      .map((parent) => {
        const id = taskIdByHelpId.get(String(parent?.id));
        return id ? { task: { id, name: parent.name || '' }, status: [] } : null;
      })
      .filter(Boolean);

    return {
      id: taskIdByHelpId.get(String(quest.id)),
      name: legacy?.name || quest.name || quest.seo_link || `Quest ${quest.id}`,
      normalizedName: quest.seo_link || '',
      text: quest.short_description || legacy?.objectives?.[0]?.description || '',
      wikiLink: quest.seo_link ? `https://tarkov.help/${locale}/quest/${quest.seo_link}` : '',
      kappaRequired: Boolean(quest.kappa_req),
      trader: { name: traderName },
      map: legacy?.map || null,
      objectives: legacy?.objectives || [],
      taskRequirements
    };
  });
};

export const flattenTarkovHelpQuests = (roots = []) => {
  const questsById = new Map();
  const visit = (quest) => {
    if (!quest || quest.id == null) return;
    const id = String(quest.id);
    if (questsById.has(id)) return;
    questsById.set(id, quest);
    (Array.isArray(quest.mapping_quests) ? quest.mapping_quests : []).forEach(visit);
  };
  roots.forEach(visit);
  return [...questsById.values()];
};
