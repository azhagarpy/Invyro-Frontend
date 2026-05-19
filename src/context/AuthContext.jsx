/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearAuthToken, getAuthToken, setAuthToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      const token = getAuthToken();
      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const response = await api.authMe();
        if (!active) return;
        setUser(response.user || null);
      } catch {
        clearAuthToken();
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      isSupervisor: user?.role === 'supervisor',
      async login(username, password) {
        const response = await api.authLogin(username, password);
        setAuthToken(response.token);
        setUser(response.user || null);
        return response.user;
      },
      logout() {
        clearAuthToken();
        setUser(null);
      },
      async refresh() {
        const response = await api.authMe();
        setUser(response.user || null);
        return response.user || null;
      },
    }),
    [loading, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
