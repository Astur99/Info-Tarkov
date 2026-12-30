export const SEASON = {
  id: 'untar-control',
  number: 2,
  name: 'UNTAR CONTROL',
  gameMode: 'pvp-season',
  source: 'https://escapefromtarkov.fandom.com/wiki/Season_2:_UNTAR_Control#Seasonal_Modifiers'
};

// Season 2 reuses 34 of the icons already bundled with Season 1.
const sharedIcon = (id) => `/images/kord-breach/perks/${id}.webp`;
const untarIcon = (id) => `/images/untar-control/perks/${id}.webp`;

export const GLOBAL_MODIFIERS = [
  ['no-insurance', 'No Insurance', sharedIcon],
  ['supply-shortage', 'Supply Shortage', untarIcon],
  ['untar-control', 'UNTAR Control', untarIcon],
  ['peace-market', 'Peace Market', untarIcon],
  ['tough-times', 'Tough Times', untarIcon],
  ['smart-pmcs', 'Smart PMCs', untarIcon]
].map(([id, name, icon]) => ({ id, name, icon: icon(id), mandatory: true }));

// Signed points are the change to the player's remaining budget.
export const PERSONAL_MODIFIERS = [
  ['hercules', 'Hercules', -6, sharedIcon],
  ['thrombophilia', 'Thrombophilia', -6, sharedIcon],
  ['hypodipsia', 'Hypodipsia', -2, sharedIcon],
  ['polyphagia', 'Polyphagia', -2, sharedIcon],
  ['sturdy-bones', 'Sturdy Bones', -2, sharedIcon],
  ['average', 'Average', -8, sharedIcon],
  ['kappa-protocol', 'Kappa Protocol', -8, sharedIcon],
  ['prodigy', 'Prodigy', -3, sharedIcon],
  ['lucky', 'Lucky', -1, sharedIcon],
  ['heavyweight', 'Heavyweight', -2, untarIcon],
  ['tap-rack-roll', 'Tap, Rack, Roll', -1, untarIcon],
  ['friends-extract', "Friend's Extract", -2, untarIcon],
  ['introvert', 'Introvert', -1, untarIcon],
  ['kleptomaniac', 'Kleptomaniac', -2, untarIcon],
  ['lockpicker', 'Lockpicker', -1, untarIcon],
  ['advanced-hideout', 'Advanced Hideout', -4, untarIcon],
  ['marathon-runner', 'Marathon Runner', -5, sharedIcon],
  ['safecracker', 'Safecracker', -4, sharedIcon],
  ['bush-borne', 'Bushborne', -4, sharedIcon],
  ['juice-time', 'Juice Time', -1, sharedIcon],
  ['sailors-nostalgia', "Sailor's Nostalgia", -2, sharedIcon],
  ['youth', 'Youth', -6, sharedIcon],
  ['street-tax', 'Street Tax', -2, sharedIcon],
  ['tarkov-shooter', 'The Tarkov Shooter', -2, sharedIcon],
  ['diet', 'Diet', -1, sharedIcon],
  ['sprinter', 'Sprinter', -4, sharedIcon],
  ['cold-blooded', 'Cold-Blooded', -2, untarIcon],
  ['fast-crafting', 'Fast Crafting', -2, untarIcon],
  ['peacekeepers-insurance', "Peacekeeper's Insurance", -3, untarIcon],
  ['refs-builders', "Ref's Builders", -2, untarIcon],
  ['enhanced-secure-container', 'Enhanced Secure Container', -2, untarIcon],

  ['third-leg', 'Third Leg', 1, sharedIcon],
  ['unlucky', 'Unlucky', 1, sharedIcon],
  ['coagulopathy', 'Coagulopathy', 3, untarIcon],
  ['three-fingered', 'Three-Fingered', 2, untarIcon],
  ['shaky-aim', 'Shaky Aim', 3, untarIcon],
  ['extrovert', 'Extrovert', 1, untarIcon],
  ['schizo', 'Schizo', 2, untarIcon],
  ['loose-tongue', 'Loose Tongue', 2, untarIcon],
  ['no-scav-runs', 'No Scav Runs', 3, untarIcon],
  ['no-repairs', 'No Repairs', 2, untarIcon],
  ['deadline', 'Deadline', 3, untarIcon],
  ['zero-to-hero', 'Zero to Hero', 2, untarIcon],
  ['hemophilia', 'Hemophilia', 2, sharedIcon],
  ['osteoporosis', 'Osteoporosis', 2, sharedIcon],
  ['exhaustion', 'Exhaustion', 4, sharedIcon],
  ['well-that-hurt', 'Well That Hurt!', 1, sharedIcon],
  ['incompetent', 'Incompetent', 8, sharedIcon],
  ['polydipsia', 'Polydipsia', 1, sharedIcon],
  ['chronic-fatigue', 'Chronic Fatigue Syndrome', 1, sharedIcon],
  ['personality-vacuum', 'Personality Vacuum', 5, sharedIcon],
  ['dr-jekyll', 'Dr. Jekyll', 2, sharedIcon],
  ['allergic', 'Allergic', 2, sharedIcon],
  ['broken-secure-container', 'Broken Secure Container', 6, sharedIcon],
  ['no-flea-market', 'No Flea Market', 8, sharedIcon],
  ['no-love-from-fence', 'No Love from Fence', 2, untarIcon]
].map(([id, name, points, icon]) => ({
  id,
  name,
  points,
  icon: icon(id),
  type: points < 0 ? 'positive' : 'negative'
}));

