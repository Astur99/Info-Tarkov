import PerkPlanner from './PerkPlanner';
import { cleanPlan } from './perkRules.js';
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { loadSeasonalIntel } from './seasonalApi';
import UntarAchievements from './UntarAchievements';
import SeasonOverview from './SeasonOverview';
import { Link } from 'react-router-dom';
import * as untar from './seasonalData';
import * as kord from './kordData';
import achievements from './kordAchievements.json';
import './kord-breach.css';
import './season-overview.css';

const COPY = {
  es: {
    live: 'DATOS ESTACIONALES CONECTADOS',
    cached: 'USANDO ÚLTIMA COPIA VÁLIDA',
    loading: 'SINCRONIZANDO INTEL...',
    documentsTitle: 'Documentación de TerraGroup',
    documentsBody: 'Marca lo que ya hayas entregado o guardado. Classified Documents puede sustituir cualquier tipo requerido.',
    battlePassTitle: 'Pase de batalla UNTAR CONTROL',
    battlePassBody: 'Consulta las 11 páginas, sus recompensas y el coste documental de cada una sin abrirlas una por una dentro del juego.',
    rewards: 'RECOMPENSAS',
    verifiedCosts: 'COSTES VERIFICADOS',
    claimedRewards: 'RECLAMADAS',
    page: 'PÁGINA',
    pageRequirements: 'DOCUMENTOS PARA ESTA PÁGINA',
    costPending: 'COSTE PENDIENTE DE CONFIRMAR',
    namePending: 'NOMBRE PENDIENTE DE CONFIRMAR',
    markClaimed: 'MARCAR RECLAMADA',
    claimed: 'RECLAMADA',
    searchPlaceholder: 'Buscar recompensa por nombre o etiqueta...',
    searchResults: 'RESULTADOS DE BÚSQUEDA',
    noSearchResults: 'No hay recompensas que coincidan con la búsqueda.',
    allTags: 'TODAS',
    tagLabels: { tarcoins: 'TARCOINS', clothing: 'ROPA', gear: 'GEAR', hideout: 'HIDEOUT', crates: 'CAJAS', dogtags: 'DOGTAGS', weapons: 'ARMAS' },
    foundOnPage: 'SE ENCUENTRA EN LA PÁGINA',
    openReward: 'VER RECOMPENSA',
    wishlist: 'WISHLIST',
    addWishlist: 'AÑADIR A WISHLIST',
    removeWishlist: 'QUITAR DE WISHLIST',
    emptyWishlist: 'Añade recompensas para calcular una ruta documental conjunta.',
    wishlistRoute: 'RUTA CONJUNTA HASTA LA RECOMPENSA MÁS LEJANA',
    cumulativeTitle: 'DOCUMENTOS ACUMULADOS HASTA ESTA RECOMPENSA',
    knownMinimum: 'COSTE CONOCIDO DE LA RUTA',
    sharedProgress: 'Las páginas previas se completan con las opciones de menor coste conocido. Se descuentan las recompensas reclamadas.',
    unverifiedWarning: 'Hay costes anteriores pendientes de confirmar. El total mostrado es el mínimo conocido.',
    pendingPrevious: 'COSTES PREVIOS SIN VERIFICAR',
    selectRewardHint: 'Selecciona una recompensa para ver el coste documental acumulado.',
    inventoryTitle: 'Inventario documental',
    inventoryBody: 'Marca los tipos de documentos que ya tienes localizados. Los documentos clasificados funcionan como comodín.',
    collected: 'DOCUMENTOS CONTROLADOS',
    wildcard: 'COMODÍN',
    mapsTitle: 'Mapas de documentos',
    mapsBody: 'Consulta las ubicaciones comunitarias de los documentos requeridos para KORD BREACH sin salir de InfoTarkov.',
    mapsNotice: 'Mapa comunitario externo integrado desde Kord Map. Las ubicaciones pueden actualizarse a medida que se verifican nuevos hallazgos.',
    openMaps: 'ABRIR MAPA EN PANTALLA COMPLETA',
    mapsFrameTitle: 'Mapa interactivo de documentos de KORD BREACH',
    achievementsTitle: 'Logros estacionales',
    achievementsBody: 'Leídos directamente del dataset pvp-season de Tarkov.dev.',
    sourceTitle: 'Cobertura actual de datos',
    sourceBody: 'Objetos y logros se actualizan desde Tarkov.dev. Los modificadores se mantienen en una capa verificada hasta que la API los estructure.',
    noAchievements: 'No se pudieron cargar los logros estacionales.',
    retry: 'REINTENTAR'
  },
  en: {
    live: 'SEASONAL DATA CONNECTED',
    cached: 'USING LAST VALID SNAPSHOT',
    loading: 'SYNCING INTEL...',
    documentsTitle: 'TerraGroup documentation',
    documentsBody: 'Mark documents you have stored or submitted. Classified Documents can replace any required type.',
    battlePassTitle: 'UNTAR CONTROL Battle Pass',
    battlePassBody: 'Browse all 11 pages, their rewards and each document cost without opening every item inside the game.',
    rewards: 'REWARDS',
    verifiedCosts: 'VERIFIED COSTS',
    claimedRewards: 'CLAIMED',
    page: 'PAGE',
    pageRequirements: 'DOCUMENTS FOR THIS PAGE',
    costPending: 'DOCUMENT COST TO BE CONFIRMED',
    namePending: 'NAME TO BE CONFIRMED',
    markClaimed: 'MARK CLAIMED',
    claimed: 'CLAIMED',
    searchPlaceholder: 'Search rewards by name or tag...',
    searchResults: 'SEARCH RESULTS',
    noSearchResults: 'No rewards match this search.',
    allTags: 'ALL',
    tagLabels: { tarcoins: 'TARCOINS', clothing: 'CLOTHING', gear: 'GEAR', hideout: 'HIDEOUT', crates: 'CRATES', dogtags: 'DOGTAGS', weapons: 'WEAPONS' },
    foundOnPage: 'FOUND ON PAGE',
    openReward: 'VIEW REWARD',
    wishlist: 'WISHLIST',
    addWishlist: 'ADD TO WISHLIST',
    removeWishlist: 'REMOVE FROM WISHLIST',
    emptyWishlist: 'Add rewards to calculate one combined document route.',
    wishlistRoute: 'COMBINED ROUTE TO THE FURTHEST REWARD',
    cumulativeTitle: 'CUMULATIVE DOCUMENTS TO THIS REWARD',
    knownMinimum: 'KNOWN ROUTE COST',
    sharedProgress: 'Earlier pages use the cheapest known options. Claimed rewards are deducted.',
    unverifiedWarning: 'Some earlier costs are still unverified. The displayed total is the known minimum.',
    pendingPrevious: 'UNVERIFIED EARLIER COSTS',
    selectRewardHint: 'Select a reward to see its cumulative document cost.',
    inventoryTitle: 'Document inventory',
    inventoryBody: 'Mark the document types you have located. Classified Documents work as a wildcard.',
    collected: 'DOCUMENTS TRACKED',
    wildcard: 'WILDCARD',
    mapsTitle: 'Document maps',
    mapsBody: 'Browse community document locations required for KORD BREACH without leaving InfoTarkov.',
    mapsNotice: 'External community map embedded from Kord Map. Locations may change as new finds are verified.',
    openMaps: 'OPEN FULL-SCREEN MAP',
    mapsFrameTitle: 'Interactive KORD BREACH document map',
    achievementsTitle: 'Seasonal achievements',
    achievementsBody: 'Read directly from Tarkov.dev pvp-season data.',
    sourceTitle: 'Current data coverage',
    sourceBody: 'Items and achievements update through Tarkov.dev. Modifiers use a verified layer until the API structures them.',
    noAchievements: 'Seasonal achievements could not be loaded.',
    retry: 'RETRY'
  }
};

