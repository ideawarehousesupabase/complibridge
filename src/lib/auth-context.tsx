import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getUser, type SessionUser } from "./firebase";

export type { SessionUser };

type AuthCtx = {
  user: SessionUser | null;
  setUser: (u: SessionUser | null) => void;
  logout: () => void;
};
const Ctx = createContext<AuthCtx>({ user: null, setUser: () => {}, logout: () => {} });
const SESSION_KEY = "complibridge_session";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<SessionUser | null>(null);

  const setUser = (u: SessionUser | null) => {
    setUserState(u);
    if (u) localStorage.setItem(SESSION_KEY, JSON.stringify(u));
    else localStorage.removeItem(SESSION_KEY);
  };

  useEffect(() => {
    let saved: SessionUser | null = null;
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch {
      /* ignore */
    }
    // Sessions from the old login code have no id: drop them so the user signs in again.
    if (!saved?.id) {
      localStorage.removeItem(SESSION_KEY);
      return;
    }
    setUserState(saved);
    // Refresh the profile from the store; sign out if the account no longer exists.
    getUser(saved.id)
      .then((fresh) => setUser(fresh))
      .catch(() => {
        /* offline or store unavailable: keep the saved session */
      });
  }, []);

  return <Ctx.Provider value={{ user, setUser, logout: () => setUser(null) }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
