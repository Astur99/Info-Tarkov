import { PERSONAL_MODIFIERS } from './seasonalData.js';
import records from './untarAchievements.json' with { type: 'json' };

// Unordered exclusiveToPerks pairs from json.tarkov.dev/pvp-season/season.
// Each pair is stored once, including exclusions listed in only one direction.
export const exclusions = [
  ['lucky', 'unlucky'],
  ['tap-rack-roll', 'zero-to-hero'],
  ['introvert', 'prodigy'],
  ['hypodipsia', 'polydipsia'],
  ['polyphagia', 'youth'],
  ['heavyweight', 'sprinter'],
  ['heavyweight', 'third-leg'],
  ['kleptomaniac', 'zero-to-hero'],
  ['street-tax', 'zero-to-hero'],
  ['tarkov-shooter', 'zero-to-hero'],
  ['fast-crafting', 'refs-builders'],
  ['fast-crafting', 'zero-to-hero'],
  ['enhanced-secure-container', 'kappa-protocol'],
  ['enhanced-secure-container', 'zero-to-hero'],
  ['advanced-hideout', 'fast-crafting'],
  ['advanced-hideout', 'refs-builders'],
  ['sprinter', 'third-leg'],
  ['marathon-runner', 'sprinter'],
  ['hercules', 'zero-to-hero'],
  ['average', 'tap-rack-roll'],
  ['average', 'introvert'],
  ['average', 'kleptomaniac'],
  ['average', 'tarkov-shooter'],
  ['average', 'fast-crafting'],
  ['average', 'prodigy'],
  ['average', 'hercules'],
  ['average', 'extrovert'],
  ['average', 'zero-to-hero'],
  ['average', 'incompetent'],
  ['kappa-protocol', 'zero-to-hero'],
  ['extrovert', 'introvert'],
  ['extrovert', 'prodigy'],
  ['extrovert', 'incompetent'],
  ['chronic-fatigue', 'polyphagia'],
  ['chronic-fatigue', 'youth'],
  ['hemophilia', 'thrombophilia'],
  ['osteoporosis', 'sturdy-bones'],
  ['dr-jekyll', 'thrombophilia'],
  ['no-love-from-fence', 'street-tax'],
  ['no-love-from-fence', 'no-scav-runs'],
  ['coagulopathy', 'thrombophilia'],
  ['coagulopathy', 'hemophilia'],
  ['exhaustion', 'marathon-runner'],
  ['exhaustion', 'youth'],
  ['personality-vacuum', 'third-leg'],
  ['incompetent', 'introvert'],
  ['incompetent', 'prodigy']
];

// Play-style plans from tarkovkit.com/es/seasons/untar-control/modifiers.
export const presets = {
  solo: ['introvert', 'thrombophilia', 'friends-extract', 'no-scav-runs', 'no-repairs', 'schizo', 'allergic'],
  squad: ['youth', 'heavyweight', 'enhanced-secure-container', 'extrovert', 'no-scav-runs', 'loose-tongue', 'schizo', 'allergic'],
  close: ['sprinter', 'sturdy-bones', 'tap-rack-roll', 'juice-time', 'no-scav-runs', 'no-repairs', 'allergic', 'polydipsia'],
  sniper: ['tarkov-shooter', 'bush-borne', 'cold-blooded', 'no-scav-runs', 'no-repairs', 'schizo', 'third-leg'],
  loot: ['safecracker', 'kleptomaniac', 'enhanced-secure-container', 'heavyweight', 'lockpicker', 'no-scav-runs', 'no-repairs', 'loose-tongue', 'schizo', 'allergic'],
  hideout: ['advanced-hideout', 'prodigy', 'kleptomaniac', 'no-repairs', 'loose-tongue', 'schizo', 'allergic', 'third-leg']
};

export const perks = new Map(PERSONAL_MODIFIERS.map(p => [p.id, p]));
const adjacency = new Map([...perks.keys()].map(id => [id, []]));
for (const [a, b] of exclusions) {
  adjacency.get(a).push(b);
  adjacency.get(b).push(a);
}

export const conflicts = (id, selected) => adjacency.get(id).filter(other => selected.has(other));
export const related = id => adjacency.get(id);
export const goals = records.filter(r => r.mods.length || r.slug === 'a-seasons-journey');
export const encodePlan = ids => ids.map(id => id === 'bush-borne' ? 'bushborne' : id).join(',');

export function cleanPlan(input) {
  const selected = new Set();
  const skipped = [];
  for (const raw of input) {
    const id = raw === 'bushborne' ? 'bush-borne' : raw;
    if (!perks.has(id) || conflicts(id, selected).length) skipped.push(id);
    else selected.add(id);
  }
  return { ids: [...selected], skipped };
}

export function budget(ids) {
  let gained = 0, spent = 0;
  for (const id of new Set(ids)) {
    const { points } = perks.get(id);
    if (points > 0) gained += points;
    else spent -= points;
  }
  return { gained, spent, balance: gained - spent };
}

export function progress({ slug, mods }, selected) {
  const positive = [...selected].filter(id => perks.get(id)?.type === 'positive').length;
  const journey = slug === 'a-seasons-journey';
  const fit = slug === 'fit-for-duty';
  const needed = journey ? 8 : fit ? 5 : mods.length;
  const count = journey ? Math.min(4, positive) + Math.min(4, selected.size - positive)
    : Math.min(needed, mods.filter(id => selected.has(id)).length);
  const available = mods.filter(id => !conflicts(id, selected).length);
  // Only Coagulopathy and Hemophilia exclude each other among the seven candidates.
  const max = available.length - Number(fit && available.includes('coagulopathy') && available.includes('hemophilia'));
  const blocked = !journey && (max < needed || (slug === 'true-hardcore' && positive > 0));
  return { count, needed, blocked, matches: !blocked && count >= needed };
}

export function randomPlan() {
  const pool = [...perks.values()];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const selected = new Set();
  const target = 3 + Math.floor(Math.random() * 4);
  let balance = 0;
  for (const { id, points } of pool) {
    if (points <= 0 || conflicts(id, selected).length) continue;
    selected.add(id);
    balance += points;
    if (selected.size === target) break;
  }
  for (const { id, points } of pool) {
    if (points >= 0 || balance + points < 0 || conflicts(id, selected).length) continue;
    selected.add(id);
    balance += points;
  }
  return [...selected];
}
