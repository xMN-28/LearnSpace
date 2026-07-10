"use client";

import { useEffect, useState } from "react";

export interface SessionUser { id: string; username: string; email: string; displayName: string }

export function AuthGate({ children }: { children: (user: SessionUser) => React.ReactNode }) {
  const [state, setState] = useState<{ loading: boolean; user: SessionUser | null }>({ loading: true, user: null });
  useEffect(() => { fetch("/api/auth/me", { credentials: "include" }).then(async (response) => {
    if (!response.ok) { window.location.replace("/sign-in?next=/app"); return; }
    const payload = await response.json() as { user: SessionUser }; setState({ loading: false, user: payload.user });
  }).catch(() => window.location.replace("/sign-in?next=/app")); }, []);
  if (state.loading || !state.user) return <main className="auth-loading"><span/><p>Opening your learning space…</p></main>;
  return <>{children(state.user)}</>;
}

