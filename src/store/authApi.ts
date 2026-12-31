import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { authApiV1Base } from "@/lib/authApiConfig";
import {
  AUTH_CSRF_HEADER,
  AUTH_CSRF_VALUE,
  authRequestUsesCookieSession,
  getAuthToken,
} from "@/lib/authSession";
import type {
  AuthApiResponse,
  AuthMeResponse,
  AuthRefreshResponse,
  LoginRequest,
  RegisterRequest,
} from "@/lib/authTypes";

const requestApi = fetchBaseQuery({
    baseUrl: authApiV1Base() || "/",
    prepareHeaders(headers, { endpoint, arg }) {
      const requestUrl = typeof arg === "string" ? arg : arg.url;
      if (authRequestUsesCookieSession(endpoint, requestUrl)) {
        headers.delete("Authorization");
      } else {
        const token = getAuthToken();
        if (token) headers.set("Authorization", `Bearer ${token}`);
        else headers.delete("Authorization");
      }
      headers.set("Content-Type", "application/json");
      // Needed when calling ngrok-hosted auth APIs directly (non-proxied).
      if (/\.ngrok[-.]/i.test(authApiV1Base())) headers.set("ngrok-skip-browser-warning", "1");
      return headers;
    },
});

export const authApi = createApi({
  reducerPath: "authApi",
  tagTypes: ["Agent", "AdminTenant", "Call", "WalletPricing", "AdminWallet", "Plan", "Wallet", "Purchase", "Batch"],
  baseQuery: (arg: string | import("@reduxjs/toolkit/query").FetchArgs, api, extraOptions) => {
    const request = typeof arg === "string" ? {url: arg} : arg;
    const credentials = authRequestUsesCookieSession(api.endpoint, request.url) ? "include" : "omit";
    return requestApi({...request, credentials}, api, extraOptions);
  },
  endpoints: (builder) => ({
    verifyContact: builder.mutation<{
      emailVerified: boolean; phoneVerified: boolean; tenantStatus: string; reviewStatus: string;
    }, {channel: "EMAIL" | "PHONE"; code?: string}>({
      query: ({channel, code}) => ({
        url: "auth/verification/" + channel + (code ? "/confirm" : "/send"),
        method: "POST", body: code ? {code} : undefined,
      }),
      invalidatesTags: result => result ? ["Wallet", "Plan", "Agent", "Call"] : [],
    }),
    login: builder.mutation<AuthApiResponse, LoginRequest>({
      query: (body) => ({
        url: "auth/login",
        method: "POST",
        body,
      }),
    }),
    register: builder.mutation<AuthApiResponse, RegisterRequest>({
      query: (body) => ({
        url: "auth/register",
        method: "POST",
        body,
      }),
    }),
    /** Authenticated user identity (requires identity scope on JWT). */
    getAuthMe: builder.query<AuthMeResponse, void>({
      query: () => ({ url: "auth/me" }),
    }),
    /** Rotate HttpOnly refresh cookie and return a new access JWT. */
    refreshAuth: builder.mutation<AuthRefreshResponse, void>({
      query: () => ({
        url: "auth/refresh",
        method: "POST",
        headers: {
          [AUTH_CSRF_HEADER]: AUTH_CSRF_VALUE,
        },
      }),
    }),
    /** Revoke session and clear refresh cookie (204). */
    logoutAuth: builder.mutation<void, void>({
      query: () => ({
        url: "auth/logout",
        method: "POST",
        headers: {
          [AUTH_CSRF_HEADER]: AUTH_CSRF_VALUE,
        },
      }),
    }),
  }),
});

export const {
  useVerifyContactMutation,
  useLoginMutation,
  useRegisterMutation,
  useGetAuthMeQuery,
  useLazyGetAuthMeQuery,
  useRefreshAuthMutation,
  useLogoutAuthMutation,
} = authApi;