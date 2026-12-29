import { releasePractice } from './practiceDevice.js';
import { performLogout } from './platform';
import { setReloadOwner } from './reloadDraft.js';
import { journalDraftSession } from './journalDraftSession.js';
import { chatDraftSession, coachDraftSession } from '@/lib/chatDraftSession';
import React, { createContext, useState, useContext, useEffect, useCallback, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { AUTH_CHECK_TIMEOUT_MS, withTimeout } from '@/lib/promiseTimeout';
import { shouldRecoverAuthOnOnline } from '@/lib/authRecovery';
import { setQueryCacheOwner } from '@/lib/query-client';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isLoadingPublicSettings] = useState(false); // No longer blocks render
  const [authError, setAuthError] = useState(null);
  const [appPublicSettings] = useState(null);
  const authGeneration = useRef(0);

  const checkAuth = useCallback(async function checkAuth(retryCount = 0, generation = ++authGeneration.current) {
    try {
      setIsLoadingAuth(true);
      setAuthError(null);
      const currentUser = await withTimeout(
        base44.auth.me(),
        AUTH_CHECK_TIMEOUT_MS,
        'Authentication check timed out',
      );
      if (generation !== authGeneration.current) return;
      if (!currentUser?.id || !currentUser?.email) throw Object.assign(new Error('AUTH_REQUIRED'), { status: 401 });
      // Shared query keys predate owner-scoped queries. Clear prior snapshots
      // before making a different authenticated identity visible.
      setQueryCacheOwner(currentUser.id);
      releasePractice(currentUser.id).catch(() => {});
      chatDraftSession.setOwner(currentUser?.id);
      coachDraftSession.setOwner(currentUser?.id);
      setReloadOwner(currentUser.id);
      journalDraftSession.setOwner(currentUser?.id);
      setUser(currentUser);
      setIsAuthenticated(true);
    } catch (error) {
      if (generation !== authGeneration.current) return;
      const status = error?.status || error?.response?.status;

      // Check user_not_registered BEFORE the generic 401/403 guard.
      if (error?.data?.extra_data?.reason === 'user_not_registered') {
        setIsAuthenticated(false);
        setQueryCacheOwner(null);
        releasePractice(null).catch(() => {});
        chatDraftSession.clear();
        coachDraftSession.clear();
        setReloadOwner(null);
        journalDraftSession.clear();
        setUser(null);
        setAuthError({ type: 'user_not_registered', message: 'User not registered for this app' });
        setIsLoadingAuth(false);
        return;
      }

      // After OAuth (Google/social) redirect, the session cookie may not yet
      // be fully committed when checkAuth fires. Retry once after a short delay
      // before treating it as unauthenticated.
      if ((status === 401 || status === 403) && retryCount < 1) {
        await new Promise(resolve => setTimeout(resolve, 800));
        if (generation !== authGeneration.current) return;
        // Await the retry before this attempt's finally releases the route guard.
        return await checkAuth(retryCount + 1, generation);
      }

      setIsAuthenticated(false);

      if (status === 401 || status === 403) {
        setQueryCacheOwner(null);
        releasePractice(null).catch(() => {});
        chatDraftSession.clear();
        coachDraftSession.clear();
        setReloadOwner(null);
        journalDraftSession.clear();
        setUser(null);
        // Custom-auth app: do not invoke Base44's legacy hosted login here.
        // Once loading settles, ProtectedRoute renders the single in-app
        // /login route. Calling redirectToLogin would stack a second auth
        // flow on top of the custom Login page (especially in incognito).
        setIsLoadingAuth(false);
        return;
      }

      if (error?.code === 'PROMISE_TIMEOUT') {
        setAuthError({ type: 'auth_timeout', message: error.message });
        return;
      }

      setAuthError({ type: 'unknown', message: error.message || 'Failed to load app' });
    } finally {
      if (generation === authGeneration.current) setIsLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
    return () => { authGeneration.current++; };
  }, [checkAuth]);

  useEffect(() => {
    if (!shouldRecoverAuthOnOnline(authError)) return undefined;

    const retryWhenOnline = () => {
      if (window.navigator.onLine !== false) {
        checkAuth();
      }
    };

    window.addEventListener('online', retryWhenOnline);
    return () => window.removeEventListener('online', retryWhenOnline);
  }, [authError, checkAuth]);

  const logout = () => {
    authGeneration.current++;
    setQueryCacheOwner(null);
    setUser(null);
    setIsAuthenticated(false);
    performLogout();
  };

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated,
      isLoadingAuth,
      isLoadingPublicSettings,
      authError,
      appPublicSettings,
      logout,
      applyPreferences: (id, patch) => setUser(previous => previous && previous.id === id
        ? { ...previous, preferences: { ...previous.preferences, ...patch } }
        : previous),
      checkAppState: checkAuth
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
