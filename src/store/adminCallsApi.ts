import {
  buildCallListQueryParams as buildParams,
  type AdminTenantCallDetailsParams,
  type AdminTenantCallListParams,
  type AdminTenantCallRecordingListParams,
  type AdminTenantCallSummaryParams,
  type AdminTenantRecordingListParams,
  type AdminTenantRecordingPlaybackParams,
  type AdminTenantTranscriptLinesParams,
  type AdminTenantTurnListParams,
  type CallDetails,
  type CallPage,
  type CallSummary,
  type RecordingPage,
  type RecordingPlayback,
  type TranscriptLineResponse,
  type TurnPage,
} from "@/lib/callHistoryTypes";
import { authApi } from "./authApi";

function adminTenantCallsTag(tenantId: string) {
  return { type: "Call" as const, id: `ADMIN_TENANT_${tenantId}` };
}

function adminTenantCallTag(tenantId: string, callId: string) {
  return { type: "Call" as const, id: `ADMIN_${tenantId}_${callId}` };
}

function adminCallRecordingsTag(tenantId: string, callId: string) {
  return {
    type: "Call" as const,
    id: `ADMIN_RECORDINGS_${tenantId}_${callId}`,
  };
}

export const adminCallsApi = authApi.injectEndpoints({
  endpoints: (builder) => ({
    listAdminTenantCalls: builder.query<CallPage, AdminTenantCallListParams>({
      query: ({ tenantId, page = 0, size = 20, ...filters }) => ({
        url: `admin/tenants/${tenantId}/calls`,
        params: {
          page,
          size,
          ...buildParams(filters),
        },
      }),
      providesTags: (result, _error, { tenantId }) =>
        result
          ? [
              ...result.content.map(({ callId }) =>
                adminTenantCallTag(tenantId, callId),
              ),
              adminTenantCallsTag(tenantId),
            ]
          : [adminTenantCallsTag(tenantId)],
    }),
    getAdminTenantCallsSummary: builder.query<
      CallSummary,
      AdminTenantCallSummaryParams
    >({
      query: ({ tenantId, ...filters }) => ({
        url: `admin/tenants/${tenantId}/calls/summary`,
        params: buildParams(filters),
      }),
      providesTags: (_result, _error, { tenantId }) => [
        { type: "Call", id: `ADMIN_SUMMARY_${tenantId}` },
      ],
    }),
    listAdminTenantCallRecordings: builder.query<
      RecordingPage,
      AdminTenantRecordingListParams
    >({
      query: ({ tenantId, page = 0, size = 20 }) => ({
        url: `admin/tenants/${tenantId}/calls/recordings`,
        params: { page, size },
      }),
      providesTags: (_result, _error, { tenantId }) => [
        { type: "Call", id: `ADMIN_RECORDINGS_${tenantId}` },
      ],
    }),
    getAdminTenantCall: builder.query<CallDetails, AdminTenantCallDetailsParams>({
      query: ({ tenantId, callId }) => ({
        url: `admin/tenants/${tenantId}/calls/${callId}`,
      }),
      providesTags: (_result, _error, { tenantId, callId }) => [
        adminTenantCallTag(tenantId, callId),
        adminCallRecordingsTag(tenantId, callId),
      ],
    }),
    listAdminTenantRecordingsForCall: builder.query<
      RecordingPage,
      AdminTenantCallRecordingListParams
    >({
      query: ({ tenantId, callId, page = 0, size = 20 }) => ({
        url: `admin/tenants/${tenantId}/calls/${callId}/recordings`,
        params: { page, size },
      }),
      providesTags: (_result, _error, { tenantId, callId }) => [
        adminCallRecordingsTag(tenantId, callId),
      ],
    }),
    getAdminTenantCallRecordingPlayback: builder.query<
      RecordingPlayback,
      AdminTenantRecordingPlaybackParams
    >({
      query: ({ tenantId, callId, recordingId }) => ({
        url: `admin/tenants/${tenantId}/calls/${callId}/recordings/${recordingId}/playback`,
      }),
    }),
    getAdminTenantCallTranscriptLines: builder.query<
      TranscriptLineResponse[],
      AdminTenantTranscriptLinesParams
    >({
      query: ({ tenantId, callId, afterSeq = 0, limit = 100 }) => ({
        url: `admin/tenants/${tenantId}/calls/${callId}/transcript-lines`,
        params: { afterSeq, limit },
      }),
      providesTags: (_result, _error, { tenantId, callId }) => [
        { type: "Call", id: `ADMIN_TRANSCRIPT_${tenantId}_${callId}` },
      ],
    }),
    downloadAdminTenantCallTranscript: builder.query<string, AdminTenantCallDetailsParams>({
      query: ({ tenantId, callId }) => ({
        url: `admin/tenants/${tenantId}/calls/${callId}/transcript/download`,
        responseHandler: (response) => response.text(),
      }),
    }),
    listAdminTenantCallTurns: builder.query<TurnPage, AdminTenantTurnListParams>({
      query: ({ tenantId, callId, page = 0, size = 20 }) => ({
        url: `admin/tenants/${tenantId}/calls/${callId}/turns`,
        params: { page, size },
      }),
      providesTags: (_result, _error, { tenantId, callId }) => [
        { type: "Call", id: `ADMIN_TURNS_${tenantId}_${callId}` },
      ],
    }),
  }),
  overrideExisting: false,
});

export const {
  useListAdminTenantCallsQuery,
  useLazyListAdminTenantCallsQuery,
  useGetAdminTenantCallsSummaryQuery,
  useListAdminTenantCallRecordingsQuery,
  useGetAdminTenantCallQuery,
  useLazyGetAdminTenantCallQuery,
  useListAdminTenantRecordingsForCallQuery,
  useGetAdminTenantCallRecordingPlaybackQuery,
  useLazyGetAdminTenantCallRecordingPlaybackQuery,
  useGetAdminTenantCallTranscriptLinesQuery,
  useLazyGetAdminTenantCallTranscriptLinesQuery,
  useDownloadAdminTenantCallTranscriptQuery,
  useLazyDownloadAdminTenantCallTranscriptQuery,
  useListAdminTenantCallTurnsQuery,
  useLazyListAdminTenantCallTurnsQuery,
} = adminCallsApi;