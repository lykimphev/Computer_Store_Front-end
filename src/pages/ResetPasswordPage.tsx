import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import apiClient from "../apis/apiClient";

/**
 * Two screens in one file:
 * - /forgot-password : asks for an email and requests a reset link.
 * - /reset-password  : opened from the emailed link (?email=...&token=...), sets a new password.
 * The server answers the same way whether or not an account exists.
 */
export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiClient.post("/auth/forgot-password", { email: email.trim() });
      setMessage(res.data?.message || "If an account exists for that email, a reset link has been sent.");
    } catch (err: any) {
      setMessage(err?.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container py-5" style={{ maxWidth: 480 }}>
      <h3 className="fw-bold mb-3">Forgot your password?</h3>
      <form onSubmit={submit} className="card border-0 shadow-sm rounded-4 p-4">
        <label className="form-label fw-semibold" htmlFor="fp-email">Email</label>
        <input
          id="fp-email"
          type="email"
          className="form-control mb-3"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
        <button className="btn btn-primary fw-bold py-2" disabled={busy}>
          {busy ? "Sending..." : "Send reset link"}
        </button>
        {message && <p className="small text-secondary mt-3 mb-0">{message}</p>}
      </form>
      <p className="mt-3 small">
        <Link to="/login">Back to log in</Link>
      </p>
    </div>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const [params] = useSearchParams();
  const email = params.get("email") || "";
  const token = params.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await apiClient.post("/auth/reset-password", {
        email,
        token,
        password,
        password_confirmation: confirm,
      });
      setDone(true);
    } catch (err: any) {
      setError(err?.response?.data?.message || "This reset link is invalid or has expired.");
    } finally {
      setBusy(false);
    }
  };

  if (!email || !token) {
    return (
      <div className="container py-5" style={{ maxWidth: 480 }}>
        <p>This reset link is incomplete. <Link to="/forgot-password">Request a new one</Link>.</p>
      </div>
    );
  }

  if (done) {
    return (
      <div className="container py-5" style={{ maxWidth: 480 }}>
        <h3 className="fw-bold">Password updated</h3>
        <p>You can now <Link to="/login">log in</Link> with your new password.</p>
      </div>
    );
  }

  return (
    <div className="container py-5" style={{ maxWidth: 480 }}>
      <h3 className="fw-bold mb-3">Choose a new password</h3>
      <form onSubmit={submit} className="card border-0 shadow-sm rounded-4 p-4">
        <label className="form-label fw-semibold" htmlFor="rp-pass">New password</label>
        <input
          id="rp-pass"
          type="password"
          className="form-control mb-3"
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="new-password"
        />
        <label className="form-label fw-semibold" htmlFor="rp-confirm">Confirm password</label>
        <input
          id="rp-confirm"
          type="password"
          className="form-control mb-3"
          minLength={8}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
          autoComplete="new-password"
        />
        <button className="btn btn-primary fw-bold py-2" disabled={busy}>
          {busy ? "Saving..." : "Reset password"}
        </button>
        {error && <p className="small text-danger mt-3 mb-0">{error}</p>}
      </form>
    </div>
  );
};
