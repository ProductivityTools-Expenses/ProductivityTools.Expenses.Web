import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { auth, signInWithGoogle } from "./firebase";
import { useAuthState } from "react-firebase-hooks/auth";
import "./Login.css";

export default function Login() {
  const [user, loading] = useAuthState(auth);
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (user) navigate("/Home");
  }, [user, loading, navigate]);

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
