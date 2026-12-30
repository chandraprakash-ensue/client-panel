import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import type { AdminTenant, TenantReviewStatus, TenantStatus } from "@/lib/adminTypes";

const FILTER_ALL = "all";

export const tenantStatusFilterOptions = [
  { value: FILTER_ALL, label: "All statuses" },
  { value: "PENDING_VERIFICATION", label: "Pending verification" },
  { value: "ACTIVE", label: "Active" },
  { value: "SUSPENDED", label: "Suspended" },
  { value: "CLOSED", label: "Closed" },
] as const;

export const tenantReviewFilterOptions = [
  { value: FILTER_ALL, label: "All reviews" },
  { value: "NOT_SUBMITTED", label: "Not submitted" },
  { value: "PENDING", label: "Review pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
] as const;

export function formatTenantStatus(status: TenantStatus): string {
  switch (status) {
    case "PENDING_VERIFICATION":
      return "Pending verification";
    case "ACTIVE":
      return "Active";
    case "SUSPENDED":
      return "Suspended";
    case "CLOSED":
      return "Closed";
    default:
      return status;
  }
}

export function formatReviewStatus(status: TenantReviewStatus): string {
  switch (status) {
    case "NOT_SUBMITTED":
      return "Not submitted";
    case "PENDING":
      return "Review pending";
    case "APPROVED":
      return "Approved";
    case "REJECTED":
      return "Rejected";
    default:
      return status;
  }
}

export function primaryTenantAdmin(tenant: AdminTenant) {
  return tenant.admins.find((a) => a.enabled) ?? tenant.admins[0];
}

export function tenantDisplayName(tenant: AdminTenant): string {
  return tenant.business?.businessName?.trim() || tenant.name;
}

export function getAdminApiErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "status" in error) {
    const e = error as FetchBaseQueryError;
    const data = "data" in e ? e.data : undefined;
    if (data && typeof data === "object" && data !== null) {
      const o = data as { detail?: string; title?: string };
      if (o.detail?.trim()) return o.detail.trim();
      if (o.title?.trim()) return o.title.trim();
    }
    if (e.status === 401) return "Sign in again to view accounts.";
    if (e.status === 403) return "Super admin access is required.";
    if (typeof e.status === "number" && e.status >= 500) {
      return "The accounts service is unavailable. Try again shortly.";
    }
  }
  return "Unable to load business accounts.";
}