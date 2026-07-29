import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "./api";

export type Role = "EMPLOYER" | "WORKER" | "AGENT" | "ADMIN";

export interface AuthUser {
  id: string;
  name: string;
  roles: Role[];
}

interface AuthContextValue {
  user: AuthUser | null;
  register: (input: {
    phone: string;
    password: string;
    name: string;
    locationName: string;
    language: "en" | "dz";
    roles: Role[];
  }) => Promise<void>;
  login: (phone: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem("ngakhom_user");
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  });

  useEffect(() => {
    if (user) localStorage.setItem("ngakhom_user", JSON.stringify(user));
    else localStorage.removeItem("ngakhom_user");
  }, [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      async register(input) {
        const result = await api<{ token: string; user: AuthUser }>("/auth/register", {
          method: "POST",
          body: JSON.stringify(input),
        });
        localStorage.setItem("ngakhom_token", result.token);
        setUser(result.user);
      },
      async login(phone, password) {
        const result = await api<{ token: string; user: AuthUser }>("/auth/login", {
          method: "POST",
          body: JSON.stringify({ phone, password }),
        });
        localStorage.setItem("ngakhom_token", result.token);
        setUser(result.user);
      },
      logout() {
        localStorage.removeItem("ngakhom_token");
        setUser(null);
      },
    }),
    [user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
