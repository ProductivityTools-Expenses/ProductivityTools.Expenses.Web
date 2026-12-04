import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthState } from "react-firebase-hooks/auth";
import { auth } from "./firebase";
import { StatusBar } from "../Components/StatusBar";

/**
 * Renders child routes only for a signed-in user. While Firebase restores the
 * persisted IndexedDB session on page load, nothing is rendered so the user is
 * never bounced to /Login prematurely.
 */
export default function RequireAuth() {
  const [user, loading] = useAuthState(auth);
  const location = useLocation();

  if (loading) return null;

  if (!user) {
    const from = `${location.pathname}${location.search}`;
    return (
      <Navigate
        to={`/Login?returnUrl=${encodeURIComponent(from)}`}
        replace
        state={{ from }}
      />
    );
  }

  return (
    <>
      <StatusBar />
      <Outlet />
    </>
  );
}