export const calculateModifierBalance = (selectedIds = []) => {
  const selected = new Set(selectedIds);
  return PERSONAL_MODIFIERS.reduce(
    (total, modifier) => selected.has(modifier.id) ? total + modifier.points : total,
    0
  );
};

export const BATTLE_PASS_DOCUMENTS = [
  { id: '6aede7f459cabf487f9259ad', name: 'PMC personnel files', maps: ['Reserve', 'Lighthouse', 'Icebreaker'] },
  { id: '6aede7f3179ad57c2e08dc67', name: 'Financial documents', maps: ['Customs', 'Streets of Tarkov', 'Interchange'] },
  { id: '6aede7f52510c33996f99bd6', name: 'Project documentation', maps: ['Factory', 'Reserve', 'Customs'] },
  { id: '6aede7f6c40bc141ae6e05f8', name: 'Blueprints and technical documentation', maps: ['Interchange', 'Factory', 'The Labyrinth'] },
  { id: '6aede7f7493dd60fdd6aec84', name: 'Test documentation', maps: ['Shoreline', 'Woods', 'Icebreaker'] },
  { id: '6aede7f80d6d8715ffecbd7d', name: 'User documentation', maps: ['Ground Zero', 'Streets of Tarkov', 'The Lab'] },
  { id: '6aede7f95a386fe500765966', name: 'Medical documents', maps: ['The Lab', 'Ground Zero', 'The Labyrinth'] },
  { id: '6aede7fa93dc8cb89cdfb5df', name: 'Technical documentation', maps: ['Shoreline', 'Woods', 'Lighthouse'] },
  { id: '6a3183258f113efdb7093622', name: 'Classified documents', maps: ['Expansion Hub'], wildcard: true }
].map(doc => ({ ...doc, imageLink: '/images/untar-control/' + doc.id + '.webp' }));

const docs = Object.fromEntries(['pmc','financial','project','blueprints','test','user','medical','technical']
  .map((key, index) => [key, BATTLE_PASS_DOCUMENTS[index].id]));

