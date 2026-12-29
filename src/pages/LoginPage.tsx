import { FormEvent, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AuthLayout } from "../components/auth/AuthLayout";
import { FormErrorSummary } from "../components/auth/AuthFormErrors";
import { AuthPasswordField } from "../components/auth/AuthPasswordField";
import { useAuth } from "../context/AuthContext";
import { authServiceConfigured } from "../lib/authApiConfig";
import { DEMO_ACCOUNTS } from "../lib/mockAuth";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const summaryRef = useRef<HTMLDivElement>(null);
  const routeState = (location.state as { from?: string; registered?: boolean; email?: string } | null) ?? null;
  const from = routeState?.from ?? "/";
  const registrationNotice = routeState?.registered ? routeState.email : null;

  const [email, setEmail] = useState(() => routeState?.email?.trim() ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const showDemoAccounts = import.meta.env.DEV || !authServiceConfigured();

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(from === "/login" || from === "/signup" ? "/" : from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
      window.requestAnimationFrame(() => summaryRef.current?.focus());
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(demoEmail: string, demoPassword: string) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to manage your agents, calls, and wallet."
      footer={
        <p>
          New business?{" "}
          <Link to="/signup" className="auth-link">
            Create an account
          </Link>
        </p>
      }
    >
      <form className="space-y-4" onSubmit={onSubmit}>
        {error ? (
          <FormErrorSummary ref={summaryRef} title="Sign in failed">
            <p>{error}</p>
          </FormErrorSummary>
        ) : null}

        <label className="block">
          <span className="mb-1 block text-sm font-medium text-[#1f2933]">Email</span>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="auth-input"
            placeholder="you@company.com"
          />
        </label>
        <AuthPasswordField
          id="login-password"
          label="Password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
        />

        {registrationNotice ? (
          <p
            className="rounded-lg border border-[#cde5db] bg-[#f1f7f4] px-3 py-2.5 text-sm text-[#214c41]"
            role="status"
          >
            Account created for <strong>{registrationNotice}</strong>. Sign in with your password.
          </p>
        ) : null}

        <button type="submit" className="auth-button" disabled={submitting}>
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>

      {showDemoAccounts ? (
        <div className="auth-panel mt-5 p-3">
          <p className="auth-kicker">Demo accounts</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => fillDemo(account.email, account.password)}
                className="auth-chip"
              >
                {account.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </AuthLayout>
  );
}