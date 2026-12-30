import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { supabase } from './lib/supabaseClient';
import { useAuth } from './contexts/useAuth';
import { AuthProvider } from './contexts/AuthContext';
import HomeView from './components/home/HomeView';
import { ENABLE_SEASONAL_MODULE } from './config/featureFlags';
import './index.css';

const Auth = lazy(() => import('./components/auth/Auth'));
const AccountSettings = lazy(() => import('./components/auth/AccountSettings'));
const AdminPanel = lazy(() => import('./components/admin/AdminPanel'));
const AboutView = lazy(() => import('./components/about/AboutView'));
const HowToUseView = lazy(() => import('./components/about/HowToUseView'));
const AsturView = lazy(() => import('./components/about/AsturView'));
const ChangelogView = lazy(() => import('./components/about/ChangelogView'));
const ProjectDossierView = lazy(() => import('./components/about/ProjectDossierView'));
const UserMessages = lazy(() => import('./components/communication/UserMessages'));
const MapsView = lazy(() => import('./modules/maps/MapsView'));
const KappaTree = lazy(() => import('./modules/kappa/KappaTree'));
const StoryDecisions = lazy(() => import('./modules/story/StoryDecisions'));
const BossesIntel = lazy(() => import('./modules/bosses/BossesIntel'));
const GoonsTracker = lazy(() => import('./modules/goons/GoonsTracker'));
const FleaTracker = lazy(() => import('./modules/flea/FleaTracker'));
const HideoutModule = lazy(() => import('./modules/hideout/HideoutModule'));
const ArmorSimulator = lazy(() => import('./modules/armor/ArmorSimulator'));
const PrestigeModule = lazy(() => import('./modules/prestige/PrestigeModule'));
const KeysModule = lazy(() => import('./modules/keys/KeysModule'));
const PmcProfileModule = lazy(() => import('./modules/pmc/PmcProfileModule'));
const AchievementsModule = lazy(() => import('./modules/achievements/AchievementsModule'));
const SeasonalModule = lazy(() => import('./modules/seasonal/KordBreachModule'));
const TroubleshootingView = lazy(() => import('./modules/troubleshooting/TroubleshootingView'));
const ServerStatus = lazy(() => import('./modules/server-status/ServerStatus'));

function LoadingTerminal() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        background: '#0a0a0c',
        color: '#fff',
        fontFamily: "'Rajdhani', sans-serif",
        letterSpacing: '2px'
      }}
    >
      INICIALIZANDO TERMINAL...
    </div>
  );
}

function LazyView({ children }) {
  return <Suspense fallback={<LoadingTerminal />}>{children}</Suspense>;
}

const getUserReportSeenKey = (userId) => `info_tarkov_report_seen_at_${userId}`;

const getTicketLastActivity = (ticket, repliesKey = 'replies') => {
  const replies = ticket?.[repliesKey] || [];
  const latestReply = replies.reduce((latest, reply) => {
    const replyTime = new Date(reply.created_at || 0).getTime();
    return replyTime > latest.time ? { time: replyTime, role: reply.author_role } : latest;
  }, { time: new Date(ticket?.created_at || 0).getTime(), role: 'user' });

  return latestReply;
};

const getClientSessionId = () => {
  const storageKey = 'info_tarkov_client_session_id';
  const saved = localStorage.getItem(storageKey);
  if (saved) return saved;
  const nextId = crypto.randomUUID();
  localStorage.setItem(storageKey, nextId);
  return nextId;
};

