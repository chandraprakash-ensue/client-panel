export type TenantWorkspace = {
  planName: string;
  planPrice: string;
  planCadence: string;
  minutesIncluded: number;
  minutesUsed: number;
  agentsActive: number;
};

const DEFAULT: TenantWorkspace = {
  planName: "Starter",
  planPrice: "₹2,999",
  planCadence: "per month",
  minutesIncluded: 500,
  minutesUsed: 0,
  agentsActive: 1,
};

const BY_TENANT: Record<string, TenantWorkspace> = {
  "tenant-harbor": {
    planName: "Growth",
    planPrice: "₹7,999",
    planCadence: "per month",
    minutesIncluded: 2000,
    minutesUsed: 412,
    agentsActive: 2,
  },
  "tenant-orbit": {
    planName: "Starter",
    planPrice: "₹2,999",
    planCadence: "per month",
    minutesIncluded: 500,
    minutesUsed: 498,
    agentsActive: 1,
  },
};

export function getTenantWorkspace(tenantId: string | null | undefined): TenantWorkspace {
  if (!tenantId) return { ...DEFAULT };
  return { ...(BY_TENANT[tenantId] ?? DEFAULT) };
}

export function usagePercent(used: number, included: number): number {
  if (included <= 0) return 0;
  return Math.min(100, Math.round((used / included) * 100));
}