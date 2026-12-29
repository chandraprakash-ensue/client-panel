import { useCallback, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import "./onboarding-tour.css";
import { useAuth } from "../../context/AuthContext";
import { prepareTourSteps } from "../../lib/onboardingSteps";
import {
  clearTourComplete,
  closeMobileNavForTour,
  isNarrowViewport,
  isTourComplete,
  markTourComplete,
  setOnboardingTourActive,
  studioRoute,
  VP_TOUR_DASHBOARD_PATH,
  type VpTourLocationState,
} from "../../lib/onboardingTour";

type OnboardingTourProps = {
  replayToken: number;
};

export function OnboardingTour({ replayToken }: OnboardingTourProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { pathname } = location;
  const driverRef = useRef<ReturnType<typeof driver> | null>(null);
  const autoOfferedForUserRef = useRef<string | null>(null);
  const lastReplayTokenRef = useRef(0);

  const runTour = useCallback(
    (force = false) => {
      if (!user || studioRoute(pathname)) return;
      if (!force && isTourComplete(user.id)) return;

      const mobile = isNarrowViewport();
      const steps = prepareTourSteps(user.role, mobile);

      if (steps.length < 2) {
        if (!force) markTourComplete(user.id);
        return;
      }

      driverRef.current?.destroy();
      const userId = user.id;

      const d = driver({
        popoverClass: mobile ? "vp-onboarding-popover vp-onboarding-popover--mobile" : "vp-onboarding-popover",
        showProgress: true,
        showButtons: ["previous", "next", "close"],
        nextBtnText: "Next",
        prevBtnText: "Back",
        doneBtnText: "Finish",
        progressText: "{{current}} of {{total}}",
        animate: true,
        overlayColor: "#14232a",
        overlayOpacity: 0.52,
        stagePadding: mobile ? 6 : 10,
        stageRadius: mobile ? 10 : 12,
        popoverOffset: mobile ? 10 : 16,
        smoothScroll: true,
        allowClose: true,
        waitForElement: mobile ? 900 : undefined,
        skipMissingElement: mobile,
        steps,
        onPopoverPositioned: (popover) => {
          if (!mobile) return;
          popover.wrapper.classList.add("vp-onboarding-popover--docked");
        },
        onHighlighted: (_element, _step, { driver: tourDriver }) => {
          if (mobile) tourDriver.refresh();
        },
        onDestroyStarted: (_element, _step, { driver: tourDriver }) => {
          // driver.js defers teardown until we call destroy() from this hook.
          markTourComplete(userId);
          tourDriver.destroy();
        },
        onDestroyed: () => {
          markTourComplete(userId);
          closeMobileNavForTour();
          setOnboardingTourActive(false);
          if (driverRef.current === d) driverRef.current = null;
        },
      });

      setOnboardingTourActive(true);
      driverRef.current = d;
      d.drive();
    },
    [user, pathname],
  );

  useEffect(() => {
    if (!user || replayToken > 0) return;
    if (pathname !== "/") return;
    if (studioRoute(pathname)) return;
    if (isTourComplete(user.id)) return;
    if (autoOfferedForUserRef.current === user.id) return;

    autoOfferedForUserRef.current = user.id;
    const timeout = window.setTimeout(() => {
      if (isTourComplete(user.id)) return;
      runTour(false);
    }, 600);
    return () => window.clearTimeout(timeout);
  }, [user, pathname, replayToken, runTour]);

  useEffect(() => {
    const state = location.state as VpTourLocationState | null;
    if (!user || pathname !== VP_TOUR_DASHBOARD_PATH || !state?.vpTourReplay) return;

    navigate(".", { replace: true, state: {} });
    clearTourComplete(user.id);
    const timeout = window.setTimeout(() => runTour(true), 400);
    return () => window.clearTimeout(timeout);
  }, [location.state, navigate, pathname, runTour, user]);

  useEffect(() => {
    if (!user || replayToken === 0) return;
    if (pathname !== VP_TOUR_DASHBOARD_PATH) return;
    if (lastReplayTokenRef.current === replayToken) return;
    lastReplayTokenRef.current = replayToken;

    clearTourComplete(user.id);
    const timeout = window.setTimeout(() => runTour(true), 200);
    return () => window.clearTimeout(timeout);
  }, [replayToken, pathname, user, runTour]);

  useEffect(() => {
    if (!user) {
      autoOfferedForUserRef.current = null;
    }
  }, [user]);

  useEffect(() => {
    return () => {
      driverRef.current?.destroy();
      driverRef.current = null;
      setOnboardingTourActive(false);
    };
  }, []);

  return null;
}