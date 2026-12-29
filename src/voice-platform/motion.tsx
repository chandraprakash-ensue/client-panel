import { type ReactNode } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { cn } from "../lib/utils";

/** Cross-fade + slight lift when navigating between in-app routes. */
export function VpAnimatedOutlet() {
  const { pathname } = useLocation();
  return (
    <div key={pathname} className="vp-page-enter min-w-0">
      <Outlet />
    </div>
  );
}

/** Sidebar labels that fade and collapse width when the rail is compact. */
export function VpSidebarReveal({
  children,
  hidden,
  className,
}: {
  children: ReactNode;
  hidden?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn("vp-sidebar-reveal", hidden && "vp-sidebar-reveal--hidden", className)}
      aria-hidden={hidden ? true : undefined}
    >
      {children}
    </span>
  );
}

/** Optional stagger for metric cards and similar grids on a page. */
export function VpStagger({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("vp-stagger-children", className)}>{children}</div>;
}