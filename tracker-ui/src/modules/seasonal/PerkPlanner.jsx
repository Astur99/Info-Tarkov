import oldSpanish from './kordEffects.es.json';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { PERSONAL_MODIFIERS as oldPerks, GLOBAL_MODIFIERS as oldRules } from './kordData';
import { budget, conflicts, encodePlan, goals, perks, presets, progress, randomPlan, related } from './perkRules.js';
import './perk-planner.css';

const previous = new Map(oldPerks.map(p => [p.id, p]));
const unchanged = new Set(['lucky', 'unlucky']);
const signed = n => n > 0 ? '+' + n : String(n);
const normalize = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const implications = new Map([...perks.keys()].map(id => {
  const selected = new Set([id]);
  return [id, {
    requires: goals.filter(g => g.mods.includes(id)),
    prevents: goals.filter(g => progress(g, selected).blocked)
  }];
}));

export default function PerkPlanner({ selected, change, skipped, shared, showAchievements }) {
  const { t, i18n } = useTranslation();
  const label = key => t('planner.' + key);
  const name = id => label('names.' + id);
  const effect = id => t('seasonPerks.effects.' + id);
  const spanish = i18n.language.startsWith('es');
  const oldEffect = p => spanish ? oldSpanish[p.id] : p.effect;
  const goalName = g => t('untarAchievements.' + g.slug + '.name');
  const [query, setQuery] = useState('');
  const [compact, setCompact] = useState(false);
  const [sort, setSort] = useState('order');
  const [reverse, setReverse] = useState(false);
  const [undo, setUndo] = useState(null);
  const [message, setMessage] = useState('');
  const [manual, setManual] = useState('');
  const [preview, setPreview] = useState('solo');
  const ids = [...selected];
  const { gained, spent, balance } = budget(ids);
  const results = goals.map(goal => ({ goal, ...progress(goal, selected) }));
  const total = results.filter(r => r.matches).length;
  const summary = label('progress') + ' · ' + total + '/' + results.length;
  const names = items => items.map(name).join(', ');
  const filtered = [...perks.values()].filter(p =>
    normalize([name(p.id), p.name, effect(p.id)].join(' ')).includes(normalize(query.trim())));
  if (sort !== 'order') filtered.sort((a, b) => (reverse ? -1 : 1) * (sort === 'points'
    ? Math.abs(a.points) - Math.abs(b.points) : name(a.id).localeCompare(name(b.id), i18n.language)));

  function apply(next) {
    setUndo(ids);
    setMessage(change(next) ? '' : label('storage'));
    setManual('');
  }
  function toggle(id) {
    if (selected.has(id)) apply(ids.filter(item => item !== id));
    else if (!conflicts(id, selected).length) apply([...ids, id]);
  }
  async function copy(link) {
    const url = new URL('/untar-control', window.location.origin);
    url.searchParams.set('plan', encodePlan(ids));
    const text = link ? url.href : ['UNTAR CONTROL · ' + t('seasonPerks.balance') + ' ' + signed(balance),
      ...ids.map(id => signed(perks.get(id).points) + ' ' + name(id)), summary].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setManual('');
      setMessage(label('copied'));
    } catch {
      setManual(text);
      setMessage('');
    }
  }

  function card({ id, icon, points, type }) {
    const active = selected.has(id);
    const blockers = conflicts(id, selected);
    const blocked = blockers.length > 0;
    const { requires, prevents } = implications.get(id);
    const info = [
      related(id).length && label('blocked') + ' · ' + names(related(id)),
      requires.length && label('required') + ' · ' + requires.map(goalName).join(', '),
      prevents.length && label('prevents') + ' · ' + prevents.map(goalName).join(', ')
    ].filter(Boolean);
    return <article className="pp-card" key={id}>
      <button className={'kord-modifier kord-modifier--' + type + (active ? ' is-selected' : '')}
        aria-pressed={active} disabled={blocked} onClick={() => toggle(id)}
        title={[effect(id), ...info].join('\n')}>
        <span className="kord-modifier__icon"><img src={icon} alt="" /></span>
        <span className="kord-modifier__body">
          <span className="kord-modifier__topline">
            <strong>{active && '✓ '}{name(id)}</strong><span>{signed(points)}</span>
          </span>
          {!compact && <span className="kord-modifier__effect">{effect(id)}</span>}
          {blocked && <span className="pp-warning">{label('blocked')} · {names(blockers)}</span>}
        </span>
      </button>
      <details>
        <summary>{label('details')}{requires.length > 0 && ' · ' + requires.length}</summary>
        {compact && <p>{effect(id)}</p>}
        {info.map(line => <p key={line}>{line}</p>)}
        {previous.has(id) ? !unchanged.has(id) && <p>KORD · {signed(previous.get(id).points)} · {oldEffect(previous.get(id))}</p>
          : <p>UNTAR · {label('new')}</p>}
      </details>
    </article>;
  }

  return <div className={'pp' + (compact ? ' pp-small' : '')}>
    <div className={'kord-balance ' + (balance < 0 ? 'is-invalid' : 'is-valid')}>
      <div><span>{t('seasonPerks.balance')}</span><strong>{signed(balance)}</strong></div>
      <p role="status">{t('seasonPerks.' + (balance < 0 ? 'invalid' : 'valid'))} · {label('gained')} {gained} · {label('spent')} {spent}</p>
      <button onClick={() => document.getElementById('plan-tools')?.scrollIntoView()}>{label('selected')} {ids.length} · {total}/{goals.length}</button>
    </div>
    <div id="plan-tools" className="pp-tools">
      <button onClick={() => apply(randomPlan())}>{label('random')}</button>
      <button onClick={() => copy(false)}>{label('copy')}</button>
      <button onClick={() => copy(true)}>{label('link')}</button>
      <button disabled={!ids.length} onClick={() => apply([])}>{t('seasonPerks.reset')}</button>
      <button disabled={!undo} onClick={() => apply(undo)}>{label('undo')}</button>
      {shared && <button onClick={() => apply(ids)}>{label('save')}</button>}
      <span role="status">{message}</span>
    </div>
    {manual && <textarea readOnly value={manual} onFocus={e => e.target.select()} aria-label={label('copy')} />}
    {skipped.length > 0 && <p className="pp-warning">{label('skipped')} · {skipped.map(id => perks.has(id) ? name(id) : '?').join(', ')}</p>}
    <div className="pp-picks">{ids.map(id => <button key={id} onClick={() => toggle(id)}>
      {name(id)} {signed(perks.get(id).points)} ×
    </button>)}</div>
    <details className="pp-panel">
      <summary>{summary}</summary>
      <button onClick={showAchievements}>{label('details')} ↗</button>
      <div className="pp-grid">{results.map(({goal, count, needed, blocked, matches}) =>
        <details key={goal.slug} className={blocked ? 'pp-denied' : matches ? 'pp-ready' : ''}>
          <summary>{goalName(goal)} · {count}/{needed} {blocked ? '✕' : matches ? '✓' : ''}</summary>
          <p>{t('untarAchievements.' + goal.slug + '.body')}</p>
          {goal.mods.map(id => <button key={id} onClick={() => toggle(id)} disabled={!!conflicts(id, selected).length}
            aria-pressed={selected.has(id)}>{selected.has(id) ? '✓ ' : ''}{name(id)}</button>)}
        </details>)}</div>
    </details>
    <details className="pp-panel">
      <summary>{label('presets')}</summary>
      <div className="pp-tools">{Object.keys(presets).map(key =>
        <button key={key} aria-pressed={preview === key} onClick={() => setPreview(key)}>{label(key)}</button>)}</div>
      {['positive','negative'].map(type => {
        const part = presets[preview].filter(id => perks.get(id).type === type);
        return <p key={type}><b>{t('seasonPerks.' + type)} {signed(budget(part).balance)}</b> · {names(part)}</p>;
      })}
      {spanish && <p>{{
        solo: 'Combina progreso en solitario y protección frente a hemorragias. Renuncias a las incursiones Scav.',
        squad: 'Aprovecha la experiencia en grupo y la capacidad de carga adicional para extraer con más botín.',
        close: 'Prioriza la carrera y la resistencia a fracturas. Lleva bebida para compensar la sed.',
        sniper: 'Mejora los fusiles de cerrojo y reduce el ruido al desplazarte entre arbustos.',
        loot: 'Abre más cerraduras y protege el botín con el contenedor Épsilon X.',
        hideout: 'Adelanta la construcción y la mejora de habilidades sin perder las incursiones Scav.'
      }[preview]}</p>}
      <button onClick={() => { apply(presets[preview]); setQuery(''); }}>{label('apply')}</button>
    </details>
    <div className="pp-tools pp-search">
      <input type="search" aria-label={label('search')} placeholder={label('search')} value={query} onChange={e => setQuery(e.target.value)} />
      <button aria-pressed={compact} onClick={() => setCompact(!compact)}>{label('compact')}</button>
      {['order','points','name'].map(key => <button key={key} aria-pressed={sort === key}
        onClick={() => { setReverse(key === sort && !reverse); setSort(key); }}>
        {label(key)}{sort === key && key !== 'order' && (reverse ? ' ↓' : ' ↑')}
      </button>)}
    </div>
    {!filtered.length && <p>{label('empty')}</p>}
    {['positive','negative'].map(type => {
      const group = filtered.filter(p => p.type === type);
      return group.length > 0 && <section key={type} className="kord-modifier-group">
        <header><h3>{t('seasonPerks.' + type)}</h3><span>{group.length}</span></header>
        <div className="kord-modifier-grid">{group.map(card)}</div>
      </section>;
    })}
    <details className="pp-panel">
      <summary>{label('changes')}</summary>
      <Link to="/untar-control/kord-breach">KORD BREACH ↗</Link>
      <p>{label('removed')} · {oldRules.filter(p => p.id !== 'no-insurance').map(p => p.name).join(', ')}</p>
      <p>{label('new')} · {names([...perks.keys()].filter(id => !previous.has(id)))}</p>
      {[...previous.values()].filter(p => !unchanged.has(p.id)).map(p =>
        <details key={p.id}><summary>{name(p.id)} · {signed(p.points)} → {signed(perks.get(p.id).points)}</summary>
          <p>KORD · {oldEffect(p)}</p><p>UNTAR · {effect(p.id)}</p>
        </details>)}
    </details>
    <a className="kord-wiki-attribution" href="https://tarkovkit.com/es/seasons/untar-control/modifiers" target="_blank" rel="noreferrer">TarkovKit · Tarkov.dev ↗</a>
  </div>;
}
