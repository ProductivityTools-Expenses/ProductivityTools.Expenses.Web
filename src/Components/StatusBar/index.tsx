import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuthState } from "react-firebase-hooks/auth";
import dayjs from "dayjs";
import * as api from "../../Services/apiService";
import { auth, logout } from "../../Session/firebase";
import { useAuth } from "../../Session/AuthContext";
import { ActivityMessage, report, subscribe } from "../../Session/activity";
import {
  ENVIRONMENTS,
  EnvironmentKey,
  getEnvironment,
  setEnvironment,
} from "../../Config";

export function StatusBar() {
  const [user] = useAuthState(auth);
  const { tokenRefreshTime, refreshToken } = useAuth() as {
    user: any;
    tokenRefreshTime: Date | null;
    refreshToken: () => Promise<string | null>;
  };
  const location = useLocation();
  const [echoText, setEchoText] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [activity, setActivity] = useState<ActivityMessage | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const env = getEnvironment();

  const handleEnvChange = (next: EnvironmentKey) => {
    if (next === env) return;
    setEnvironment(next);
    window.location.reload();
  };

  const handleManualRefresh = async () => {
    if (refreshing) return;
    try {
      setRefreshing(true);
      report({ level: "pending", text: "Refreshing session token…" });
      await refreshToken();
      report({ level: "success", text: "Session token refreshed" });
    } catch {
      report({ level: "error", text: "Token refresh failed" });
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    api
      .echo()
      .then((res) => setEchoText(typeof res === "string" ? res : JSON.stringify(res)))
      .catch(() => setError(true));
  }, []);

  useEffect(() => subscribe(setActivity), []);

  const path = location.pathname.toLowerCase();
  if (path === "/login") return null;

  const isExpenses =
    path === "/" ||
    path === "/home" ||
    path.startsWith("/expenses") ||
    path.startsWith("/expenseadd") ||
    path.startsWith("/expenseedit") ||
    path.startsWith("/tagexpensestable");
  const isBags = path.startsWith("/bag");
  const isCategories = path.startsWith("/categor");

  const formattedRefreshTime = tokenRefreshTime
    ? dayjs(tokenRefreshTime).format("HH:mm:ss")
    : null;

  return (
    <>
      <div className="statusbar">
        <div className="statusbar__left">
          <div className="statusbar__env" role="group" aria-label="Environment">
            {(Object.keys(ENVIRONMENTS) as EnvironmentKey[]).map((key) => (
              <button
                key={key}
                type="button"
                title={ENVIRONMENTS[key].pathBase}
                className={`statusbar__env-btn ${env === key ? "is-active" : ""} ${
                  key === "dev" ? "is-dev" : ""
                }`}
                onClick={() => handleEnvChange(key)}
              >
                {ENVIRONMENTS[key].label}
              </button>
            ))}
          </div>
          <span>App: ProductivityTools.Expenses</span>
          {echoText && <span>API: {echoText}</span>}
          {!echoText && !error && <span>Connecting to API…</span>}
          {error && (
            <span className="statusbar__error">
              API unavailable ({ENVIRONMENTS[env].pathBase})
            </span>
          )}
          {formattedRefreshTime && (
            <button
              type="button"
              className="statusbar__env-btn"
              title="Click to force-refresh session token"
              onClick={handleManualRefresh}
              disabled={refreshing}
            >
              Token: {formattedRefreshTime} ↻
            </button>
          )}
        </div>
        {activity && (
          <div className={`statusbar__activity is-${activity.level}`} title={activity.text}>
            {activity.level === "pending" && <span className="statusbar__dot" />}
            {activity.text}
          </div>
        )}
      </div>

      <div className="userbar">
        <nav className="userbar__nav" aria-label="Main navigation">
          <Link className={`nav-tab ${isExpenses ? "is-active" : ""}`} to="/Expenses">
            Expenses
          </Link>
          <Link className={`nav-tab ${isBags ? "is-active" : ""}`} to="/BagsTable">
            Bags
          </Link>
          <Link className={`nav-tab ${isCategories ? "is-active" : ""}`} to="/CategoriesTable">
            Categories
          </Link>
        </nav>

        <div className="userbar__right">
          {user?.email && <span className="userbar__email">{user.email}</span>}
          {user ? (
            <button type="button" className="btn btn--ghost btn--sm" onClick={logout}>
              Log out
            </button>
          ) : (
            <Link className="btn btn--ghost btn--sm" to="/Login">
              Log in
            </Link>
          )}
        </div>
      </div>
    </>
  );
}

export default StatusBar;
