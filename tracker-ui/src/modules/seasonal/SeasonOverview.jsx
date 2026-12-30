import fuelSnapshot from './fuelSnapshot';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GLOBAL_MODIFIERS, PERSONAL_MODIFIERS } from './seasonalData';

const officialPage = 'https://www.escapefromtarkov.com/untar-control';
const assets = '/images/untar-control';

// The official showcase groups seasonal task and pass rewards without level requirements.
const rewards = [
  { id: 'dogtag-untar', key: 'dogtag' },
  { id: 'weapon-famas', name: 'FAMAS' },
  { id: 'customization-den-bear', name: 'Den · BEAR' },
  { id: 'value-tarcoins', name: 'TarCoins' },
  { id: 'plate-carrier-fcpc-black', name: 'FCPC Black' },
  { id: 'storage-plates-case', key: 'plates' },
  { id: 'weapon-hk-g3', name: 'HK G3' },
  { id: 'storage-ammo-case', key: 'ammo' },
  { id: 'top-veteran', key: 'top', set: 'Veteran' },
  { id: 'pants-veteran', key: 'pants', set: 'Veteran' },
  { id: 'top-canadian', key: 'top', set: 'Canadian' },
  { id: 'pants-canadian', key: 'pants', set: 'Canadian' },
  { id: 'customization-pliskin-usec', name: 'Pliskin · USEC' },
  { id: 'menu-background-untar', key: 'background' },
  { id: 'hideout-tag-untar', key: 'tag' },
  { id: 'hideout-customization-untar', key: 'hideout' }
];
const pageSize = 4;
const pageCount = Math.ceil(rewards.length / pageSize);

