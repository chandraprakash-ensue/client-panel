import { FormEvent, useState } from "react";
import {
  createCallingPlan,
  deleteCallingPlan,
  listCallingPlans,
  type CallingPlan,
} from "../lib/mockPlans";

const EMPTY = {
  name: "",
  price: "",
  cadence: "per month",
  minutes: "",
  note: "",
  featured: false,
};

export function PlansPage() {
  const [plans, setPlans] = useState<CallingPlan[]>(() => listCallingPlans());
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function reload() {
    setPlans(listCallingPlans());
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      createCallingPlan(form);
      setForm(EMPTY);
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create plan.");
    } finally {
      setSubmitting(false);
    }
  }

  function onDelete(planId: string) {
    setError(null);
    try {
      deleteCallingPlan(planId);
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to remove plan.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="app-glass rounded-[20px] p-5">
        <h2 className="text-lg font-semibold text-[#1f2933]">Calling plans</h2>
        <p className="mt-1 text-sm text-[#4b5563]">
          Prepaid bundles businesses buy before placing calls. Mock catalog stored in the browser.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,22rem)_1fr]">
        <form className="app-glass h-fit rounded-[20px] p-5" onSubmit={onSubmit}>
          <h3 className="text-base font-semibold text-[#1f2933]">Create plan</h3>
          <p className="mt-1 text-sm text-[#6b7280]">Add a new prepaid calling bundle.</p>

          <div className="mt-4 space-y-3.5">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-[#1f2933]">Plan name</span>
              <input
                required
                className="app-input"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Pro"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-[#1f2933]">Price</span>
                <input
                  required
                  className="app-input"
                  value={form.price}
                  onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                  placeholder="₹4,999"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-[#1f2933]">Cadence</span>
                <input
                  className="app-input"
                  value={form.cadence}
                  onChange={(e) => setForm((f) => ({ ...f, cadence: e.target.value }))}
                  placeholder="per month"
                />
              </label>
            </div>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-[#1f2933]">Included minutes</span>
              <input
                required
                className="app-input"
                value={form.minutes}
                onChange={(e) => setForm((f) => ({ ...f, minutes: e.target.value }))}
                placeholder="1,000 included minutes"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-[#1f2933]">Description</span>
              <textarea
                required
                rows={3}
                className="app-input resize-none"
                value={form.note}
                onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                placeholder="Who this plan is for and what it covers."
              />
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-[#374151]">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-[#cbd5e1]"
                checked={form.featured}
                onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
              />
              Mark as most popular
            </label>
          </div>

          {error ? (
            <p className="auth-alert mt-4" role="alert">
              {error}
            </p>
          ) : null}

          <button type="submit" className="app-button mt-4 w-full" disabled={submitting}>
            {submitting ? "Creating…" : "Create plan"}
          </button>
        </form>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-2">
          {plans.map((plan) => (
            <article
              key={plan.id}
              className={`app-glass rounded-[20px] p-5 ${
                plan.featured ? "ring-1 ring-[#1f2933]/15" : ""
              }`}
            >
              {plan.featured ? (
                <p className="text-xs font-semibold uppercase tracking-wide text-[#6b7280]">
                  Most popular
                </p>
              ) : null}
              <h3 className="mt-1 text-xl font-semibold text-[#1f2933]">{plan.name}</h3>
              <p className="mt-2 text-2xl font-semibold text-[#111827]">{plan.price}</p>
              <p className="text-sm text-[#6b7280]">{plan.cadence}</p>
              <p className="mt-4 text-sm font-medium text-[#374151]">{plan.minutes}</p>
              <p className="mt-2 text-sm leading-6 text-[#4b5563]">{plan.note}</p>
              <button
                type="button"
                className="app-button--ghost mt-5 w-full py-2 text-sm"
                onClick={() => onDelete(plan.id)}
              >
                Remove plan
              </button>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}