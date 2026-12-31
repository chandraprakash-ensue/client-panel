import { createContext, useContext, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { RecordingButton } from "../components/RecordingButton";
import { VpRecordingPanel } from "./VpRecordingPanel";
import { deleteVoiceCall, useCalls } from "../hooks/useCalls";
import { registryApiUrl, setVoiceServers } from "../lib/servers";
import type { VoiceCall } from "../lib/supabase";
import { VpLiveTranscript } from "./VpLiveTranscript";
import { Skeleton } from "../components/ui/skeleton";
import { VpCallLogCards } from "./VpCallLogCards";
import { VpCallLogCardsSkeleton, VpCallTableRowsSkeleton, VpMetricCardsSkeleton } from "./VpSkeletons";
import { VpStudioAssistant } from "./VpStudioAssistant";
import { VpTranscriptPanel } from "./VpTranscriptPanel";
import {
  agentLabelFor,
  mapVoiceCalls,
  voiceApiConfigured,
} from "./voiceBindings";
import {
  Link,
  NavLink,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { OnboardingTour } from "../components/onboarding/OnboardingTour";
import { WorkspaceBanner } from "../components/onboarding/WorkspaceBanner";
import { getWorkspaceAccess } from "../lib/workspaceAccess";
import {
  isOnboardingTourActive,
  ONBOARDING_NAV_CLOSE_EVENT,
  ONBOARDING_NAV_EVENT,
  VP_TOUR_DASHBOARD_PATH,
} from "../lib/onboardingTour";
import { InitiateCallCard } from "./InitiateCallCard";
import { CreditPlans } from "./CreditPlans";
import { VerificationSteps } from "./VerificationSteps";
import { AdminTenantWallet, TenantWallet } from "./WalletSettingsPage";
import { formatWalletAmount } from "../lib/walletMoney";
import { useBulkEnabledQuery } from "../store/batchApi";
import { useWalletBalanceQuery } from "../store/walletApi";
import { VpDataError } from "./VpDataError";
import { authServiceConfigured } from "../lib/authApiConfig";
import type { AdminTenant } from "../lib/adminTypes";
import type { TenantReviewStatus, TenantStatus } from "../lib/adminTypes";
import {
  formatReviewStatus,
  formatTenantStatus,
  getAdminApiErrorMessage,
  primaryTenantAdmin,
  tenantDisplayName,
  tenantReviewFilterOptions,
  tenantStatusFilterOptions,
} from "../lib/adminTenantDisplay";
import {
  agentRecordToAgent,
  agentSettingsLanguage,
  agentStatusToggleLabel,
  canArchiveAgentStatus,
  formatAgentApiStatus,
  formatApiLanguageDisplay,
  getAgentApiErrorMessage,
  type AgentSettings,
  mapAgentRecordToAgent,
  nextAgentStatusForToggle,
} from "../lib/agentTypes";
import type { AgentRecord } from "../lib/agentTypes";
import type { AdminTenantReviewDecision } from "../lib/adminTypes";
import { useListAdminTenantsQuery, useUpdateAdminTenantReviewStatusMutation } from "../store/adminApi";
import {
  useCreateAgentMutation,
  useDeleteAgentMutation,
  useListAdminTenantAgentsQuery,
  useListMyAgentsQuery,
  useUpdateAgentMutation,
  useUpdateAgentStatusMutation,
} from "../store/agentsApi";
import {
  callCanPlayRecording,
  callDisplayAgentLabel,
  mapCallEntryToCall,
  mapRecordingToCall,
  mapUiStatusFilterToApi,
} from "../lib/callHistoryMappers";
import {
  callListDatesFromPreset,
  callDatesForDays,
  mapUiDirectionToApi,
  type CallDatePreset,
} from "../lib/callHistoryFilters";
import { getCallApiErrorMessage } from "../lib/callHistoryErrors";
import type { CallEntry } from "../lib/callHistoryTypes";
import {
  useDeleteCallMutation,
  useLazyGetCallRecordingPlaybackQuery,
  useListCallRecordingsQuery,
  useListCallsQuery,
  useGetCallsSummaryQuery,
} from "../store/callsApi";
import {
  useLazyGetAdminTenantCallRecordingPlaybackQuery,
  useListAdminTenantCallRecordingsQuery,
  useListAdminTenantCallsQuery,
} from "../store/adminCallsApi";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
import { cn } from "../lib/utils";
import { VpAnimatedOutlet, VpSidebarReveal, VpStagger } from "./motion";
import { VpSelect } from "./VpSelect";
import { VpUserMenu } from "./VpUserMenu";
import { VPBadge, field, kicker, muted, panel, td, th } from "./ui";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { htmlToMarkdown, markdownToHtml } from "../lib/markdown";
import { VariableHighlight } from "../components/agents/configuration/variableHighlight";
import {
  ArrowDownLeft, ArrowLeft, ArrowRight, ArrowUpRight, AudioLines, BarChart3,
  Building2, Check, ChevronLeft, ChevronRight, CircleHelp,
  Clock3, CreditCard, Ellipsis, FileAudio, GripVertical, Headphones, House, Languages, LayoutDashboard, Menu, PanelLeftClose,
  Phone, PhoneCall, Play, Plus, Radio, Search, Settings, Sparkles, Timer, Trash2, X, Zap,
  Wallet, type LucideIcon,
} from "lucide-react";
import {
  agents as initialAgents,
  businesses as initialBusinesses,
  demoTenantBusinessId,
  plans as initialPlans,
  date,
  duration,
  money,
  number,
  starterAgent,
  time,
  type Agent,
  type Business,
  type Call,
  type Plan,
} from "../lib/voiceDemo";

const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-medium motion-safe:transition-colors disabled:cursor-not-allowed disabled:bg-[#eef2f5] disabled:text-[#596875]";
const primary = `${btn} bg-[#1f2933] text-white hover:bg-[#324452]`;
const secondary = `${btn} border border-[#d5dde4] bg-white text-[#263745] hover:bg-[#f3f7f7]`;
const ghost = `${btn} text-[#425563] hover:bg-[#edf4f3]`;
const danger = `${btn} border border-[#efc4c4] bg-white text-[#a32732] hover:bg-[#fff1f1]`;

type Role = "admin" | "tenant";
type Store = {
  role: Role;
  setRole: (role: Role) => void;
  business: Business[];
  setBusiness: React.Dispatch<React.SetStateAction<Business[]>>;
  agents: Agent[];
  setAgents: React.Dispatch<React.SetStateAction<Agent[]>>;
  calls: Call[];
  voiceCalls: VoiceCall[];
  callsLoading: boolean;
  callsError: string | null;
  refreshCalls: () => Promise<void>;
  plans: Plan[];
  setPlans: React.Dispatch<React.SetStateAction<Plan[]>>;
  notify: (text: string) => void;
};
const StoreContext = createContext<Store>(null!);
const useStore = () => useContext(StoreContext);
const scoped = <T extends { business: string }>(items: T[], role: Role) =>
  role === "admin" ? items : items.filter((v) => v.business === demoTenantBusinessId);
const active = (c: Call) => c.status === "In progress" || c.status === "Ringing";

const FILTER_ALL = "all";
const dashboardRangeOptions = [
  { value: "1", label: "Today (UTC)" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
];
const callStatusFilterOptions = [
  { value: FILTER_ALL, label: "All statuses" },
  ...["Completed", "Queued", "In progress", "Ringing", "Connected", "Busy", "Failed", "Canceled", "Not connected", "No answer"].map((label) => ({ value: label, label })),
];
const callDirectionFilterOptions = [
  { value: FILTER_ALL, label: "All directions" },
  { value: "Inbound", label: "Inbound" },
  { value: "Outbound", label: "Outbound" },
];
const callDateFilterOptions = [
  { value: "all", label: "All time" },
  ...dashboardRangeOptions,
];
const accountStatusFilterOptions = [
  { value: FILTER_ALL, label: "All statuses" },
  ...["Pending", "Active", "Paused"].map((label) => ({ value: label, label })),
];
const languageOptions = ["English (US)", "English (UK)", "Spanish", "French", "Hindi"].map((label) => ({
  value: label,
  label,
}));
const planCadenceOptions = [
  { value: "Monthly", label: "Monthly" },
  { value: "Yearly", label: "Yearly" },
];

const navItems = [
  { to: "/", title: "Dashboard", icon: LayoutDashboard, onboarding: "nav-dashboard" },
  { to: "/accounts", title: "Accounts", icon: Building2, role: "admin", onboarding: "nav-accounts" },
  { to: "/plans", title: "Plans", icon: CreditCard, role: "admin", onboarding: "nav-plans" },
  { to: "/wallet-settings", title: "Trial reviews", icon: CreditCard, role: "admin", onboarding: "nav-wallet" },
  { to: "/agents", title: "Agents", icon: AudioLines, role: "tenant", onboarding: "nav-agents" },
  { to: "/plan", title: authServiceConfigured() ? "Wallet" : "Plan & usage", icon: CreditCard, role: "tenant", onboarding: "nav-plan" },
  { to: "/call-logs", title: "Call Logs", icon: Phone, onboarding: "nav-calls" },
  { to: "/call-batches", title: "Call batches", icon: Phone, onboarding: "nav-batches" },
  { to: "/recordings", title: "Recordings", icon: FileAudio, onboarding: "nav-recordings" },
];

function userInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "U";
  return parts
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

function headerDisplayName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed.includes("@")) return trimmed;
  return trimmed.split("@")[0] ?? trimmed;
}

export function VoicePlatformProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const role: Role = user?.role === "super_admin" ? "admin" : "tenant";
  const [business, setBusiness] = useState(initialBusinesses);
  const [agents, setAgents] = useState(initialAgents);
  const [plans, setPlans] = useState(() => authServiceConfigured() ? [] : initialPlans);
  const [toast, notify] = useState("");
  const { calls: voiceCalls, loading: callsLoading, error: callsError, refresh } = useCalls(30, !authServiceConfigured());
  const calls = useMemo(() => mapVoiceCalls(voiceCalls, agents), [voiceCalls, agents]);

  useEffect(() => {
    if (authServiceConfigured() || !voiceApiConfigured()) return;
    setVoiceServers([
      {
        id: "voice",
        label: "Voice server",
        agentSlug: "",
        apiUrl: registryApiUrl(),
        supportsDialout: true,
        direction: "outbound",
      },
    ]);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => notify(""), 4000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  return (
    <StoreContext.Provider
      value={{
        role,
        setRole: () => {},
        business,
        setBusiness,
        agents,
        setAgents,
        calls,
        voiceCalls,
        callsLoading,
        callsError,
        refreshCalls: refresh,
        plans,
        setPlans,
        notify,
      }}
    >
      {children}
      {toast ? (
        <div
          className={`${panel} vp-safe-bottom fixed right-4 z-[var(--vp-z-toast)] flex max-w-[calc(100%-2rem)] items-center gap-3 px-4 py-3 text-sm`}
          role="status"
        >
          <Check size={18} className="text-[#245949]" />
          {toast}
          <button type="button" className={`${ghost} px-2`} aria-label="Dismiss notification" onClick={() => notify("")}>
            <X size={17} />
          </button>
        </div>
      ) : null}
    </StoreContext.Provider>
  );
}

export function VoicePlatformShell() {
  const { user } = useAuth();
  const { role } = useStore();
  const [collapsed, collapse] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [tourReplayToken, setTourReplayToken] = useState(0);
  const workspaceAccess = getWorkspaceAccess(user);
  const walletLocked = workspaceAccess.level !== "full";
  const {currentData: bulkEnabled} = useBulkEnabledQuery(undefined, {skip: !authServiceConfigured() || role === "admin" || user?.tenantStatus !== "ACTIVE"});
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const studio = pathname.startsWith("/agents/");
  const tenantAgentsRoute = /^\/accounts\/[^/]+\/agents\/?$/.test(pathname);
  const section = tenantAgentsRoute
    ? { to: pathname, title: "Tenant agents", icon: AudioLines }
    : navItems.find((item) => item.to === pathname || (studio && item.to === "/agents") || (pathname.startsWith("/plan/") && item.to === "/plan") || (pathname.startsWith("/call-batches/") && item.to === "/call-batches"));
  const { plans, calls } = useStore();
  const currentPlan = plans.find((v) => v.id === "growth");
  const live = authServiceConfigured();
  const { data: wallet, isError: walletError } = useWalletBalanceQuery(undefined, {
    skip: !live || role !== "tenant" || user?.tenantStatus !== "ACTIVE",
    pollingInterval: 15000,
    refetchOnMountOrArgChange: true,
  });
  const availableBalance = wallet?.currency && !walletError
    ? formatWalletAmount(wallet.availableMinor, wallet.currency)
    : null;
  const walletLabel = walletLocked ? "Wallet locked" : walletError ? "Balance unavailable"
    : availableBalance ? `Available balance ${availableBalance}` : "View wallet";
  const used = Math.ceil(
    calls.filter((c) => c.business === demoTenantBusinessId).reduce((v, c) => v + c.duration, 0) / 60,
  );
  const roleName = role === "admin" ? "Super admin" : "Calling workspace";
  const name = user?.name ?? "User";
  const tenantLabel = user?.tenantName ?? "Your workspace";

  useEffect(() => {
    const openNav = () => setMobile(true);
    const closeNav = () => setMobile(false);
    window.addEventListener(ONBOARDING_NAV_EVENT, openNav);
    window.addEventListener(ONBOARDING_NAV_CLOSE_EVENT, closeNav);
    return () => {
      window.removeEventListener(ONBOARDING_NAV_EVENT, openNav);
      window.removeEventListener(ONBOARDING_NAV_CLOSE_EVENT, closeNav);
    };
  }, []);

  function sidebar(compact: boolean, mobileNav = false) {
    return <>
      <Link to="/" onClick={() => setMobile(false)} className={`flex min-h-[76px] items-center gap-3 border-b border-[#e8edf0] px-4 lg:px-5 ${compact ? "justify-center lg:px-3" : ""}`}>
        <span className="grid size-10 shrink-0 place-items-center rounded-[11px] bg-[#20383a] text-xl font-semibold text-white">V<span className="sr-only">oice Platform</span></span>
        <VpSidebarReveal hidden={compact} className="vp-sidebar-reveal--block">
          <span aria-hidden="true">
            <span className="block text-[17px] leading-5 font-semibold tracking-tight">Voice Platform</span>
            <span className={muted}>{roleName}</span>
          </span>
        </VpSidebarReveal>
      </Link>
      <nav aria-label="Primary" className="flex flex-col gap-1 px-3 pt-6">
        <VpSidebarReveal hidden={compact} className={`${kicker} vp-sidebar-reveal--block mb-2 px-2.5`}>
          Workspace
        </VpSidebarReveal>
        {navItems.filter(n => (!n.role || n.role === role) && (n.to !== "/call-batches" || (authServiceConfigured() && (role === "admin" || bulkEnabled)))).map(({ to, title, icon: Icon, onboarding }) => (
          <NavLink key={to} to={to} end={to === "/"} title={compact ? title : undefined} aria-label={title} onClick={() => setMobile(false)}
            data-onboarding={onboarding}
            className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium motion-safe:transition-colors motion-safe:duration-200 ${compact ? "justify-center" : ""} ${isActive ? "bg-[#e4f0ec] text-[#214c41]" : "text-[#465865] hover:bg-[#f0f4f4]"}`}>
            <Icon size={18} className="shrink-0" />
            <VpSidebarReveal hidden={compact}>{title}</VpSidebarReveal>
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto px-3 pb-3">
        {role === "tenant" && (live || currentPlan) ? (
          <div
            data-onboarding="sidebar-plan"
            className={cn(
              "vp-sidebar-plan mb-4 rounded-lg border p-3",
              walletLocked ? "border-[#e8dcc0] bg-[#fff9ed]" : "border-[#d9e7e1] bg-[#f1f7f4]",
              compact && "vp-sidebar-plan--hidden",
            )}
          >
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Zap size={16} /> {walletLocked ? "Wallet locked" : live ? "Wallet" : `${currentPlan?.name} plan`}
            </div>
            <p className={`${muted} mt-2`}>
              {walletLocked
                ? "Top-up unlocks after verification."
                : live
                  ? availableBalance ? availableBalance + " available" : walletLabel
                  : `${number(used)} / ${number(currentPlan?.minutes ?? 0)} min used`}
            </p>
            <Link onClick={() => setMobile(false)} to="/plan" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[#245949]">
              {live ? "View wallet" : walletLocked ? "View plan & usage" : "Manage plan"} <ArrowRight size={15} />
            </Link>
          </div>
        ) : null}
        <div className="border-t border-[#e8edf0] pt-3">
          {[[BarChart3, "Analytics"], [Settings, "Settings"]].map(([Item, label]) => {
            const Icon = Item as LucideIcon;
            return (
              <button key={String(label)} disabled aria-label={String(label)} title="Coming later" className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm text-[#626f7b] ${compact ? "justify-center" : ""}`}>
                <Icon size={18} className="shrink-0" />
                <VpSidebarReveal hidden={compact}>{String(label)}</VpSidebarReveal>
              </button>
            );
          })}
          {!mobileNav && (
            <button
              type="button"
              title={compact ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!compact}
              onClick={() => collapse(!collapsed)}
              className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm text-[#465865] hover:bg-[#f0f4f4] motion-safe:transition-colors motion-safe:duration-200 ${compact ? "justify-center" : ""}`}
            >
              <PanelLeftClose size={18} className={cn("vp-collapse-icon", compact && "vp-collapse-icon--flipped")} />
              <VpSidebarReveal hidden={compact}>Collapse</VpSidebarReveal>
            </button>
          )}
        </div>
      </div>
    </>;
  }

  return (
    <div className="vp-app-shell font-sans text-[#1f2933]">
      <aside
        className={cn(
          "vp-sidebar vp-motion-sidebar fixed inset-y-0 left-0 z-[var(--vp-z-sidebar)] hidden flex-col lg:flex",
          collapsed ? "w-[74px]" : "w-[234px]",
        )}
      >
        {sidebar(collapsed)}
      </aside>
      {mobile && <Dialog title="Navigation" onClose={() => setMobile(false)} drawer="left"><div className="flex min-h-[calc(100dvh-78px)] flex-col">{sidebar(false, true)}</div></Dialog>}
      <div className={cn("vp-motion-main min-w-0", collapsed ? "lg:pl-[74px]" : "lg:pl-[234px]")}>
        <header className="vp-app-header sticky top-0 z-[var(--vp-z-header)] flex min-h-[68px] items-center justify-between gap-2 px-4 sm:px-7 xl:px-8">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              data-onboarding="nav-menu"
              className={`${ghost} -ml-2 min-h-11 min-w-11 px-2 lg:hidden`}
              onClick={() => setMobile(true)}
              aria-label="Open navigation"
            >
              <Menu size={21} />
            </button>
            <nav
              aria-label="Breadcrumb"
              className={cn(
                "flex min-w-0 max-w-[min(100%,11rem)] items-center gap-1.5 text-sm sm:max-w-[min(100%,14rem)] sm:gap-2 md:max-w-none md:gap-3",
                live && role === "tenant" && "max-sm:hidden",
              )}
            >
              <Link to="/" className="inline-flex min-h-11 shrink-0 items-center gap-2 text-[#526371]">
                <House size={16} aria-hidden />
                <span className="hidden md:inline">Home</span>
              </Link>
              <ChevronRight size={14} className="shrink-0 text-[#667887]" aria-hidden />
              <span aria-current="page" className="min-w-0 truncate font-medium">
                {section?.title ?? "Voice Platform"}
              </span>
            </nav>
          </div>
          <div className="vp-header-actions flex shrink-0 items-center gap-0.5 sm:gap-1 md:gap-3">
            {live && role === "tenant" && (
              <Link
                to="/plan"
                aria-label={walletLabel}
                title={walletLabel}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[#dce6e3] bg-[#f2f7f5] px-2.5 text-sm font-semibold tabular-nums text-[#26574a] hover:bg-[#e4f0ec] sm:px-3"
              >
                <Wallet size={17} className="shrink-0" aria-hidden />
                <span className="max-w-[32vw] truncate sm:max-w-[12rem]">
                  {availableBalance ?? (walletLocked ? "Locked" : "Wallet")}
                </span>
              </Link>
            )}
            <button
              type="button"
              className={`${ghost} inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 px-2 text-sm font-medium md:min-w-0 md:justify-start md:gap-2 md:px-3`}
              onClick={() => {
                if (pathname !== VP_TOUR_DASHBOARD_PATH) {
                  navigate(VP_TOUR_DASHBOARD_PATH, { state: { vpTourReplay: Date.now() } });
                  return;
                }
                setTourReplayToken(Date.now());
              }}
              aria-label="Product tour"
            >
              <CircleHelp size={17} aria-hidden />
              <span className="hidden md:inline">Tour</span>
            </button>
            {role === "tenant" && (
              <span className="hidden max-w-[9rem] items-center gap-2 truncate rounded-full border border-[#dce6e3] bg-[#f2f7f5] px-3 py-1.5 text-sm font-medium text-[#26574a] xl:inline-flex">
                <Building2 size={15} className="shrink-0" aria-hidden />
                <span className="truncate">{tenantLabel}</span>
              </span>
            )}
            <span className="hidden h-7 w-px bg-[#e4e9ed] lg:block" aria-hidden />
            <VpUserMenu
              name={name}
              headerLabel={headerDisplayName(name)}
              role={role}
              tenantLabel={tenantLabel}
              initials={userInitials(name)}
            />
          </div>
        </header>
        <main
          className={
            studio
              ? "mx-auto max-w-[1550px] p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-6"
              : "mx-auto w-full max-w-7xl px-3 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-7 sm:py-6 xl:px-8 xl:py-7 2xl:max-w-none"
          }
        >
          {!studio ? <div className="mb-5"><WorkspaceBanner /></div> : null}
          <VpAnimatedOutlet />
        </main>
      </div>
      <OnboardingTour replayToken={tourReplayToken} />
    </div>
  );
}

function Dialog({ title, children, onClose, drawer }: { title: string; children: ReactNode; onClose: () => void; drawer?: "left" | "right" }) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const tourFriendlyLayer = isOnboardingTourActive();
  useEffect(() => {
    opener.current = document.activeElement as HTMLElement;
    const dialog = ref.current!;
    if (isOnboardingTourActive()) {
      dialog.show();
    } else {
      dialog.showModal();
    }
    return () => {
      dialog.close();
      opener.current?.focus();
    };
  }, []);
  return (
    <>
    {tourFriendlyLayer ? (
      <button
        type="button"
        aria-label="Close navigation"
        className="vp-dialog-scrim fixed inset-0 z-[calc(var(--vp-z-drawer)-1)] border-0 bg-[#14232a]/55 p-0 motion-safe:animate-[vp-dialog-backdrop-in_220ms_ease-out_both]"
        onClick={onClose}
      />
    ) : null}
  <dialog ref={ref} aria-label={title} onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    className={cn(
      "vp-dialog-animate fixed max-w-[calc(100%-2rem)] border border-[#e0e6eb] bg-white text-[#1f2933] shadow-xl backdrop:bg-[#14232a]/55",
      tourFriendlyLayer && "z-[var(--vp-z-drawer)]",
      drawer ? "overflow-hidden" : "overflow-y-auto",
      drawer
        ? cn(
            "inset-y-0 m-0 flex h-dvh max-h-none w-[min(100%,28rem)] flex-col sm:w-[440px]",
            drawer === "right" ? "vp-dialog--drawer-right left-auto right-0" : "vp-dialog--drawer-left left-0 right-auto",
          )
        : "vp-dialog--modal m-auto w-[min(100%,32rem)] rounded-xl sm:w-[520px]",
    )}>
    <section className={drawer ? "flex min-h-0 flex-1 flex-col" : undefined}>
      <div className="flex min-h-16 shrink-0 items-center justify-between gap-4 border-b border-[#e0e6eb] px-5">
        <h2 className="text-lg font-semibold">{title}</h2>
        <button className={`${ghost} px-2`} onClick={onClose} aria-label="Close dialog">
          <X size={20} />
        </button>
      </div>
      {drawer ? <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div> : children}
    </section>
  </dialog>
    </>
  );
}

function Intro({ title, text, label, children }: { title: string; text: string; label?: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col items-stretch justify-between gap-4 sm:mb-6 sm:flex-row sm:flex-wrap sm:items-end">
      <div className="min-w-0">
        {label ? <p className={`${kicker} mb-2`}>{label}</p> : null}
        <h1 className="text-[1.625rem] leading-[1.12] font-semibold tracking-[-.035em] sm:text-[2rem] lg:text-[2.375rem]">
          {title}
        </h1>
        <p className={`${muted} mt-2 max-w-2xl`}>{text}</p>
      </div>
      {children ? <div className="flex w-full shrink-0 flex-wrap gap-2 sm:w-auto sm:justify-end">{children}</div> : null}
    </div>
  );
}

function Pill({ value }: { value: string }) {
  return <VPBadge value={value} />;
}

function Empty({ icon: Icon = CircleHelp, title, text }: { icon?: LucideIcon; title: string; text: string }) {
  return <div className="grid min-h-44 place-items-center p-6 text-center"><div><span className="mx-auto mb-3 grid size-11 place-items-center rounded-xl bg-[#edf5f1] text-[#316655]"><Icon size={20} /></span><p className="font-semibold">{title}</p><p className={`${muted} mx-auto mt-1 max-w-xs`}>{text}</p></div></div>;
}

function Section({ title, text, icon: Icon, action }: { title: string; text: string; icon?: LucideIcon; action?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-b border-[#e6ebef] px-4 py-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-5 sm:py-4">
      <div className="flex min-w-0 items-center gap-3">
        {Icon ? (
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#eaf4ef] text-[#29604f]">
            <Icon size={19} />
          </span>
        ) : null}
        <div className="min-w-0">
          <h2 className="text-base leading-tight font-semibold tracking-tight sm:text-lg">{title}</h2>
          <p className={`${muted} mt-0.5`}>{text}</p>
        </div>
      </div>
      {action ? <div className="w-full min-w-0 sm:w-auto">{action}</div> : null}
    </div>
  );
}

function Table({ headers, children, label }: { headers: string[]; children: ReactNode; label: string }) {
  return <div tabIndex={0} role="region" aria-label={label} className="vp-table-scroll"><table className="w-full border-collapse"><thead className="border-y border-[#e7edf0] bg-white/45 backdrop-blur-md"><tr>{headers.map((h) => <th key={h} scope="col" className={th}>{h}</th>)}</tr></thead><tbody className="divide-y divide-[#e9eef1]">{children}</tbody></table></div>;
}

function WaveArt() {
  return <svg aria-hidden="true" className="vp-hero-wave vp-dashboard-hero-wave pointer-events-none absolute inset-y-0 right-0 h-full w-[53%] min-w-[280px] text-[#80a99e] sm:min-w-[450px]" viewBox="0 0 540 230" preserveAspectRatio="xMaxYMid slice" fill="none">
    <defs><pattern id="hero-grid" width="27" height="27" patternUnits="userSpaceOnUse"><path d="M27 0H0v27" stroke="#aed4c7" strokeOpacity=".16" /></pattern><linearGradient id="hero-fade"><stop stopColor="white" stopOpacity="0" /><stop offset=".62" stopColor="white" /></linearGradient><mask id="hero-mask"><rect width="540" height="230" fill="url(#hero-fade)" /></mask></defs>
    <g mask="url(#hero-mask)"><rect width="540" height="230" fill="url(#hero-grid)" /><path d="M0 124H540" stroke="#84a69f" strokeOpacity=".45" strokeDasharray="3 5" />
    {Array.from({ length: 67 }, (_, i) => { const s = Math.sin(i * .53) ** 2; const envelope = 7 + 58 * Math.sin(i / 66 * Math.PI) ** 2 + (i > 35 ? 21 : 0); const h = 3 + s * envelope; return <path key={i} className="vp-hero-wave-bar" style={{ "--wave-i": i } as React.CSSProperties} d={`M${i * 8 + 5} ${124 - h}v${h * 2}`} stroke={i % 4 === 0 ? "#a0e1ca" : "#66b49e"} strokeOpacity={i % 4 === 0 ? ".94" : ".63"} strokeWidth="2.7" strokeLinecap="round" />; })}</g>
  </svg>;
}

const ADMIN_HERO_DEMO_STATUSES = ["Active", "Pending", "Paused"] as const;

function adminHeroStatusDot(index: number) {
  if (index === 0) return "bg-[#8bdcb9]";
  if (index === 1) return "bg-[#f5cd85]";
  return "bg-[#b5c0c7]";
}

export function VoicePlatformDashboard() {
  const { user } = useAuth();
  const { role, business, calls, agents, voiceCalls, callsLoading, callsError, refreshCalls } = useStore();
  const displayName = user?.name?.trim() || user?.email?.trim() || "there";
  const demoBusiness = business.find((v) => v.id === demoTenantBusinessId);
  const liveAuth = authServiceConfigured();
  const liveAdminDashboard = role === "admin" && liveAuth;
  const { data: activeTenantsPage, isLoading: activeTenantsLoading } = useListAdminTenantsQuery(
    { page: 0, size: 1, status: "ACTIVE" },
    { skip: !liveAdminDashboard },
  );
  const { data: pendingTenantsPage, isLoading: pendingTenantsLoading } = useListAdminTenantsQuery(
    { page: 0, size: 1, status: "PENDING_VERIFICATION" },
    { skip: !liveAdminDashboard },
  );
  const { data: suspendedTenantsPage, isLoading: suspendedTenantsLoading } =
    useListAdminTenantsQuery(
      { page: 0, size: 1, status: "SUSPENDED" },
      { skip: !liveAdminDashboard },
    );
  const adminHeroTenantCounts = useMemo(
    () =>
      liveAdminDashboard
        ? [
            {
              label: "Active",
              count: activeTenantsPage?.totalElements ?? 0,
              loading: activeTenantsLoading,
            },
            {
              label: "Pending",
              count: pendingTenantsPage?.totalElements ?? 0,
              loading: pendingTenantsLoading,
            },
            {
              label: "Suspended",
              count: suspendedTenantsPage?.totalElements ?? 0,
              loading: suspendedTenantsLoading,
            },
          ]
        : null,
    [
      liveAdminDashboard,
      activeTenantsPage?.totalElements,
      activeTenantsLoading,
      pendingTenantsPage?.totalElements,
      pendingTenantsLoading,
      suspendedTenantsPage?.totalElements,
      suspendedTenantsLoading,
    ],
  );
  const workspaceName =
    user?.tenantName?.trim() || (liveAuth ? "" : demoBusiness?.name?.trim() || "");
  const tenantHeroFallback =
    liveAuth && role === "tenant" && !workspaceName
      ? (() => {
          const email = user?.email?.trim();
          if (email?.includes("@")) return email.split("@")[0] ?? "Your calling workspace";
          if (user?.role === "tenant_admin") return "Tenant administrator workspace";
          if (user?.role === "super_admin") return "Platform administrator workspace";
          return "Your calling workspace";
        })()
      : "";
  const workspaceSubtitle = [
    workspaceName || tenantHeroFallback,
    user?.useCase?.trim() || (liveAuth ? "" : demoBusiness?.purpose?.trim() || ""),
  ]
    .filter(Boolean)
    .join(" · ");
  const [days, setDays] = useState(7);
  const [livePick, setLivePick] = useState("");
  const liveTenant = liveAuth && role === "tenant" && user?.tenantStatus === "ACTIVE";
  const fromDate = useMemo(() => callDatesForDays(days).fromDate, [days]);
  const options = {skip: !liveTenant, pollingInterval: 5000, skipPollingIfUnfocused: true};
  const recent = useListCallsQuery({fromDate, size: 20}, options);
  const summary = useGetCallsSummaryQuery({fromDate}, options);
  const metrics = summary.currentData;
  const all = liveAuth
    ? (recent.currentData?.content ?? []).map(entry => mapCallEntryToCall(entry))
    : scoped(calls, role);
  const period = liveAuth ? all : all.filter((c) => c.time >= Date.parse(fromDate));
  const done = period.filter((c) => c.status === "Completed");
  const average = (key: "duration" | "response" | "latency") => done.length ? done.reduce((sum, c) => sum + c[key], 0) / done.length : 0;
  const live = all.filter(c => active(c) || c.status === "Connected" || c.status === "Queued");
  const connectedCount =
    metrics?.connectedCalls ?? (done.length + period.filter((c) => c.status === "In progress").length);
  const total = metrics?.totalCalls ?? period.length;
  const connectionRate = total
    ? Math.round((connectedCount / total) * 100)
    : 0;
  const stats: { label: string; value: string | number; sub: string; icon: LucideIcon }[] = [
    { label: "Total calls", value: number(total), sub: "All calls in period", icon: Phone },
    {
      label: "Connected",
      value: number(connectedCount),
      sub: `${connectionRate}% connection rate`,
      icon: PhoneCall,
    },
    { label: "Live calls", value: live.length, sub: "Active or ringing", icon: Radio },
    {
      label: "Avg. duration",
      value: metrics?.averageDurationSeconds != null ? duration(metrics.averageDurationSeconds) : done.length ? duration(average("duration")) : "—",
      sub: "Per measured call",
      icon: Clock3,
    },
    {
      label: "Avg. response",
      value: metrics?.averageResponseSeconds != null ? `${metrics.averageResponseSeconds.toFixed(2)}s` : done.length ? `${average("response").toFixed(2)}s` : "—",
      sub: "Agent response time",
      icon: Timer,
    },
    {
      label: "Avg. route latency",
      value: metrics?.averageRouteMs != null ? `${Math.round(metrics.averageRouteMs)}ms` : done.length ? `${Math.round(average("latency"))}ms` : "—",
      sub: "Voice routing",
      icon: Zap,
    },
  ];
  return <>
    <Intro label={role === "admin" ? "Platform operations" : "Calling workspace"} title="Dashboard" text={role === "admin" ? "Monitor voice activity, business accounts, and platform performance." : "Keep track of your voice activity and manage outbound calls."}>
      <VpSelect
        className="w-full shrink-0 sm:w-auto"
        useFieldStyles={false}
        menuAlign="end"
        aria-label="Activity date range"
        value={String(days)}
        onValueChange={(v) => setDays(Number(v))}
        options={dashboardRangeOptions}
        triggerClassName={cn(
          secondary,
          "w-full min-w-0 gap-2 border-[#d5dde4] shadow-none sm:w-auto sm:min-w-[11.5rem] focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2",
        )}
      />
    </Intro>
    {callsError ? <VpDataError message={callsError} onRetry={() => void refreshCalls()} /> : null}
    {(recent.isError || summary.isError) && <VpDataError message="Unable to load call activity." onRetry={() => {
      void recent.refetch();
      void summary.refetch();
    }}/>}
    <section data-onboarding="dashboard-hero" className="relative isolate mb-5 overflow-hidden rounded-[15px] bg-[#203737] px-4 py-4 text-white sm:mb-6 sm:px-6 sm:py-6">
      <WaveArt />
      <div className="relative z-[1] w-fit max-w-full rounded-lg bg-[#203737]/90 pr-3">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-[.14em] text-[#b2e5d2] uppercase">
          <AudioLines size={16} aria-hidden />
          {role === "admin" ? "Voice platform overview" : "Calling workspace"}
        </div>
        <h2 className="mt-1 text-[1.375rem] leading-tight font-semibold tracking-tight sm:text-[1.7rem] lg:text-[2rem]">{role === "admin" ? "Platform overview" : `Good to see you, ${displayName}.`}</h2>
        {role === "admin" ? (
          <div className="mt-3.5 flex flex-wrap gap-2 sm:gap-5" aria-label="Tenant status summary">
            {adminHeroTenantCounts
              ? adminHeroTenantCounts.map((item, i) => (
                  <div
                    key={item.label}
                    className={`flex items-center gap-2 ${i > 0 ? "sm:border-l sm:border-[#557773] sm:pl-5" : ""}`}
                  >
                    <span className={`size-2 rounded-full ${adminHeroStatusDot(i)}`} aria-hidden />
                    <span className="text-base font-semibold tabular-nums">
                      {item.loading ? (
                        <Skeleton
                          className="inline-block h-5 w-10 rounded bg-[#557773]/60"
                          aria-hidden
                        />
                      ) : (
                        number(item.count)
                      )}
                    </span>
                    <span className="text-sm text-[#d8e9e6]">{item.label}</span>
                  </div>
                ))
              : ADMIN_HERO_DEMO_STATUSES.map((status, i) => (
                  <div
                    key={status}
                    className={`flex items-center gap-2 ${i > 0 ? "sm:border-l sm:border-[#557773] sm:pl-5" : ""}`}
                  >
                    <span className={`size-2 rounded-full ${adminHeroStatusDot(i)}`} aria-hidden />
                    <span className="text-base font-semibold tabular-nums">
                      {business.filter((v) => v.status === status).length}
                    </span>
                    <span className="text-sm text-[#d8e9e6]">{status}</span>
                  </div>
                ))}
          </div>
        ) : workspaceSubtitle ? (
          <p className="mt-3 text-sm text-[#d8e9e6]">{workspaceSubtitle}</p>
        ) : role === "tenant" && liveAuth ? (
          <p className="mt-3 text-sm text-[#d8e9e6]">Your calling workspace</p>
        ) : null}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5">
          <Link className={`${btn} w-full justify-center bg-[#dff5ea] text-[#1b493e] hover:bg-white sm:w-auto`} to={role === "admin" ? "/accounts" : "/call-logs"}>{role === "admin" ? "Review accounts" : "View call logs"} <ArrowRight size={16} /></Link>
          <Link className={`${btn} w-full justify-center border border-[#71918b] text-white hover:bg-[#385552] sm:w-auto`}
            to={role === "admin" ? liveAuth ? "/wallet-settings" : "/plans" : "/recordings"}>
            {role === "admin" ? liveAuth ? "Trial reviews" : "Manage plans" : "Browse recordings"}
          </Link>
        </div>
      </div>

    </section>
    {liveAuth && role === "tenant" && <VerificationSteps/>}
    {liveAuth && role === "tenant" && user?.tenantStatus === "ACTIVE" && user.reviewStatus === "PENDING" &&
      <Link to="/plan" className={secondary}>View organisation review and wallet</Link>}
    {liveAdminDashboard ? <Link className={secondary} to="/call-logs">View calls by tenant</Link> : <>
    <section className="mb-6" aria-label="Call performance">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-semibold tracking-tight">Call performance</h2><span className={muted}>{days === 1 ? "Today (UTC)" : `Last ${days} days`}</span></div>
      {callsLoading || recent.isLoading || summary.isLoading ? (
        <VpMetricCardsSkeleton />
      ) : (
        <VpStagger className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:gap-4 xl:grid-cols-6">
          {stats.map(({ label, value, sub, icon: Icon }, index) => (
            <div
              key={label}
              className={cn(`${panel} min-w-0 p-3.5 sm:p-4`, index >= 4 && "hidden sm:block")}
            >
              <div className="mb-2.5 grid size-9 place-items-center rounded-lg bg-[#eaf4ef] text-[#2b6552]">
                <Icon size={17} />
              </div>
              <p className="text-sm font-medium leading-tight text-[#435563]">{label}</p>
              <p className="mt-1.5 text-[29px] leading-none font-semibold tracking-tight tabular-nums">{value}</p>
              <p className={`${muted} mt-2 leading-tight`}>{sub}</p>
            </div>
          ))}
        </VpStagger>
      )}
      {!callsLoading && !recent.isFetching && !recent.isError && total === 0 ? (
        <div className={`${panel} mt-3 overflow-hidden`}>
          <Empty
            icon={Phone}
            title="No calls in this period"
            text={
              role === "tenant"
                ? "When you place calls, performance and recent activity will show up here."
                : "Call activity for accounts appears in each tenant’s workspace when telemetry is connected."
            }
          />
          {role === "tenant" ? (
            <div className="flex flex-wrap justify-center gap-2 border-t border-[#e6ebef] px-4 py-3">
              <Link className={secondary} to="/call-logs">
                View call logs
              </Link>
              <a className={primary} href="#vp-initiate-call">
                Initiate a call
              </a>
            </div>
          ) : (
            <div className="flex justify-center border-t border-[#e6ebef] px-4 py-3">
              <Link className={secondary} to="/accounts">
                Review accounts
              </Link>
            </div>
          )}
        </div>
      ) : null}
    </section>
    <div
      className={cn(
        "vp-dashboard-ops",
        role === "tenant" ? "vp-dashboard-ops--tenant" : "vp-dashboard-ops--admin",
      )}
    >
      {role === "tenant" && (
        <div data-onboarding="initiate-call" className="min-h-0 min-w-0">
          <InitiateCallBridge />
        </div>
      )}
      <VpLiveTranscript
        voiceCalls={voiceCalls}
        apiCalls={liveAuth ? live : undefined}
        selectedId={livePick}
        onSelectId={setLivePick}
        initiateCallOnPage={role === "tenant"}
        canLinkToInitiate={role === "tenant"}
        agentLabel={(c) => {
          const ui = calls.find((row) => row.id === c.id);
          return ui ? agentLabelFor(ui, voiceCalls, agents) : c.voice_agents?.name ?? "Voice agent";
        }}
      />
      <div className={cn("vp-dashboard-ops-recent min-w-0", role !== "tenant" && "min-w-0")}>
        <CallTable rows={period.slice(0, 10)} recent liveCalls={liveAuth} loading={callsLoading || recent.isLoading} />
      </div>
    </div>
    </>}
  </>;
}

function InitiateCallBridge() {
  const { notify, refreshCalls } = useStore();
  return <InitiateCallCard notify={notify} onSuccess={async () => { if (!authServiceConfigured()) await refreshCalls(); }} />;
}

function Label({ text, children }: { text: string; children: ReactNode }) {
  return <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium">{text}{children}</label>;
}
function Alert({ children }: { children: ReactNode }) {
  return <p role="alert" className="rounded-lg border border-[#f0c9cc] bg-[#fdf0f2] px-3 py-2.5 text-sm text-[#8d2935]">{children}</p>;
}

function CallTable({
  rows,
  recent = false,
  recordings = false,
  loading = false,
  emptyFiltered = false,
  liveCalls = false,
  adminTenantId,
  readOnly = false,
  onCallsRefetch,
}: {
  rows: Call[];
  recent?: boolean;
  recordings?: boolean;
  loading?: boolean;
  /** True when search/status filters yielded zero rows but data may exist. */
  emptyFiltered?: boolean;
  liveCalls?: boolean;
  adminTenantId?: string;
  readOnly?: boolean;
  onCallsRefetch?: () => void;
}) {
  const { agents, voiceCalls, refreshCalls, notify } = useStore();
  const [detail, setDetail] = useState<Call>();
  const [remove, setRemove] = useState<Call>();
  const [play, setPlay] = useState<Call>();
  const [deleting, setDeleting] = useState(false);
  const [deleteCallApi] = useDeleteCallMutation();
  const [fetchPlayback, playbackQuery] = useLazyGetCallRecordingPlaybackQuery();
  const [fetchAdminPlayback, adminPlaybackQuery] =
    useLazyGetAdminTenantCallRecordingPlaybackQuery();
  const activePlayback = adminTenantId ? adminPlaybackQuery : playbackQuery;

  useEffect(() => {
    if (!play || !liveCalls || !play.recordingId) return;
    if (adminTenantId) {
      void fetchAdminPlayback({
        tenantId: adminTenantId,
        callId: play.id,
        recordingId: play.recordingId,
      });
      return;
    }
    void fetchPlayback({ callId: play.id, recordingId: play.recordingId });
  }, [play, liveCalls, adminTenantId, fetchPlayback, fetchAdminPlayback]);
  const compact = recent;
  const cardVariant = compact ? "compact" : recordings ? "recordings" : "full";
  const columns = recordings
    ? ["Time", "Phone number", "Agent", "Duration", "Play"]
    : compact
      ? ["Call", "Agent", "Status", "Duration"]
      : ["Time", "Phone number", "Agent", "Direction", "Status", "Duration", "Actions"];
  if (liveCalls && !recordings) columns.splice(columns.indexOf("Duration") + 1, 0, "Cost");
  return (
    <section className={`${panel} min-w-0 overflow-hidden`}>
      {recent && (
        <Section
          title="Recent call logs"
          text="Latest calls across your view"
          icon={Phone}
          action={
            <Link
              to="/call-logs"
              className={`${ghost} -mr-2 w-full justify-center text-[#245949] sm:w-auto sm:justify-start`}
            >
              View all <ArrowRight size={16} />
            </Link>
          }
        />
      )}
      {loading ? (
        <>
          <VpCallLogCardsSkeleton rows={recent ? 5 : 8} />
          <div className="hidden md:block">
            <Table headers={columns} label={recordings ? "Recordings" : "Call logs"}>
              <VpCallTableRowsSkeleton
                columns={columns.length}
                rows={recent ? 5 : 8}
                compact={compact}
                recordings={recordings}
              />
            </Table>
          </div>
        </>
      ) : rows.length ? (
        <>
          <VpCallLogCards
            variant={cardVariant}
            rows={rows}
            voiceCalls={voiceCalls}
            agents={agents}
            liveCalls={liveCalls}
            onOpenTranscript={setDetail}
            onPlay={recordings || !compact ? (call) => setPlay(call) : undefined}
            onDelete={
              !readOnly && !recordings && !compact ? (call) => setRemove(call) : undefined
            }
          />
          <div className="hidden md:block">
          <Table headers={columns} label={recordings ? "Recordings" : "Call logs"}>
          {rows.map((call) => {
            const Icon = call.direction === "Outbound" ? ArrowUpRight : ArrowDownLeft;
            const name = callDisplayAgentLabel(call, voiceCalls, agents);
            const canPlay = callCanPlayRecording(call);
            const rowKey =
              recordings && call.recordingId ? `${call.id}-${call.recordingId}` : call.id;
            return (
              <tr className="hover:bg-[#f8fafb]" key={rowKey}>
                {compact ? (
                  <td className={td}>
                    <button
                      type="button"
                      onClick={() => setDetail(call)}
                      className="flex min-h-11 items-center gap-2 rounded text-left hover:text-[#246c57]"
                    >
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#edf3f3] text-[#426561]">
                        <Icon size={17} />
                      </span>
                      <span className="vp-break-anywhere font-medium">
                        {call.phone}
                        <span className="block text-sm font-normal text-[#526371]">
                          {time(call.time)} · {call.direction}
                        </span>
                      </span>
                    </button>
                  </td>
                ) : (
                  <>
                    <td className={td}>
                      <span className="font-medium">{date(call.time)}</span>
                      <span className="block text-sm text-[#526371]">{time(call.time)}</span>
                    </td>
                    <td className={`${td} font-medium`}>
                      {call.phone}
                      {call.customer ? (
                        <span className="block text-sm text-[#526371]">
                          {call.customer}
                          {call.company ? ` · ${call.company}` : ""}
                        </span>
                      ) : null}
                    </td>
                  </>
                )}
                <td className={td}>{name}</td>
                {!compact && !recordings ? (
                  <td className={td}>
                    <span className="flex items-center gap-1.5">
                      <Icon size={15} className="text-[#326453]" />
                      {call.direction}
                    </span>
                  </td>
                ) : null}
                {!recordings ? (
                  <td className={td}>
                    <Pill value={call.status} />
                  </td>
                ) : null}
                <td className={`${td} tabular-nums text-[#526371]`}>
                  {call.duration ? duration(call.duration) : "—"}
                </td>
                {liveCalls && !recordings && <td className={`${td} tabular-nums`}>{call.cost ?? "—"}</td>}
                {!compact ? (
                  <td className={td}>
                    {recordings ? (
                      liveCalls && call.recordingId ? (
                        <button
                          type="button"
                          className={`${secondary} min-w-11 px-2`}
                          aria-label={`Play recording for ${call.phone}`}
                          onClick={() => setPlay(call)}
                        >
                          <Play size={16} />
                        </button>
                      ) : (
                      <RecordingButton
                        path={call.recordingPath}
                        agentSlug={call.agentSlug}
                        onPlayRequest={() => setPlay(call)}
                      />
                      )
                    ) : (
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => setDetail(call)} className={ghost}>
                          Transcript
                        </button>
                        <button
                          aria-label={`Play recording for ${call.phone}`}
                          title="Play recording"
                          className={`${secondary} min-w-11 px-2`}
                          disabled={!canPlay}
                          onClick={() => setPlay(call)}
                        >
                          <Play size={16} />
                        </button>
                        {!readOnly ? (
                          <button
                            aria-label={`Delete call to ${call.phone}`}
                            title="Delete call"
                            onClick={() => setRemove(call)}
                            className={`${ghost} min-w-11 px-2 text-[#a32732]`}
                          >
                            <Trash2 size={16} />
                          </button>
                        ) : null}
                      </div>
                    )}
                  </td>
                ) : null}
              </tr>
            );
          })}
        </Table>
          </div>
        </>
      ) : emptyFiltered ? (
        <Empty
          icon={recordings ? Headphones : Phone}
          title="No matches"
          text="Try a different search term or clear the status filter."
        />
      ) : (
        <Empty
          icon={recordings ? Headphones : Phone}
          title={recordings ? "No recordings yet" : "No calls yet"}
          text={
            recordings
              ? "Recordings appear when completed calls include audio."
              : "When you place or receive calls, they will appear here."
          }
        />
      )}
      {detail ? (
        <Dialog title="Call transcript" onClose={() => setDetail(undefined)} drawer="right">
          <VpTranscriptPanel
            call={rows.find(row => row.id === detail.id) ?? detail}
            agentName={callDisplayAgentLabel(detail, voiceCalls, agents)}
            dateLabel={date(detail.time)}
            timeLabel={time(detail.time)}
            transcriptSource={detail.callDataSource === "api" ? "api" : "legacy"}
            adminTenantId={adminTenantId}
          />
        </Dialog>
      ) : null}
      {remove ? (
        <Confirm
          title="Delete this call?"
          text={`Remove the call to ${remove.phone}, its transcript, and recording from the dashboard.`}
          action={deleting ? "Deleting…" : "Delete call"}
          cancel={() => !deleting && setRemove(undefined)}
          confirm={() => {
            if (deleting) return;
            setDeleting(true);
            void (async () => {
              if (liveCalls) {
                try {
                  await deleteCallApi({ callId: remove.id }).unwrap();
                  setRemove(undefined);
                  notify("Call deleted.");
                  onCallsRefetch?.();
                } catch (err) {
                  notify(getCallApiErrorMessage(err));
                } finally {
                  setDeleting(false);
                }
                return;
              }
              const err = await deleteVoiceCall(remove.id, remove.agentSlug);
              setDeleting(false);
              if (err) {
                notify(err);
                return;
              }
              setRemove(undefined);
              notify("Call deleted.");
              await refreshCalls();
            })();
          }}
        />
      ) : null}
      {play ? (
        <Dialog title="Call recording" onClose={() => setPlay(undefined)}>
          <div className="p-5">
            <VpRecordingPanel
              path={liveCalls && play.recordingId ? undefined : play.recordingPath}
              durationSec={play.duration}
              agentSlug={play.agentSlug}
              phone={play.phone}
              dateLabel={date(play.time)}
              agentName={callDisplayAgentLabel(play, voiceCalls, agents)}
              playbackUrl={
                liveCalls && play.recordingId
                  ? activePlayback.data?.url ?? null
                  : undefined
              }
              playbackLoading={
                liveCalls && play.recordingId ? activePlayback.isFetching : false
              }
              playbackError={
                liveCalls && play.recordingId && activePlayback.isError
                  ? getCallApiErrorMessage(activePlayback.error)
                  : null
              }
              onRetryPlayback={
                liveCalls && play.recordingId
                  ? () => {
                      if (adminTenantId) {
                        void fetchAdminPlayback({
                          tenantId: adminTenantId,
                          callId: play.id,
                          recordingId: play.recordingId!,
                        });
                        return;
                      }
                      void fetchPlayback({
                        callId: play.id,
                        recordingId: play.recordingId!,
                      });
                    }
                  : undefined
              }
            />
          </div>
        </Dialog>
      ) : null}
    </section>
  );
}

function Confirm({ title, text, action, cancel, confirm }: { title: string; text: string; action: string; cancel: () => void; confirm: () => void }) {
  return <Dialog title={title} onClose={cancel}><div className="space-y-5 p-5"><p className={muted}>{text}</p><div className="flex flex-wrap justify-end gap-2"><button className={secondary} onClick={cancel}>Cancel</button><button className={danger} onClick={confirm}>{action}</button></div></div></Dialog>;
}

function SearchBox({ value, set, placeholder }: { value: string; set: (s: string) => void; placeholder: string }) {
  return <label className="relative flex w-full items-center sm:w-72"><Search size={17} className="pointer-events-none absolute left-3 text-[#526371]" /><span className="sr-only">{placeholder}</span><input className={`${field} pl-9`} type="search" value={value} onChange={(e) => set(e.target.value)} placeholder={placeholder} /></label>;
}

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const handle = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(handle);
  }, [value, delayMs]);
  return debounced;
}