function RewardGallery() {
  const { t } = useTranslation(undefined, { keyPrefix: 'seasonOverview' });
  const [page, setPage] = useState(0);
  const galleryRef = useRef(null);
  const currentPage = useRef(0);
  const changePage = (delta) => {
    const gallery = galleryRef.current;
    const next = (currentPage.current + delta + pageCount) % pageCount;
    currentPage.current = next;
    gallery.scrollTo({
      left: next * gallery.clientWidth,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    });
  };

  useEffect(() => {
    const gallery = galleryRef.current;
    let width = gallery.clientWidth;
    const observer = new ResizeObserver(() => {
      if (gallery.clientWidth === width) return;
      width = gallery.clientWidth;
      gallery.scrollTo({ left: currentPage.current * width, behavior: 'instant' });
    });
    observer.observe(gallery);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="untar-rewards">
      <header>
        <h3>{t('rewards')}</h3>
        <div>
          <button type="button" aria-label={t('previous')} onClick={() => changePage(-1)}>←</button>
          <span aria-live="polite">{page + 1} / {pageCount}</span>
          <button type="button" aria-label={t('next')} onClick={() => changePage(1)}>→</button>
        </div>
      </header>
      <div
        ref={galleryRef}
        className="untar-gallery-scroll"
        role="region"
        aria-label={t('rewards')}
        tabIndex={0}
        onScroll={(event) => {
          const gallery = event.currentTarget;
          setPage(Math.max(0, Math.min(pageCount - 1, Math.round(gallery.scrollLeft / gallery.clientWidth))));
        }}
        onScrollEnd={(event) => {
          currentPage.current = Math.max(0, Math.min(pageCount - 1,
            Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth)));
        }}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          changePage(event.key === 'ArrowRight' ? 1 : -1);
        }}
      >
        {Array.from({ length: pageCount }, (_, index) => (
          <div className="untar-gallery" key={index} aria-hidden={page !== index}>
            {rewards.slice(index * pageSize, (index + 1) * pageSize).map(({ id, name, key, set }) => (
              <figure key={id}>
                <img src={`${assets}/rewards/${id}.webp`} loading="lazy" alt="" />
                <figcaption>{name || t(`items.${key}`, { set })}</figcaption>
              </figure>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

// Million litres, change to offer limit, commission, message lifetime.
const milestones = [
  [8, '1', 15, 24], [12, '+1', 12, 32], [15, '—', 10, 48],
  [20, '+1', 8, 60], [25, '—', 6, 72], [30, '+1', 3, null]
];

function FuelCounter() {
  const { t, i18n } = useTranslation(undefined, { keyPrefix: 'seasonOverview' });
  const [reading, setReading] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let busy = false;
    async function refresh() {
      if (document.hidden || busy) return;
      busy = true;
      try {
        const response = await fetch('/api/untar-fuel', {
          cache: 'no-store', signal: AbortSignal.timeout(12000)
        });
        if (!response.ok) throw new Error('Fuel unavailable');
        const data = await response.json();
        if (!Number.isSafeInteger(data.liters) || data.liters < 0 ||
            !Number.isFinite(new Date(data.checkedAt).getTime())) throw new Error('Invalid reading');
        if (active) {
          setReading(previous => previous?.checkedAt > data.checkedAt ? previous : data);
          setFailed(data.archived || Date.now() - data.checkedAt > (6 * 60 + 15) * 60000);
        }
      } catch {
        if (active) {
          setFailed(true);
          setReading(previous => previous ?? fuelSnapshot);
        }
      } finally {
        busy = false;
      }
    }
    refresh();
    const timer = setInterval(refresh, 5 * 60000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  const locale = i18n.resolvedLanguage;
  const next = milestones.find(([goal]) => goal * 1e6 > reading?.liters);
  return (<>
    <div className="untar-reading" role="status">
      {reading && (
        <>
          <strong>{reading.liters.toLocaleString(locale)} L</strong>
          {next && <progress aria-label={t('mission')} value={reading.liters} max={next[0] * 1e6} />}
          <span>{t('checked')} (6 h) · {new Date(reading.checkedAt).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' })}</span>
        </>
      )}
      {failed && <span className="untar-reading__error">{t('fuelError')}</span>}
      {!reading && !failed && <span>{t('fuelLoading')}</span>}
    </div>
        <a className="untar-action" href="https://www.escapefromtarkov.com/counter/untar-control" target="_blank" rel="noreferrer">
          {t('counter')} <span aria-hidden="true">↗</span>
        </a>
    <details className="untar-goals">
      <summary>{t('fuelDetails')}{reading && next && ' · ' + (reading.liters / (next[0] * 1e6)).toLocaleString(locale, { style: 'percent', maximumFractionDigits: 1 }) + ' · ' + (next[0] * 1e6).toLocaleString(locale) + ' L'}</summary>
      {reading?.three != null && <p>3 L × {reading.three.toLocaleString(locale)} · 5 L × {reading.five.toLocaleString(locale)}</p>}
      <table>
        <thead><tr><th>L</th><th>{t('offers')}</th><th>{t('fee')}</th><th>{t('mail')}</th></tr></thead>
        <tbody>{milestones.map(([goal, limit, fee, hours]) =>
          <tr key={goal} className={next?.[0] === goal ? 'next' : ''}>
            <th scope="row">{reading?.liters >= goal * 1e6 ? '✓ ' : next?.[0] === goal ? '→ ' : ''}{goal} M</th>
            <td>{limit}</td><td>{fee}%</td><td>{hours ? hours + ' h' : '?'}</td>
          </tr>)}</tbody>
      </table>
    </details>
  </>);
}

function FuelIcon() {
  return (
    <svg viewBox="0 0 48 48" width="46" height="46" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d="M7 17 20 7h17q4 0 4 4v30H7zM11 13l-3-4 7-5 3 4M20 14l4-3h12v3z" />
      <path d="M13 21l7 6v4l-7 5m22-15-7 6v4l7 5M20 27h8m-8 4h8" />
    </svg>
  );
}

export default function SeasonOverview({ onConfigure }) {
  const { t, i18n } = useTranslation(undefined, { keyPrefix: 'seasonOverview' });
  return (
    <section className="kord-section untar-brief">
      <aside className="untar-fuel">
        <FuelIcon />
        <div>
          <span className="untar-label">{t('mission')}</span>
          <h2>{t('fuel')}</h2>
          <p>{t('market')}</p>
        </div>
        <FuelCounter />

      </aside>

      <section className="untar-pmc">
        <img src={`${assets}/pmc.webp`} alt="" />
        <div>
          <span className="untar-label">01 / {t('seasonal')}</span>
          <h2>{t('character')}</h2>
          <p>{t('start')}</p>
          <h3>{t('faction')}</h3>
          <p>{t('rules')}</p>
        <p>{i18n.t('seasonGuide.raid')}</p>
          <p>{t('exclusives')}</p>
        </div>
      </section>

      <section className="untar-build">
        <span className="untar-label">02 / {t('seasonal')}</span>
        <h2>{t('setup')}</h2>
        <div className="untar-options">
          {['global', 'personal', 'random'].map((option, index) => (
            <article key={option}>
              <span aria-hidden="true">{[GLOBAL_MODIFIERS.length, PERSONAL_MODIFIERS.length, '↝'][index]}</span>
              <div>
                <h3>{t(option)}</h3>
                <p>{t(`${option}Body`)}</p>
              </div>
            </article>
          ))}
        </div>
        <button type="button" className="untar-action" onClick={onConfigure}>{t('configure')} <span aria-hidden="true">→</span></button>
      </section>

      <section className="untar-pass">
        <span className="untar-label">03 / PvE · PvP · {t('seasonal')}</span>
        <h2>{t('pass')}</h2>
        <p>{t('progress')}</p>
        <p>{i18n.t('seasonGuide.docs')}</p>
        <RewardGallery />
        <div className="untar-docs">
          <div><h3>{t('documents')}</h3><p>{t('universal')}</p></div>
          <div><h3>{t('archive')}</h3><p>{t('kord')}</p></div>
        </div>
      </section>

      <section className="untar-woods">
        <span className="untar-label">04 / PvE · PvP · {t('seasonal')}</span>
        <h2>End of the Line</h2>
        <p>{t('woods')}</p>
        <p>{i18n.t('seasonGuide.guide')}</p>
        <h3>Povodyr</h3>
        <p>{t('boss')}</p>
      </section>

      <footer>
        <div className="untar-credits">
          <span>© Battlestate Games</span>
          <span aria-hidden="true">·</span>
          <span className="untar-credits__author">InfoTarkov <span>by Astur</span></span>
        </div>
        <a href={`${officialPage}#new-season`} target="_blank" rel="noreferrer">{t('source')} ↗</a>
      </footer>
    </section>
  );
}
