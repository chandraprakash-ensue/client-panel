import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function UserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  function onLogout() {
    setOpen(false);
    void logout().then(() => navigate("/login", { replace: true }));
  }

  const label = user?.name ?? "Account";
  const roleLabel =
    user?.role === "super_admin" ? "Super Admin" : (user?.tenantName ?? "Business");

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#111827] text-sm font-semibold text-white shadow-[0_8px_24px_rgba(17,24,39,0.16)]"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
      >
        {initials(label) || "U"}
      </button>
      {open ? (
        <div
          role="menu"
          className="app-glass absolute right-0 z-[200] mt-2 w-64 overflow-hidden rounded-[16px] shadow-xl"
        >
          <div className="border-b border-[#e5e9ef] px-4 py-3">
            <p className="truncate text-sm font-semibold text-[#1f2933]">{label}</p>
            {user?.email ? (
              <p className="mt-0.5 truncate text-xs text-[#6b7280]">{user.email}</p>
            ) : null}
            <span className="app-subtle mt-2 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wide text-[#374151]">
              {roleLabel}
            </span>
          </div>
          <div className="p-2">
            <button
              type="button"
              role="menuitem"
              onClick={onLogout}
              className="app-button w-full py-2 text-sm"
            >
              Sign out
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}