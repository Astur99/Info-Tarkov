import { AuthContext } from './useAuth';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { shouldReloadIdentityForAuthEvent } from '../lib/authState';
import { buildProfileFromSessionMetadata, hydrateGameModePreference } from '../lib/userProfilePreferences';



const loadUserRole = async (session) => {
  if (!session?.user?.id) return null;
  const { data, error } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', session.user.id)
    .maybeSingle();
  if (error) {
    console.error(error);
    return null;
  }
  return data?.role || 'user';
};

const loadUserProfile = async (session) => {
  if (!session?.user?.id) return null;
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('user_id', session.user.id)
    .maybeSingle();
  if (error) {
    console.error(error);
    return buildProfileFromSessionMetadata(session);
  }
  return data || buildProfileFromSessionMetadata(session);
};

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [roleLoading, setRoleLoading] = useState(true);
  const [userProfile, setUserProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const syncSessionData = async (nextSession) => {
      setRoleLoading(true);
      if (!nextSession) {
        setUserRole(null);
        setUserProfile(null);
        setRoleLoading(false);
        return;
      }

      const [role, profile] = await Promise.all([
        loadUserRole(nextSession),
        loadUserProfile(nextSession)
      ]);

      setUserRole(role);
      setUserProfile(profile);
      hydrateGameModePreference(profile, nextSession);
      setRoleLoading(false);
    };

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
      syncSessionData(data.session);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      if (!shouldReloadIdentityForAuthEvent(event)) return;
      window.setTimeout(() => {
        syncSessionData(session);
      }, 0);
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        userRole,
        roleLoading,
        userProfile,
        authLoading,
        setUserRole,
        setUserProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
