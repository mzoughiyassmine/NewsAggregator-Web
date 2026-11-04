import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { loginAdmin, STORAGE_KEY } from "../services/api";

const ADMIN_ROLE = "ADMIN"; // à adapter si votre enum Role utilise un autre nom

const AuthContext = createContext(null);

function isExpired(token) {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(base64));
    return exp ? exp * 1000 < Date.now() : false;
  } catch {
    return true;
  }
}

function readSession() {
  try {
    const session = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (session?.token && session.role === ADMIN_ROLE && !isExpired(session.token)) {
      return session;
    }
  } catch {
    /* ignoré */
  }
  localStorage.removeItem(STORAGE_KEY);
  return null;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);

  const login = useCallback(async (email, password) => {
    const data = await loginAdmin(email, password);
    // Un compte READER peut s'authentifier côté backend : on le refuse ici
    if (data.role !== ADMIN_ROLE) {
      throw new Error("Accès réservé aux administrateurs.");
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    setSession(data);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({ user: session, isAuthenticated: Boolean(session), login, logout }),
    [session, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth doit être utilisé dans <AuthProvider>");
  return context;
}