function AppShell() {
  const navigate = useNavigate();
  const { session, userRole, userProfile, authLoading, setUserProfile, setUserRole } = useAuth();

  const [adminNotificationCount, setAdminNotificationCount] = useState(0);
  const [reportNotificationCount, setReportNotificationCount] = useState(0);
  const userId = session?.user?.id || null;

  const navigateToView = useCallback((nextView) => {
    const target = nextView === 'home' ? '/' : `/${nextView}`;
    navigate(target);
  }, [navigate]);

  useEffect(() => {
    const clientSessionId = getClientSessionId();
    const trackActivity = async (trackVisit = false) => {
      const userId = session?.user?.id || null;
      if (trackVisit) {
        supabase.from('app_visits').insert({ client_session_id: clientSessionId, user_id: userId }).then(({ error }) => { if (error) console.error(error); });
      }
      const { error } = await supabase.from('app_active_sessions').upsert({ client_session_id: clientSessionId, user_id: userId, last_seen: new Date().toISOString() }, { onConflict: 'client_session_id' });
      if (error) console.error(error);
    };

    trackActivity(true);
    const interval = window.setInterval(() => trackActivity(false), 60000);
    return () => window.clearInterval(interval);
  }, [session?.user?.id]);

  const loadNotificationCounts = useCallback(async () => {
    if (!userId || !userRole) {
      setAdminNotificationCount(0);
      setReportNotificationCount(0);
      return;
    }

    if (userRole === 'admin') {
      const { data, error } = await supabase.rpc('list_admin_feedback');
      if (error) {
        setAdminNotificationCount(0);
        return;
      }
      const needsAdmin = (data || []).filter((ticket) => {
        if (ticket.status === 'closed') return false;
        const latest = getTicketLastActivity(ticket, 'replies');
        return latest.role !== 'admin';
      });
      setAdminNotificationCount(needsAdmin.length);
      setReportNotificationCount(0);
      return;
    }

    const seenAt = Number(localStorage.getItem(getUserReportSeenKey(userId)) || 0);
    const { data, error } = await supabase
      .from('user_feedback')
      .select('id, created_at, feedback_replies(id, author_role, created_at)')
      .is('user_deleted_at', null);

    if (error) {
      setReportNotificationCount(0);
      return;
    }

    const unreadAdminReplies = (data || []).reduce((count, ticket) => {
      const replies = ticket.feedback_replies || [];
      return count + replies.filter((reply) => (
        reply.author_role === 'admin' && new Date(reply.created_at).getTime() > seenAt
      )).length;
    }, 0);

    setReportNotificationCount(unreadAdminReplies);
    setAdminNotificationCount(0);
  }, [userId, userRole]);

  useEffect(() => {
    if (!userId || !userRole) return;
    const initialLoad = window.setTimeout(loadNotificationCounts, 0);
    const interval = window.setInterval(loadNotificationCounts, 45000);
    return () => {
      window.clearTimeout(initialLoad);
      window.clearInterval(interval);
    };
  }, [loadNotificationCounts, userId, userRole]);

  const markReportsAsSeen = useCallback(() => {
    if (!userId) return;
    localStorage.setItem(getUserReportSeenKey(userId), String(Date.now()));
    setReportNotificationCount(0);
  }, [userId]);

  const navigateAndRefreshNotifications = useCallback((view) => {
    navigateToView(view);
    window.setTimeout(loadNotificationCounts, 600);
  }, [loadNotificationCounts, navigateToView]);

  if (authLoading) {
    return <LoadingTerminal />;
  }

  return (
    <Routes>
      <Route path="/" element={<HomeView reportNotificationCount={reportNotificationCount} adminNotificationCount={adminNotificationCount} markReportsAsSeen={markReportsAsSeen} navigateAndRefreshNotifications={navigateAndRefreshNotifications} />} />
      <Route path="/auth" element={<LazyView><Auth onViewChange={navigateToView} /></LazyView>} />
      <Route path="/account" element={<LazyView><AccountSettings onViewChange={navigateToView} session={session} userProfile={userProfile} userRole={userRole} onProfileUpdated={setUserProfile} onAccountDeleted={() => { setUserProfile(null); setUserRole(null); supabase.auth.signOut(); }} /></LazyView>} />
      <Route path="/admin" element={<LazyView><AdminPanel onViewChange={navigateToView} onNotificationsChanged={loadNotificationCounts} /></LazyView>} />
      <Route path="/messages" element={<LazyView><UserMessages onViewChange={navigateToView} onReportsSeen={markReportsAsSeen} onNotificationsChanged={loadNotificationCounts} /></LazyView>} />
      <Route path="/about" element={<LazyView><AboutView onViewChange={navigateToView} /></LazyView>} />
      <Route path="/how-to-use" element={<LazyView><HowToUseView onViewChange={navigateToView} /></LazyView>} />
      <Route path="/astur" element={<LazyView><AsturView onViewChange={navigateToView} /></LazyView>} />
      <Route path="/changelog" element={<LazyView><ChangelogView onViewChange={navigateToView} /></LazyView>} />
      <Route path="/project-dossier" element={<LazyView><ProjectDossierView onViewChange={navigateToView} /></LazyView>} />

      <Route path="/maps" element={<LazyView><MapsView onViewChange={navigateToView} /></LazyView>} />
      <Route path="/kappa" element={<LazyView><KappaTree onViewChange={navigateToView} session={session} userRole={userRole} /></LazyView>} />
      <Route path="/story" element={<LazyView><StoryDecisions onViewChange={navigateToView} /></LazyView>} />
      <Route path="/bosses" element={<LazyView><BossesIntel onViewChange={navigateToView} /></LazyView>} />
      <Route path="/goons" element={<LazyView><GoonsTracker onViewChange={navigateToView} /></LazyView>} />
      <Route path="/flea" element={<LazyView><FleaTracker onViewChange={navigateToView} /></LazyView>} />
      <Route path="/hideout" element={<LazyView><HideoutModule onViewChange={navigateToView} session={session} /></LazyView>} />
      <Route path="/simulador" element={<LazyView><ArmorSimulator onViewChange={navigateToView} /></LazyView>} />
      <Route path="/prestige" element={<LazyView><PrestigeModule onViewChange={navigateToView} /></LazyView>} />
      <Route path="/keys" element={<LazyView><KeysModule onViewChange={navigateToView} /></LazyView>} />
      <Route path="/quest-optimizer" element={<LazyView><KappaTree onViewChange={navigateToView} session={session} userRole={userRole} initialTool="optimizer" /></LazyView>} />
      <Route path="/pmc-profile" element={<LazyView><PmcProfileModule onViewChange={navigateToView} session={session} userProfile={userProfile} /></LazyView>} />
      <Route path="/achievements" element={<LazyView><AchievementsModule onViewChange={navigateToView} /></LazyView>} />
      {ENABLE_SEASONAL_MODULE && <Route path="/kord-breach" element={<Navigate to="/untar-control/kord-breach" replace />} />}
      {ENABLE_SEASONAL_MODULE && <Route path="/untar-control/kord-breach" element={<LazyView><SeasonalModule archive onViewChange={navigateToView} /></LazyView>} />}
      {ENABLE_SEASONAL_MODULE && <Route path="/untar-control" element={<LazyView><SeasonalModule onViewChange={navigateToView} /></LazyView>} />}
      <Route path="/trouble" element={<LazyView><TroubleshootingView onViewChange={navigateToView} /></LazyView>} />
      <Route path="/server-status" element={<LazyView><ServerStatus onViewChange={navigateToView} /></LazyView>} />

      <Route path="*" element={<LazyView><HomeView reportNotificationCount={reportNotificationCount} adminNotificationCount={adminNotificationCount} markReportsAsSeen={markReportsAsSeen} navigateAndRefreshNotifications={navigateAndRefreshNotifications} /></LazyView>} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}
