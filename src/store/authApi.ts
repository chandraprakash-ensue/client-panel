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

export const authApi = createApi({
  reducerPath: "authApi",
  tagTypes: ["Agent", "AdminTenant", "Call"],
  baseQuery: fetchBaseQuery({
    baseUrl: authApiV1Base() || "/",
    credentials: "include",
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
      headers.set("ngrok-skip-browser-warning", "1");
      return headers;
    },
  }),
  endpoints: (builder) => ({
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
  useLoginMutation,
  useRegisterMutation,
  useGetAuthMeQuery,
  useLazyGetAuthMeQuery,
  useRefreshAuthMutation,
  useLogoutAuthMutation,
} = authApi;