"use client";

import { useEffect, useState } from "react";

/** Sign-in state from /api/auth/me. */
export interface AuthState {
  live: boolean;
  configured: boolean;
  login: string | null;
  prs?: boolean;
}

/*
 * One copy of the sign-in state for the whole page, so the header and the report
 * always agree. A sign-in only lasts 8 hours, so it's checked again when the tab
 * comes back into view (at most once a minute), and right away when a request
 * finds that it has ended (recheckAuth).
 */
let current: AuthState | null = null;
let checkedAt = 0;
let pending: Promise<void> | null = null;
const listeners = new Set<(auth: AuthState | null) => void>();

function load(): Promise<void> {
  pending ??= fetch("/api/auth/me", { cache: "no-store" })
    .then((r) => r.json() as Promise<AuthState>)
    .catch(() => null)
    .then((auth) => {
      current = auth;
      checkedAt = Date.now();
      pending = null;
      listeners.forEach((notify) => notify(auth));
    });
  return pending;
}

/** Ask the server again, e.g. after it said the sign-in has expired. Every component updates. */
export function recheckAuth(): void {
  void load();
}

export function useAuth(): AuthState | null {
  const [auth, setAuth] = useState<AuthState | null>(current);

  useEffect(() => {
    listeners.add(setAuth);
    if (current) setAuth(current);
    else void load();
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - checkedAt > 60_000) void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      listeners.delete(setAuth);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return auth;
}