const readStoredList = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

export default function SeasonalModule({ onViewChange, archive = false }) {
  return <SeasonView key={archive ? kord.SEASON.id : untar.SEASON.id} archive={archive} onViewChange={onViewChange} />;
}

function SeasonView({ onViewChange, archive }) {
  const {
    BATTLE_PASS_DOCUMENTS,
    BATTLE_PASS_PAGES,
    BATTLE_PASS_REWARDS,
    BATTLE_PASS_SEARCH_TAGS,
    calculateModifierBalance,
    getBattlePassProgressRequirements,
    getBattlePassRewardTags,
    GLOBAL_MODIFIERS,
    PERSONAL_MODIFIERS,
    searchBattlePassRewards,
    SEASON
  } = archive ? kord : untar;
  const prefix = 'info_tarkov_' + SEASON.id.replaceAll('-', '_');
  const BUILD_STORAGE_KEY = prefix + '_modifier_build';
  const DOCUMENT_STORAGE_KEY = prefix + '_documents';
  const REWARD_STORAGE_KEY = prefix + '_claimed_rewards';
  const WISHLIST_STORAGE_KEY = prefix + '_reward_wishlist';

  const SPANISH_DOCUMENT_NAMES = {
    '6a317b9692cfdcddcb02a58e': 'Expedientes de personal PMC',
    '6a31807f17005505b70d5827': 'Documentos financieros',
    '6a3181f178450ec91c0ea1aa': 'Documentación de proyecto',
    '6a31824878450ec91c0ea1ae': 'Planos y documentación técnica',
    '6a31828557705071410ca00e': 'Documentación de pruebas',
    '6a3182b72fd891345e047eef': 'Documentación de usuario',
    '6a3182dc6cd8de21cf0a3a7d': 'Documentos médicos',
    '6a31830dde69ceafd805afa0': 'Documentación técnica',
    '6aede7f459cabf487f9259ad': 'Expedientes de personal PMC',
    '6aede7f3179ad57c2e08dc67': 'Documentos financieros',
    '6aede7f52510c33996f99bd6': 'Documentación de proyecto',
    '6aede7f6c40bc141ae6e05f8': 'Planos y documentación técnica',
    '6aede7f7493dd60fdd6aec84': 'Documentación de pruebas',
    '6aede7f80d6d8715ffecbd7d': 'Documentación de usuario',
    '6aede7f95a386fe500765966': 'Documentos médicos',
    '6aede7fa93dc8cb89cdfb5df': 'Documentación técnica',
    '6a3183258f113efdb7093622': 'Documentos clasificados'
  };
  const { i18n, t } = useTranslation();
  const language = String(i18n.resolvedLanguage || i18n.language || 'en').split('-')[0];
  const base = COPY[language] || COPY.en;
  const copy = archive ? {
    ...base,
    battlePassTitle: base.battlePassTitle.replace('UNTAR CONTROL', SEASON.name),
    battlePassBody: base.battlePassBody.replace('11', BATTLE_PASS_PAGES.length),
    sharedProgress: language === 'es'
      ? 'Se suman las recompensas hasta la última elegida y se descuentan las reclamadas.'
      : 'Includes all rewards through the last selection, excluding claimed rewards.'
  } : base;
  const [incoming] = useState(() => archive ? null : new URLSearchParams(window.location.search).get('plan'));
  const [shared, setShared] = useState(incoming !== null);
  const [activeTab, setActiveTab] = useState(archive ? 'battle-pass' : shared ? 'modifiers' : 'overview');
  const isOverview = activeTab === 'overview';
  const needsIntel = !archive && activeTab === 'battle-pass';
  const [intel, setIntel] = useState(null);
  const [intelError, setIntelError] = useState('');
  const [initial] = useState(() => {
    const stored = readStoredList(BUILD_STORAGE_KEY);
    if (archive) return { ids: stored, skipped: [] };
    return cleanPlan(incoming === null ? stored : incoming.split(',').filter(Boolean));
  });
  const [selectedModifiers, setSelectedModifiers] = useState(initial.ids);
  const [skipped, setSkipped] = useState(initial.skipped);
  function changePlan(next) {
    const plan = cleanPlan(next);
    setSkipped(plan.skipped);
    setSelectedModifiers(plan.ids);
    try {
      localStorage.setItem(BUILD_STORAGE_KEY, JSON.stringify(plan.ids));
      if (shared) {
        const url = new URL(window.location.href);
        url.searchParams.delete('plan');
        window.history.replaceState(window.history.state, '', url);
        setShared(false);
      }
      return true;
    } catch { return false; }
  }
  const [trackedDocuments, setTrackedDocuments] = useState(() => readStoredList(DOCUMENT_STORAGE_KEY));
  const [claimedRewards, setClaimedRewards] = useState(() => readStoredList(REWARD_STORAGE_KEY));
  const [wishlistRewards, setWishlistRewards] = useState(() => readStoredList(WISHLIST_STORAGE_KEY));
  const [battlePassQuery, setBattlePassQuery] = useState('');
  const [battlePassTag, setBattlePassTag] = useState('all');
  const [selectedRewardId, setSelectedRewardId] = useState('');
  const [selectedPage, setSelectedPage] = useState(1);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab]);

  useEffect(() => {
    if (!needsIntel) return;
    let active = true;
    loadSeasonalIntel(language)
      .then((data) => {
        if (!active) return;
        setIntel(data);
        setIntelError('');
      })
      .catch((error) => {
        if (!active) return;
        setIntelError(error?.message || 'Seasonal API unavailable');
      });

    return () => {
      active = false;
    };
  }, [needsIntel, language]);

  const selectedSet = useMemo(() => new Set(selectedModifiers), [selectedModifiers]);
  const trackedSet = useMemo(() => new Set(trackedDocuments), [trackedDocuments]);
  const claimedSet = useMemo(() => new Set(claimedRewards), [claimedRewards]);
  const wishlistSet = useMemo(() => new Set(wishlistRewards), [wishlistRewards]);
  const balance = useMemo(
    () => calculateModifierBalance(selectedModifiers),
    [selectedModifiers, calculateModifierBalance]
  );

  const documents = intel?.documents || BATTLE_PASS_DOCUMENTS;
  const documentById = useMemo(
    () => new Map(documents.map((document) => [document.id, document])),
    [documents]
  );
  const selectedBattlePassPage = BATTLE_PASS_PAGES.find((entry) => entry.page === selectedPage)
    || BATTLE_PASS_PAGES[0];
  const rewardCount = BATTLE_PASS_PAGES.reduce((total, entry) => total + entry.rewards.length, 0);
  const verifiedRewardCount = BATTLE_PASS_PAGES.reduce(
    (total, entry) => total + entry.rewards.filter((reward) => reward.verifiedRequirements).length,
    0
  );
  const selectedPageTotals = useMemo(() => {
    const totals = new Map();
    selectedBattlePassPage.rewards.forEach((reward) => {
      reward.requirements?.forEach(({ documentId, count }) => {
        totals.set(documentId, (totals.get(documentId) || 0) + count);
      });
    });
    return [...totals.entries()].map(([documentId, count]) => ({ documentId, count }));
  }, [selectedBattlePassPage]);
  const searchResults = useMemo(
    () => searchBattlePassRewards({ query: battlePassQuery, tag: battlePassTag }),
    [battlePassQuery, battlePassTag, searchBattlePassRewards]
  );
  const searchActive = Boolean(battlePassQuery.trim()) || battlePassTag !== 'all';
  const selectedReward = useMemo(
    () => BATTLE_PASS_REWARDS.find((reward) => reward.id === selectedRewardId) || null,
    [selectedRewardId, BATTLE_PASS_REWARDS]
  );
  const selectedRewardProgress = useMemo(
    () => getBattlePassProgressRequirements(selectedReward ? [selectedReward.id] : [], claimedSet),
    [selectedReward, claimedSet, getBattlePassProgressRequirements]
  );
  const wishlistProgress = useMemo(
    () => getBattlePassProgressRequirements(wishlistRewards, claimedSet),
    [wishlistRewards, claimedSet, getBattlePassProgressRequirements]
  );
  const wishlistItems = useMemo(
    () => BATTLE_PASS_REWARDS.filter((reward) => wishlistSet.has(reward.id)),
    [wishlistSet, BATTLE_PASS_REWARDS]
  );
  const tabs = archive ? ['battle-pass', 'modifiers', 'achievements'] : ['overview', 'modifiers', 'battle-pass', 'maps', 'achievements'];

  const toggleStoredItem = (id, values, setter, storageKey) => {
    const next = values.includes(id) ? values.filter((value) => value !== id) : [...values, id];
    setter(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
  };

  const getEffect = (modifier) => archive ? modifier.effect : t(`seasonPerks.effects.${modifier.id}`);

  const getRewardName = (reward) => language === 'es' ? reward.nameEs : reward.name;

  const selectBattlePassReward = (reward) => {
    setSelectedRewardId(reward.id);
    setSelectedPage(reward.page);
  };

  const renderDocumentTotals = (progress) => (
    <div className="kord-pass-plan__documents">
      {progress.totals.map(({ documentId, count }) => {
        const document = documentById.get(documentId);
        const documentName = language === 'es'
          ? SPANISH_DOCUMENT_NAMES[documentId] || document?.name
          : document?.name;
        return (
          <span key={documentId} title={documentName}>
            {document?.imageLink && <img src={document.imageLink} alt="" />}
            <b>×{count}</b>
          </span>
        );
      })}
    </div>
  );

  const renderModifiers = (type) => PERSONAL_MODIFIERS
    .filter((modifier) => modifier.type === type)
    .map((modifier) => {
      const selected = selectedSet.has(modifier.id);
      return (
        <button
          key={modifier.id}
          type="button"
          className={`kord-modifier kord-modifier--${type}${selected ? ' is-selected' : ''}`}
          onClick={() => toggleStoredItem(
            modifier.id,
            selectedModifiers,
            setSelectedModifiers,
            BUILD_STORAGE_KEY
          )}
          aria-pressed={selected}
        >
          <span className="kord-modifier__icon" aria-hidden="true">
            <img src={modifier.icon} alt="" />
          </span>
          <span className="kord-modifier__body">
            <span className="kord-modifier__topline">
              <strong>{modifier.name}</strong>
              <span>{modifier.points > 0 ? '+' : ''}{modifier.points}</span>
            </span>
            <span className="kord-modifier__effect">{getEffect(modifier)}</span>
          </span>
          {selected && <span className="kord-modifier__selected">{t('seasonPerks.selected')}</span>}
        </button>
      );
    });

  return (
    <main className={`kord-page${isOverview ? ' untar-overview' : ''}`}>
      <div className="kord-page__grid" aria-hidden="true" />
      <header className="kord-header">
        <div>
          {isOverview ? (
            <>
              <h1><img src="/images/untar-control/logo.webp" alt={SEASON.name} width="600" height="256" /></h1>
              <p>{t('seasonOverview.intro')}</p>
            </>
          ) : (
            <>
              <span className="kord-eyebrow">{t('seasonPerks.eyebrow')} · {archive ? t('seasonPerks.archive') : t('home.modules.untarControl.badge')}</span>
              <h1>{SEASON.name}</h1>
              {activeTab === 'modifiers' && <p>{t('seasonPerks.subtitle')}</p>}
            </>
          )}
        </div>
        <div className="kord-header__actions">
          {archive && <Link className="season-return" to="/untar-control">← UNTAR CONTROL</Link>}
          {needsIntel && !intelError && (
            <span className={`kord-source${intel?.source === 'stale-cache' ? ' is-cached' : ''}`}>
              <i />
              {intel ? (intel.source === 'stale-cache' ? copy.cached : copy.live) : copy.loading}
            </span>
          )}
          <button type="button" onClick={() => onViewChange('home')}>{t('seasonPerks.back')}</button>
          {!archive && (
            <button type="button" className="season-archive-button"
              aria-pressed={activeTab === 'archive'}
              onClick={() => setActiveTab('archive')}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M3 4h18v5H3zM5 9v11h14V9M9 13h6" />
              </svg>
              {t('seasonPerks.archive')}
            </button>
          )}
        </div>
      </header>

      <nav className="kord-tabs" aria-label={SEASON.name}>
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            className={activeTab === tab ? 'is-active' : ''}
            aria-current={activeTab === tab ? 'page' : undefined}
            onClick={() => setActiveTab(tab)}
          >
            {t(`seasonPerks.${tab}`)}
          </button>
        ))}
      </nav>

      {activeTab === 'archive' && (
        <section className="kord-section">
          <SectionHeading eyebrow={t('seasonOverview.archive')} title={t('seasonPerks.archive')} body={t('seasonOverview.kord')} />
          <Link className="season-entry" to="/untar-control/kord-breach">
            <img src="/images/kord-breach/battle-pass/season-one-background.webp" alt="" />
            <span>01 / {t('seasonPerks.battle-pass')}<strong>{kord.SEASON.name}</strong></span>
            <b aria-hidden="true">→</b>
          </Link>
        </section>
      )}

      {isOverview && <SeasonOverview onConfigure={() => setActiveTab('modifiers')} />}

      {activeTab === 'modifiers' && (
        <section className="kord-section">
          <SectionHeading eyebrow={t('seasonPerks.rules')} title={t('seasonPerks.mandatoryPerks')} body={t('seasonPerks.mandatoryPerksBody')} />

          <div className="kord-global-grid">
            {GLOBAL_MODIFIERS.map((modifier) => (
              <article key={modifier.id} className="kord-global-card">
                <span className="kord-global-card__icon" aria-hidden="true">
                  <img src={modifier.icon} alt="" />
                </span>
                <div>
                  <small>{t('seasonPerks.mandatory')}</small>
                  <h3>{modifier.name}</h3>
                  <p>{getEffect(modifier)}</p>
                </div>
              </article>
            ))}
          </div>

          <div className="kord-selectable-heading">
            <SectionHeading eyebrow={t('seasonPerks.configuration')} title={t('seasonPerks.selectablePerks')} body={t('seasonPerks.selectablePerksBody')} />
          </div>

          {!archive ? <PerkPlanner selected={selectedSet} change={changePlan} shared={shared} skipped={skipped}
            showAchievements={() => setActiveTab('achievements')} /> : <>
          <div className={`kord-balance${balance >= 0 ? ' is-valid' : ' is-invalid'}`}>
            <div>
              <span>{t('seasonPerks.balance')}</span>
              <strong>{balance > 0 ? `+${balance}` : balance}</strong>
            </div>
            <p role="status">{balance >= 0 ? t('seasonPerks.valid') : t('seasonPerks.invalid')}</p>
            <button
              type="button"
              onClick={() => {
                setSelectedModifiers([]);
                localStorage.removeItem(BUILD_STORAGE_KEY);
              }}
            >
              {t('seasonPerks.reset')}
            </button>
          </div>

          <ModifierGroup title={t('seasonPerks.positive')} count={PERSONAL_MODIFIERS.filter((item) => item.type === 'positive').length}>
            {renderModifiers('positive')}
          </ModifierGroup>
          <ModifierGroup title={t('seasonPerks.negative')} count={PERSONAL_MODIFIERS.filter((item) => item.type === 'negative').length}>
            {renderModifiers('negative')}
          </ModifierGroup>
          </>}

          <a
            className="kord-wiki-attribution"
            href={SEASON.source || "https://escapefromtarkov.fandom.com/wiki/Seasons"}
            target="_blank"
            rel="noreferrer"
          >
            {t('seasonPerks.wikiAttribution')} ↗
          </a>
        </section>
      )}

      {activeTab === 'battle-pass' && (
        <section className="kord-section">
          <SectionHeading eyebrow={SEASON.name} title={copy.battlePassTitle} body={copy.battlePassBody} />

          <div className="kord-pass-stats">
            <article><span>{copy.rewards}</span><strong>{rewardCount}</strong></article>
            <article><span>{copy.verifiedCosts}</span><strong>{verifiedRewardCount}/{rewardCount}</strong></article>
            <article><span>{copy.claimedRewards}</span><strong>{claimedSet.size}/{rewardCount}</strong></article>
          </div>

          {!archive && <p className="untar-pass-note">{t('seasonGuide.note')} <a href="https://tarkovkit.com/en/seasons/untar-control/battle-pass" target="_blank" rel="noreferrer">TarkovKit ↗</a> · © Battlestate Games</p>}
          <section className="kord-pass-search" aria-label={copy.searchResults}>
            <input
              type="search"
              value={battlePassQuery}
              onChange={(event) => setBattlePassQuery(event.target.value)}
              placeholder={copy.searchPlaceholder}
            />
            <div className="kord-pass-search__tags">
              <button
                type="button"
                className={battlePassTag === 'all' ? 'is-active' : ''}
                onClick={() => setBattlePassTag('all')}
              >
                {copy.allTags}
              </button>
              {BATTLE_PASS_SEARCH_TAGS.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  className={battlePassTag === tag.id ? 'is-active' : ''}
                  onClick={() => setBattlePassTag(tag.id)}
                >
                  {copy.tagLabels[tag.id]}
                </button>
              ))}
            </div>

            {searchActive && (
              <div className="kord-pass-search__results">
                <header>
                  <span>{copy.searchResults}</span>
                  <strong>{searchResults.length}</strong>
                </header>
                {searchResults.length ? (
                  <div>
                    {searchResults.map((reward) => (
                      <article key={reward.id}>
                        <button type="button" className="kord-pass-search__result" onClick={() => selectBattlePassReward(reward)}>
                          <span className="kord-pass-search__thumb">
                            {reward.imageLink && <img src={reward.imageLink} alt="" loading="lazy" />}
                          </span>
                          <span className="kord-pass-search__result-copy">
                            <strong>{getRewardName(reward)}</strong>
                            <small>{copy.foundOnPage} {String(reward.page).padStart(2, '0')} · {reward.id.replace('overview-', '').toUpperCase()}</small>
                            <span>{getBattlePassRewardTags(reward).map((tag) => copy.tagLabels[tag]).join(' · ')}</span>
                          </span>
                        </button>
                        <button
                          type="button"
                          className={`kord-pass-wishlist-toggle${wishlistSet.has(reward.id) ? ' is-active' : ''}`}
                          onClick={() => toggleStoredItem(reward.id, wishlistRewards, setWishlistRewards, WISHLIST_STORAGE_KEY)}
                          aria-label={wishlistSet.has(reward.id) ? copy.removeWishlist : copy.addWishlist}
                        >
                          {wishlistSet.has(reward.id) ? '★' : '☆'}
                        </button>
                      </article>
                    ))}
                  </div>
                ) : <p>{copy.noSearchResults}</p>}
              </div>
            )}
          </section>

          <section className="kord-pass-wishlist" aria-label={copy.wishlist}>
            <header>
              <div>
                <span>{copy.wishlist}</span>
                <strong>{wishlistItems.length}</strong>
              </div>
              {wishlistProgress.furthestReward && (
                <p>{copy.wishlistRoute}: {copy.page} {wishlistProgress.furthestReward.page}</p>
              )}
            </header>
            {wishlistItems.length ? (
              <>
                <div className="kord-pass-wishlist__items">
                  {wishlistItems.map((reward) => (
                    <article key={reward.id}>
                      <button type="button" onClick={() => selectBattlePassReward(reward)}>
                        {reward.imageLink && <img src={reward.imageLink} alt="" />}
                        <span>{getRewardName(reward)}<small>{copy.page} {reward.page}</small></span>
                      </button>
                      <button
                        type="button"
                        aria-label={copy.removeWishlist}
                        onClick={() => toggleStoredItem(reward.id, wishlistRewards, setWishlistRewards, WISHLIST_STORAGE_KEY)}
                      >×</button>
                    </article>
                  ))}
                </div>
                <div className="kord-pass-plan__summary">
                  <div><span>{copy.knownMinimum}</span><strong>{wishlistProgress.knownTotal}</strong></div>
                  {renderDocumentTotals(wishlistProgress)}
                  <p>{copy.sharedProgress}</p>
                  {wishlistProgress.unverifiedRewards.length > 0 && (
                    <p className="is-warning">{copy.unverifiedWarning} {copy.pendingPrevious}: {wishlistProgress.unverifiedRewards.length}.</p>
                  )}
                </div>
              </>
            ) : <p className="kord-pass-wishlist__empty">{copy.emptyWishlist}</p>}
          </section>

          <nav className="kord-pass-pages" aria-label={copy.battlePassTitle}>
            {BATTLE_PASS_PAGES.map((entry) => (
              <button
                key={entry.page}
                type="button"
                className={selectedPage === entry.page ? 'is-active' : ''}
                onClick={() => setSelectedPage(entry.page)}
              >
                <span>{copy.page}</span>
                <strong>{String(entry.page).padStart(2, '0')}</strong>
              </button>
            ))}
          </nav>

          {!archive && selectedPage > 1 && <p className="untar-pass-note">{t('seasonGuide.unlock', {
            page: selectedPage - 1, needed: selectedBattlePassPage.required,
            claimed: BATTLE_PASS_PAGES[selectedPage - 2].rewards.filter(r => claimedSet.has(r.id)).length
          })}</p>}
          <div className="kord-pass-page-heading">
            <div>
              <span>{copy.page} {selectedPage}/{BATTLE_PASS_PAGES.length}</span>
              <h3>{selectedBattlePassPage.rewards.length} {copy.rewards.toLowerCase()}</h3>
            </div>
            <div className="kord-pass-page-totals">
              <span>{copy.pageRequirements}</span>
              <div>
                {selectedPageTotals.map(({ documentId, count }) => {
                  const document = documentById.get(documentId);
                  return (
                    <span key={documentId} title={document?.name}>
                      {document?.imageLink && <img src={document.imageLink} alt="" />}
                      <b>{count}</b>
                    </span>
                  );
                })}
                {!selectedPageTotals.length && <em>{copy.costPending}</em>}
              </div>
            </div>
          </div>

          <section className={`kord-pass-plan${selectedReward ? ' has-selection' : ''}`}>
            {selectedReward ? (
              <>
                <div className="kord-pass-plan__reward">
                  <span className="kord-pass-plan__image">
                    {selectedReward.imageLink && <img src={selectedReward.imageLink} alt="" />}
                  </span>
                  <div>
                    <span>{copy.cumulativeTitle}</span>
                    <h3>{getRewardName(selectedReward)}</h3>
                    <small>{copy.page} {selectedReward.page} · {selectedReward.id.replace('overview-', '').toUpperCase()}</small>
                  </div>
                  <button
                    type="button"
                    className={wishlistSet.has(selectedReward.id) ? 'is-active' : ''}
                    onClick={() => toggleStoredItem(selectedReward.id, wishlistRewards, setWishlistRewards, WISHLIST_STORAGE_KEY)}
                  >
                    {wishlistSet.has(selectedReward.id) ? `★ ${copy.removeWishlist}` : `☆ ${copy.addWishlist}`}
                  </button>
                </div>
                <div className="kord-pass-plan__summary">
                  <div><span>{copy.knownMinimum}</span><strong>{selectedRewardProgress.knownTotal}</strong></div>
                  {renderDocumentTotals(selectedRewardProgress)}
                  {selectedRewardProgress.unverifiedRewards.length > 0 && (
                    <p className="is-warning">{copy.unverifiedWarning} {copy.pendingPrevious}: {selectedRewardProgress.unverifiedRewards.length}.</p>
                  )}
                </div>
              </>
            ) : <p>{copy.selectRewardHint}</p>}
          </section>

          <div className="kord-pass-reward-grid">
            {selectedBattlePassPage.rewards.map((reward) => {
              const claimed = claimedSet.has(reward.id);
              return (
                <article
                  key={reward.id}
                  className={`kord-pass-reward${claimed ? ' is-claimed' : ''}${selectedRewardId === reward.id ? ' is-selected' : ''}`}
                  onClick={() => selectBattlePassReward(reward)}
                >
                  <div className="kord-pass-reward__visual">
                    <img src={reward.imageLink} alt="" loading="lazy" width="560" height="380" />
                    <small>{reward.id.toUpperCase()}</small>
                  </div>
                  <div className="kord-pass-reward__body">
                    <span className="kord-pass-reward__type">{reward.type}</span>
                    <h4>{getRewardName(reward)}</h4>
                    {!reward.nameVerified && (
                      <span className="kord-pass-reward__unverified-name">{copy.namePending}</span>
                    )}
                    {reward.requirements ? (
                      <div className="kord-pass-reward__requirements">
                        {reward.requirements.map(({ documentId, count }) => {
                          const document = documentById.get(documentId);
                          const documentName = language === 'es'
                            ? SPANISH_DOCUMENT_NAMES[documentId] || document?.name
                            : document?.name;
                          return (
                            <span key={documentId} title={documentName}>
                              {document?.imageLink && <img src={document.imageLink} alt="" />}
                              <b>×{count}</b>
                            </span>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="kord-pass-reward__pending">{copy.costPending}</p>
                    )}
                    <div className="kord-pass-reward__actions">
                      <button
                        type="button"
                        className={wishlistSet.has(reward.id) ? 'is-active' : ''}
                        onClick={(event) => {
                          event.stopPropagation();
                          toggleStoredItem(reward.id, wishlistRewards, setWishlistRewards, WISHLIST_STORAGE_KEY);
                        }}
                      >
                        {wishlistSet.has(reward.id) ? '★' : '☆'} {copy.wishlist}
                      </button>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          toggleStoredItem(reward.id, claimedRewards, setClaimedRewards, REWARD_STORAGE_KEY);
                        }}
                      >
                        {claimed ? `✓ ${copy.claimed}` : copy.markClaimed}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="kord-pass-inventory-heading">
            <SectionHeading eyebrow="TERRAGROUP ARCHIVE" title={copy.inventoryTitle} body={copy.inventoryBody} />
          </div>
          <div className="kord-document-progress">
            <span>{copy.collected}</span>
            <strong>{trackedSet.size}/{documents.length}</strong>
            <div><i style={{ width: `${(trackedSet.size / documents.length) * 100}%` }} /></div>
          </div>

          <div className="kord-document-grid">
            {documents.map((document) => {
              const tracked = trackedSet.has(document.id);
              const hasRealImage = document.imageLink && !document.imageLink.includes('unknown-item');
              return (
                <button
                  key={document.id}
                  type="button"
                  className={`kord-document${tracked ? ' is-tracked' : ''}`}
                  onClick={() => toggleStoredItem(
                    document.id,
                    trackedDocuments,
                    setTrackedDocuments,
                    DOCUMENT_STORAGE_KEY
                  )}
                >
                  <span className="kord-document__visual">
                    {hasRealImage ? <img src={document.imageLink} alt="" /> : <b>DOC</b>}
                  </span>
                  <span className="kord-document__content">
                    <span className="kord-document__meta">
                      {document.wildcard ? copy.wildcard : 'BATTLE PASS'}
                    </span>
                    <strong>{language === 'es' ? SPANISH_DOCUMENT_NAMES[document.id] : document.name}</strong>
                    <span className="kord-document__maps">{document.maps.join(' · ')}</span>
                    {document.description && language !== 'es' && (
                      <span className="kord-document__description">{document.description}</span>
                    )}
                  </span>
                  <span className="kord-document__check">{tracked ? '✓' : '+'}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {archive && activeTab === 'achievements' && (
        <section className="kord-section">
          <div className="kord-achievement-grid">
            {achievements.map(item => (
              <article key={item.slug} className="kord-achievement">
                <div className="kord-achievement__icon"><img src={'/images/achievements/seasonal/' + item.slug + '.webp'} alt="" /></div>
                <h3>{item.name}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
          <a className="season-return" href="https://escapefromtarkov.fandom.com/wiki/Achievements">Tarkov Wiki · CC BY-NC-SA ↗</a>
        </section>
      )}

      {!archive && activeTab === 'achievements' && (
        <UntarAchievements selected={selectedSet} configure={() => setActiveTab('modifiers')} />
      )}

      {activeTab === 'maps' && (
        <section className="kord-section kord-maps">
          <SectionHeading eyebrow="FIELD INTELLIGENCE" title={copy.mapsTitle} body={copy.mapsBody} />
          <div className="kord-maps__toolbar">
            <p>{copy.mapsNotice}</p>
            <a href="https://kordmap.wiki/" target="_blank" rel="noreferrer">
              {copy.openMaps}
            </a>
          </div>
          <div className="kord-maps__frame">
            <iframe
              src="https://kordmap.wiki/"
              title={copy.mapsFrameTitle}
              loading="lazy"
              allowFullScreen
            />
          </div>
          <p className="kord-maps__credit">
            Kord Map · Community locations · CC BY-NC-SA 4.0
          </p>
        </section>
      )}

    </main>
  );
}

function SectionHeading({ eyebrow, title, body }) {
  return (
    <header className="kord-section-heading">
      <span>{eyebrow}</span>
      <h2>{title}</h2>
      <p>{body}</p>
    </header>
  );
}

function ModifierGroup({ title, count, children }) {
  return (
    <section className="kord-modifier-group">
      <header><h3>{title}</h3><span>{count}</span></header>
      <div className="kord-modifier-grid">{children}</div>
    </section>
  );
}
