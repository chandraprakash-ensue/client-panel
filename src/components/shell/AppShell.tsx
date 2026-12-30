import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { loadSidebarCollapsed, saveSidebarCollapsed, Sidebar } from "./Sidebar";
import { Navbar } from "./Navbar";

export function AppShell() {
  const { pathname } = useLocation();
  const agentStudio =
    pathname === "/agents/new" || /^\/agents\/[^/]+\/edit$/.test(pathname);
  const [collapsed, setCollapsed] = useState(loadSidebarCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);

  function toggleCollapse() {
    setCollapsed((c) => {
      const next = !c;
      saveSidebarCollapsed(next);
      return next;
    });
  }

  return (
    <div className="app-shell flex h-screen overflow-hidden">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Navbar onOpenMobileNav={() => setMobileOpen(true)} />
        <main
          className={
            agentStudio
              ? "flex min-h-0 flex-1 flex-col overflow-hidden"
              : "app-scrollbar flex-1 overflow-y-auto p-6"
          }
        >
          <div
            className={
              agentStudio
                ? "agent-studio-shell flex h-full min-h-0 flex-col px-3 py-3 md:px-4 md:py-4"
                : "mx-auto max-w-7xl space-y-6"
            }
          >
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}