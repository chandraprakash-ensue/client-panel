import type {
  CallDetails,
  CallDetailsParams,
  CallIdentityResponse,
  CallPage,
  CallListParams,
  CallRecordingListParams,
  CallSummary,
  CallSummaryParams,
  DeleteRecordingParams,
  InitiateCallParams,
  RecordingListParams,
  RecordingPage,
  RecordingPlayback,
  RecordingPlaybackParams,
  TranscriptLineResponse,
  TranscriptLinesParams,
  TurnListParams,
  TurnPage,
} from "@/lib/callHistoryTypes";
import { buildCallListQueryParams as buildParams } from "@/lib/callHistoryTypes";
import { authApi } from "./authApi";

function callTag(callId: string) {
  return { type: "Call" as const, id: callId };
}

const callListTag = { type: "Call" as const, id: "LIST" };
const callSummaryTag = { type: "Call" as const, id: "SUMMARY" };
const tenantRecordingsTag = { type: "Call" as const, id: "RECORDINGS" };

function callRecordingsTag(callId: string) {
  return { type: "Call" as const, id: `RECORDINGS_${callId}` };
}

export const callsApi = authApi.injectEndpoints({
  endpoints: (builder) => ({
    listCalls: builder.query<CallPage, CallListParams | void>({
      query: (params) => ({
        url: "calls",
        params: {
          page: params?.page ?? 0,
          size: params?.size ?? 20,
          ...buildParams(params ?? undefined),
        },
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.content.map(({ callId }) => callTag(callId)),
              callListTag,
            ]
          : [callListTag],
    }),
    getCallsSummary: builder.query<CallSummary, CallSummaryParams | void>({
      query: (params) => ({
        url: "calls/summary",
        params: buildParams(params ?? undefined),
      }),
      providesTags: [callSummaryTag],
    }),
    listCallRecordings: builder.query<RecordingPage, RecordingListParams | void>({
      query: (params) => ({
        url: "calls/recordings",
        params: {
          page: params?.page ?? 0,
          size: params?.size ?? 20,
        },
      }),
      providesTags: [tenantRecordingsTag],
    }),
    getCall: builder.query<CallDetails, CallDetailsParams>({
      query: ({ callId }) => ({
        url: `calls/${callId}`,
      }),
      providesTags: (_result, _error, { callId }) => [
        callTag(callId),
        callRecordingsTag(callId),
      ],
    }),
    initiateCall: builder.mutation<CallIdentityResponse, InitiateCallParams>({
      query: ({ idempotencyKey, body }) => ({
        url: "calls",
        method: "POST",
        body,
        headers: {
          "Idempotency-Key": idempotencyKey,
        },
      }),
      invalidatesTags: [callListTag, callSummaryTag, "Wallet"],
    }),
    deleteCall: builder.mutation<void, CallDetailsParams>({
      query: ({ callId }) => ({
        url: `calls/${callId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { callId }) => [
        callTag(callId),
        callListTag,
        callSummaryTag,
        callRecordingsTag(callId),
        tenantRecordingsTag,
      ],
    }),
    listRecordingsForCall: builder.query<RecordingPage, CallRecordingListParams>({
      query: ({ callId, page = 0, size = 20 }) => ({
        url: `calls/${callId}/recordings`,
        params: { page, size },
      }),
      providesTags: (_result, _error, { callId }) => [callRecordingsTag(callId)],
    }),
    deleteCallRecording: builder.mutation<void, DeleteRecordingParams>({
      query: ({ callId, recordingId }) => ({
        url: `calls/${callId}/recordings/${recordingId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { callId }) => [
        callTag(callId),
        callRecordingsTag(callId),
        tenantRecordingsTag,
      ],
    }),
    getCallRecordingPlayback: builder.query<RecordingPlayback, RecordingPlaybackParams>({
      query: ({ callId, recordingId }) => ({
        url: `calls/${callId}/recordings/${recordingId}/playback`,
      }),
    }),
    getCallTranscriptLines: builder.query<
      TranscriptLineResponse[],
      TranscriptLinesParams
    >({
      query: ({ callId, afterSeq = 0, limit = 100 }) => ({
        url: `calls/${callId}/transcript-lines`,
        params: { afterSeq, limit },
      }),
      providesTags: (_result, _error, { callId }) => [
        { type: "Call" as const, id: `TRANSCRIPT_${callId}` },
      ],
    }),
    downloadCallTranscript: builder.query<string, CallDetailsParams>({
      query: ({ callId }) => ({
        url: `calls/${callId}/transcript/download`,
        responseHandler: (response) => response.text(),
      }),
    }),
    listCallTurns: builder.query<TurnPage, TurnListParams>({
      query: ({ callId, page = 0, size = 20 }) => ({
        url: `calls/${callId}/turns`,
        params: { page, size },
      }),
      providesTags: (_result, _error, { callId }) => [
        { type: "Call" as const, id: `TURNS_${callId}` },
      ],
    }),
  }),
  overrideExisting: false,
});

export const {
  useListCallsQuery,
  useLazyListCallsQuery,
  useGetCallsSummaryQuery,
  useListCallRecordingsQuery,
  useGetCallQuery,
  useLazyGetCallQuery,
  useInitiateCallMutation,
  useDeleteCallMutation,
  useListRecordingsForCallQuery,
  useDeleteCallRecordingMutation,
  useGetCallRecordingPlaybackQuery,
  useLazyGetCallRecordingPlaybackQuery,
  useGetCallTranscriptLinesQuery,
  useLazyGetCallTranscriptLinesQuery,
  useDownloadCallTranscriptQuery,
  useLazyDownloadCallTranscriptQuery,
  useListCallTurnsQuery,
  useLazyListCallTurnsQuery,
} = callsApi;