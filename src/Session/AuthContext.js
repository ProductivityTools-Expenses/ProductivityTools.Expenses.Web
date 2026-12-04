import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { isJwtExpired } from "jwt-check-expiration";
import { auth } from "./firebase";
import { report } from "./activity";

const AuthContext = createContext({
  user: null,
  tokenRefreshTime: null,
  refreshToken: async () => null,
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [tokenRefreshTime, setTokenRefreshTime] = useState(() => {
    const stored = localStorage.getItem("tokenRefreshTime");
    return stored ? new Date(stored) : null;
  });

  const refreshToken = useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return localStorage.getItem("token");
    }
    const currentUser = auth.currentUser;
    if (currentUser) {
      const token = await currentUser.getIdToken(true);
      const now = new Date();
      localStorage.setItem("token", token);
      localStorage.setItem("tokenRefreshTime", now.toISOString());
      setTokenRefreshTime(now);
      return token;
    }
    return null;
  }, []);

  useEffect(() => {
    const unsubscribe = auth.onIdTokenChanged(async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setTokenRefreshTime(null);
        localStorage.removeItem("token");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("tokenRefreshTime");
        localStorage.removeItem("cachedUserEmail");
      } else {
        setUser(firebaseUser);
        if (firebaseUser.email) {
          localStorage.setItem("cachedUserEmail", firebaseUser.email);
        }
        if (typeof navigator !== "undefined" && !navigator.onLine) {
          return;
        }
        try {
          const token = await firebaseUser.getIdToken();
          let expired = false;
          try {
            expired = isJwtExpired(token);
          } catch {
            expired = true;
          }

          if (expired) {
            await refreshToken();
          } else {
            localStorage.setItem("token", token);
            localStorage.setItem("refreshToken", firebaseUser.refreshToken);
            const tokenResult = await firebaseUser.getIdTokenResult();
            const issuedAt = tokenResult?.claims?.iat
              ? new Date(Number(tokenResult.claims.iat) * 1000)
              : new Date();
            localStorage.setItem("tokenRefreshTime", issuedAt.toISOString());
            setTokenRefreshTime(issuedAt);
            report({ level: "success", text: "Session active" });
          }
        } catch (err) {
          console.warn("Token check skipped:", err);
        }
      }
    });

    return () => unsubscribe();
  }, [refreshToken]);

  useEffect(() => {
    const checkAndRefreshIfNeeded = async () => {
      if (typeof navigator !== "undefined" && !navigator.onLine) return;
      const currentUser = auth.currentUser;
      if (!currentUser) return;

      const token = localStorage.getItem("token");
      let shouldRefresh = !token;

      if (token) {
        try {
          if (isJwtExpired(token)) {
            shouldRefresh = true;
          } else {
            const tokenResult = await currentUser.getIdTokenResult();
            const expMs = tokenResult?.claims?.exp
              ? Number(tokenResult.claims.exp) * 1000
              : 0;
            // Proactively refresh if less than 15 minutes remain (long-living session)
            if (expMs && expMs - Date.now() < 15 * 60 * 1000) {
              shouldRefresh = true;
            }
          }
        } catch {
          shouldRefresh = true;
        }
      }

      if (shouldRefresh) {
        try {
          report({ level: "pending", text: "Auto-refreshing session token…" });
          await refreshToken();
          report({ level: "success", text: "Session token refreshed" });
        } catch (err) {
          console.error("Auto token refresh error:", err);
          report({ level: "error", text: "Session token refresh failed" });
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkAndRefreshIfNeeded();
      }
    };

    const handleWindowFocus = () => {
      checkAndRefreshIfNeeded();
    };

    window.addEventListener("focus", handleWindowFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Silent background check every 5 minutes
    const intervalId = setInterval(checkAndRefreshIfNeeded, 5 * 60 * 1000);

    return () => {
      window.removeEventListener("focus", handleWindowFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearInterval(intervalId);
    };
  }, [refreshToken]);

  return (
    <AuthContext.Provider value={{ user, tokenRefreshTime, refreshToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  return useContext(AuthContext);
};
