import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { authApi } from "../api/endpoints";
import { AuthShell } from "../components/AuthShell";
import { ErrorBanner } from "../components/ui";

export function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  // Inline client-side hint mirroring the server rule (8+ chars).
  const passwordTooShort = password.length > 0 && password.length < 8;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await authApi.signup(email, password);
      setDone(true);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <AuthShell
        title="Check your email"
        subtitle="One more step to activate your account"
        footer={
          <Link to="/login" className="font-semibold text-accent hover:underline">
            Go to login
          </Link>
        }
      >
        <div className="space-y-3 text-sm text-slate-300">
          <p>
            We've sent a verification link to <strong>{email.trim()}</strong>. Open it within
            24 hours to verify your account, then log in.
          </p>
          <p className="text-slate-400">
            Didn't get it?{" "}
            <Link
              to={`/resend?email=${encodeURIComponent(email)}`}
              className="font-semibold text-accent hover:underline"
            >
              Resend verification email
            </Link>
          </p>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Sign up to start tracking tickets"
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-accent hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorBanner error={error} />
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            required
          />
          <p
            className={`mt-1 text-xs ${
              passwordTooShort ? "text-red-400" : "text-slate-500"
            }`}
          >
            Must be at least 8 characters.
          </p>
        </div>
        <button
          type="submit"
          className="btn-primary w-full"
          disabled={submitting || passwordTooShort}
        >
          {submitting ? "Creating account…" : "Sign up"}
        </button>
      </form>
    </AuthShell>
  );
}
