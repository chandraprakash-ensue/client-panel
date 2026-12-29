import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { getWorkspaceAccess } from "../../lib/workspaceAccess";

const DISMISS_PREFIX = "vp-workspace-banner-dismiss:";

export function WorkspaceBanner() {
  const { user } = useAuth();
  const access = getWorkspaceAccess(user);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if (!user || access.level === "full") {
      setDismissed(true);
      return;
    }
    try {
      const key = `${DISMISS_PREFIX}${user.id}:${access.level}`;
      setDismissed(sessionStorage.getItem(key) === "1");
    } catch {
      setDismissed(false);
    }
  }, [user, access.level]);

  if (access.level === "full" || dismissed || !user) return null;

  function dismiss() {
    if (!user) return;
    try {
      sessionStorage.setItem(`${DISMISS_PREFIX}${user.id}:${access.level}`, "1");
    } catch {
      /* ignore */
    }
    setDismissed(true);
  }

  const isSuspended = access.level === "suspended";

  return (
    <div
      role="status"
      className={`flex flex-wrap items-start gap-3 rounded-lg border px-4 py-3 text-sm ${
        isSuspended
          ? "border-[#e8c4c8] bg-[#fdf0f2] text-[#7a2430]"
          : "border-[#e8dcc0] bg-[#fff9ed] text-[#6b5420]"
      }`}
    >
      <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{access.title}</p>
        <p className="mt-1 text-[#4b5563]">{access.message}</p>
        {access.ctaTo && access.ctaLabel ? (
          <Link to={access.ctaTo} className="mt-2 inline-flex font-semibold text-[#245949] underline-offset-2 hover:underline">
            {access.ctaLabel}
          </Link>
        ) : null}
      </div>
      <button
        type="button"
        className="-m-1 flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md text-[#526371] hover:bg-black/5"
        aria-label="Dismiss message"
        onClick={dismiss}
      >
        <X size={18} />
      </button>
    </div>
  );
}