export function VoicePlatformCallHistory({ recordings = false }: { recordings?: boolean }) {
  const { calls, agents, voiceCalls, role, callsLoading, callsError, refreshCalls } = useStore();
  const liveAuth = authServiceConfigured();
  const liveTenantCalls = liveAuth && role !== "admin";
  const liveAdminCalls = liveAuth && role === "admin";
  const [searchParams, setSearchParams] = useSearchParams();
  const adminTenantId = searchParams.get("tenantId")?.trim() ?? "";
  const adminTenantReady = liveAdminCalls && Boolean(adminTenantId);
  const apiCallsActive = liveTenantCalls || adminTenantReady;
  const liveCalls = apiCallsActive;

  const [q, search] = useState("");
  const debouncedQ = useDebouncedValue(q, 300);
  const [status, setStatus] = useState("");
  const [agentFilter, setAgentFilter] = useState("");
  const [directionFilter, setDirectionFilter] = useState("");
  const [datePreset, setDatePreset] = useState<CallDatePreset>("all");
  const [page, setPage] = useState(0);

  const listDateParams = useMemo(
    () => callListDatesFromPreset(datePreset),
    [datePreset],
  );
  const legacyTimeCutoff = listDateParams.fromDate ? Date.parse(listDateParams.fromDate) : null;

  const { data: adminTenantsPage, isLoading: adminTenantsLoading } = useListAdminTenantsQuery(
    { page: 0, size: 100 },
    { skip: !liveAdminCalls },
  );

  useEffect(() => {
    if (!liveAdminCalls || adminTenantId) return;
    const first = adminTenantsPage?.content?.[0]?.tenantId;
    if (!first) return;
    setSearchParams({ tenantId: first }, { replace: true });
  }, [liveAdminCalls, adminTenantId, adminTenantsPage?.content, setSearchParams]);

  const adminTenantOptions = useMemo(() => {
    return (adminTenantsPage?.content ?? []).map((t) => ({
      value: t.tenantId,
      label: tenantDisplayName(t),
    }));
  }, [adminTenantsPage?.content]);

  const selectedAdminTenant = useMemo(
    () => adminTenantsPage?.content?.find((t) => t.tenantId === adminTenantId),
    [adminTenantsPage?.content, adminTenantId],
  );

  const { data: myAgentsPage } = useListMyAgentsQuery(
    { page: 0, size: 100 },
    { skip: !liveTenantCalls },
  );
  const { data: adminAgentsPage } = useListAdminTenantAgentsQuery(
    { tenantId: adminTenantId, page: 0, size: 100 },
    { skip: !adminTenantReady },
  );
  const apiAgents = adminTenantReady
    ? adminAgentsPage?.content
    : myAgentsPage?.content;

  const callLogAgentFilterOptions = useMemo(() => {
    const all = [{ value: FILTER_ALL, label: "All agents" }];
    if (apiCallsActive) {
      const fromApi = (apiAgents ?? []).map((a) => ({
        value: a.agentId,
        label: a.title?.trim() || "Voice agent",
      }));
      return [...all, ...fromApi];
    }
    return [
      ...all,
      ...scoped(agents, role).map((a) => ({ value: a.id, label: a.name })),
    ];
  }, [apiCallsActive, apiAgents, agents, role]);

  const callListQueryArgs = useMemo(
    () => ({
      search: debouncedQ.trim() || undefined,
      status: status ? mapUiStatusFilterToApi(status) : undefined,
      agentId: agentFilter || undefined,
      direction: directionFilter ? mapUiDirectionToApi(directionFilter) : undefined,
      ...listDateParams,
      page,
      size: 10,
    }),
    [
      debouncedQ,
      status,
      agentFilter,
      directionFilter,
      listDateParams,
      page,
    ],
  );

  const recordingFiltersActive = Boolean(
    agentFilter ||
      directionFilter ||
      datePreset !== "all" ||
      status ||
      debouncedQ.trim(),
  );

  const adminListArgs = useMemo(
    () => ({ tenantId: adminTenantId, ...callListQueryArgs }),
    [adminTenantId, callListQueryArgs],
  );

  const listQuery = useListCallsQuery(callListQueryArgs, {
    skip: !liveTenantCalls || recordings,
    pollingInterval: 5000, skipPollingIfUnfocused: true,
  });

  const adminListQuery = useListAdminTenantCallsQuery(adminListArgs, {
    skip: !adminTenantReady || recordings, pollingInterval: 5000,
  });

  const recordingsFilteredCallsQuery = useListCallsQuery(callListQueryArgs, {
    skip: !liveTenantCalls || !recordings || !recordingFiltersActive,
  });

  const adminRecordingsFilteredCallsQuery = useListAdminTenantCallsQuery(adminListArgs, {
    skip: !adminTenantReady || !recordings || !recordingFiltersActive,
  });

  const recordingsQuery = useListCallRecordingsQuery(
    { page, size: 10 },
    { skip: !liveTenantCalls || !recordings || recordingFiltersActive },
  );

  const adminRecordingsQuery = useListAdminTenantCallRecordingsQuery(
    { tenantId: adminTenantId, page, size: 10 },
    { skip: !adminTenantReady || !recordings || recordingFiltersActive },
  );

  const callsHintQuery = useListCallsQuery(
    { page: 0, size: 100 },
    { skip: !liveTenantCalls || !recordings || recordingFiltersActive },
  );

  const adminCallsHintQuery = useListAdminTenantCallsQuery(
    { tenantId: adminTenantId, page: 0, size: 100 },
    { skip: !adminTenantReady || !recordings || recordingFiltersActive },
  );

  const activeListQuery = adminTenantReady ? adminListQuery : listQuery;
  const activeRecordingsFilteredQuery = adminTenantReady
    ? adminRecordingsFilteredCallsQuery
    : recordingsFilteredCallsQuery;
  const activeRecordingsQuery = adminTenantReady ? adminRecordingsQuery : recordingsQuery;
  const activeCallsHintQuery = adminTenantReady ? adminCallsHintQuery : callsHintQuery;

  const callHintById = useMemo(() => {
    const map = new Map<string, CallEntry>();
    for (const entry of activeCallsHintQuery.data?.content ?? []) {
      map.set(entry.callId, entry);
    }
    return map;
  }, [activeCallsHintQuery.data?.content]);

  const legacyRows = scoped(calls, role).filter((c) => {
    if (recordings && !c.recordingPath) return false;
    if (status && c.status !== status) return false;
    if (agentFilter && c.agent !== agentFilter) return false;
    if (directionFilter && c.direction !== directionFilter) return false;
    if (legacyTimeCutoff != null && c.time < legacyTimeCutoff) return false;
    const haystack = `${c.phone} ${c.phone.replace(/\D/g, "")} ${agentLabelFor(c, voiceCalls, agents)} ${c.customer ?? ""} ${c.company ?? ""}`;
    return haystack.toLowerCase().includes(q.trim().toLowerCase());
  });

  const liveRows = useMemo(() => {
    if (!liveCalls) return [];
    if (recordings) {
      if (recordingFiltersActive) {
        return (activeRecordingsFilteredQuery.data?.content ?? [])
          .filter((entry) => Boolean(entry.recordingId))
          .map((entry) => mapCallEntryToCall(entry, agents, apiAgents));
      }
      return (activeRecordingsQuery.data?.content ?? []).map((rec) =>
        mapRecordingToCall(rec, callHintById.get(rec.callId), apiAgents),
      );
    }
    return (activeListQuery.data?.content ?? []).map((entry) =>
      mapCallEntryToCall(entry, agents, apiAgents),
    );
  }, [
    liveCalls,
    recordings,
    activeRecordingsQuery.data?.content,
    activeRecordingsFilteredQuery.data?.content,
    recordingFiltersActive,
    activeListQuery.data?.content,
    callHintById,
    apiAgents,
    agents,
  ]);

  const rows = apiCallsActive ? liveRows : liveAdminCalls ? [] : legacyRows;

  const legacyPageCount = Math.max(1, Math.ceil(legacyRows.length / 10));
  const legacyCurrent = Math.min(page, legacyPageCount - 1);

  const liveRecordingsPage = recordingFiltersActive
    ? activeRecordingsFilteredQuery.data
    : activeRecordingsQuery.data;

  const totalElements = apiCallsActive
    ? recordings
      ? liveRecordingsPage?.totalElements ?? 0
      : activeListQuery.data?.totalElements ?? 0
    : legacyRows.length;
  const totalPages = apiCallsActive
    ? Math.max(
        1,
        recordings
          ? liveRecordingsPage?.totalPages ?? 1
          : activeListQuery.data?.totalPages ?? 1,
      )
    : legacyPageCount;
  const current = apiCallsActive ? page : legacyCurrent;
  const pageStart = totalElements ? current * 10 + 1 : 0;
  const pageEnd = totalElements
    ? Math.min((current + 1) * 10, totalElements)
    : 0;

  const tableLoading = apiCallsActive
    ? recordings
      ? recordingFiltersActive
        ? activeRecordingsFilteredQuery.isLoading ||
          activeRecordingsFilteredQuery.isFetching
        : activeRecordingsQuery.isLoading || activeRecordingsQuery.isFetching
      : activeListQuery.isLoading || activeListQuery.isFetching
    : liveAdminCalls
      ? adminTenantsLoading
      : callsLoading;

  const liveError = recordings
    ? recordingFiltersActive
      ? activeRecordingsFilteredQuery
      : activeRecordingsQuery
    : activeListQuery;
  const refetchLive = () => void liveError.refetch();

  const hasActiveFilters =
    Boolean(q.trim()) ||
    Boolean(status) ||
    Boolean(agentFilter) ||
    Boolean(directionFilter) ||
    datePreset !== "all";

  return <>
    <Intro
      label="Call activity"
      title={recordings ? "Recordings" : "Call logs"}
      text={
        liveAdminCalls
          ? recordings
            ? "Listen to recordings for the selected business account."
            : "Review call history for a business account (read-only)."
          : recordings
            ? "Listen to audio associated with completed calls."
            : "Search calling history, review transcripts, and manage call records."
      }
    />
    {liveAdminCalls && selectedAdminTenant ? (
      <p className={`${muted} -mt-2 mb-4 text-sm`}>
        Viewing <span className="font-medium text-[#1f2933]">{tenantDisplayName(selectedAdminTenant)}</span>
      </p>
    ) : null}
    {apiCallsActive && liveError.isError ? (
      <VpDataError message={getCallApiErrorMessage(liveError.error)} onRetry={refetchLive} />
    ) : null}
    {!apiCallsActive && !liveAdminCalls && callsError ? (
      <VpDataError message={callsError} onRetry={() => void refreshCalls()} />
    ) : null}
    <div className="mb-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
      {liveAdminCalls ? (
        <VpSelect
          className="w-full sm:w-56"
          aria-label="Business account"
          value={adminTenantId || FILTER_ALL}
          onValueChange={(v) => {
            if (v === FILTER_ALL) return;
            setSearchParams({ tenantId: v });
            setPage(0);
          }}
          options={
            adminTenantOptions.length
              ? adminTenantOptions
              : [{ value: FILTER_ALL, label: "No accounts" }]
          }
        />
      ) : null}
      <SearchBox
        value={q}
        set={(v) => {
          search(v);
          setPage(0);
        }}
        placeholder={recordings ? "Search recordings…" : "Search phone or agent…"}
      />
      {apiCallsActive && recordings && !recordingFiltersActive ? (
        <p className={`${muted} text-xs`}>
          Add a filter or search to query call history; otherwise search matches this page only.
        </p>
      ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <VpSelect
          className="w-full sm:w-44"
          aria-label="Voice agent"
          value={agentFilter || FILTER_ALL}
          onValueChange={(v) => {
            setAgentFilter(v === FILTER_ALL ? "" : v);
            setPage(0);
          }}
          options={callLogAgentFilterOptions}
        />
        <VpSelect
          className="w-full sm:w-40"
          aria-label="Call direction"
          value={directionFilter || FILTER_ALL}
          onValueChange={(v) => {
            setDirectionFilter(v === FILTER_ALL ? "" : v);
            setPage(0);
          }}
          options={callDirectionFilterOptions}
        />
        <VpSelect
          className="w-full sm:w-44"
          aria-label="Call date range"
          value={datePreset}
          onValueChange={(v) => {
            setDatePreset(v as CallDatePreset);
            setPage(0);
          }}
          options={callDateFilterOptions}
        />
        <VpSelect
          className="w-full sm:w-48"
          aria-label="Call status"
          value={status || FILTER_ALL}
          onValueChange={(v) => {
            setStatus(v === FILTER_ALL ? "" : v);
            setPage(0);
          }}
          options={callStatusFilterOptions}
        />
      </div>
    </div>
    {datePreset !== "all" ? (
      <p className={`${muted} mb-3 text-xs`}>Date range includes today and uses UTC calendar days.</p>
    ) : null}
    {apiCallsActive && recordings && recordingFiltersActive ? (
      <p className={`${muted} mb-3 text-xs`}>
        Filters use call history; each page lists matching calls that have a recording (pagination
        follows filtered calls).
      </p>
    ) : null}
    {liveAdminCalls && !adminTenantReady && !adminTenantsLoading && !adminTenantOptions.length ? (
      <Empty
        icon={Building2}
        title="No business accounts"
        text="Approve or create accounts before reviewing call history."
      />
    ) : (
    <CallTable
      rows={apiCallsActive ? rows : rows.slice(legacyCurrent * 10, legacyCurrent * 10 + 10)}
      recordings={recordings}
      loading={tableLoading}
      emptyFiltered={hasActiveFilters}
      liveCalls={apiCallsActive}
      key={adminTenantId || "own"}
      adminTenantId={adminTenantReady ? adminTenantId : undefined}
      readOnly={adminTenantReady}
      onCallsRefetch={apiCallsActive ? refetchLive : undefined}
    />
    )}
    <div
      className={cn(
        "mt-4 flex min-h-[2.75rem] flex-wrap items-center justify-between gap-3",
        tableLoading && "opacity-60",
      )}
      aria-busy={tableLoading}
    >
      <p className={muted}>
        {tableLoading
          ? "Loading…"
          : totalElements
            ? `${pageStart}–${pageEnd} of ${totalElements}`
            : "0 results"}
      </p>
      <div className="flex items-center gap-2">
        <button
          aria-label="Previous page"
          className={`${secondary} min-w-11 px-2`}
          disabled={
            tableLoading ||
            current === 0 ||
            Boolean(
              apiCallsActive &&
                (recordings ? liveRecordingsPage?.first : activeListQuery.data?.first),
            )
          }
          onClick={() => setPage(current - 1)}
        >
          <ChevronLeft size={18} />
        </button>
        <span className={muted}>
          Page {current + 1} of {totalPages}
        </span>
        <button
          aria-label="Next page"
          className={`${secondary} min-w-11 px-2`}
          disabled={
            tableLoading ||
            current + 1 >= totalPages ||
            (apiCallsActive && (recordings ? liveRecordingsPage?.last : activeListQuery.data?.last))
          }
          onClick={() => setPage(current + 1)}
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  </>;
}

const ADMIN_TENANTS_PAGE_SIZE = 10;
const TENANT_AGENTS_PAGE_SIZE = 10;

function AccountBusinessLink({
  tenantId,
  label,
  subtitle,
}: {
  tenantId: string;
  label: string;
  subtitle?: string;
}) {
  const nameParam = encodeURIComponent(label);
  return (
    <Link
      to={`/accounts/${tenantId}/agents?name=${nameParam}`}
      state={{ tenantName: label }}
      className="block font-semibold text-[#1b493e] underline-offset-2 hover:underline"
    >
      {label}
      {subtitle ? (
        <span className="block text-sm font-normal text-[#526371]">{subtitle}</span>
      ) : null}
    </Link>
  );
}

function VoicePlatformAccountsDemo() {
  const { business, setBusiness, notify } = useStore();
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState<Business>();
  const rows = business.filter((b) => !status || b.status === status);
  return (
    <>
      <Intro
        label="Platform management"
        title="Business accounts"
        text="Review onboarding requests and control which businesses can place calls. Open a business to view its agents."
      />
      <section className={`${panel} overflow-hidden`}>
        <Section
          title="Accounts"
          text={`${rows.length} of ${business.length} businesses`}
          icon={Building2}
          action={
            <VpSelect
              className="w-full min-w-[11rem] sm:w-48"
              aria-label="Account status"
              value={status || FILTER_ALL}
              onValueChange={(v) => setStatus(v === FILTER_ALL ? "" : v)}
              options={accountStatusFilterOptions}
            />
          }
        />
        {rows.length ? (
          <Table headers={["Business", "Contact", "Use case", "Status", "Actions"]} label="Business accounts">
            {rows.map((b) => (
              <tr key={b.id} className="hover:bg-[#f8fafb]">
                <td className={td}>
                  <AccountBusinessLink tenantId={b.id} label={b.name} />
                </td>
                <td className={td}>
                  {b.contact}
                  <span className="block text-sm text-[#526371]">{b.email}</span>
                </td>
                <td className={td}>{b.purpose}</td>
                <td className={td}>
                  <Pill value={b.status} />
                </td>
                <td className={td}>
                  {b.status === "Active" ? (
                    <button type="button" className={danger} onClick={() => setPending(b)}>
                      Deactivate
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={primary}
                      onClick={() => {
                        setBusiness((all) =>
                          all.map((v) => (v.id === b.id ? { ...v, status: "Active" } : v)),
                        );
                        notify(`${b.name} activated.`);
                      }}
                    >
                      Activate
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty icon={Building2} title="No matching accounts" text="Try another account status." />
        )}
      </section>
      {pending ? (
        <Confirm
          title={`Deactivate ${pending.name}?`}
          text="The business will be paused and won’t be able to queue new calls."
          action="Deactivate"
          cancel={() => setPending(undefined)}
          confirm={() => {
            setBusiness((all) =>
              all.map((v) => (v.id === pending.id ? { ...v, status: "Paused" } : v)),
            );
            notify(`${pending.name} paused.`);
            setPending(undefined);
          }}
        />
      ) : null}
    </>
  );
}

function AccountTableRowActions({
  businessName,
  reviewStatus,
  menuDisabled,
  onApprove,
  onReject,
}: {
  businessName: string;
  reviewStatus: TenantReviewStatus;
  menuDisabled: boolean;
  onApprove: () => void;
  onReject: () => void;
}) {
  const canApprove = reviewStatus !== "APPROVED" && reviewStatus !== "NOT_SUBMITTED";
  const canReject = reviewStatus !== "REJECTED" && reviewStatus !== "NOT_SUBMITTED";

  if (!canApprove && !canReject) {
    return <span className={muted}>—</span>;
  }

  return (
    <div className="flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger
          type="button"
          className={`${ghost} min-w-11 px-2`}
          aria-label={`Review actions for ${businessName}`}
          disabled={menuDisabled}
        >
          <Ellipsis size={18} aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="z-[100] min-w-44">
          {canApprove ? (
            <DropdownMenuItem
              className="min-h-11 cursor-pointer"
              disabled={menuDisabled}
              onClick={onApprove}
            >
              Approve account
            </DropdownMenuItem>
          ) : null}
          {canReject ? (
            <>
              {canApprove ? <DropdownMenuSeparator /> : null}
              <DropdownMenuItem
                variant="destructive"
                className="min-h-11 cursor-pointer"
                disabled={menuDisabled}
                onClick={onReject}
              >
                Reject account
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function VoicePlatformAccountsLive() {
  const { notify } = useStore();
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState<TenantStatus | "">("");
  const [reviewFilter, setReviewFilter] = useState<TenantReviewStatus | "">("");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [walletTenant, setWalletTenant] = useState<AdminTenant>();
  const [reviewConfirm, setReviewConfirm] = useState<{
    tenant: AdminTenant;
    decision: AdminTenantReviewDecision;
  } | null>(null);
  const [updateReviewStatus, { isLoading: reviewUpdating }] =
    useUpdateAdminTenantReviewStatusMutation();

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(0);
    }, 300);
    return () => window.clearTimeout(id);
  }, [searchInput]);

  const { data, isLoading, isError, error, refetch } = useListAdminTenantsQuery({
    page,
    size: ADMIN_TENANTS_PAGE_SIZE,
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(reviewFilter ? { reviewStatus: reviewFilter } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });

  const tenants = data?.content ?? [];
  const total = data?.totalElements ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);
  const currentPage = data?.page ?? page;
  const pageStart = total ? currentPage * ADMIN_TENANTS_PAGE_SIZE + 1 : 0;
  const pageEnd = total ? Math.min((currentPage + 1) * ADMIN_TENANTS_PAGE_SIZE, total) : 0;

  return (
    <>
      <Intro
        label="Platform management"
        title="Business accounts"
        text="Select a business to view its agents, review its trial or inspect call costs."
      />
      {isError ? (
        <VpDataError message={getAdminApiErrorMessage(error)} onRetry={() => void refetch()} />
      ) : null}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SearchBox
          value={searchInput}
          set={setSearchInput}
          placeholder="Search business or admin email…"
        />
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <VpSelect
            className="w-full min-w-[11rem] sm:w-44"
            aria-label="Account status"
            value={statusFilter || FILTER_ALL}
            onValueChange={(v) => {
              setStatusFilter(v === FILTER_ALL ? "" : (v as TenantStatus));
              setPage(0);
            }}
            options={[...tenantStatusFilterOptions]}
          />
          <VpSelect
            className="w-full min-w-[11rem] sm:w-44"
            aria-label="Review status"
            value={reviewFilter || FILTER_ALL}
            onValueChange={(v) => {
              setReviewFilter(v === FILTER_ALL ? "" : (v as TenantReviewStatus));
              setPage(0);
            }}
            options={[...tenantReviewFilterOptions]}
          />
        </div>
      </div>
      <section className={`${panel} overflow-hidden`}>
        <Section
          title="Accounts"
          text={
            total
              ? `${total} ${total === 1 ? "business" : "businesses"}`
              : isLoading
                ? "Loading accounts…"
                : "No businesses match your filters"
          }
          icon={Building2}
        />
        {isLoading ? (
          <Table
            headers={["Business", "Contact", "Use case", "Status", "Review", "Actions"]}
            label="Business accounts"
          >
            <VpCallTableRowsSkeleton columns={6} rows={6} />
          </Table>
        ) : tenants.length ? (
          <Table
            headers={["Business", "Contact", "Use case", "Status", "Review", "Actions"]}
            label="Business accounts"
          >
            {tenants.map((tenant: AdminTenant) => {
              const admin = primaryTenantAdmin(tenant);
              const businessName = tenantDisplayName(tenant);
              return (
                <tr key={tenant.tenantId} className="hover:bg-[#f8fafb]">
                  <td className={td}>
                    <AccountBusinessLink
                      tenantId={tenant.tenantId}
                      label={businessName}
                      subtitle={
                        tenant.name && tenant.name !== businessName ? tenant.name : undefined
                      }
                    />
                  </td>
                  <td className={td}>
                    {admin?.fullName ?? "—"}
                    {admin?.email ? (
                      <span className="block text-sm text-[#526371]">{admin.email}</span>
                    ) : null}
                  </td>
                  <td className={`${td} max-w-xs vp-break-anywhere`}>
                    {tenant.business?.businessUseCase?.trim() || "—"}
                  </td>
                  <td className={td}>
                    <Pill value={formatTenantStatus(tenant.status)} />
                  </td>
                  <td className={td}>
                    <Pill value={formatReviewStatus(tenant.reviewStatus)} />
                  </td>
                  <td className={`${td} w-[1%] whitespace-nowrap`}>
                    <div className="flex items-center gap-1">
                      <button type="button" className={ghost} aria-label={`Trial and history for ${businessName}`}
                        onClick={() => setWalletTenant(tenant)}>
                        <Wallet size={16} aria-hidden /> Trial and history
                      </button>
                      <AccountTableRowActions
                        businessName={businessName}
                        reviewStatus={tenant.reviewStatus}
                        menuDisabled={reviewUpdating}
                        onApprove={() =>
                          setReviewConfirm({ tenant, decision: "APPROVED" })
                        }
                        onReject={() =>
                          setReviewConfirm({ tenant, decision: "REJECTED" })
                        }
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </Table>
        ) : (
          <Empty icon={Building2} title="No matching accounts" text="Try another search or filter." />
        )}
      </section>
      {!isLoading && total > 0 ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className={muted}>
            {pageStart}–{pageEnd} of {number(total)}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous page"
              className={`${secondary} min-w-11 px-2`}
              disabled={data?.first ?? currentPage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              <ChevronLeft size={18} />
            </button>
            <span className={muted}>
              Page {currentPage + 1} of {totalPages}
            </span>
            <button
              type="button"
              aria-label="Next page"
              className={`${secondary} min-w-11 px-2`}
              disabled={data?.last ?? currentPage + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      ) : null}
      {walletTenant && (
        <Dialog title="Trial and history" drawer="right" onClose={() => setWalletTenant(undefined)}>
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            <AdminTenantWallet key={walletTenant.tenantId} tenant={walletTenant} />
          </div>
        </Dialog>
      )}
      {reviewConfirm ? (
        <Confirm
          title={
            reviewConfirm.decision === "APPROVED"
              ? `Approve ${tenantDisplayName(reviewConfirm.tenant)}?`
              : `Reject ${tenantDisplayName(reviewConfirm.tenant)}?`
          }
          text={
            reviewConfirm.decision === "APPROVED"
              ? "Approval grants the one-time $10 allowance if it has not already been credited."
              : "This business will be marked as rejected."
          }
          action={reviewConfirm.decision === "APPROVED" ? "Approve" : "Reject"}
          cancel={() => setReviewConfirm(null)}
          confirm={() => {
            void (async () => {
              try {
                await updateReviewStatus({
                  tenantId: reviewConfirm.tenant.tenantId,
                  body: { reviewStatus: reviewConfirm.decision },
                }).unwrap();
                notify(
                  `${tenantDisplayName(reviewConfirm.tenant)} ${
                    reviewConfirm.decision === "APPROVED" ? "approved" : "rejected"
                  }.`,
                );
                setReviewConfirm(null);
              } catch (err) {
                notify(getAdminApiErrorMessage(err));
              }
            })();
          }}
        />
      ) : null}
    </>
  );
}

export function VoicePlatformAccounts() {
  const { role } = useStore();
  if (role !== "admin") return <Navigate to="/" replace />;
  if (authServiceConfigured()) return <VoicePlatformAccountsLive />;
  return <VoicePlatformAccountsDemo />;
}

export function VoicePlatformTenantAgents() {
  const { tenantId } = useParams();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { role, agents } = useStore();
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState("");
  const tenantName =
    (location.state as { tenantName?: string } | null)?.tenantName?.trim() ||
    searchParams.get("name")?.trim() ||
    (tenantId ? `Tenant ${tenantId.slice(0, 8)}` : "Business");

  if (role !== "admin" || !tenantId) return <Navigate to="/accounts" replace />;

  const live = authServiceConfigured();
  const { data, isLoading, isError, error, refetch } = useListAdminTenantAgentsQuery(
    { tenantId, page, size: TENANT_AGENTS_PAGE_SIZE },
    { skip: !live },
  );

  const liveAgents = data?.content ?? [];
  const demoAgents = agents.filter((a) => a.business === tenantId);
  const filteredLive = liveAgents.filter((a) =>
    `${a.title} ${a.systemPrompt} ${a.openingMessage} ${a.status}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const filteredDemo = demoAgents.filter((a) =>
    `${a.name} ${a.slug} ${a.purpose} ${a.language}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );

  const total = live ? (data?.totalElements ?? 0) : filteredDemo.length;
  const totalPages = live
    ? Math.max(1, data?.totalPages ?? 1)
    : Math.max(1, Math.ceil(filteredDemo.length / TENANT_AGENTS_PAGE_SIZE));
  const currentPage = live ? (data?.page ?? page) : page;
  const pageStart = total ? currentPage * TENANT_AGENTS_PAGE_SIZE + 1 : 0;
  const pageEnd = live
    ? total
      ? Math.min((currentPage + 1) * TENANT_AGENTS_PAGE_SIZE, total)
      : 0
    : total
      ? Math.min((currentPage + 1) * TENANT_AGENTS_PAGE_SIZE, filteredDemo.length)
      : 0;

  return (
    <>
      <Intro
        label="Platform management"
        title={tenantName}
        text="Voice agents for this tenant — prompts, settings, and status from the auth API."
      >
        <Link to="/accounts" className={`${secondary} w-full justify-center sm:w-auto`}>
          <ArrowLeft size={17} /> Back to accounts
        </Link>
      </Intro>
      {live && isError ? (
        <VpDataError message={getAgentApiErrorMessage(error)} onRetry={() => void refetch()} />
      ) : null}
      <div className="mb-4">
        <SearchBox value={query} set={(v) => { setQuery(v); setPage(0); }} placeholder="Search agents…" />
      </div>
      <section className={`${panel} overflow-hidden`}>
        <Section
          title="Agents"
          text={
            total
              ? `${total} ${total === 1 ? "agent" : "agents"}`
              : isLoading && live
                ? "Loading agents…"
                : "No agents for this tenant yet"
          }
          icon={AudioLines}
        />
        {live && isLoading ? (
          <Table
            headers={["Agent", "Language", "Opening message", "Instructions", "Status", "Updated"]}
            label="Tenant voice agents"
          >
            <VpCallTableRowsSkeleton columns={6} rows={6} />
          </Table>
        ) : live && filteredLive.length ? (
          <Table
            headers={["Agent", "Language", "Opening message", "Instructions", "Status", "Updated"]}
            label="Tenant voice agents"
          >
            {filteredLive.map((agent) => (
              <tr key={agent.agentId} className="hover:bg-[#f8fafb]">
                <td className={`${td} min-w-[7rem] max-w-[12rem] font-semibold vp-break-anywhere`}>
                  {agent.title?.trim() || "Untitled agent"}
                </td>
                <td className={`${td} whitespace-nowrap`}>
                  {formatApiLanguageDisplay(agentSettingsLanguage(agent.settings))}
                </td>
                <td className={`${td} min-w-[11rem] max-w-[18rem]`}>
                  <p className="line-clamp-2 text-sm leading-snug text-[#374151] vp-break-anywhere">
                    {agent.openingMessage?.trim() || "—"}
                  </p>
                </td>
                <td className={`${td} min-w-[11rem] max-w-[20rem]`}>
                  <p className="line-clamp-3 text-sm leading-snug text-[#526371] vp-break-anywhere">
                    {agent.systemPrompt?.trim() || "—"}
                  </p>
                </td>
                <td className={td}>
                  <Pill value={formatAgentApiStatus(agent.status)} />
                </td>
                <td className={`${td} whitespace-nowrap`}>{date(Date.parse(agent.updatedAt))}</td>
              </tr>
            ))}
          </Table>
        ) : !live && filteredDemo.length ? (
          <Table
            headers={["Agent", "Language", "Purpose", "Status"]}
            label="Tenant voice agents"
          >
            {filteredDemo
              .slice(page * TENANT_AGENTS_PAGE_SIZE, page * TENANT_AGENTS_PAGE_SIZE + TENANT_AGENTS_PAGE_SIZE)
              .map((a) => (
                <tr key={a.id} className="hover:bg-[#f8fafb]">
                  <td className={`${td} font-semibold`}>
                    {a.name}
                    <span className="block text-sm font-normal text-[#526371]">{a.slug}</span>
                  </td>
                  <td className={td}>{a.language}</td>
                  <td className={td}>{a.purpose || "—"}</td>
                  <td className={td}>
                    <Pill value={a.status} />
                  </td>
                </tr>
              ))}
          </Table>
        ) : (
          <Empty icon={AudioLines} title="No agents found" text={query ? "Try a different search." : "This tenant has no agents yet."} />
        )}
      </section>
      {(live ? !isLoading && total > 0 : filteredDemo.length > TENANT_AGENTS_PAGE_SIZE) ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className={muted}>
            {pageStart}–{pageEnd} of {number(total)}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous page"
              className={`${secondary} min-w-11 px-2`}
              disabled={live ? (data?.first ?? currentPage === 0) : page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              <ChevronLeft size={18} />
            </button>
            <span className={muted}>
              Page {currentPage + 1} of {totalPages}
            </span>
            <button
              type="button"
              aria-label="Next page"
              className={`${secondary} min-w-11 px-2`}
              disabled={
                live ? (data?.last ?? currentPage + 1 >= totalPages) : page + 1 >= totalPages
              }
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function VoicePlatformPlans({ tenant = false }: { tenant?: boolean }) {
  const { role, plans, setPlans, calls, agents, notify } = useStore();
  const [remove, setRemove] = useState<Plan>();
  const [create, setCreate] = useState(false);
  const [planCadence, setPlanCadence] = useState("Monthly");
  const plan = plans.find((v) => v.id === "growth");
  const used = Math.ceil(scoped(calls, "tenant").reduce((sum, call) => sum + call.duration, 0) / 60);
  const liveAgents = scoped(agents, "tenant").filter((a) => a.status === "Published").length;
  if (tenant !== (role === "tenant")) return <Navigate to={tenant ? "/plans" : "/plan"} replace />;
  if (authServiceConfigured()) {
    return tenant ? <TenantWallet/> : <CreditPlans />;
  }
  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const value = (key: string) => String(data.get(key) ?? "").trim();
    setPlans((all) => [...all, { id: crypto.randomUUID(), name: value("name"), price: +value("price"), minutes: +value("minutes"), cadence: value("cadence"), description: value("description"), featured: data.has("featured") }]);
    notify("Plan created.");
    setCreate(false);
  }
  return <>
    <Intro label={tenant ? "Workspace billing" : "Platform management"} title={tenant ? "Plan & usage" : "Calling plans"} text={tenant ? "See your current plan, included minutes, and workspace usage." : "Create and manage prepaid calling bundles for business accounts."}>{!tenant && <button className={primary} onClick={() => { setPlanCadence("Monthly"); setCreate(true); }}><Plus size={17} /> Create plan</button>}</Intro>

    {tenant && <section className={`${panel} mb-6 overflow-hidden`}>
      <Section title={plan ? `${plan.name} plan` : "No current plan"} text={plan ? `${money(plan.price)} · ${plan.cadence}` : "The assigned plan is no longer in the demo catalog."} icon={CreditCard} action={plan && <Pill value="Current plan" />} />
      <div className="grid gap-6 p-5 md:grid-cols-2"><div><div className="flex flex-wrap items-baseline justify-between gap-2"><p className="font-semibold">Calling minutes</p><p className={muted}>{number(used)}{plan ? ` / ${number(plan.minutes)}` : ""} min used</p></div>{plan && <progress aria-label="Calling minutes used" max={plan.minutes} value={used} className="mt-3 h-3 w-full accent-[#397762]" />}</div><div><p className="font-semibold">Active agents</p><p className={`${muted} mt-2`}><strong className="mr-1 text-xl text-[#1f2933]">{liveAgents}</strong> published in this workspace</p></div></div>
    </section>}
    <h2 className="mb-3 text-xl font-semibold tracking-tight">{tenant ? "Plan catalog" : "Available plans"}</h2>
    {plans.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{plans.map((p) => <article key={p.id} className={`${panel} flex flex-col p-5 ${tenant && p.id === plan?.id ? "ring-2 ring-[#4b8d76] ring-offset-2 ring-offset-[#eef3f1]" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-xl font-semibold">{p.name}</h3>{p.featured && <span className="rounded-full bg-[#e5f3ed] px-2.5 py-1 text-xs font-semibold text-[#275e4d]">Most popular</span>}</div>
      <p className="my-3 flex flex-wrap items-baseline gap-1"><strong className="text-4xl font-semibold tracking-tight">{money(p.price)}</strong><span className={muted}>/ {p.cadence.toLowerCase().replace("monthly", "month").replace("yearly", "year")}</span></p>
      <p className={muted}>{p.description}</p><p className="my-4 flex items-center gap-2 border-t border-[#e6ebef] pt-4 text-sm font-medium"><Clock3 size={17} className="text-[#2e6b56]" /> {number(p.minutes)} included minutes</p>
      <div className="mt-auto">{tenant ? p.id === plan?.id ? <Pill value="Current plan" /> : <button className={secondary} disabled title="Upgrades are unavailable in the demo">Request upgrade</button> : <button className={danger} onClick={() => setRemove(p)}><Trash2 size={16} /> Remove</button>}</div>
    </article>)}</div> : <div className={panel}><Empty icon={CreditCard} title="No plans available" text={tenant ? "Check back for new plans." : "Create a plan to add it to the catalog."} /></div>}
    {create && <Dialog title="Create calling plan" onClose={() => setCreate(false)}><form className="space-y-3 p-5" onSubmit={add}>
      <Label text="Plan name"><input className={field} name="name" required pattern=".*\S.*" placeholder="e.g. Enterprise" /></Label>
      <div className="grid grid-cols-2 gap-3"><Label text="Price (USD)"><input className={field} name="price" required type="number" min="0" step="0.01" /></Label><Label text="Billing cadence"><VpSelect name="cadence" aria-label="Billing cadence" value={planCadence} onValueChange={setPlanCadence} options={planCadenceOptions} /></Label></div>
      <Label text="Included minutes"><input className={field} name="minutes" required type="number" min="1" step="1" /></Label>
      <Label text="Description"><textarea className={field} name="description" required rows={3} /></Label>
      <label className="flex min-h-11 items-center gap-2 text-sm"><input name="featured" type="checkbox" className="size-4 accent-[#2e6b56]" /> Most popular</label>
      <div className="flex flex-wrap justify-end gap-2"><button className={secondary} type="button" onClick={() => setCreate(false)}>Cancel</button><button className={primary} type="submit">Create plan</button></div>
    </form></Dialog>}
    {remove && <Confirm title={`Remove ${remove.name}?`} text="This plan will no longer appear in the demo catalog." action="Remove plan" cancel={() => setRemove(undefined)} confirm={() => { setPlans((all) => all.filter((v) => v.id !== remove.id)); notify("Plan removed."); setRemove(undefined); }} />}
  </>;
}

function AgentTableRowActions({
  agentName,
  editTo,
  statusLabel,
  toggleLabel,
  statusBusy,
  menuDisabled,
  publishBlocked,
  published,
  canToggle,
  onToggle,
  canArchive,
  onArchive,
  onDelete,
}: {
  agentName: string;
  editTo: string;
  statusLabel: string;
  toggleLabel: string;
  statusBusy: boolean;
  menuDisabled: boolean;
  publishBlocked: boolean;
  published: boolean;
  canToggle: boolean;
  onToggle: () => void;
  canArchive: boolean;
  onArchive: () => void;
  onDelete?: () => void;
}) {
  const navigate = useNavigate();
  const toggleDisabled =
    statusBusy || menuDisabled || (publishBlocked && !published) || !canToggle;

  return (
    <div className="flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger
          type="button"
          className={`${ghost} min-w-11 px-2`}
          aria-label={`Actions for ${agentName}`}
          disabled={menuDisabled && !statusBusy}
        >
          <Ellipsis size={18} aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="z-[100] min-w-44">
          <DropdownMenuItem
            className="min-h-11 cursor-pointer"
            onClick={() => navigate(editTo)}
          >
            Edit agent
          </DropdownMenuItem>
          {canToggle ? (
            <DropdownMenuItem
              className="min-h-11 cursor-pointer"
              disabled={toggleDisabled}
              title={
                publishBlocked && !published
                  ? "Publishing is disabled while the account is suspended."
                  : `${toggleLabel} (${statusLabel})`
              }
              onClick={onToggle}
            >
              {statusBusy ? "Updating status…" : toggleLabel}
            </DropdownMenuItem>
          ) : null}
          {canArchive ? (
            <DropdownMenuItem
              className="min-h-11 cursor-pointer"
              disabled={menuDisabled || statusBusy}
              onClick={onArchive}
            >
              Archive agent
            </DropdownMenuItem>
          ) : null}
          {onDelete ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                className="min-h-11 cursor-pointer"
                disabled={menuDisabled || statusBusy}
                onClick={onDelete}
              >
                Delete agent
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function AgentCallCount({agentId}: {agentId: string}) {
  const fromDate = useMemo(() => callDatesForDays(7).fromDate, []);
  const {data} = useGetCallsSummaryQuery({agentId, fromDate});
  return <>{data?.totalCalls ?? "—"}</>;
}

function VoicePlatformAgentsLive() {
  const { user } = useAuth();
  const { notify } = useStore();
  const workspaceAccess = getWorkspaceAccess(user);
  const publishBlocked = workspaceAccess.level === "suspended";
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState("");
  const [statusAgentId, setStatusAgentId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AgentRecord | null>(null);
  const [updateAgentStatus] = useUpdateAgentStatusMutation();
  const [deleteAgent, { isLoading: deletingAgent }] = useDeleteAgentMutation();
  const tenantLabel = user?.tenantName?.trim() || "your workspace";

  async function toggleAgentStatus(record: AgentRecord) {
    const next = nextAgentStatusForToggle(record.status);
    if (!next) return;
    setStatusAgentId(record.agentId);
    try {
      await updateAgentStatus({
        agentId: record.agentId,
        body: { status: next },
      }).unwrap();
      notify(`${record.title?.trim() || "Agent"} — ${formatAgentApiStatus(next)}.`);
    } catch (err) {
      notify(getAgentApiErrorMessage(err));
    } finally {
      setStatusAgentId(null);
    }
  }

  async function archiveAgent(record: AgentRecord) {
    setStatusAgentId(record.agentId);
    try {
      await updateAgentStatus({
        agentId: record.agentId,
        body: { status: "ARCHIVED" },
      }).unwrap();
      notify(`${record.title?.trim() || "Agent"} archived.`);
    } catch (err) {
      notify(getAgentApiErrorMessage(err));
    } finally {
      setStatusAgentId(null);
    }
  }

  const { data, isLoading, isError, error, refetch } = useListMyAgentsQuery({
    page,
    size: TENANT_AGENTS_PAGE_SIZE,
  });

  const liveAgents = data?.content ?? [];
  const filtered = liveAgents.filter((a) =>
    `${a.title} ${a.systemPrompt} ${a.openingMessage} ${a.status}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );

  const total = data?.totalElements ?? 0;
  const {currentData: wallet} = useWalletBalanceQuery(undefined);
  const limitReached = wallet?.agentLimit != null && total >= wallet.agentLimit;
  const totalPages = Math.max(1, data?.totalPages ?? 1);
  const currentPage = data?.page ?? page;
  const pageStart = total ? currentPage * TENANT_AGENTS_PAGE_SIZE + 1 : 0;
  const pageEnd = total
    ? Math.min((currentPage + 1) * TENANT_AGENTS_PAGE_SIZE, total)
    : 0;

  return (
    <>
      <Intro
        label="Voice automation"
        title="Voice agents"
        text={
          total
            ? `${total} ${total === 1 ? "agent" : "agents"} in ${tenantLabel}.`
            : isLoading
              ? `Loading agents in ${tenantLabel}…`
              : `No agents in ${tenantLabel} yet.`
        }
      >
        {user?.tenantStatus === "PENDING_VERIFICATION" ? <Link to="/plan" className={secondary}>Verify your organisation</Link>
        : limitReached ? <Link to="/plan" className={primary}>Upgrade your plan</Link>
        : <Link to="/agents/new" className={primary}><Plus size={17} /> New agent</Link>}
      </Intro>
      {isError ? (
        <VpDataError message={getAgentApiErrorMessage(error)} onRetry={() => void refetch()} />
      ) : null}
      <section className={`${panel} overflow-hidden`}>
        <Section
          title="Agents"
          text="Manage greetings, instructions, and publishing."
          icon={AudioLines}
          action={
            <SearchBox
              value={query}
              set={(v) => {
                setQuery(v);
                setPage(0);
              }}
              placeholder="Search agents…"
            />
          }
        />
        {isLoading ? (
          <Table
            headers={["Agent", "Language", "Outbound", "Calls (7d)", "Status", "Actions"]}
            label="Voice agents"
          >
            <VpCallTableRowsSkeleton columns={6} rows={6} />
          </Table>
        ) : filtered.length ? (
          <Table
            headers={["Agent", "Language", "Outbound", "Calls (7d)", "Status", "Actions"]}
            label="Voice agents"
          >
            {filtered.map((record) => {
              const a = agentRecordToAgent(record);

              const statusLabel = formatAgentApiStatus(record.status);
              const toggleLabel = agentStatusToggleLabel(record.status);
              const statusBusy = statusAgentId === record.agentId;
              const published = record.status.toUpperCase() === "PUBLISHED";
              return (
                <tr key={record.agentId} className="hover:bg-[#f8fafb]">
                  <td className={`${td} vp-break-anywhere max-w-[10rem] font-semibold sm:max-w-none`}>
                    {a.name}
                    <span className="block text-sm font-normal text-[#526371]">{a.slug}</span>
                  </td>
                  <td className={td}>{a.language}</td>
                  <td className={td}>{record.outboundReady ? "Ready" : "Unavailable"}</td>
                  <td className={td}><AgentCallCount agentId={record.agentId}/></td>
                  <td className={td}>
                    <Pill value={statusLabel} />

                  </td>
                  <td className={`${td} w-[1%] whitespace-nowrap`}>
                    <AgentTableRowActions
                      agentName={a.name}
                      editTo={`/agents/${record.agentId}/edit`}
                      statusLabel={statusLabel}
                      toggleLabel={toggleLabel}
                      statusBusy={statusBusy}
                      menuDisabled={statusBusy || deletingAgent}
                      publishBlocked={publishBlocked}
                      published={published}
                      canToggle={Boolean(nextAgentStatusForToggle(record.status))}
                      onToggle={() => void toggleAgentStatus(record)}
                      canArchive={canArchiveAgentStatus(record.status)}
                      onArchive={() => void archiveAgent(record)}
                      onDelete={() => setDeleteTarget(record)}
                    />
                  </td>
                </tr>
              );
            })}
          </Table>
        ) : (
          <Empty
            icon={AudioLines}
            title="No agents found"
            text={query ? "Try a different search." : "Create an agent to get started."}
          />
        )}
      </section>
      {!isLoading && total > 0 ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className={muted}>
            {pageStart}–{pageEnd} of {number(total)}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous page"
              className={`${secondary} min-w-11 px-2`}
              disabled={data?.first ?? currentPage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              <ChevronLeft size={18} />
            </button>
            <span className={muted}>
              Page {currentPage + 1} of {totalPages}
            </span>
            <button
              type="button"
              aria-label="Next page"
              className={`${secondary} min-w-11 px-2`}
              disabled={data?.last ?? currentPage + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      ) : null}
      {deleteTarget ? (
        <Confirm
          title={`Delete ${deleteTarget.title?.trim() || "this agent"}?`}
          text="The agent will be removed from your workspace listings."
          action="Delete agent"
          cancel={() => setDeleteTarget(null)}
          confirm={() => {
            void (async () => {
              try {
                await deleteAgent({ agentId: deleteTarget.agentId }).unwrap();
                notify(`${deleteTarget.title?.trim() || "Agent"} deleted.`);
                setDeleteTarget(null);
              } catch (err) {
                notify(getAgentApiErrorMessage(err));
              }
            })();
          }}
        />
      ) : null}
    </>
  );
}

function VoicePlatformAgentsDemo() {
  const { user } = useAuth();
  const { role, agents, setAgents, calls, notify } = useStore();
  const workspaceAccess = getWorkspaceAccess(user);
  const publishBlocked = workspaceAccess.level === "suspended";
  const [query, search] = useState("");
  const all = scoped(agents, role);
  const tenantLabel = user?.tenantName?.trim() || "your workspace";
  const rows = all.filter((a) =>
    `${a.name} ${a.slug} ${a.language} ${a.purpose}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return <>
    <Intro label="Voice automation" title="Voice agents" text={`${all.length} ${all.length === 1 ? "agent" : "agents"} in ${tenantLabel}.`}><Link to="/agents/new" className={`${primary} w-full justify-center sm:w-auto`}><Plus size={17} /> New agent</Link></Intro>
    <section className={`${panel} overflow-hidden`}><Section title="Agents" text="Manage greetings, instructions, and publishing." icon={AudioLines} action={<SearchBox value={query} set={search} placeholder="Search agents…" />} />
      {rows.length ? <Table headers={["Agent", "Language", "Purpose", "Calls (7d)", "Status", "Actions"]} label="Voice agents">{rows.map((a) => <tr key={a.id} className="hover:bg-[#f8fafb]">
        <td className={`${td} vp-break-anywhere max-w-[10rem] font-semibold sm:max-w-none`}>{a.name}<span className="block text-sm font-normal text-[#526371]">{a.slug}</span></td>
        <td className={td}>{a.language}</td><td className={td}>{a.purpose || "—"}</td><td className={td}>{calls.filter((c) => c.agent === a.id && c.time >= Date.now() - 7 * 86_400_000).length}</td><td className={td}><Pill value={a.status} /></td>
        <td className={`${td} w-[1%] whitespace-nowrap`}>
          <AgentTableRowActions
            agentName={a.name}
            editTo={`/agents/${a.id}/edit`}
            statusLabel={a.status}
            toggleLabel={a.status === "Published" ? "Pause" : "Publish"}
            statusBusy={false}
            menuDisabled={false}
            publishBlocked={publishBlocked}
            published={a.status === "Published"}
            canToggle
            onToggle={() => {
              const status = a.status === "Published" ? "Paused" : "Published";
              setAgents((all) => all.map((v) => (v.id === a.id ? { ...v, status } : v)));
              notify(`${a.name} ${status.toLowerCase()}.`);
            }}
            canArchive={false}
            onArchive={() => {}}
          />
        </td>
      </tr>)}</Table> : <Empty icon={AudioLines} title="No agents found" text={query ? "Try a different search." : "Create an agent to get started."} />}
    </section>
  </>;
}

export function VoicePlatformAgents() {
  const { role } = useStore();
  if (role === "admin") return <Navigate to="/accounts" replace />;
  if (authServiceConfigured()) return <VoicePlatformAgentsLive />;
  return <VoicePlatformAgentsDemo />;
}

export function VoicePlatformStudioRoute() {
  const { agentId } = useParams();
  const { role, agents } = useStore();
  const liveTenant = authServiceConfigured() && role === "tenant";
  const { data, isLoading, isFetching } = useListMyAgentsQuery(
    { page: 0, size: 100 },
    { skip: !liveTenant },
  );
  const {currentData: wallet} = useWalletBalanceQuery(undefined, {skip: !liveTenant || !!agentId});
  if (liveTenant && !agentId && wallet?.agentLimit != null && (data?.totalElements ?? 0) >= wallet.agentLimit) {
    return <Link to="/plan" className={primary}>Upgrade your plan</Link>;
  }
  const fromApi = data?.content.find((r) => r.agentId === agentId);
  const fromDemo = scoped(agents, role).find((a) => a.id === agentId);

  if (!agentId && liveTenant && (isLoading || !wallet)) return <p>Checking plan limits…</p>;
  if (!agentId && liveTenant && wallet?.tenantStatus === "PENDING_VERIFICATION") {
    return <Link to="/plan" className={secondary}>Verify your organisation</Link>;
  }
  if (!agentId) return <Studio key="new" agent={undefined} />;

  if (liveTenant) {
    if (fromApi) {
      const settings = typeof fromApi.settings === "object" ? fromApi.settings : undefined;
      return <Studio key={agentId} agent={agentRecordToAgent(fromApi)} initialSettings={settings} />;
    }
    if (isLoading || isFetching) {
      return (
        <section className={`${panel} p-6`}>
          <VpCallTableRowsSkeleton columns={1} rows={4} />
        </section>
      );
    }
    return <Navigate to="/agents" replace />;
  }

  return agentId && !fromDemo ? (
    <Navigate to="/agents" replace />
  ) : (
    <Studio key={agentId} agent={fromDemo} />
  );
}

function Studio({ agent, initialSettings }: { agent?: Agent; initialSettings?: AgentSettings }) {
  const { user } = useAuth();
  const { role, business, setAgents, agents, notify } = useStore();
  const navigate = useNavigate();
  const [createAgent, { isLoading: creatingAgent }] = useCreateAgentMutation();
  const [updateAgent, { isLoading: updatingAgent }] = useUpdateAgentMutation();
  const [deleteAgent, { isLoading: deletingAgent }] = useDeleteAgentMutation();
  const [state, setState] = useState(() => agent ?? { ...starterAgent, id: "", business: role === "tenant" ? demoTenantBusinessId : "", name: "", slug: "", purpose: "", status: "Draft" as const });
  const [voiceId, setVoiceId] = useState(initialSettings?.voiceId ?? "");
  const [settings, setSettings] = useState(authServiceConfigured() && !voiceId);
  const [assistant, setAssistant] = useState(true);
  const [mobileAssistant, showMobile] = useState(false);
  const [reviewNonce, setReviewNonce] = useState(0);
  const [dialog, setDialog] = useState<"test" | "translations">();
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const tenantApiLive = role === "tenant" && authServiceConfigured();
  const tenantApiCreate = tenantApiLive && !agent;
  const tenantApiUpdate = tenantApiLive && !!agent;
  const savingAgent = creatingAgent || updatingAgent;
  const update = (key: keyof Agent, value: string) => setState((v) => ({ ...v, [key]: value }));
  const slug = state.slug.trim() || state.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const titleCaps = useMemo(() => (state.name.trim() || "Outbound voice agent").toUpperCase(), [state.name]);
  const assistantConfig = useMemo(
    () => ({
      tenantId: state.business,
      name: state.name,
      slug,
      language: state.language,
      purpose: state.purpose,
      systemPrompt: state.instructions,
      firstMessage: state.greeting,
    }),
    [slug, state],
  );

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");

    const workspaceId =
      state.business || user?.tenantId?.trim() || demoTenantBusinessId;

    if (!state.name.trim()) {
      setError("Enter an agent name before saving.");
      return;
    }
    if (!tenantApiLive && (!slug || !state.business)) {
      setSettings(true);
      setError("Enter an agent name, a valid slug, and a business before saving.");
      return;
    }
    if (!tenantApiLive && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      setSettings(true);
      setError("Use lowercase letters, numbers, and hyphens in the slug.");
      return;
    }
    if (
      !tenantApiLive &&
      agents.some((a) => a.id !== agent?.id && a.business === state.business && a.slug === slug)
    ) {
      setSettings(true);
      setError("This slug is already in use in the selected workspace.");
      return;
    }

    if (tenantApiLive && agent?.status === "Published") {
      setError("Move this agent to Draft before saving changes, then publish it again.");
      return;
    }
    if (tenantApiLive && !/^[a-zA-Z0-9_-]{1,128}$/.test(voiceId.trim())) {
      setSettings(true);
      setError("Enter a valid ElevenLabs voice ID in Settings.");
      return;
    }
    const providerSettings: AgentSettings = {
      provider: "ELEVENLABS",
      voiceId: voiceId.trim(),
      language: state.language === "Hindi" ? "hi" : "en",
    };

    if (tenantApiUpdate) {
      if (!state.greeting.trim() || !state.instructions.trim()) {
        setError("Add a greeting and instructions before saving.");
        return;
      }
      try {
        await updateAgent({
          agentId: agent.id,
          body: {
            title: state.name.trim(),
            systemPrompt: state.instructions.trim(),
            openingMessage: state.greeting.trim(),
            settings: providerSettings,
          },
        }).unwrap();
        notify("Agent changes saved.");
        navigate("/agents");
      } catch (err) {
        setError(getAgentApiErrorMessage(err));
      }
      return;
    }

    if (tenantApiCreate) {
      if (!state.greeting.trim() || !state.instructions.trim()) {
        setError("Add a greeting and instructions before creating the agent.");
        return;
      }
      try {
        const record = await createAgent({
          title: state.name.trim(),
          systemPrompt: state.instructions.trim(),
          openingMessage: state.greeting.trim(),
          settings: providerSettings,
        }).unwrap();
        const value = mapAgentRecordToAgent(record, {
          slug: slug || record.agentId,
          purpose: state.purpose,
          language: state.language,
        });
        setAgents((all) => [...all, value]);
        notify("Agent created as a draft.");
        navigate("/agents");
      } catch (err) {
        setError(getAgentApiErrorMessage(err));
      }
      return;
    }

    const value = {
      ...state,
      name: state.name.trim(),
      slug,
      business: workspaceId,
      id: agent?.id ?? crypto.randomUUID(),
    };
    setAgents((all) => (agent ? all.map((a) => (a.id === agent.id ? value : a)) : [...all, value]));
    notify(agent ? "Agent changes saved." : "Agent created as a draft.");
    navigate("/agents");
  }

  return (
    <form onSubmit={save} className="vp-doc-studio">
      <header className="vp-doc-studio-bar">
        <Link className={`${ghost} min-w-11 shrink-0 px-2`} to="/agents" aria-label="Back to voice agents">
          <ArrowLeft size={19} />
        </Link>
        <input
          className="vp-doc-studio-title"
          aria-label="Agent name"
          value={state.name}
          onChange={(e) => update("name", e.target.value)}
          placeholder="Untitled agent"
        />
        <StudioBarActions
          role={role}
          agent={agent}
          state={state}
          slug={slug}
          business={business}
          settings={settings}
          assistant={assistant}
          setSettings={setSettings}
          update={update}
          setDialog={setDialog}
          setAssistant={setAssistant}
          submitLabel={
            savingAgent ? (tenantApiCreate ? "Creating…" : "Saving…") : agent ? "Save" : "Create agent"
          }
          submitDisabled={savingAgent || deletingAgent}
          onDelete={tenantApiUpdate ? () => setConfirmDelete(true) : undefined}
        />
      </header>

      {settings ? (
        <div className="vp-doc-studio-meta">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {role === "admin" && (
              <Label text="Business (required)">
                <VpSelect
                  aria-label="Business"
                  value={state.business || "__none__"}
                  onValueChange={(v) => update("business", v === "__none__" ? "" : v)}
                  disabled={!!agent}
                  placeholder="Select a business"
                  options={[
                    { value: "__none__", label: "Select a business" },
                    ...business
                      .filter((b) => b.status === "Active" || b.id === state.business)
                      .map((b) => ({ value: b.id, label: b.name })),
                  ]}
                />
              </Label>
            )}
            {tenantApiLive ? <>
              <Label text="ElevenLabs voice ID">
                <input className={field} value={voiceId} maxLength={128} onChange={e => setVoiceId(e.target.value)} />
              </Label>
              <Label text="Language">
                <VpSelect aria-label="Language" value={state.language === "Hindi" ? "Hindi" : "English"}
                  onValueChange={v => update("language", v)}
                  options={[{label: "English", value: "English"}, {label: "Hindi", value: "Hindi"}]} />
              </Label>
            </> : <>
              <Label text="Agent slug">
                <input className={field} value={state.slug} onChange={(e) => update("slug", e.target.value)} placeholder={slug || "e.g. nova-assistant"} />
              </Label>
              <Label text="Purpose">
                <input className={field} value={state.purpose} onChange={(e) => update("purpose", e.target.value)} placeholder="e.g. Order follow-ups" />
              </Label>
              <Label text="Language">
                <VpSelect aria-label="Language" value={state.language} onValueChange={(v) => update("language", v)} options={languageOptions} />
              </Label>
            </>}
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="px-4 pt-3 sm:px-6">
          <Alert>{error}</Alert>
        </div>
      ) : null}

      <div className={cn("vp-doc-studio-split", assistant && "vp-doc-studio-split--with-chat")}>
        <div className="vp-doc-studio-doc">
          <div className="vp-doc-studio-scroll">
            <section className="vp-doc-section">
              <div className="vp-doc-section-row">
                <GripVertical size={16} className="vp-doc-grip" aria-hidden />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-[#374151]">Greeting</p>
                    <button type="button" className="vp-doc-text-btn" onClick={() => setDialog("translations")}>
                      <Languages size={15} aria-hidden />
                      Translations
                    </button>
                  </div>
                  <textarea
                    aria-label="Greeting"
                    value={state.greeting}
                    onChange={(e) => update("greeting", e.target.value)}
                    className="vp-doc-inline-input"
                    rows={2}
                  />
                </div>
              </div>
            </section>

            <section className="vp-doc-section">
              <div className="vp-doc-section-row">
                <GripVertical size={16} className="vp-doc-grip" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold tracking-wide text-[#6b7280] uppercase">Instructions</p>
                  <h2 className="vp-doc-serif-title">{titleCaps}</h2>
                  <p className="mt-4 text-sm font-medium text-[#374151]">Persona</p>
                  <RichEditor document value={state.instructions} update={(v) => update("instructions", v)} />
                </div>
              </div>
            </section>
          </div>

          <div className="vp-doc-review-wrap">
            <button
              type="button"
              className="vp-doc-review-fab"
              onClick={() => {
                setAssistant(true);
                setReviewNonce((n) => n + 1);
              }}
            >
              <Sparkles size={16} aria-hidden />
              Review agent
            </button>
          </div>
        </div>

        {assistant ? (
          <VpStudioAssistant
            className="hidden xl:flex"
            config={assistantConfig}
            reviewNonce={reviewNonce}
            onClose={() => setAssistant(false)}
          />
        ) : null}
      </div>

      <button
        type="button"
        className={`${primary} vp-safe-bottom fixed right-4 z-[6] rounded-full shadow-md xl:hidden`}
        onClick={() => showMobile(true)}
      >
        <Sparkles size={17} /> Assistant
      </button>

      {mobileAssistant ? (
        <Dialog title="Agent assistant" drawer="right" onClose={() => showMobile(false)}>
          <VpStudioAssistant
            config={assistantConfig}
            reviewNonce={reviewNonce}
            className="flex h-[min(78dvh,36rem)] max-h-none w-full shrink-0 rounded-none border-0 shadow-none"
          />
        </Dialog>
      ) : null}

      {dialog ? (
        <Dialog
          title={dialog === "test" ? "Test agent" : "Translations"}
          onClose={() => setDialog(undefined)}
        >
          <Empty
            icon={dialog === "test" ? Phone : Languages}
            title="Not connected"
            text={
              dialog === "test"
                ? "Live test calling isn’t connected. No phone call will be placed."
                : "Automatic translations aren’t connected in this demo."
            }
          />
        </Dialog>
      ) : null}

      {confirmDelete && agent ? (
        <Confirm
          title={`Delete ${agent.name}?`}
          text="The agent will be removed from your workspace listings."
          action="Delete agent"
          cancel={() => setConfirmDelete(false)}
          confirm={() => {
            void (async () => {
              try {
                await deleteAgent({ agentId: agent.id }).unwrap();
                notify(`${agent.name} deleted.`);
                navigate("/agents");
              } catch (err) {
                setError(getAgentApiErrorMessage(err));
                setConfirmDelete(false);
              }
            })();
          }}
        />
      ) : null}
    </form>
  );
}

function StudioBarActions({
  settings,
  assistant,
  setSettings,
  setDialog,
  setAssistant,
  submitLabel,
  submitDisabled,
  onDelete,
}: {
  role?: Role;
  agent?: Agent;
  state?: Agent;
  slug?: string;
  business?: Business[];
  settings: boolean;
  assistant: boolean;
  setSettings: (v: boolean) => void;
  setDialog: (v: "test" | "translations" | undefined) => void;
  setAssistant: (v: boolean) => void;
  update?: (key: keyof Agent, value: string) => void;
  submitLabel: string;
  submitDisabled?: boolean;
  onDelete?: () => void;
}) {
  const navigate = useNavigate();
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <button type="button" className={ghost} aria-expanded={settings} onClick={() => setSettings(!settings)}>
        <Settings size={16} />
        <span className="hidden sm:inline">Settings</span>
      </button>
      <button type="button" className="vp-doc-studio-pill-cta" onClick={() => setDialog("test")}>
        <Phone size={16} />
        Test agent
      </button>
      <button type="button" className={`${ghost} hidden xl:inline-flex`} aria-expanded={assistant} onClick={() => setAssistant(!assistant)}>
        <Sparkles size={16} />
        Assistant
      </button>
      <button type="submit" className={primary} disabled={submitDisabled}>
        {submitLabel}
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger className={`${ghost} min-w-11 px-2`} aria-label="More agent actions">
          <Ellipsis size={20} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="z-[100] min-w-36">
          <DropdownMenuItem className="min-h-11 cursor-pointer" onClick={() => navigate("/agents")}>
            Cancel
          </DropdownMenuItem>
          {onDelete ? (
            <DropdownMenuItem
              className="min-h-11 cursor-pointer text-[#b42318] focus:text-[#b42318]"
              onClick={onDelete}
            >
              Delete agent
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function RichEditor({
  value,
  update,
  document: documentMode,
}: {
  value: string;
  update: (v: string) => void;
  document?: boolean;
}) {
  const editor = useEditor({
    extensions: [StarterKit, VariableHighlight],
    content: markdownToHtml(value),
    editorProps: {
      attributes: {
        "aria-label": "Agent instructions",
        role: "textbox",
        "aria-multiline": "true",
        class: documentMode
          ? "vp-doc-prose-editor min-h-52"
          : "min-h-44 px-4 py-3 text-sm leading-relaxed [&_p]:mb-2 [&_ul]:list-disc [&_ol]:list-decimal [&_li]:ml-5 [&_h2]:text-xl [&_h2]:font-semibold",
      },
    },
    onUpdate: ({ editor: ed }) => update(htmlToMarkdown(ed.getHTML())),
  });
  const styles = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: !!e?.isActive("bold"),
      italic: !!e?.isActive("italic"),
      heading: !!e?.isActive("heading", { level: 2 }),
      list: !!e?.isActive("bulletList"),
    }),
  });
  if (!editor) {
    return (
      <div className={documentMode ? "vp-doc-editor space-y-3 p-4" : "space-y-3 p-4"} aria-busy="true">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-[92%]" />
        <Skeleton className="h-4 w-[85%]" />
        <Skeleton className="h-4 w-[70%]" />
      </div>
    );
  }
  return (
    <div className={documentMode ? "vp-doc-editor" : "overflow-hidden rounded-lg border border-[#cbd5e1]"}>
      <div
        className={
          documentMode
            ? "vp-doc-editor-toolbar"
            : "flex flex-wrap items-center gap-1 border-b border-[#e6ebef] bg-[#f7f9fa] px-2 py-1"
        }
        role="group"
        aria-label="Text formatting"
      >
        {[
          { name: "Bold", on: styles?.bold, action: () => editor.chain().focus().toggleBold().run() },
          { name: "Italic", on: styles?.italic, action: () => editor.chain().focus().toggleItalic().run() },
          {
            name: "Heading",
            on: styles?.heading,
            action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
          },
          { name: "List", on: styles?.list, action: () => editor.chain().focus().toggleBulletList().run() },
        ].map(({ name, on, action }) => (
          <button
            type="button"
            key={name}
            aria-pressed={on}
            className={`${ghost} text-xs ${on ? "bg-[#e8ecef] text-[#1f2933]" : ""}`}
            onClick={action}
          >
            {name}
          </button>
        ))}
        <button type="button" className={`${ghost} text-xs`} onClick={() => editor.chain().focus().insertContent("{{customer_name}}").run()}>
          {"{{variable}}"}
        </button>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}

