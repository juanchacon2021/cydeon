"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const IDLE_MS = 5 * 60 * 1000; // sign out after 5 minutes without activity
const WARNING_MS = 30 * 1000; // warn during the last 30 seconds
const STORAGE_KEY = "cydeon:last-activity";
const ACTIVITY_EVENTS = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "click"] as const;

function readLastActivity(fallback: number): number {
  try {
    const value = Number(window.localStorage.getItem(STORAGE_KEY));
    return Number.isFinite(value) && value > 0 ? value : fallback;
  } catch {
    return fallback;
  }
}

function writeLastActivity(time: number) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(time));
  } catch {
    // Storage can be blocked; the in-memory value still works for this tab.
  }
}

/**
 * Signs the customer out after 5 idle minutes. The last activity is shared
 * between tabs through localStorage, and the clock is checked against Date.now()
 * so it still works after the computer sleeps.
 */
function IdleLogoutInner() {
  const pathname = usePathname();
  const [loggedIn, setLoggedIn] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const lastRef = useRef(0);
  const leavingRef = useRef(false);

  // Is someone signed in? Checked on load and after every navigation (login, logout).
  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/session", { cache: "no-store", credentials: "same-origin" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!cancelled) setLoggedIn(Boolean(data?.user ?? data?.email ?? data?.name));
      })
      .catch(() => {
        if (!cancelled) setLoggedIn(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  const markActive = useCallback(() => {
    const now = Date.now();
    lastRef.current = now;
    writeLastActivity(now);
    setSecondsLeft(null);
  }, []);

  useEffect(() => {
    if (!loggedIn) return;
    leavingRef.current = false;
    markActive();

    let lastWrite = 0;
    const onActivity = () => {
      const now = Date.now();
      if (now - lastWrite < 1000) return; // throttle noisy events
      lastWrite = now;
      markActive();
    };

    const signOut = async () => {
      if (leavingRef.current) return;
      leavingRef.current = true;
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          credentials: "same-origin",
          redirect: "manual",
        });
      } catch {
        // Even if the request fails, send the visitor to the login page.
      }
      window.location.assign("/login?reason=idle");
    };

    const check = () => {
      const idle = Date.now() - readLastActivity(lastRef.current);
      if (idle >= IDLE_MS) {
        void signOut();
      } else if (idle >= IDLE_MS - WARNING_MS) {
        setSecondsLeft(Math.ceil((IDLE_MS - idle) / 1000));
      } else {
        setSecondsLeft(null);
      }
    };

    for (const name of ACTIVITY_EVENTS) window.addEventListener(name, onActivity, { passive: true });
    document.addEventListener("visibilitychange", check);
    const timer = window.setInterval(check, 1000);

    return () => {
      for (const name of ACTIVITY_EVENTS) window.removeEventListener(name, onActivity);
      document.removeEventListener("visibilitychange", check);
      window.clearInterval(timer);
    };
  }, [loggedIn, markActive]);

  if (!loggedIn || secondsLeft === null) return null;

  return (
    <div
      role="alertdialog"
      aria-labelledby="idle-title"
      className="fixed bottom-6 left-1/2 z-[200] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 border border-goldline bg-surface p-5 shadow-2xl"
    >
      <h2 id="idle-title" className="font-serif text-xl text-cream">
        ¿Sigues ahí?
      </h2>
      <p className="mt-2 text-sm text-gray">
        Por seguridad, cerraremos tu sesión en {secondsLeft} s por inactividad.
      </p>
      <button
        type="button"
        onClick={markActive}
        className="btn btn-solid mt-4 h-10 w-full justify-center text-[11px]"
      >
        Seguir conectado
      </button>
    </div>
  );
}

// usePathname() needs a Suspense boundary under Cache Components, so it lives here
// and app/layout.tsx can render <IdleLogout /> directly.
export function IdleLogout() {
  return (
    <Suspense fallback={null}>
      <IdleLogoutInner />
    </Suspense>
  );
}