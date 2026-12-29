import type { SessionUser } from "./mockAuth";

export type WorkspaceAccessLevel = "full" | "limited" | "suspended";

export type WorkspaceAccess = {
  level: WorkspaceAccessLevel;
  title: string;
  message: string;
  ctaLabel?: string;
  ctaTo?: string;
};

function norm(value: string | undefined): string {
  return (value ?? "").toUpperCase().replace(/-/g, "_");
}

export function getWorkspaceAccess(user: SessionUser | null): WorkspaceAccess {
  if (!user) {
    return { level: "full", title: "", message: "" };
  }

  if (user.status === "suspended") {
    return {
      level: "suspended",
      title: "Account suspended",
      message: "Calling is disabled for this account. Contact platform support if you need access restored.",
    };
  }

  const tenantStatus = norm(user.tenantStatus);
  const reviewStatus = norm(user.reviewStatus);
  const pendingVerification =
    user.status === "pending" ||
    tenantStatus.includes("PENDING") ||
    tenantStatus.includes("VERIFICATION");

  if (pendingVerification || reviewStatus === "NOT_SUBMITTED") {
    return {
      level: "limited",
      title: "Wallet and calling locked",
      message:
        "Your workspace is pending verification. Explore the dashboard and configure agents; outbound calling and wallet top-up unlock after verification.",
      ctaLabel: "View plan & usage",
      ctaTo: "/plan",
    };
  }

  return { level: "full", title: "", message: "" };
}

export function callingAllowed(user: SessionUser | null): boolean {
  return getWorkspaceAccess(user).level === "full";
}