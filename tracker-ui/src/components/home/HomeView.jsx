import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/useAuth';
import { supabase } from '../../lib/supabaseClient';
import { APP_VERSION } from '../../data/appVersion';
import LanguageSwitcher from '../layout/LanguageSwitcher';
import OfficialNewsPanel from '../news/OfficialNewsPanel';
import { ENABLE_SEASONAL_MODULE } from '../../config/featureFlags';

import mapasImage from '../../assets/backgrounds/mapas.png';
import kappaCaseImage from '../../assets/backgrounds/kappa.png';
import finalesImage from '../../assets/backgrounds/finales.png';
import bossesImage from '../../assets/backgrounds/bosses.png';
import goonsImage from '../../assets/backgrounds/goons.png';
import fleaImage from '../../assets/backgrounds/flea.png';
import hideoutImage from '../../assets/backgrounds/hideout.png';
import simuladorImage from '../../assets/backgrounds/simulador.png';
import troubleshootingImage from '../../assets/backgrounds/troubleshooting.png';
import prestigeImage from '../../assets/backgrounds/prestigios.png';
import keysImage from '../../assets/backgrounds/llaves.png';
import pmcProfileImage from '../../assets/backgrounds/pmc.png';
import untarControlImage from '../../assets/backgrounds/untar-control.png';

export function NotificationBadge({ count }) {
  if (!count) return null;
  return (
    <span
      style={{
        position: 'absolute',
        top: '-8px',
        right: '-8px',
        minWidth: '18px',
        height: '18px',
        padding: '0 5px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '999px',
        background: '#ffcf66',
        color: '#111',
        border: '1px solid rgba(255,255,255,0.28)',
        fontSize: '0.72rem',
        fontWeight: '900',
        lineHeight: 1,
        boxShadow: '0 0 14px rgba(255,207,102,0.35)'
      }}
    >
      {count > 9 ? '9+' : count}
    </span>
  );
}

