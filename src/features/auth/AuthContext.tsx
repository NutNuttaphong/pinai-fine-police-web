import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  apiFetch,
  getStoredToken,
  refreshAccessToken,
  registerUnauthorizedHandler,
  setStoredToken,
} from '../../shared/api/http';
import { UserProfile } from '../../shared/types/domain';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  login: (officerCode: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const SESSION_HINT_KEY = 'pfp_session_hint';

function hasSessionHint(): boolean {
  try {
    return window.localStorage.getItem(SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

function setSessionHint(active: boolean): void {
  try {
    if (active) {
      window.localStorage.setItem(SESSION_HINT_KEY, '1');
    } else {
      window.localStorage.removeItem(SESSION_HINT_KEY);
    }
  } catch {
    // Ignore storage restriction errors in private browsing
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const clearSessionState = useCallback(() => {
    setSessionHint(false);
    setStoredToken(null);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    registerUnauthorizedHandler(clearSessionState);
    return () => registerUnauthorizedHandler(null);
  }, [clearSessionState]);

  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      try {
        let token = getStoredToken();
        if (!token && hasSessionHint()) {
          token = await refreshAccessToken();
        }
        if (!token) {
          setSessionHint(false);
          return;
        }
        const profile = await apiFetch<UserProfile>('/auth/me');
        if (!cancelled) {
          setUser(profile);
        }
      } catch {
        setSessionHint(false);
        setStoredToken(null);
        if (!cancelled) {
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(
    async (officerCode: string, password: string) => {
      queryClient.clear();
      const res = await apiFetch<{ accessToken: string; user: UserProfile }>(
        '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ officerCode, password }),
        },
      );
      setSessionHint(true);
      setStoredToken(res.accessToken);
      setUser(res.user);
    },
    [queryClient],
  );

  const logout = useCallback(() => {
    void apiFetch('/auth/logout', { method: 'POST' }).catch(() => {});
    setSessionHint(false);
    setStoredToken(null);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
