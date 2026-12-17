import { useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { IconMenu } from "../../lib/icons";
import { ServerSelect } from "../ServerSelect";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "./UserMenu";

const routes: Record<string, { title: string; crumb: string }> = {
  "/": { title: "Dashboard", crumb: "Dashboard" },
  "/call-logs": { title: "Call Logs", crumb: "Call Logs" },
  "/recordings": { title: "Recordings", crumb: "Recordings" },
};

type Props = {
  onOpenMobileNav: () => void;
};

export function Navbar({ onOpenMobileNav }: Props) {
  const { pathname } = useLocation();
  const meta = useMemo(
    () => routes[pathname] ?? { title: "Voice Agent", crumb: "Home" },
    [pathname]
  );

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur dark:border-slate-700 dark:bg-slate-900/95 lg:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden dark:text-slate-300 dark:hover:bg-slate-800"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
        >
          <IconMenu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold text-slate-900 dark:text-white">
            {meta.title}
          </h1>
          <nav aria-label="Breadcrumb" className="text-xs text-slate-500 dark:text-slate-400">
            <Link to="/" className="hover:text-slate-700 dark:hover:text-slate-200">
              Home
            </Link>
            <span className="mx-1">/</span>
            <span>{meta.crumb}</span>
          </nav>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <ServerSelect />
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  );
}