export type CallingPlan = {
  id: string;
  name: string;
  price: string;
  cadence: string;
  minutes: string;
  note: string;
  featured?: boolean;
};

export type CreatePlanInput = {
  name: string;
  price: string;
  cadence: string;
  minutes: string;
  note: string;
  featured?: boolean;
};

const PLANS_KEY = "calling-platform-plans";

const SEED_PLANS: CallingPlan[] = [
  {
    id: "plan-starter",
    name: "Starter",
    price: "₹2,999",
    cadence: "per month",
    minutes: "500 included minutes",
    note: "For shops confirming orders and simple reminders.",
  },
  {
    id: "plan-growth",
    name: "Growth",
    price: "₹7,999",
    cadence: "per month",
    minutes: "2,000 included minutes",
    note: "For teams running daily outbound follow-ups.",
    featured: true,
  },
  {
    id: "plan-scale",
    name: "Scale",
    price: "Custom",
    cadence: "talk to us",
    minutes: "Volume pricing",
    note: "For high-volume calling with dedicated support.",
  },
];

function readPlans(): CallingPlan[] {
  try {
    const raw = localStorage.getItem(PLANS_KEY);
    if (!raw) {
      localStorage.setItem(PLANS_KEY, JSON.stringify(SEED_PLANS));
      return [...SEED_PLANS];
    }
    const parsed = JSON.parse(raw) as CallingPlan[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(PLANS_KEY, JSON.stringify(SEED_PLANS));
      return [...SEED_PLANS];
    }
    return parsed;
  } catch {
    localStorage.setItem(PLANS_KEY, JSON.stringify(SEED_PLANS));
    return [...SEED_PLANS];
  }
}

function writePlans(plans: CallingPlan[]) {
  localStorage.setItem(PLANS_KEY, JSON.stringify(plans));
}

export function listCallingPlans(): CallingPlan[] {
  return readPlans();
}

export function createCallingPlan(input: CreatePlanInput): CallingPlan {
  const name = input.name.trim();
  if (name.length < 2) throw new Error("Plan name is required.");
  if (input.price.trim().length < 1) throw new Error("Price is required.");
  if (input.minutes.trim().length < 3) throw new Error("Included minutes description is required.");
  if (input.note.trim().length < 8) throw new Error("Add a short description for businesses.");

  const plans = readPlans();
  let next = plans;

  if (input.featured) {
    next = plans.map((p) => ({ ...p, featured: false }));
  }

  const plan: CallingPlan = {
    id: `plan-${crypto.randomUUID()}`,
    name,
    price: input.price.trim(),
    cadence: input.cadence.trim() || "per month",
    minutes: input.minutes.trim(),
    note: input.note.trim(),
    featured: Boolean(input.featured),
  };

  writePlans([...next, plan]);
  return plan;
}

export function deleteCallingPlan(planId: string) {
  const plans = readPlans();
  const next = plans.filter((p) => p.id !== planId);
  if (next.length === plans.length) throw new Error("Plan not found.");
  writePlans(next);
}