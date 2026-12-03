import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { setUnauthorizedHandler, tokenStore } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(tokenStore.get()));

  const clearSession = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  // Sessão expirada / token revogado → sair
  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  // Recuperar o utilizador ao abrir o site
  useEffect(() => {
    if (!tokenStore.get()) return;
    api
      .get('/me')
      .then(({ data }) => setUser(data))
      .catch(() => clearSession())
      .finally(() => setLoading(false));
  }, [clearSession]);

  const startSession = useCallback(({ access_token, user: u }) => {
    tokenStore.set(access_token);
    setUser(u);
    return u;
  }, []);

  const login = useCallback(
    async (email, password) => startSession((await api.post('/login', { email, password })).data),
    [startSession]
  );

  const register = useCallback(
    async (payload) => startSession((await api.post('/register', payload)).data),
    [startSession]
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/logout');
    } catch {
      /* mesmo que falhe, termina localmente */
    }
    clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({ user, setUser, loading, login, register, logout, isAuthenticated: Boolean(user) }),
    [user, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth tem de ser usado dentro de <AuthProvider>');
  return ctx;
}

/** Página inicial de cada perfil depois de entrar */
export function homePathFor(user) {
  if (!user) return '/';
  if (user.role === 'admin') return '/admin';
  if (user.role === 'instructor') return '/instructor';
  return '/my-courses';
}

/** Áreas reservadas a um perfil (o resto das páginas serve a qualquer conta) */
const AREA_ROLES = [
  ['/admin', ['admin']],
  ['/instructor', ['instructor', 'admin']],
  ['/my-courses', ['student']],
  ['/checkout', ['student']],
];

/**
 * Para onde levar a pessoa depois de entrar.
 * Usa o ?next= só se for um caminho interno que este perfil pode abrir e não for a página inicial;
 * caso contrário vai para a área do perfil (admin → /admin, instrutor → /instructor, estudante → /my-courses).
 */
export function afterLoginPath(user, next) {
  const home = homePathFor(user);
  if (!next || !next.startsWith('/') || next.startsWith('//')) return home;
  const path = next.split(/[?#]/)[0];
  if (path === '/' || path === '/login' || path === '/register') return home;
  const area = AREA_ROLES.find(([prefix]) => path === prefix || path.startsWith(prefix + '/'));
  if (area && !area[1].includes(user.role)) return home;
  return next;
}
