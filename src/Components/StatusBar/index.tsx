import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuthState } from "react-firebase-hooks/auth";
import * as api from "../../Services/apiService";
import { auth, logout } from "../../Session/firebase";
import { ActivityMessage, subscribe } from "../../Session/activity";

export function StatusBar() {
  const [user] = useAuthState(auth);
  const location = useLocation();
  const [echoText, setEchoText] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [activity, setActivity] = useState<ActivityMessage | null>(null);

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

  return (
    <>
      <div className="statusbar">
        <div className="statusbar__left">
          <span>App: ProductivityTools.Expenses</span>
          {echoText && <span>API: {echoText}</span>}
          {!echoText && !error && <span>Connecting to API…</span>}
          {error && <span className="statusbar__error">API unavailable</span>}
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
