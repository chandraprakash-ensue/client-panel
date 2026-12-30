import { useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { IconMenu } from "../../lib/icons";
import { UserMenu } from "./UserMenu";

const routes: Record<string, { title: string; crumb: string }> = {
  "/": { title: "Dashboard", crumb: "Dashboard" },
  "/accounts": { title: "Accounts", crumb: "Accounts" },
  "/plans": { title: "Plans", crumb: "Plans" },
  "/plan": { title: "Plan & usage", crumb: "Plan" },
  "/agents": { title: "Voice agents", crumb: "Agents" },
  "/agents/new": { title: "Create AI agent", crumb: "New agent" },
  "/call-logs": { title: "Call Logs", crumb: "Call Logs" },
  "/recordings": { title: "Recordings", crumb: "Recordings" },
};

type Props = {
  onOpenMobileNav: () => void;
};

export function Navbar({ onOpenMobileNav }: Props) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const meta = useMemo(() => {
    if (routes[pathname]) return routes[pathname];
    if (/^\/agents\/[^/]+\/edit$/.test(pathname)) {
      return { title: "Edit agent", crumb: "Edit" };
    }
    return { title: "Voice Platform", crumb: "Home" };
  }, [pathname]);

  return (
    <header className="app-navbar sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between gap-4 px-4 lg:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          className="app-button--ghost p-2 md:hidden"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
        >
          <IconMenu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold text-[#1f2933]">{meta.title}</h1>
          <nav aria-label="Breadcrumb" className="text-xs text-[#6b7280]">
            <Link to="/" className="hover:text-[#1f2933]">
              Home
            </Link>
            <span className="mx-1">/</span>
            <span>{meta.crumb}</span>
          </nav>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {user?.role === "tenant_admin" && user.tenantName ? (
          <span className="app-subtle hidden rounded-full px-3 py-1 text-xs font-medium text-[#374151] lg:inline">
            {user.tenantName}
          </span>
        ) : null}
        <UserMenu />
      </div>
    </header>
  );
}