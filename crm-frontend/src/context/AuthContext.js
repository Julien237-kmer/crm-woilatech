// src/context/AuthContext.js
import React, { createContext, useContext, useState, useCallback } from 'react';
import { authAPI } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    // Migration sécurité : purge d'un ancien token qui aurait persisté en localStorage.
    // Le token vit désormais uniquement en sessionStorage (effacé à la fermeture de l'onglet).
    localStorage.removeItem('crm_token');
    localStorage.removeItem('crm_user');
    try { return JSON.parse(sessionStorage.getItem('crm_user')); } catch { return null; }
  });

  const login = useCallback(async (email, password) => {
    const { data } = await authAPI.login({ email, password });
    const { token, user: userData } = data.data;
    sessionStorage.setItem('crm_token', token);
    sessionStorage.setItem('crm_user', JSON.stringify(userData));
    setUser(userData);
    return userData;
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem('crm_token');
    sessionStorage.removeItem('crm_user');
    setUser(null);
  }, []);

  const isAdmin    = user?.role === 'ADMIN';
  const isManager  = user?.role === 'MANAGER' || isAdmin;

  return (
    <AuthContext.Provider value={{ user, login, logout, isAdmin, isManager }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return ctx;
};
