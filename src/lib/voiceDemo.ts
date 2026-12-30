export type Business = { id: string; name: string; contact: string; email: string; purpose: string; status: "Active" | "Pending" | "Paused" };
export type Agent = { id: string; business: string; name: string; slug: string; language: string; purpose: string; status: "Published" | "Draft" | "Paused"; greeting: string; instructions: string };
export type Plan = { id: string; name: string; price: number; cadence: string; minutes: number; description: string; featured: boolean };
export type Call = {
  id: string;
  agent: string;
  business: string;
  phone: string;
  time: number;
  duration: number;
  response: number;
  latency: number;
  direction: "Inbound" | "Outbound";
  status: "Completed" | "No answer" | "In progress" | "Ringing" | "Busy" | "Failed" | "Canceled" | "Queued" | "Connected" | "Not connected";
  customer?: string;
  company?: string;
  recordingPath?: string | null;
  recordingId?: string;
  agentSlug?: string | null;
  callDataSource?: "legacy" | "api";
  /** Populated when mapped from auth API (agentTitle / API agents). */
  agentDisplayName?: string;
  cost?: string;
  billingDetail?: string;
};

/** Demo tenant business id used for mock data and local demo logins. */
export const demoTenantBusinessId = "harbor";

export const businesses: Business[] = [
  { id: demoTenantBusinessId, name: "Harbor Kitchen", contact: "Emma Clarke", email: "emma@harbor.example", purpose: "Order follow-ups", status: "Active" },
  { id: "northstar", name: "Northstar Health", contact: "Jordan Lee", email: "jordan@northstar.example", purpose: "Appointment reminders", status: "Active" },
  { id: "bloom", name: "Bloom Dental", contact: "Olivia Sun", email: "olivia@bloom.example", purpose: "Patient outreach", status: "Pending" },
  { id: "meridian", name: "Meridian Consulting", contact: "James Patel", email: "james@meridian.example", purpose: "Lead qualification", status: "Paused" },
  { id: "studio", name: "Studio North", contact: "Taylor Kim", email: "taylor@studio.example", purpose: "Customer support", status: "Active" },
  { id: "beacon", name: "Beacon Logistics", contact: "Morgan Wong", email: "morgan@beacon.example", purpose: "Delivery confirmations", status: "Active" },
  { id: "atlas", name: "Atlas Home", contact: "Avery Brooks", email: "avery@atlas.example", purpose: "Service reminders", status: "Pending" },
];
export const starterAgent = { language: "English (US)", greeting: "Hi, this is {{agent_name}} calling from {{company_name}}. Is now a good time to talk?", instructions: "Introduce yourself and confirm the customer has a moment to talk.\n\nKeep responses brief and conversational. If the customer asks a question you can’t answer, offer to arrange a follow-up." };
export const agents: Agent[] = [
  { ...starterAgent, id: "nova", business: demoTenantBusinessId, name: "Nova Assistant", slug: "nova-assistant", purpose: "Order follow-ups", status: "Published" },
  { ...starterAgent, id: "atlas", business: "northstar", name: "Atlas Support", slug: "atlas-support", purpose: "Appointment reminders", status: "Published" },
  { ...starterAgent, id: "echo", business: demoTenantBusinessId, name: "Echo Reception", slug: "echo-reception", purpose: "Inbound support", status: "Published" },
  { ...starterAgent, id: "sage", business: "studio", name: "Sage Outreach", slug: "sage-outreach", purpose: "Customer outreach", status: "Draft" },
  { ...starterAgent, id: "ivy", business: "beacon", name: "Ivy Dispatch", slug: "ivy-dispatch", purpose: "Delivery confirmations", status: "Paused" },
];
export const plans: Plan[] = [
  { id: "starter", name: "Starter", price: 29, cadence: "Monthly", minutes: 100, description: "For teams getting started with voice automation.", featured: false },
  { id: "growth", name: "Growth", price: 79, cadence: "Monthly", minutes: 500, description: "For growing teams running regular call campaigns.", featured: true },
  { id: "scale", name: "Scale", price: 199, cadence: "Monthly", minutes: 2000, description: "For high-volume teams managing multiple agents.", featured: false },
];

const now = Date.now();
const phones = ["+1 (415) 555-0128", "+1 (212) 555-0193", "+1 (310) 555-0146", "+1 (512) 555-0168", "+1 (617) 555-0182", "+1 (206) 555-0135"];
export const calls: Call[] = Array.from({ length: 28 }, (_, i) => {
  const agent = agents[[0, 1, 2, 0, 2, 1, 0][i % 7]];
  return {
    id: `call-${1000 + i}`, agent: agent.id, business: agent.business, phone: phones[i % phones.length],
    time: now - (i < 10 ? 3 + i * 19 : 180 + i * 271) * 60_000,
    duration: i < 2 || i % 6 === 4 ? 0 : 94 + (i * 41) % 230,
    response: i < 2 || i % 6 === 4 ? 0 : 0.7 + (i % 9) * 0.1,
    latency: i < 2 || i % 6 === 4 ? 0 : 105 + (i * 13) % 78,
    direction: i % 3 === 2 ? "Inbound" : "Outbound",
    status: i === 0 ? "In progress" : i === 1 ? "Ringing" : i % 6 === 4 ? "No answer" : "Completed",
  };
});

export const transcript = [
  { who: "Agent", text: "Hi, this is Nova calling from Harbor Kitchen. Is now a good time to talk?", time: "00:02" },
  { who: "Customer", text: "Hi! Yes, I have a minute.", time: "00:08" },
  { who: "Agent", text: "Great! I’m calling to confirm the details of your recent order.", time: "00:12" },
];

export const number = (n: number) => new Intl.NumberFormat("en-US").format(n);
export const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(n).replace(/\.00$/, "");
export const duration = (n: number) => `${Math.floor(Math.round(n) / 60)}m ${String(Math.round(n) % 60).padStart(2, "0")}s`;
export const time = (n: number) => new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(n);
export const date = (n: number) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(n);
