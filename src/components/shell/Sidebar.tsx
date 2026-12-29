import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { SidebarPlanWidget } from "./SidebarPlanWidget";
import {
  IconAgents,
  IconChevronLeft,
  IconDashboard,
  IconMic,
  IconPhone,
  IconPlans,
  IconUsers,
} from "../../lib/icons";

const STORAGE_KEY = "voice-dashboard-sidebar-collapsed";

const tenantNav = [
  { to: "/", label: "Dashboard", icon: IconDashboard, end: true },
  { to: "/agents", label: "Agents", icon: IconAgents, end: false },
  { to: "/plan", label: "Plan", icon: IconPlans, end: false },
  { to: "/call-logs", label: "Call Logs", icon: IconPhone, end: false },
  { to: "/recordings", label: "Recordings", icon: IconMic, end: false },
];

const adminNav = [
  { to: "/", label: "Dashboard", icon: IconDashboard, end: true },
  { to: "/accounts", label: "Accounts", icon: IconUsers, end: false },
  { to: "/plans", label: "Plans", icon: IconPlans, end: false },
  { to: "/agents", label: "Agents", icon: IconAgents, end: false },
  { to: "/call-logs", label: "Call Logs", icon: IconPhone, end: false },
  { to: "/recordings", label: "Recordings", icon: IconMic, end: false },
];

const future = [
  { label: "Analytics", disabled: true },
  { label: "Settings", disabled: true },
];

type Props = {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
};

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onMobileClose }: Props) {
  const { user } = useAuth();
  const primary = user?.role === "super_admin" ? adminNav : tenantNav;
  const width = collapsed ? "w-[72px]" : "w-60";

  const panel = (
    <aside
      className={`app-sidebar vp-motion-sidebar flex h-full min-h-0 flex-col overflow-hidden ${width}`}
      aria-label="Primary"
    >
      <div
        className={`app-sidebar-brand shrink-0 flex items-center gap-3 px-4 py-5 ${
          collapsed ? "justify-center" : ""
        }`}
      >
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#111827] text-sm font-bold text-white shadow-[0_8px_24px_rgba(17,24,39,0.16)]"
          aria-hidden
        >
          V
        </div>
        {!collapsed ? (
          <div>
            <p className="text-base font-semibold text-[#1f2933]">Voice Platform</p>
            <p className="text-xs uppercase tracking-[0.14em] text-[#6b7280]">
              {user?.role === "super_admin" ? "Super admin" : "Calling workspace"}
            </p>
          </div>
        ) : null}
      </div>

      <div className="app-sidebar-scroll app-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        <nav className="flex flex-col gap-1 p-3">
        {primary.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onMobileClose}
            className={({ isActive }) =>
              isActive ? "app-nav-link app-nav-link--active" : "app-nav-link"
            }
            title={collapsed ? item.label : undefined}
          >
            <item.icon className="h-5 w-5 shrink-0" />
            {!collapsed ? <span>{item.label}</span> : null}
          </NavLink>
        ))}
        </nav>
      </div>

      <div className="app-sidebar-footer shrink-0 p-3">
        {user?.role === "tenant_admin" ? (
          <SidebarPlanWidget user={user} collapsed={collapsed} />
        ) : null}
        {!collapsed ? (
          <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-wide text-[#9ca3af]">
            Coming soon
          </p>
        ) : null}
        <FutureNavItems collapsed={collapsed} />
        <button
          type="button"
          onClick={onToggleCollapse}
          className="app-button--ghost mt-2 flex w-full items-center justify-center gap-2 px-3 py-2 text-xs font-medium"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <IconChevronLeft
            className={`h-4 w-4 transition-transform duration-200 ${collapsed ? "rotate-180" : ""}`}
          />
          {!collapsed ? <span>Collapse</span> : null}
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden h-full min-h-0 shrink-0 md:flex">{panel}</div>
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            className="absolute inset-0 bg-[#111827]/40"
            aria-label="Close menu"
            onClick={onMobileClose}
          />
          <div className="absolute left-0 top-0 h-full shadow-xl">{panel}</div>
        </div>
      ) : null}
    </>
  );
}

function FutureNavItems({ collapsed }: { collapsed: boolean }) {
  return (
    <>
      {future.map((item) => (
        <button
          key={item.label}
          type="button"
          disabled
          className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-[#9ca3af] ${
            collapsed ? "justify-center" : ""
          }`}
          title={item.label}
        >
          <span className="h-2 w-2 rounded-full bg-[#cbd5e1]" />
          {!collapsed ? item.label : null}
        </button>
      ))}
    </>
  );
}

export function loadSidebarCollapsed(): boolean {
  return localStorage.getItem(STORAGE_KEY) === "1";
}

export function saveSidebarCollapsed(collapsed: boolean) {
  localStorage.setItem(STORAGE_KEY, collapsed ? "1" : "0");
}