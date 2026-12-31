//client/src/features/planner/GroceryPlannerPage.jsx
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  EmptyState,
  ErrorState,
} from "../../components/feedback/StateViews.jsx";
import { customerApi } from "../../lib/api-client.js";
import { formatBdt } from "../../lib/currency.js";

export function GroceryPlannerPage() {
  const [budget, setBudget] = useState(1500);
  const [keywordsText, setKeywordsText] = useState("rice, lentils, oil");

  const suggestMutation = useMutation({
    mutationFn: () => {
      const keywords = keywordsText
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean);
      return customerApi.suggestGroceryPlan({
        budget: Number(budget),
        keywords,
      });
    },
  });

  const plan = suggestMutation.data?.data;

  return (
    <main
      id="main-content"
      className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6"
    >
      <div>
        <h1 className="text-3xl font-bold text-slate-900">
          Smart Grocery Planner
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter your budget and needed items to build a basket using the lowest
          in-stock store offers.
        </p>
      </div>

      <form
        className="grid gap-4 rounded-2xl border border-emerald-100 bg-white p-6 sm:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          suggestMutation.mutate();
        }}
      >
        <label className="text-sm font-medium text-slate-800">
          Budget (BDT)
          <input
            type="number"
            min="100"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>
        <label className="text-sm font-medium text-slate-800 sm:col-span-2">
          Items (comma-separated)
          <input
            type="text"
            value={keywordsText}
            onChange={(e) => setKeywordsText(e.target.value)}
            placeholder="rice, lentils, milk"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>
        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={suggestMutation.isPending}
            className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {suggestMutation.isPending ? "Planning…" : "Generate grocery plan"}
          </button>
        </div>
      </form>

      {suggestMutation.isError ? (
        <ErrorState
          title="Could not generate plan"
          message={suggestMutation.error.message}
        />
      ) : null}

      {plan ? (
        <section className="space-y-4">
          <div className="flex flex-wrap justify-between gap-2 rounded-2xl bg-emerald-950 p-5 text-white">
            <span>Estimated total: {formatBdt(plan.estimatedTotal)}</span>
            <span>Remaining budget: {formatBdt(plan.remainingBudget)}</span>
          </div>
          {plan.items.length === 0 ? (
            <EmptyState
              title="No matching in-stock items"
              message="Try increasing your budget or using broader keywords."
            />
          ) : (
            <ul className="divide-y divide-slate-100 rounded-2xl border border-emerald-100 bg-white">
              {plan.items.map((item) => (
                <li
                  key={item.storeProductId}
                  className="flex items-center justify-between px-5 py-3 text-sm"
                >
                  <span className="font-medium text-slate-900">
                    {item.productName}{" "}
                    <span className="text-xs text-slate-500">({item.sku})</span>
                  </span>
                  <span className="font-semibold text-emerald-800">
                    {formatBdt(item.unitPrice)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </main>
  );
}
