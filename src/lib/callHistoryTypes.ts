export type CallStatus =
  | "QUEUED"
  | "IN_PROGRESS"
  | "RINGING"
  | "CONNECTED"
  | "COMPLETED"
  | "FAILED"
  | "NOT_CONNECTED"
  | "BUSY"
  | "NO_ANSWER"
  | "CANCELED";

export type CallDirection = "INBOUND" | "OUTBOUND";

export type RecordingStatus = "PENDING" | "AVAILABLE" | "FAILED";

export type TranscriptRole = "USER" | "AGENT";

export type CallEntry = {
  callId: string;
  agentId: string;
  agentTitle?: string;
  callSid?: string;
  fromNumber?: string;
  toNumber?: string;
  customerName?: string;
  companyName?: string;
  direction?: string;
  status?: string;
  startedAt?: string;
  answeredAt?: string;
  endedAt?: string;
  createdAt?: string;
  durationSeconds?: number;
  currency?: string;
  heldMinor?: number;
  chargedMinor?: number | null;
  ratePerMinuteMinor?: number;
  maxCallSeconds?: number;
  turnCount?: number;
  avgResponseSeconds?: number;
  avgRouteMs?: number;
  outcome?: string;
  failureReason?: string;
  recordingId?: string;
};

export type CallPage = {
  content: CallEntry[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
};

export type CallListParams = {
  agentId?: string;
  status?: CallStatus;
  direction?: CallDirection;
  /** Inclusive UTC date filter (ISO-8601 date or date-time per API). */
  fromDate?: string;
  toDate?: string;
  search?: string;
  page?: number;
  size?: number;
};

export type AdminTenantCallListParams = CallListParams & {
  tenantId: string;
};

export type CallSummary = {
  totalCalls: number;
  completedCalls: number;
  connectedCalls: number;
  failedCalls: number;
  totalDurationSeconds: number;
  averageDurationSeconds: number | null;
  averageResponseSeconds: number | null;
  averageRouteMs: number | null;
};

export type CallSummaryParams = Omit<CallListParams, "page" | "size">;

export type AdminTenantCallSummaryParams = CallSummaryParams & {
  tenantId: string;
};

export type CallDetails = {
  call: CallEntry;
  recordings: RecordingResponse[];
};

export type CallDetailsParams = {
  callId: string;
};

export type AdminTenantCallDetailsParams = {
  tenantId: string;
  callId: string;
};

export type InitiateCallRequest = {
  agentId: string;
  toNumber: string;
  customerName?: string;
  companyName?: string;
};

export type InitiateCallParams = {
  /** Required by API — use a stable UUID per user action. */
  idempotencyKey: string;
  body: InitiateCallRequest;
};

export type CallIdentityResponse = {
  callId: string;
  tenantId: string;
  agentId: string;
  callSid?: string;
  status: CallStatus;
};

export type RecordingResponse = {
  recordingId: string;
  callId: string;
  recordingSid?: string;
  status: RecordingStatus;
  contentType?: string;
  sizeBytes?: number;
  durationSeconds?: number;
  createdAt?: string;
};

export type RecordingPage = {
  content: RecordingResponse[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
};

export type RecordingListParams = {
  page?: number;
  size?: number;
};

export type AdminTenantRecordingListParams = RecordingListParams & {
  tenantId: string;
};

export type CallRecordingListParams = RecordingListParams & {
  callId: string;
};

export type AdminTenantCallRecordingListParams = RecordingListParams & {
  tenantId: string;
  callId: string;
};

export type RecordingPlayback = {
  url: string;
  expiresIn: number;
};

export type RecordingPlaybackParams = {
  callId: string;
  recordingId: string;
};

export type AdminTenantRecordingPlaybackParams = RecordingPlaybackParams & {
  tenantId: string;
};

export type DeleteRecordingParams = {
  callId: string;
  recordingId: string;
};

export type TranscriptLineResponse = {
  id: string;
  callId: string;
  seq: number;
  role: TranscriptRole;
  content: string;
  offsetMs?: number;
  createdAt?: string;
};

export type TranscriptLinesParams = {
  callId: string;
  afterSeq?: number;
  limit?: number;
};

export type AdminTenantTranscriptLinesParams = TranscriptLinesParams & {
  tenantId: string;
};

export type TurnResponse = {
  id: string;
  callId: string;
  turnIndex: number;
  userText?: string;
  agentText?: string;
  intent?: string;
  nodeBefore?: string;
  nodeAfter?: string;
  responseSeconds?: number;
  routeMs?: number;
  interrupted?: boolean;
  createdAt?: string;
};

export type TurnPage = {
  content: TurnResponse[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
};

export type TurnListParams = {
  callId: string;
  page?: number;
  size?: number;
};

export type AdminTenantTurnListParams = TurnListParams & {
  tenantId: string;
};

export function buildCallListQueryParams(
  params: CallListParams | CallSummaryParams | void,
): Record<string, string | number> {
  if (!params) return {};
  const q: Record<string, string | number> = {};
  if (params.agentId) q.agentId = params.agentId;
  if (params.status) q.status = params.status;
  if (params.direction) q.direction = params.direction;
  if (params.fromDate) q.fromDate = params.fromDate;
  if (params.toDate) q.toDate = params.toDate;
  if (params.search) q.search = params.search;
  if ("page" in params && params.page != null) q.page = params.page;
  if ("size" in params && params.size != null) q.size = params.size;
  return q;
}