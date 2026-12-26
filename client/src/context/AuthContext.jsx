import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getStoredToken, setStoredToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [capabilities, setCapabilities] = useState({
    database: 'demo-local-json',
    ai: 'demo-rule-agent',
    aiLive: false,
    weather: 'demo-seasonal',
    weatherLive: false,
    demoMode: true,
  });

  const refreshHealth = useCallback(async () => {
    try {
      const res = await api.health();
      if (res?.capabilities) setCapabilities(res.capabilities);
    } catch {
      // Backend might be offline briefly
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      await refreshHealth();
      const token = getStoredToken();
      if (!token) {
        if (active) setLoading(false);
        return;
      }
      try {
        const res = await api.getProfile();
        if (active) setUser(res.user);
      } catch {
        setStoredToken('');
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    hydrate();
    return () => {
      active = false;
    };
  }, [refreshHealth]);

  const login = useCallback(async (email, password) => {
    const res = await api.login({ email, password });
    setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const signup = useCallback(async (payload) => {
    const res = await api.signup(payload);
    setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const loginDemo = useCallback(async () => {
    const res = await api.demoLogin();
    setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    setStoredToken('');
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const res = await api.updateProfile(payload);
    setUser(res.user);
    return res.user;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        capabilities,
        login,
        signup,
        loginDemo,
        logout,
        updateProfile,
        refreshHealth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