function TitleGlowPro() {
  const [relPos, setRelPos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMoveLocal = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setRelPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      className="home-title"
      onMouseMove={handleMouseMoveLocal}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{ position: 'relative', display: 'inline-block', padding: '20px 40px', zIndex: 1, cursor: 'default' }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(circle 180px at ${relPos.x}px ${relPos.y}px, rgba(26, 176, 21, 0.18) 0%, transparent 80%)`,
          pointerEvents: 'none',
          filter: 'blur(30px)',
          opacity: isHovered ? 1 : 0,
          transition: 'opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
          zIndex: 0
        }}
      />
      <h1
        className="home-title-shadow"
        style={{
          fontFamily: "'Rajdhani', sans-serif",
          fontSize: '4.8rem',
          fontWeight: '800',
          letterSpacing: '4px',
          margin: 0,
          textTransform: 'uppercase',
          color: 'rgba(255, 255, 255, 0.08)'
        }}
      >
        Info Tarkov
      </h1>
      <h1
        className="home-title-glow"
        style={{
          fontFamily: "'Rajdhani', sans-serif",
          fontSize: '4.8rem',
          fontWeight: '800',
          letterSpacing: '4px',
          margin: 0,
          textTransform: 'uppercase',
          position: 'absolute',
          top: '20px',
          left: '40px',
          width: 'calc(100% - 80px)',
          color: 'transparent',
          pointerEvents: 'none',
          backgroundImage: `radial-gradient(circle 150px at ${relPos.x}px ${relPos.y}px, rgba(255,255,255,0.95) 0%, rgba(26,176,21,0.5) 45%, transparent 85%)`,
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          opacity: isHovered ? 1 : 0,
          transition: 'opacity 0.4s ease-out',
          zIndex: 2
        }}
      >
        Info Tarkov
      </h1>
    </div>
  );
}

function ModuleCard({ mod, index, onViewChange }) {
  const [isHovered, setIsHovered] = useState(false);
  const delayClass = `delay-${(index % 7) + 1}`;
  const hasBgImage = Boolean(mod.bgImage);
  const isSeasonal = mod.accent === 'seasonal';

  return (
    <div
      className={`fade-in-slide terminal-module-card home-module-card ${delayClass}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => onViewChange(mod.id)}
      style={{
        backgroundColor: 'var(--tk-glass)',
        backdropFilter: 'blur(25px)',
        WebkitBackdropFilter: 'blur(25px)',
        border: `1px solid ${isSeasonal
          ? (isHovered ? 'rgba(66, 153, 225, 0.68)' : 'rgba(66, 153, 225, 0.30)')
          : (isHovered ? 'rgba(26, 176, 21, 0.4)' : 'var(--tk-glass-border)')}`,
        borderRadius: '8px',
        padding: '2.5rem 2.25rem',
        cursor: 'pointer',
        position: 'relative',
        overflow: 'hidden',
        minHeight: '170px',
        backgroundImage: isSeasonal
          ? 'radial-gradient(circle at 90% 20%, rgba(48,130,206,0.16), transparent 46%)'
          : 'none',
        transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        transform: isHovered ? 'translateY(-4px)' : 'translateY(0)',
        boxShadow: isHovered
          ? `0 20px 40px rgba(0,0,0,0.5), 0 0 30px ${isSeasonal ? 'rgba(48,130,206,0.14)' : 'rgba(26,176,21,0.05)'}`
          : '0 4px 12px rgba(0,0,0,0.3)'
      }}
    >
      {hasBgImage && (
        <>
          <div
            className="home-module-card-vignette"
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(90deg, rgba(5,5,6,0.96) 0%, rgba(5,5,6,0.82) 42%, rgba(5,5,6,0.28) 100%)',
              opacity: isHovered ? 1 : 0,
              transition: 'opacity 0.85s cubic-bezier(0.16, 1, 0.3, 1)',
              zIndex: 0
            }}
          />
          <img
            className="home-module-card-image"
            src={mod.bgImage}
            alt=""
            aria-hidden="true"
            style={{
              position: 'absolute',
              right: mod.imagePosition?.right ?? '-45px',
              bottom: mod.imagePosition?.bottom ?? '-25px',
              width: mod.imagePosition?.width ?? '300px',
              maxWidth: mod.imagePosition?.maxWidth ?? '68%',
              opacity: isHovered ? 0.88 : 0,
              transform: isHovered
                ? 'translateX(0) translateY(0) scale(1)'
                : 'translateX(28px) translateY(16px) scale(0.94)',
              filter: `drop-shadow(0 0 30px ${isSeasonal ? 'rgba(49, 130, 206, 0.24)' : 'rgba(255,190,40,0.16)'})`,
              ...(isSeasonal ? {
                maskImage: 'radial-gradient(ellipse 78% 88% at 64% 52%, #000 38%, rgba(0,0,0,0.8) 62%, transparent 100%)',
                WebkitMaskImage: 'radial-gradient(ellipse 78% 88% at 64% 52%, #000 38%, rgba(0,0,0,0.8) 62%, transparent 100%)',
                mixBlendMode: 'screen'
              } : {}),
              transition: 'opacity 1s cubic-bezier(0.16, 1, 0.3, 1), transform 1s cubic-bezier(0.16, 1, 0.3, 1)',
              pointerEvents: 'none',
              zIndex: 1
            }}
          />
          <div
            className="home-module-card-glow"
            style={{
              position: 'absolute',
              right: '-120px',
              bottom: '-120px',
              width: '300px',
              height: '300px',
              background: 'radial-gradient(circle, rgba(255,185,30,0.16) 0%, transparent 68%)',
              opacity: isHovered ? 1 : 0,
              transition: 'opacity 1s ease',
              pointerEvents: 'none',
              zIndex: 1
            }}
          />
        </>
      )}
      <div style={{ position: 'relative', zIndex: 3, maxWidth: hasBgImage ? '68%' : '100%' }}>
        {mod.badge && (
          <span style={{ display: 'block', marginBottom: '0.55rem', color: '#bda465', fontSize: '0.62rem', fontWeight: 900, letterSpacing: '1.5px' }}>
            {mod.badge}
          </span>
        )}
        <h3
          style={{
            color: isHovered ? '#fff' : '#bbb',
            fontFamily: "'Rajdhani', sans-serif",
            marginBottom: '0.75rem',
            fontSize: '1.15rem',
            fontWeight: '700',
            letterSpacing: '1.5px',
            transition: 'color 0.3s'
          }}
        >
          {mod.title}
        </h3>
        <p
          style={{
            color: isHovered ? 'rgba(255,255,255,0.85)' : 'var(--tk-text-muted)',
            fontSize: '0.88rem',
            lineHeight: '1.5',
            fontFamily: "'Rajdhani', sans-serif",
            transition: 'color 0.3s'
          }}
        >
          {mod.desc}
        </p>
      </div>
    </div>
  );
}

