/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, setAccessToken } from "../../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  const clearSession = useCallback(() => { setAccessToken(null); setUser(null); }, []);
  const bootstrap = useCallback(async () => {
    try {
      const refresh = await api.post("/auth/refresh");
      setAccessToken(refresh.data.data.accessToken);
      const current = await api.get("/auth/me");
      setUser(current.data.data);
    } catch { clearSession(); }
    finally { setInitializing(false); }
  }, [clearSession]);

  useEffect(() => { bootstrap(); }, [bootstrap]);
  useEffect(() => { window.addEventListener("auth:expired", clearSession); return () => window.removeEventListener("auth:expired", clearSession); }, [clearSession]);

  const login = useCallback(async (credentials) => {
    const response = await api.post("/auth/login", credentials);
    setAccessToken(response.data.data.accessToken);
    setUser(response.data.data.user);
    return response.data.data.user;
  }, []);
  const logout = useCallback(async () => { try { await api.post("/auth/logout"); } finally { clearSession(); } }, [clearSession]);
  const value = useMemo(() => ({ user, initializing, login, logout, hasPermission: (code) => user?.permissions?.includes(code) ?? false }), [user, initializing, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() { return useContext(AuthContext); }