// https://tarkovkit.com/en/seasons/untar-control/battle-pass
// Empty costs are unknown. Reward artwork © Battlestate Games via TarkovKit.
const catalog = [
  [1,"New UN dogtag","Chapa nueva de la ONU","dogtag","new-un-dogtag",{"financial":1}],
  [1,"50 TarCoin","50 TarCoins","currency","tarcoin-p1",{"pmc":1}],
  [1,"United Nations poster","Póster de Naciones Unidas","hideout","united-nations-poster",{"project":1}],
  [1,"UNTAR gear crate","Caja de equipo UNTAR","container","untar-gear-crate",{"blueprints":1}],
  [1,"UNTAR Ceiling","Techo UNTAR","hideout","untar-ceiling",{"test":1}],
  [2,"Canadian upper","Chaqueta Canadian","clothing","canadian-upper",{"blueprints":2,"pmc":2,"test":2,"technical":1}],
  [2,"Enemy hunting target","Diana Enemy","hideout","enemy-target",{"pmc":2,"user":1,"technical":2}],
  [2,"Three Out of the Box poster","Póster Three Out of the Box","hideout","three-out-of-the-box-poster",{"blueprints":1,"financial":2,"project":2}],
  [2,"TarCoin","TarCoins","currency","tarcoin-p2",{}],
  [2,"UNTAR gear crate","Caja de equipo UNTAR","container","untar-gear-crate-p2",{"medical":2,"user":1,"test":1}],
  [3,"UNTAR Floor","Suelo UNTAR","hideout","untar-floor",{"financial":2,"pmc":1,"user":4,"project":3}],
  [3,"Canadian lower","Pantalones Canadian","clothing","canadian-lower",{"blueprints":2,"pmc":1,"project":2}],
  [3,"Absolutely Not a Mask mannequin pose","Pose Absolutely Not a Mask","pose","absolutely-not-a-mask-pose",{"blueprints":1,"financial":2,"test":2}],
  [3,"50 TarCoin","50 TarCoins","currency","tarcoin-p3",{"user":2,"technical":3}],
  [4,"Wildsteer Wing-Tactic GIGN knife","Cuchillo Wildsteer Wing-Tactic GIGN","weapon","wing-tactic-gign-knife",{"financial":3,"medical":2,"test":1,"technical":2,"project":2}],
  [4,"Old UN dogtag","Chapa antigua de la ONU","dogtag","old-un-dogtag",{"blueprints":4,"financial":1,"pmc":1,"user":1}],
  [4,"Povodyr poster","Póster de Povodyr","hideout","povodyr-poster",{"blueprints":2,"user":2,"project":3}],
  [4,"50 TarCoin","50 TarCoins","currency","tarcoin-p4",{"medical":1,"test":3,"technical":2}],
  [4,"UNTAR gear crate","Caja de equipo UNTAR","container","untar-gear-crate-p4",{"medical":2,"pmc":2,"technical":1}],
  [5,"Veteran upper","Chaqueta Veteran","clothing","veteran-upper",{"medical":3,"test":2,"technical":4,"project":4}],
  [5,"Heart hunting target","Diana Heart","hideout","heart-target",{"blueprints":3,"pmc":3,"user":4,"technical":2}],
  [5,"50 TarCoin","50 TarCoins","currency","tarcoin-p5",{"medical":6,"pmc":2,"user":1,"project":2}],
  [5,"UNTAR gear crate","Caja de equipo UNTAR","container","untar-gear-crate-p5",{"medical":2,"pmc":2,"user":1}],
  [5,"BEAR poster","Póster BEAR","hideout","bear-poster",{"blueprints":2,"test":1,"project":2}],
  [6,"Serpent character appearance","Aspecto Serpent","appearance","serpent-appearance",{"blueprints":3,"financial":3,"technical":2,"project":5}],
  [6,"50 TarCoin","50 TarCoins","currency","tarcoin-p6",{"blueprints":5,"pmc":3,"user":3,"project":2}],
  [6,"UNTAR gear crate","Caja de equipo UNTAR","container","untar-gear-crate-p6",{"medical":2,"pmc":5,"project":3}],
  [6,"GIAT FAMAS G2 5.56x45 assault rifle","Oferta GIAT FAMAS G2 5,56 × 45","weapon","famas-g2",{}],
  [7,"Metal UN dogtag","Chapa metálica de la ONU","dogtag","metal-un-dogtag",{"pmc":3,"user":2,"test":6,"technical":2}],
  [7,"Veteran lower","Pantalones Veteran","clothing","veteran-lower",{"financial":4,"medical":4,"user":1,"project":5}],
  [7,"50 TarCoin","50 TarCoins","currency","tarcoin-p7",{"blueprints":2,"user":2,"test":2}],
  [7,"UNTAR gear crate","Caja de equipo UNTAR","container","untar-gear-crate-p7",{"medical":2,"technical":3,"project":1}],
  [7,"Serpent poster","Póster Serpent","hideout","serpent-poster",{}],
  [8,"UNTAR Operation main menu background","Fondo Operación UNTAR","background","untar-operation-background",{"medical":2,"pmc":4,"user":2,"technical":6,"project":4}],
  [8,"Service of Peace Bas-relief","Bajorrelieve Service of Peace","hideout","service-of-peace-bas-relief",{"financial":2,"pmc":2,"technical":1}],
  [8,"Defender hunting target","Diana Defender","hideout","defender-target",{"blueprints":2,"financial":4,"medical":4,"test":2}],
  [8,"50 TarCoin","50 TarCoins","currency","tarcoin-p8",{"financial":2,"test":5,"project":2}],
  [8,"UNTAR gear crate","Caja de equipo UNTAR","container","untar-gear-crate-p8",{"blueprints":3,"financial":2,"technical":1}],
  [9,"Showcase mannequin pose","Pose Showcase","pose","showcase-pose",{"medical":3,"pmc":3,"technical":1}],
  [9,"Ferro Concepts FCPC V5 Plate Carrier (Black)","Oferta Ferro Concepts FCPC V5 negro","equipment","fcpc-v5-black",{"pmc":3,"user":3,"technical":1}],
  [9,"UNTAR Walls","Paredes UNTAR","hideout","untar-walls",{"financial":2,"medical":2,"user":5,"test":6,"technical":5}],
  [9,"50 TarCoin","50 TarCoins","currency","tarcoin-p9",{"blueprints":6,"financial":5,"user":2,"test":5,"project":2}],
  [9,"UNTAR gear crate","Caja de equipo UNTAR","container","untar-gear-crate-p9",{"blueprints":2,"financial":4,"pmc":2,"technical":5}],
  [10,"Antiuntar Walls","Paredes Antiuntar","hideout","antiuntar-walls",{"blueprints":3,"medical":3,"user":5,"test":3,"technical":5}],
  [10,"Ponomarev character appearance","Aspecto Ponomarev","appearance","ponomarev-appearance",{"blueprints":5,"financial":3,"user":3,"test":5,"project":3}],
  [10,"UNTAR dogtag","Chapa UNTAR","dogtag","untar-dogtag",{"blueprints":5,"pmc":5,"user":3,"test":3}],
  [10,"100 TarCoin","100 TarCoins","currency","tarcoin-p10",{"blueprints":2,"pmc":3,"test":2,"project":4}],
  [11,"HK G3 SEF 7.62x51 battle rifle","Oferta HK G3 SEF 7,62 × 51","weapon","g3-sef",{"blueprints":5,"medical":3,"pmc":6,"technical":4,"project":5}],
  [11,"Serpent (Eyepatch) character appearance","Aspecto Serpent con parche","appearance","serpent-eyepatch",{"blueprints":5,"financial":5,"medical":7,"user":6,"project":6}],
  [11,"Ponomarev (After Battle) character appearance","Aspecto Ponomarev tras la batalla","appearance","ponomarev-after-battle",{"blueprints":5,"financial":3,"medical":5,"pmc":4,"user":1,"technical":1,"project":6}]
];

