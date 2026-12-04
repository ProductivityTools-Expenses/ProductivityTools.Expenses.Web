import { isJwtExpired } from "jwt-check-expiration";
import { auth } from "./firebase";

export async function waitForAuthReady(): Promise<void> {
  if (typeof auth.authStateReady === "function") {
    await auth.authStateReady();
  }
}

export function isTokenExpired(token?: string | null): boolean {
  const t = token ?? localStorage.getItem("token");
  if (!t) return true;
  try {
    return isJwtExpired(t);
  } catch {
    return true;
  }
}

/**
 * Returns a valid (non-expired) Firebase ID token, refreshing via Firebase Auth
 * if the stored token is missing or expired.
 */
export async function getValidToken(forceRefresh = false): Promise<string | null> {
  const cached = localStorage.getItem("token");
  if (!forceRefresh && cached && !isTokenExpired(cached)) {
    return cached;
  }

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return cached;
  }

  await waitForAuthReady();
  const currentUser = auth.currentUser;
  if (!currentUser) {
    return null;
  }

  const freshToken = await currentUser.getIdToken(
    forceRefresh || isTokenExpired(cached)
  );
  if (freshToken) {
    localStorage.setItem("token", freshToken);
    localStorage.setItem("tokenRefreshTime", new Date().toISOString());
  }
  return freshToken;
}
