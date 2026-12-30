import { Navigate, useNavigate } from "react-router-dom";
import { AuthLayout } from "../components/auth/AuthLayout";
import { useAuth } from "../context/AuthContext";

export function PendingPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return <Navigate to="/login" replace />;
  if (user.status === "active") return <Navigate to="/" replace />;

  function onLogout() {
    void logout().then(() => navigate("/login", { replace: true }));
  }

  return (
    <AuthLayout
      title="Waiting for review"
      subtitle="Your account is created. We will review it before calling is turned on."
      footer={
        <button
          type="button"
          onClick={onLogout}
          className="auth-link"
        >
          Sign out
        </button>
      }
    >
      <div className="auth-panel space-y-3 p-4 text-sm text-[#374151]">
        <p>
          <span className="auth-kicker block">Business</span>
          {user.tenantName}
        </p>
        <p>
          <span className="auth-kicker block">Account</span>
          {user.name} · {user.email}
        </p>
        <p>
          <span className="auth-kicker block">Use case</span>
          {user.useCase}
        </p>
        <p className="pt-1 text-[#4b5563]">
          Status: waiting for review.
        </p>
      </div>
    </AuthLayout>
  );
}
