import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../api/client.js';
import AuthContext from './authContext.js';

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('taskflow_user') || 'null');
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('taskflow_token') || '');
  const [user, setUser] = useState(readStoredUser);
  const [isInitializing, setIsInitializing] = useState(Boolean(localStorage.getItem('taskflow_token')));

  useEffect(() => {
    if (!token) return undefined;
    let isActive = true;

    api.get('/auth/me')
      .then(({ data }) => {
        if (isActive) {
          setUser(data.user);
          localStorage.setItem('taskflow_user', JSON.stringify(data.user));
        }
      })
      .catch((error) => {
        if (isActive && error.response?.status === 401) {
          localStorage.removeItem('taskflow_token');
          localStorage.removeItem('taskflow_user');
          setToken('');
          setUser(null);
        }
      })
      .finally(() => {
        if (isActive) setIsInitializing(false);
      });

    return () => { isActive = false; };
  }, [token]);

  const saveSession = useCallback((session) => {
    localStorage.setItem('taskflow_token', session.token);
    localStorage.setItem('taskflow_user', JSON.stringify(session.user));
    setToken(session.token);
    setUser(session.user);
  }, []);

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    saveSession(data);
  }, [saveSession]);

  const register = useCallback(async (details) => {
    const { data } = await api.post('/auth/register', details);
    saveSession(data);
  }, [saveSession]);

  const updateProfile = useCallback(async (details) => {
    const { data } = await api.patch('/auth/me', details);
    const nextUser = data.user;
    localStorage.setItem('taskflow_user', JSON.stringify(nextUser));
    setUser(nextUser);
    return nextUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (token) await api.post('/auth/logout');
    } catch {
      // La session locale est supprimée même si l'API est indisponible.
    } finally {
      localStorage.removeItem('taskflow_token');
      localStorage.removeItem('taskflow_user');
      setToken('');
      setUser(null);
      setIsInitializing(false);
    }
  }, [token]);

  const value = useMemo(() => ({
    token,
    user,
    isInitializing,
    isAuthenticated: Boolean(token),
    login,
    register,
    updateProfile,
    logout,
  }), [token, user, isInitializing, login, register, updateProfile, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

