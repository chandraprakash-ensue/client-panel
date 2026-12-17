import { NavLink } from "react-router-dom";
import { IconChevronLeft, IconDashboard, IconMic, IconPhone } from "../../lib/icons";

const STORAGE_KEY = "voice-dashboard-sidebar-collapsed";

const primary = [
  { to: "/", label: "Dashboard", icon: IconDashboard, end: true },
  { to: "/call-logs", label: "Call Logs", icon: IconPhone, end: false },
  { to: "/recordings", label: "Recordings", icon: IconMic, end: false },
];

const future = [
  { label: "Agents", disabled: true },
  { label: "Analytics", disabled: true },
  { label: "Settings", disabled: true },
];

type Props = {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
};

function navClass(isActive: boolean) {
  const base =
    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150";
  if (isActive) return `${base} bg-blue-600 text-white`;
  return `${base} text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white`;
}

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onMobileClose }: Props) {
  const width = collapsed ? "w-[72px]" : "w-60";

  const panel = (
    <aside
      className={`flex h-full flex-col border-r border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900 ${width} transition-[width] duration-200`}
      aria-label="Primary"
    >
      <div
        className={`flex items-center gap-3 border-b border-slate-200 px-4 py-5 dark:border-slate-700 ${
          collapsed ? "justify-center" : ""
        }`}
      >
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white"
          aria-hidden
        >
          E
        </div>
        {!collapsed ? (
          <div>
            <p className="text-base font-semibold text-slate-900 dark:text-white">EnsueSoft</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Voice Agent</p>
          </div>
        ) : null}
      </div>

      <nav className="flex flex-1 flex-col gap-1 p-3">
        {primary.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onMobileClose}
            className={({ isActive }) => navClass(isActive)}
            title={collapsed ? item.label : undefined}
          >
            <item.icon className="h-5 w-5 shrink-0" />
            {!collapsed ? <span>{item.label}</span> : null}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-200 p-3 dark:border-slate-700">
        {!collapsed ? (
          <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
            Coming soon
          </p>
        ) : null}
        <FutureNavItems collapsed={collapsed} />
        <button
          type="button"
          onClick={onToggleCollapse}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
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
      <div className="hidden h-full shrink-0 md:flex">{panel}</div>
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/50"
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
          className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-400 ${
            collapsed ? "justify-center" : ""
          }`}
          title={item.label}
        >
          <span className="h-2 w-2 rounded-full bg-slate-300" />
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