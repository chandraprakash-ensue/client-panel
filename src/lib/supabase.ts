import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? "";
const anon = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? "";

export const supabaseConfigured = Boolean(url && anon);

export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(url, anon)
  : null;

export type VoiceCall = {
  id: string;
  call_sid: string;
  to_number: string | null;
  from_number: string | null;
  customer_name: string | null;
  company_name: string | null;
  status: string;
  direction?: "outbound" | "inbound" | string | null;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number | null;
  avg_response_seconds: number | null;
  avg_route_ms: number | null;
  turn_count: number;
  recording_storage_path: string | null;
  recording_duration_seconds: number | null;
  voice_agents?: { name: string; slug?: string } | null;
};

export type VoiceCallTurn = {
  id: string;
  call_id: string;
  turn_index: number;
  user_text: string;
  agent_text: string;
  intent: string | null;
  response_seconds: number | null;
  route_ms: number | null;
  interrupted: boolean;
  created_at: string;
};

export type TranscriptLine = {
  id: string;
  call_id: string;
  seq: number;
  role: "user" | "agent";
  content: string;
  created_at: string;
};