export const BATTLE_PASS_REWARDS = catalog.map(([page, name, nameEs, type, art, cost], index) => {
  const requirements = Object.entries(cost).map(([key, count]) => ({ documentId: docs[key], count }));
  return {
    id: 'bp-' + String(index + 1).padStart(3, '0'), page, name, nameEs, type,
    nameVerified: true, verifiedRequirements: requirements.length > 0,
    requirements: requirements.length ? requirements : null,
    imageLink: '/images/untar-control/pass/' + art + '.webp'
  };
});

export const BATTLE_PASS_PAGES = [0,4,4,2,4,3,2,3,3,2,3].map((required, index) => ({
  page: index + 1, required, rewards: BATTLE_PASS_REWARDS.filter(r => r.page === index + 1)
}));

export const BATTLE_PASS_SEARCH_TAGS = [
  { id: 'tarcoins', types: ['currency'] },
  { id: 'clothing', types: ['clothing', 'appearance', 'voice'] },
  { id: 'gear', types: ['equipment'] },
  { id: 'hideout', types: ['hideout', 'hideout customization', 'background', 'pose'] },
  { id: 'crates', types: ['container'] },
  { id: 'dogtags', types: ['dogtag'] },
  { id: 'weapons', types: ['weapon'] }
];

const BATTLE_PASS_SEARCH_ALIASES = {
  tarcoins: ['tarcoin', 'tarcoins', 'currency', 'moneda', 'monedas'],
  clothing: ['clothing', 'clothes', 'ropa', 'appearance', 'apariencia', 'voice', 'voz'],
  gear: ['gear', 'equipment', 'equipo', 'equipamiento', 'armor', 'armadura'],
  hideout: ['hideout', 'refugio', 'customization', 'personalizacion', 'background', 'fondo', 'ceiling', 'techo', 'floor', 'suelo', 'walls', 'paredes', 'pose'],
  crates: ['crate', 'crates', 'container', 'caja', 'cajas', 'contenedor'],
  dogtags: ['dogtag', 'dogtags', 'chapa', 'chapas'],
  weapons: ['weapon', 'weapons', 'arma', 'armas', 'rifle', 'fusil', 'knife', 'cuchillo']
};