export default function HomeView({ reportNotificationCount, adminNotificationCount, markReportsAsSeen, navigateAndRefreshNotifications }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { session, userRole, userProfile, setUserRole, setUserProfile } = useAuth();
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const navigateToView = (view) => {
    navigate(`/${view}`);
  };

  const handleMouseMoveGlobal = (e) => {
    setMousePos({ x: e.clientX, y: e.clientY });
  };

  const modules = [
    { id: 'maps', title: t('home.modules.maps.title'), desc: t('home.modules.maps.desc'), bgImage: mapasImage, imagePosition: { right: '-70px', bottom: '-35px', width: '270px', maxWidth: '64%' } },
    { id: 'kappa', title: t('home.modules.kappa.title'), desc: t('home.modules.kappa.desc'), bgImage: kappaCaseImage, imagePosition: { right: '-50px', bottom: '-30px', width: '270px', maxWidth: '68%' } },
    { id: 'story', title: t('home.modules.story.title'), desc: t('home.modules.story.desc'), bgImage: finalesImage, imagePosition: { right: '-65px', bottom: '-15px', width: '260px', maxWidth: '65%' } },
    { id: 'bosses', title: t('home.modules.bosses.title'), desc: t('home.modules.bosses.desc'), bgImage: bossesImage, imagePosition: { right: '-40px', bottom: '-20px', width: '235px', maxWidth: '58%' } },
    { id: 'goons', title: t('home.modules.goons.title'), desc: t('home.modules.goons.desc'), bgImage: goonsImage, imagePosition: { right: '-10px', bottom: '-20px', width: '250px', maxWidth: '78%' } },
    { id: 'flea', title: t('home.modules.flea.title'), desc: t('home.modules.flea.desc'), bgImage: fleaImage, imagePosition: { right: '-15px', bottom: '5px', width: '150px', maxWidth: '55%' } },
    { id: 'hideout', title: t('home.modules.hideout.title'), desc: t('home.modules.hideout.desc'), bgImage: hideoutImage, imagePosition: { right: '-50px', bottom: '-20px', width: '480px', maxWidth: '52%' } },
    { id: 'simulador', title: t('home.modules.simulator.title'), desc: t('home.modules.simulator.desc'), bgImage: simuladorImage, imagePosition: { right: '-80px', bottom: '-30px', width: '280px', maxWidth: '76%' } },
    { id: 'prestige', title: t('home.modules.prestige.title'), desc: t('home.modules.prestige.desc'), bgImage: prestigeImage, imagePosition: { right: '-15px', bottom: '-15px', width: '160px', maxWidth: '62%' } },
    { id: 'keys', title: t('home.modules.keys.title'), desc: t('home.modules.keys.desc'), bgImage: keysImage, imagePosition: { right: '-30px', bottom: '0px', width: '200px', maxWidth: '62%' } },
    { id: 'pmc-profile', title: t('home.modules.pmcProfile.title'), desc: t('home.modules.pmcProfile.desc'), bgImage: pmcProfileImage, imagePosition: { right: '-10px', bottom: '-100px', width: '180px', maxWidth: '58%' } },
    { id: 'achievements', title: t('home.modules.achievements.title'), desc: t('home.modules.achievements.desc'), badge: t('home.modules.achievements.badge') },
    ...(ENABLE_SEASONAL_MODULE ? [{ id: 'untar-control', title: t('home.modules.untarControl.title'), desc: t('home.modules.untarControl.desc'), badge: t('home.modules.untarControl.badge'), accent: 'seasonal', bgImage: untarControlImage, imagePosition: { right: '0px', bottom: '8px', width: '300px', maxWidth: '66%' } }] : []),
    { id: 'trouble', title: t('home.modules.trouble.title'), desc: t('home.modules.trouble.desc'), bgImage: troubleshootingImage, imagePosition: { right: '-5px', bottom: '0px', width: '130px', maxWidth: '58%' } }
  ];

  return (
    <div
      className="viewport-wrapper"
      onMouseMove={handleMouseMoveGlobal}
      style={{
        minHeight: '100vh',
        width: '100%',
        position: 'relative',
        backgroundImage: `radial-gradient(circle 1000px at ${mousePos.x}px ${mousePos.y}px, rgba(26, 176, 21, 0.018) 0%, rgba(10, 10, 12, 1) 100%)`,
        backgroundAttachment: 'fixed',
        backgroundColor: '#0a0a0c',
        transition: 'background-image 0.2s ease-out'
      }}
    >
      <button
        className="home-fixed-button home-server-button"
        onClick={() => navigate('/server-status')}
        style={{
          position: 'fixed', top: '1.5rem', left: '1.5rem', zIndex: 2000, backgroundColor: 'rgba(255,255,255,0.035)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: '8px', color: 'var(--tk-text-muted)', padding: '0.55rem 0.85rem', fontFamily: "'Rajdhani', sans-serif", fontSize: '0.75rem', fontWeight: '800', letterSpacing: '1.5px', textTransform: 'uppercase', cursor: 'pointer', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', transition: 'all 0.25s ease'
        }}
      >
        {t('home.serverStatus')}
      </button>

      <LanguageSwitcher />

      {session && (
        <button
          className="home-fixed-button home-account-button"
          onClick={() => navigate('/account')}
          style={{
            position: 'fixed', top: '1.5rem', right: '10.5rem', zIndex: 2000, backgroundColor: 'rgba(255,255,255,0.035)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: '8px', color: 'var(--tk-green)', padding: '0.55rem 0.85rem', fontFamily: "'Rajdhani', sans-serif", fontSize: '0.75rem', fontWeight: '900', letterSpacing: '1.2px', textTransform: 'uppercase', cursor: 'pointer', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', transition: 'all 0.25s ease'
          }}
        >
          {t('home.userButton', { username: userProfile?.username || t('home.configureUser') })}
        </button>
      )}

      {session && userRole !== 'admin' && (
        <button
          className="home-fixed-button home-report-button"
          onClick={() => {
            markReportsAsSeen();
            navigate('/messages');
          }}
          style={{
            position: 'fixed', top: '1.5rem', right: '19.5rem', zIndex: 2000, backgroundColor: 'rgba(255,255,255,0.035)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: '8px', color: 'var(--tk-text-muted)', padding: '0.55rem 0.85rem', fontFamily: "'Rajdhani', sans-serif", fontSize: '0.75rem', fontWeight: '900', letterSpacing: '1.2px', textTransform: 'uppercase', cursor: 'pointer', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', transition: 'all 0.25s ease'
          }}
        >
          {t('home.report')}
          <NotificationBadge count={reportNotificationCount} />
        </button>
      )}

      {userRole === 'admin' && (
        <button
          className="home-fixed-button home-admin-button"
          onClick={() => navigateAndRefreshNotifications('admin')}
          style={{
            position: 'fixed', top: '1.5rem', right: '19.5rem', zIndex: 2000, backgroundColor: 'rgba(26,176,21,0.08)', border: '1px solid rgba(26,176,21,0.28)', borderRadius: '8px', color: 'var(--tk-green)', padding: '0.55rem 0.85rem', fontFamily: "'Rajdhani', sans-serif", fontSize: '0.75rem', fontWeight: '900', letterSpacing: '1.2px', textTransform: 'uppercase', cursor: 'pointer', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', transition: 'all 0.25s ease'
          }}
        >
          {t('home.admin')}
          <NotificationBadge count={adminNotificationCount} />
        </button>
      )}

      <button
        className="home-fixed-button home-auth-button"
        onClick={async () => {
          if (session) {
            await supabase.auth.signOut();
            setUserRole(null);
            setUserProfile(null);
            navigate('/');
          } else {
            navigate('/auth');
          }
        }}
        style={{
          position: 'fixed', top: '1.5rem', right: '1.5rem', zIndex: 2000, backgroundColor: 'rgba(255,255,255,0.035)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: '8px', color: session ? 'var(--tk-green)' : 'var(--tk-text-muted)', padding: '0.55rem 0.85rem', fontFamily: "'Rajdhani', sans-serif", fontSize: '0.75rem', fontWeight: '800', letterSpacing: '1.5px', textTransform: 'uppercase', cursor: 'pointer', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', transition: 'all 0.25s ease'
        }}
      >
        {session ? t('home.logout') : t('home.login')}
      </button>

      <div className="home-shell" style={{ padding: '6rem 2rem 10rem 2rem', maxWidth: '1400px', margin: '0 auto' }}>
        <header className="fade-in-slide home-hero" style={{ marginBottom: '6rem', textAlign: 'center' }}>
          <TitleGlowPro />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginTop: '1.5rem' }}>
            <span style={{ width: '7px', height: '7px', backgroundColor: session ? 'var(--tk-green)' : '#ffcf66', borderRadius: '50%', display: 'inline-block', boxShadow: session ? '0 0 10px var(--tk-green)' : '0 0 10px rgba(255,207,102,0.45)' }} />
            <p style={{ color: 'var(--tk-text-muted)', fontSize: '0.85rem', letterSpacing: '2.5px', textTransform: 'uppercase', fontWeight: '600', fontFamily: "'Rajdhani', sans-serif" }}>
              {session ? `${t('home.sessionStarted')}${userRole === 'admin' ? t('home.adminSuffix') : ''}` : t('home.guestMode')}
            </p>
          </div>
        </header>

        <div className="home-module-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
          {modules.map((mod, index) => (
            <ModuleCard key={mod.id} mod={mod} index={index} onViewChange={navigateToView} />
          ))}
        </div>

        <button className="home-credit-button" type="button" onClick={() => navigate('/astur')} style={{ position: 'fixed', bottom: '2.5rem', right: '2.5rem', background: 'transparent', border: 'none', color: 'var(--tk-text-muted)', fontSize: '0.75rem', letterSpacing: '3px', textTransform: 'uppercase', opacity: 0.5, textDecoration: 'none', fontFamily: "'Rajdhani', sans-serif", fontWeight: '700', transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)', zIndex: 1000, borderBottom: '1px solid transparent', padding: '0 0 2px', cursor: 'pointer' }}>BY ASTUR</button>

        <div className="home-footer-actions" style={{ position: 'fixed', bottom: '3.85rem', left: '2.5rem', zIndex: 1000, display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          {[
            { label: t('home.howToUse'), view: 'how-to-use' },
            { label: t('home.about'), view: 'about' },
            { label: t('home.patchNotes'), view: 'changelog' },
            ...(userRole === 'admin' ? [{ label: t('home.dossier'), view: 'project-dossier' }] : [])
          ].map((button) => (
            <button key={button.view} type="button" onClick={() => navigate(`/${button.view}`)} style={{ backgroundColor: 'rgba(255,255,255,0.035)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: '8px', color: 'var(--tk-text-muted)', padding: '0.55rem 0.85rem', fontFamily: "'Rajdhani', sans-serif", fontSize: '0.75rem', fontWeight: '900', letterSpacing: '2px', textTransform: 'uppercase', cursor: 'pointer', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', transition: 'all 0.25s ease' }} onMouseEnter={(e) => { e.currentTarget.style.color = '#fff'; e.currentTarget.style.borderColor = 'rgba(26,176,21,0.3)'; }} onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--tk-text-muted)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.09)'; }}>
              {button.label}
            </button>
          ))}
        </div>

        <OfficialNewsPanel />
        <div className="home-version-label" style={{ position: 'fixed', bottom: '2.35rem', left: '2.5rem', zIndex: 1000, color: 'rgba(255,255,255,0.32)', fontFamily: "'Rajdhani', sans-serif", fontSize: '0.72rem', fontWeight: '900', letterSpacing: '2px', textTransform: 'uppercase', pointerEvents: 'none' }}>
          v{APP_VERSION}
        </div>
      </div>
    </div>
  );
}
