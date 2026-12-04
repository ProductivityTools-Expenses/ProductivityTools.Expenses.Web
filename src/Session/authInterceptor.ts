import axios from "axios";
import { config } from "../Config";
import { auth } from "./firebase";
import { getValidToken, waitForAuthReady } from "./tokenService";
import { report } from "./activity";

let installed = false;

/**
 * Attaches a valid Firebase ID token to every API request, transparently
 * refreshes & retries once on 401 when a Firebase session exists, and redirects
 * to /Login when unauthenticated.
 */
export function installAuthInterceptors() {
  if (installed) return;
  installed = true;

  axios.interceptors.request.use(async (req) => {
    if (req.url?.startsWith(config.pathBase)) {
      const token = await getValidToken();
      if (token) {
        req.headers = req.headers ?? ({} as any);
        (req.headers as any).Authorization = `Bearer ${token}`;
      }
    }
    return req;
  });

  axios.interceptors.response.use(
    (res) => res,
    async (err) => {
      const originalRequest = err?.config;
      const status = err?.response?.status;
      const isApiCall = originalRequest?.url?.startsWith(config.pathBase);

      if (
        status === 401 &&
        isApiCall &&
        !originalRequest._retry &&
        (typeof navigator === "undefined" || navigator.onLine)
      ) {
        await waitForAuthReady();
        if (auth.currentUser) {
          try {
            originalRequest._retry = true;
            report({ level: "pending", text: "Refreshing expired token…" });
            const freshToken = await getValidToken(true);
            if (freshToken) {
              originalRequest.headers = originalRequest.headers ?? {};
              originalRequest.headers.Authorization = `Bearer ${freshToken}`;
              report({ level: "success", text: "Session token refreshed" });
              return await axios(originalRequest);
            }
          } catch (refreshErr) {
            console.error("401 token refresh failed:", refreshErr);
          }
        }
      }

      if (isApiCall) {
        const path = originalRequest.url.replace(config.pathBase, "");
        report({
          level: "error",
          text: [status, err.message, path].filter(Boolean).join(" · "),
        });
      }

      if (
        status === 401 &&
        !auth.currentUser &&
        window.location.pathname.toLowerCase() !== "/login"
      ) {
        const current = window.location.pathname + window.location.search;
        window.location.assign(`/Login?returnUrl=${encodeURIComponent(current)}`);
      }

      return Promise.reject(err);
    }
  );
}
