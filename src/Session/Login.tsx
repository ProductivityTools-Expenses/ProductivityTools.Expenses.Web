import React, { useEffect } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { auth, signInWithGoogle } from "./firebase";
import { useAuthState } from "react-firebase-hooks/auth";
import "./Login.css";

export function getSafeReturnUrl(returnUrl: unknown): string {
  if (typeof returnUrl !== "string") return "/Expenses";
  const trimmed = returnUrl.trim();
  if (
    !trimmed ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.toLowerCase().startsWith("/login")
  ) {
    return "/Expenses";
  }
  return trimmed;
}

export default function Login() {
  const [user, loading] = useAuthState(auth);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    if (loading) return;
    if (user) {
      const stateFrom = (location.state as { from?: string } | null)?.from;
      const requested = searchParams.get("returnUrl") || stateFrom || "";
      navigate(getSafeReturnUrl(requested), { replace: true });
    }
  }, [user, loading, navigate, searchParams, location.state]);

  return (
    <div className="login">
      <div className="login__container">
        <h1 className="login__title">PT.Expenses</h1>
        <p className="login__subtitle">Sign in to manage your expenses</p>
        <button type="button" className="btn btn--primary" onClick={signInWithGoogle}>
          Login with Google
        </button>
      </div>
    </div>
  );
}
