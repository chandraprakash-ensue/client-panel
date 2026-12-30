export type TenantStatus =
  | "PENDING_VERIFICATION"
  | "ACTIVE"
  | "SUSPENDED"
  | "CLOSED";

export type TenantReviewStatus =
  | "NOT_SUBMITTED"
  | "PENDING"
  | "APPROVED"
  | "REJECTED";

export type AdminTenantBusiness = {
  businessName: string;
  businessUseCase: string;
};

export type AdminTenantAdmin = {
  userId: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  role: string;
  enabled: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  createdAt: string;
};

export type AdminTenantMember = {
  userId: string;
  fullName: string;
  email: string;
  role: string;
  enabled: boolean;
  createdAt: string;
};

export type AdminTenant = {
  tenantId: string;
  name: string;
  status: TenantStatus;
  reviewStatus: TenantReviewStatus;
  createdAt: string;
  updatedAt: string;
  business: AdminTenantBusiness;
  admins: AdminTenantAdmin[];
  members: AdminTenantMember[];
  memberCount: number;
};

export type AdminTenantPage = {
  content: AdminTenant[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
};

export type ListAdminTenantsParams = {
  page?: number;
  size?: number;
  search?: string;
  status?: TenantStatus;
  reviewStatus?: TenantReviewStatus;
};

/** SUPER_ADMIN review decision (not PENDING). */
export type AdminTenantReviewDecision = "APPROVED" | "REJECTED";

export type UpdateTenantReviewStatusRequest = {
  reviewStatus: AdminTenantReviewDecision;
};

export type TenantReviewStatusResponse = {
  tenantId: string;
  reviewStatus: Exclude<TenantReviewStatus, "NOT_SUBMITTED">;
  updatedAt: string;
};

export type UpdateAdminTenantReviewStatusParams = {
  tenantId: string;
  body: UpdateTenantReviewStatusRequest;
};