/** Response from GET /auth/me — typically `{ userId: string }`. */
export type AuthMeResponse = Record<string, string>;

export type LoginRequest = {
  email: string;
  password: string;
};

export type RegisterRequest = {
  fullName: string;
  email: string;
  password: string;
  phoneNumber: string;
  businessName: string;
  businessUseCase: string;
};

export type AuthApiUser = {
  id?: string;
  userId?: string;
  email?: string;
  fullName?: string;
  name?: string;
  role?: string;
  phoneNumber?: string;
  phone?: string;
  businessName?: string;
  tenantName?: string;
  tenantId?: string | null;
  status?: string;
  tenantStatus?: string;
  reviewStatus?: string;
  businessUseCase?: string;
  useCase?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
};

/** POST /auth/refresh — new access JWT and rotated refresh cookie. */
export type AuthRefreshResponse = {
  accessToken: string;
  tokenType?: string;
  expiresIn?: number;
  userId: string;
  tenantId?: string;
  role?: string;
  tenantStatus?: string;
  reviewStatus?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
};

/** Login/register payloads are flat at the root (no nested `user`). */
export type AuthApiResponse = AuthApiUser & {
  accessToken?: string;
  tokenType?: string;
  expiresIn?: number;
  refreshToken?: string;
  token?: string;
  user?: AuthApiUser;
  data?: {
    user?: AuthApiUser;
    accessToken?: string;
    refreshToken?: string;
    token?: string;
  };
  message?: string;
  detail?: string | { message?: string };
};