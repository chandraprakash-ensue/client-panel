import type { DriveStep, DriverHook, HookOpts } from "driver.js";
import {
  closeMobileNavForTour,
  openMobileNavForTour,
  queryOnboardingElement,
  resolveVisibleTourTarget,
  tourStepsForRole,
  tourTargetIsMainSurface,
  tourTargetNeedsMobileDrawer,
} from "./onboardingTour";
import type { UserRole } from "./mockAuth";

export function prepareTourSteps(role: UserRole, mobile: boolean): DriveStep[] {
  const raw = tourStepsForRole(role, { mobile });

  return raw
    .map((step) => {
      if (!step.element || typeof step.element !== "string") {
        return step;
      }

      const selector = step.element;
      const needsDrawer = tourTargetNeedsMobileDrawer(mobile, selector);
      const needsClosedDrawer = mobile && tourTargetIsMainSurface(selector);
      const isMenuButton = selector === "[data-onboarding='nav-menu']";
      const priorOnHighlight: DriverHook | undefined = step.onHighlightStarted;

      return {
        ...step,
        element: () => resolveVisibleTourTarget(selector),
        skipMissingElement: true,
        waitForElement: mobile ? (needsDrawer ? 900 : 650) : step.waitForElement,
        onHighlightStarted: (element: Element | undefined, driveStep: DriveStep, opts: HookOpts) => {
          if (needsDrawer) {
            openMobileNavForTour();
          } else if (needsClosedDrawer || isMenuButton) {
            closeMobileNavForTour();
          }
          priorOnHighlight?.(element, driveStep, opts);
          if (needsClosedDrawer && element instanceof HTMLElement) {
            window.requestAnimationFrame(() => {
              element.scrollIntoView({ block: "center", behavior: "smooth" });
            });
          }
        },
        popover: step.popover
          ? {
              ...step.popover,
              side: mobile ? "bottom" : step.popover.side,
            }
          : step.popover,
      };
    })
    .filter((step) => {
      if (!step.element) return true;
      if (typeof step.element === "string") {
        return queryOnboardingElement(step.element) !== null;
      }
      return true;
    });
}