const normalizeSearchText = (value = '') => String(value)
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .trim();

export const getBattlePassRewardTags = (reward) => BATTLE_PASS_SEARCH_TAGS
  .filter((tag) => tag.types.includes(reward.type))
  .map((tag) => tag.id);

export const searchBattlePassRewards = ({ query = '', tag = 'all' } = {}) => {
  const normalizedQuery = normalizeSearchText(query);

  return BATTLE_PASS_REWARDS.filter((rewardItem) => {
    const rewardTags = getBattlePassRewardTags(rewardItem);
    if (tag !== 'all' && !rewardTags.includes(tag)) return false;
    if (!normalizedQuery) return true;

    const aliases = rewardTags.flatMap((rewardTag) => BATTLE_PASS_SEARCH_ALIASES[rewardTag] || []);
    const searchable = normalizeSearchText([
      rewardItem.name,
      rewardItem.nameEs,
      rewardItem.type,
      rewardItem.id.replace('overview-', ''),
      ...rewardTags,
      ...aliases
    ].join(' '));

    return searchable.includes(normalizedQuery);
  });
};

// Fill earlier page quotas once, preferring the cheapest documented alternatives.
export function getBattlePassProgressRequirements(ids = [], claimed = new Set()) {
  const targets = BATTLE_PASS_REWARDS.filter(r => ids.includes(r.id) && !claimed.has(r.id));
  const furthestReward = targets.at(-1);
  const plan = new Set(targets);
  const cost = r => r.requirements.reduce((sum, item) => sum + item.count, 0);
  for (const stage of BATTLE_PASS_PAGES) {
    if (!furthestReward || stage.page >= furthestReward.page) break;
    const done = stage.rewards.filter(r => claimed.has(r.id) || plan.has(r)).length;
    const need = Math.max(0, BATTLE_PASS_PAGES[stage.page].required - done);
    stage.rewards.filter(r => !claimed.has(r.id) && !plan.has(r) && r.requirements)
      .sort((a,b) => cost(a) - cost(b)).slice(0, need).forEach(r => plan.add(r));
  }
  const counts = new Map();
  for (const r of plan) {
    for (const { documentId, count } of r.requirements || []) {
      counts.set(documentId, (counts.get(documentId) || 0) + count);
    }
  }
  return {
    furthestReward, totals: Array.from(counts, ([documentId, count]) => ({ documentId, count })),
    knownTotal: [...counts.values()].reduce((a,b) => a+b, 0),
    unverifiedRewards: targets.filter(r => !r.requirements)
  };
}
