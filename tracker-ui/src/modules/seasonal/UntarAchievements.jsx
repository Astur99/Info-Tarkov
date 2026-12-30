import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import records from './untarAchievements.json';
import { PERSONAL_MODIFIERS } from './seasonalData';

const storageKey = 'info_tarkov_untar_control_achievements';
const perks = new Map(PERSONAL_MODIFIERS.map(item => [item.id, item]));
const symbols = {
  speedrun: 'M12 6a8 8 0 1 0 .1 0M10 2h4m-2 0v4m0 8 4-4M2 7h3',
  'i-will-survive': 'M2 12h5l3-8 4 16 3-8h5',
  'i-like-your-funny-words': 'M3 4h18v13H9l-5 4v-4H3ZM7 9h10M7 12h6',
  'finders-keepers': 'M3 7h18v14H3ZM8 7V3h8v4M3 12h18m-10 0v3h2v-3',
  'i-feel-quite-hungry': 'M4 3v7h6V3M7 3v18M19 3q-6 4-4 11h4m0-11v18',
  predator: 'M15 3a9 9 0 1 0 6 13A10 10 0 0 1 15 3ZM17 8h5m-2.5-2.5v5',
  resourceful: 'M2 9h20v12H2ZM5 9V4h14v5M2 14h20m-15-2v5m10-5v5',
  'sniper-school-dropout': 'M12 4a8 8 0 1 0 .1 0M12 1v7m0 8v7M1 12h7m8 0h7',
  'injured-hands': 'M2 9h20v6H2ZM9 2h6v20H9Z',
  'arena-champion': 'M6 3h12v5q0 8-6 8T6 8ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 4v5m-5 0h10',
  'easy-start': 'M13 2 4 14h7l-1 8 10-13h-8Z',
  'fit-for-duty': 'M12 2 3 6v6q1 6 9 10 8-4 9-10V6ZM8 12l3 3 5-6',
  'lone-wolf': 'M3 3l6 5h6l6-5-2 13-7 6-7-6ZM7 12l3 2m7-2-3 2m-3 3h2',
  'a-seasons-journey': 'M12 3a9 9 0 1 0 .1 0M16 7l-2 7-7 3 3-7Z',
  'true-hardcore': 'M7 17a8 8 0 1 1 10 0v4H7ZM7 11l3 2m7-2-3 2m-4 5v3m4-3v3',
  keymaster: 'M8 3a5 5 0 1 0 .1 0M12 12l9 9m-6-6 3-3m0 6 3-3',
  'against-all-odds': 'M2 5h20v14H2ZM12 9a3 3 0 1 0 .1 0M5 12h1m12 0h1',
  'rise-from-the-bottom': 'M3 19l9-8 9 8M3 12l9-8 9 8',
  'hunter-of-justice': 'M12 2v19M4 6h16M5 6l-4 9h8ZM19 6l-4 9h8ZM7 21h10',
  'peace-market': 'M3 10h18L18 3H6ZM5 10v11h14V10M10 21v-7h4v7',
  'benefit-of-the-doubt': 'M3 6h13v13H3ZM8 12l4 4L22 4'
};

export default function UntarAchievements({ selected, configure }) {
  const { t } = useTranslation();
  const [done, setDone] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem(storageKey) || '[]')); }
    catch { return new Set(); }
  });
  const positives = PERSONAL_MODIFIERS.filter(p => p.type === 'positive' && selected.has(p.id)).length;
  function toggle(id) {
    const next = new Set(done);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setDone(next);
    localStorage.setItem(storageKey, JSON.stringify([...next]));
  }
  return <section className="kord-section untar-records">
    <h2>{t('seasonPerks.achievements')} · {done.size}/{records.length}</h2>
    <p>{t('seasonGuide.tracking')}</p>
    <button className="untar-action" onClick={configure}>{t('seasonOverview.configure')} →</button>
    {[true, false].map(required => {
      const group = records.filter(r => Boolean(r.mods.length || r.slug === 'a-seasons-journey') === required);
      return <section key={String(required)}>
        <h3>{t(required ? 'seasonGuide.with' : 'seasonGuide.without')} · {group.length}</h3>
        <div className="kord-achievement-grid">
          {group.map(({ slug, mods, id }) => {
            const count = mods.filter(key => selected.has(key)).length;
            const matches = slug === 'a-seasons-journey' ? positives >= 4 && selected.size - positives >= 4
              : count >= (slug === 'fit-for-duty' ? 5 : mods.length) && (slug !== 'true-hardcore' || !positives);
            return <article key={id} className="kord-achievement">
              <header className="kord-achievement__header">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#83caff" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={symbols[slug]} /></svg>
                <button aria-pressed={done.has(id)} onClick={() => toggle(id)}>{done.has(id) ? '✓ ' : '+ '}{t('seasonGuide.done')}</button>
              </header>
              <h3>{t('untarAchievements.' + slug + '.name')}</h3>
              <p>{t('untarAchievements.' + slug + '.body')}</p>
              {required && <div className="untar-conditions">
                {mods.map(key => <span key={key} className={selected.has(key) ? 'picked' : ''}>
                  {selected.has(key) && '✓ '}{perks.get(key).name}
                </span>)}
                {matches && <strong>✓ {t('seasonGuide.matches')}</strong>}
              </div>}
            </article>;
          })}
        </div>
      </section>;
    })}
    <a className="kord-wiki-attribution" href="https://tarkovkit.com/en/seasons/untar-control" target="_blank" rel="noreferrer">TarkovKit · Tarkov.dev ↗</a>
  </section>;
}
