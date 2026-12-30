"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api, getToken, SESSION_EXPIRED, setToken } from "./api";
import type { Me } from "./types";

type Session = {
  user: Me | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (payload: Record<string, string>) => Promise<void>;
  logout: () => void;
};

const SessionContext = createContext<Session | null>(null);

/** Restores the signed-in user. A rejected token is cleared by the API layer; a network failure keeps it. */
async function restoreUser(): Promise<Me | null> {
  if (!getToken()) return null;
  try {
    return await api<Me>("/api/auth/me");
  } catch {
    return null;
  }
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void restoreUser().then((restored) => {
      setUser(restored);
      setReady(true);
    });
    const endSession = () => setUser(null);
    window.addEventListener(SESSION_EXPIRED, endSession);
    return () => window.removeEventListener(SESSION_EXPIRED, endSession);
  }, []);

  const value = useMemo<Session>(() => {
    async function authenticate(path: string, body: Record<string, string>) {
      const result = await api<{ token: string; user: Me }>(path, { method: "POST", body: JSON.stringify(body) });
      setToken(result.token);
      setUser(result.user);
    }
    return {
      user,
      ready,
      login: (email, password) => authenticate("/api/auth/login", { email, password }),
      signup: (payload) => authenticate("/api/auth/signup", payload),
      logout() {
        setToken(null);
        setUser(null);
      },
    };
  }, [user, ready]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("SessionProvider missing");
  return ctx;
}

/** Viewers read everything and change nothing. The API enforces the same rule. */
export function useCanWrite(): boolean {
  const { user } = useSession();
  return user !== null && user.role !== "VIEWER";
}

export function useCanManage(): boolean {
  const { user } = useSession();
  return user?.role === "OWNER" || user?.role === "ADMIN";
}
