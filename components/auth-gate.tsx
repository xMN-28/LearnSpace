"use client";

import { useEffect, useState } from "react";
import { api,User } from "../lib/api-client";

export type SessionUser=User;

export function AuthGate({ children }: { children: (user: SessionUser) => React.ReactNode }) {
  const [state, setState] = useState<{ loading: boolean; user: SessionUser | null }>({ loading: true, user: null });
  useEffect(() => { api<SessionUser>("/auth/me").then(user=>setState({loading:false,user})).catch(() => window.location.replace("/sign-in?next=/app")); }, []);
  if (state.loading || !state.user) return <main className="auth-loading"><span/><p>Opening your learning space…</p></main>;
  return <>{children(state.user)}</>;
}
