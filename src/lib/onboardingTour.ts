import type { DriveStep, Side } from "driver.js";
import type { UserRole } from "./mockAuth";

export const ONBOARDING_NAV_EVENT = "vp-onboarding-open-nav";
export const ONBOARDING_NAV_CLOSE_EVENT = "vp-onboarding-close-nav";
export const ONBOARDING_TOUR_ACTIVE_CLASS = "vp-onboarding-active";
export const VP_TOUR_DASHBOARD_PATH = "/";

export type VpTourLocationState = {
  vpTourReplay?: number;
};

export function isOnboardingTourActive(): boolean {
  if (typeof document === "undefined") return false;
  return document.body.classList.contains(ONBOARDING_TOUR_ACTIVE_CLASS);
}

export function setOnboardingTourActive(active: boolean) {
  if (typeof document === "undefined") return;
  document.body.classList.toggle(ONBOARDING_TOUR_ACTIVE_CLASS, active);
}

export function isNarrowViewport(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(max-width: 1023px)").matches;
}

export function isElementVisible(element: Element): boolean {
  const rect = element.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  const style = window.getComputedStyle(element);
  return style.display !== "none" && style.visibility !== "hidden" && style.opacity !== "0";
}

/** Prefer a visible match when the same selector exists in desktop + mobile nav. */
export function queryOnboardingElement(selector: string): Element | null {
  const matches = document.querySelectorAll(selector);
  for (const el of matches) {
    if (isElementVisible(el)) return el;
  }
  return matches[0] ?? null;
}

/** Resolve a tour target, preferring whichever duplicate node is visible (desktop vs mobile drawer). */
export function resolveVisibleTourTarget(selector: string): Element {
  for (const el of document.querySelectorAll(selector)) {
    if (isElementVisible(el)) return el;
  }
  const fallback = document.querySelector(selector);
  if (fallback) return fallback;
  throw new Error(`Onboarding target not found: ${selector}`);
}

export function tourTargetNeedsMobileDrawer(mobile: boolean, selector: string): boolean {
  if (!mobile) return false;
  if (selector === "[data-onboarding='nav-menu']") return false;
  return selector.includes("nav-") || selector.includes("sidebar-plan");
}

export function tourTargetIsMainSurface(selector: string): boolean {
  return (
    selector.includes("dashboard-hero") ||
    selector.includes("initiate-call")
  );
}

export function openMobileNavForTour() {
  window.dispatchEvent(new CustomEvent(ONBOARDING_NAV_EVENT));
}

export function closeMobileNavForTour() {
  window.dispatchEvent(new CustomEvent(ONBOARDING_NAV_CLOSE_EVENT));
}

export const TOUR_STORAGE_VERSION = "v1";

export function tourStorageKey(userId: string): string {
  return `vp-onboarding-tour:${TOUR_STORAGE_VERSION}:${userId}`;
}

export function isTourComplete(userId: string): boolean {
  try {
    return localStorage.getItem(tourStorageKey(userId)) === "1";
  } catch {
    return false;
  }
}

export function markTourComplete(userId: string) {
  try {
    localStorage.setItem(tourStorageKey(userId), "1");
  } catch {
    /* ignore */
  }
}

export function clearTourComplete(userId: string) {
  try {
    localStorage.removeItem(tourStorageKey(userId));
  } catch {
    /* ignore */
  }
}

function step(element: string, title: string, description: string, side: Side = "right"): DriveStep {
  return { element, popover: { title, description, side } };
}

function mobileNavStep(title: string, description: string): DriveStep {
  return {
    element: "[data-onboarding='nav-menu']",
    onHighlightStarted: () => {
      closeMobileNavForTour();
    },
    popover: { title, description, side: "bottom" },
  };
}

/** Popover-only step over the dashboard — keep drawer closed so the tour is not hidden under showModal(). */
function mobileMenuExplainStep(title: string, description: string): DriveStep {
  return {
    popover: { title, description, side: "bottom" },
    onHighlightStarted: () => closeMobileNavForTour(),
  };
}

export function tourStepsForRole(role: UserRole, options?: { mobile?: boolean }): DriveStep[] {
  const mobile = options?.mobile ?? isNarrowViewport();

  if (mobile) {
    if (role === "super_admin") {
      return [
        {
          popover: {
            title: "Welcome to Voice Platform",
            description: "A short tour of the essentials on mobile.",
          },
        },
        mobileNavStep(
          "Navigation menu",
          "Tap the menu to reach Accounts, Plans, Agents, and Call logs.",
        ),
        step("[data-onboarding='dashboard-hero']", "Dashboard", "Metrics and workspace overview.", "bottom"),
        mobileMenuExplainStep(
          "Tenant agents",
          "Tap the menu, open Accounts, then a business name to view that tenant's voice agents.",
        ),
        mobileMenuExplainStep(
          "Call logs",
          "Tap the menu, then Call logs to review history, transcripts, and recordings.",
        ),
      ];
    }

    return [
      {
        popover: {
          title: "Welcome to your workspace",
          description: "Quick tour of calling features on your phone.",
        },
      },
      mobileNavStep(
        "Navigation menu",
        "Open the menu for Agents, Plan & usage, and Call logs.",
      ),
      step("[data-onboarding='dashboard-hero']", "Dashboard", "Call performance and live activity.", "bottom"),
      step("[data-onboarding='initiate-call']", "Initiate call", "Place outbound calls when your wallet is unlocked.", "top"),
      mobileMenuExplainStep(
        "Plan & wallet",
        "Tap the menu for Plan & usage and wallet status. Top-up unlocks after verification.",
      ),
    ];
  }

  if (role === "super_admin") {
    return [
      {
        popover: {
          title: "Welcome to Voice Platform",
          description: "Quick tour of super-admin tools for accounts, plans, and voice operations.",
        },
      },
      step("[data-onboarding='nav-dashboard']", "Dashboard", "Platform-wide call metrics and live activity."),
      step(
        "[data-onboarding='nav-accounts']",
        "Business accounts",
        "Review tenants and open a business name to view that workspace's voice agents.",
      ),
      step("[data-onboarding='nav-plans']", "Calling plans", "Create and manage prepaid minute bundles."),
      step("[data-onboarding='nav-calls']", "Call logs", "Drill into transcripts, recordings, and outcomes.", "left"),
    ];
  }

  return [
    {
      popover: {
        title: "Welcome to your workspace",
        description: "We'll walk through agents, billing, call logs, and placing your first call.",
      },
    },
    step("[data-onboarding='dashboard-hero']", "Dashboard", "Your home for call performance and live transcripts."),
    step("[data-onboarding='nav-agents']", "Voice agents", "Create greetings and instructions, then publish when ready."),
    step("[data-onboarding='nav-plan']", "Plan & usage", "Track included minutes and wallet top-up (unlocks after verification)."),
    step("[data-onboarding='nav-calls']", "Call logs", "History, statuses, and details for every outbound call.", "left"),
    step("[data-onboarding='initiate-call']", "Initiate call", "Start single or bulk outbound calls from the dashboard.", "top"),
    step("[data-onboarding='sidebar-plan']", "Sidebar plan", "Quick view of plan usage from any page.", "right"),
  ];
}

export function studioRoute(pathname: string): boolean {
  return pathname.startsWith("/agents/") && pathname !== "/agents";
}