// src/lib/SessionManager.ts
/**
 * Web port of Android SessionManager.java
 *
 * Responsibilities (identical to Android):
 *   - Track the timestamp of the last user interaction.
 *   - Decide whether the current session is stale (60 minutes).
 *   - Force-clear the session and route to Login when stale,
 *     when the server returns 401, or on explicit manual logout.
 */

export const IDLE_TIMEOUT_MS = 60 * 60 * 1000; // 60 minutes
const STORAGE_KEY = 'library:lastActivityMs';
const PENDING_MSG_KEY = 'library:pendingLogoutMessage';

export type LogoutReason = 'INACTIVITY' | 'UNAUTHORIZED';

const MESSAGES: Record<LogoutReason, string> = {
  INACTIVITY: 'You have been signed out due to inactivity.',
  UNAUTHORIZED: 'Your session has expired. Please sign in again.',
};

// ---- Timestamp operations (mirror Android touch / isExpired) ----

export function touch(): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
  } catch {
    /* storage unavailable – ignore, matches Android's best-effort semantics */
  }
}

export function getLastActivityMs(): number {
  try {
    return Number(localStorage.getItem(STORAGE_KEY) || 0);
  } catch {
    return 0;
  }
}

export function isExpired(): boolean {
  const last = getLastActivityMs();
  if (last <= 0) return false; // no timestamp = nothing to expire
  return Date.now() - last > IDLE_TIMEOUT_MS;
}

export function clearTimestamp(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

// ---- Pending logout message (mirrors prefs.setPendingLogoutMessage) ----

export function setPendingLogoutMessage(reason: LogoutReason): void {
  try {
    sessionStorage.setItem(PENDING_MSG_KEY, MESSAGES[reason]);
  } catch {
    /* ignore */
  }
}

export function consumePendingLogoutMessage(): string | null {
  try {
    const msg = sessionStorage.getItem(PENDING_MSG_KEY);
    if (msg) sessionStorage.removeItem(PENDING_MSG_KEY);
    return msg;
  } catch {
    return null;
  }
}

// ---- Activity listeners (Android equivalent: BaseActivity.touch on user input) ----

let listenersAttached = false;
const ACTIVITY_EVENTS: (keyof WindowEventMap)[] = [
  'mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click',
];

export function attachActivityListeners(): () => void {
  if (typeof window === 'undefined' || listenersAttached) return () => {};
  listenersAttached = true;

  const handler = () => touch();

  ACTIVITY_EVENTS.forEach((evt) =>
    window.addEventListener(evt, handler, { passive: true })
  );

  // Also touch when tab becomes visible again (matches Android onResume).
  const onVisible = () => {
    if (document.visibilityState === 'visible') touch();
  };
  document.addEventListener('visibilitychange', onVisible);

  return () => {
    ACTIVITY_EVENTS.forEach((evt) => window.removeEventListener(evt, handler));
    document.removeEventListener('visibilitychange', onVisible);
    listenersAttached = false;
  };
}

// ---- Force logout (mirrors forceLogout(Context, Reason)) ----
// Note: actual state clearing + navigation lives in AuthContext so we don't
// create a circular import. This mirrors Android where forceLogout() calls
// prefs.logoutAll() and then broadcasts for BaseActivity to react.
export function forceLogout(reason: LogoutReason): void {
  setPendingLogoutMessage(reason);
  // Dispatch event; AuthContext listener clears user + navigates.
  // (Matches Android's ACTION_FORCE_LOGOUT broadcast.)
  window.dispatchEvent(
    new CustomEvent('auth:force-logout', { detail: { reason } })
  );
}