// client/src/features/checkout/CheckoutHistoryPage.jsx
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  ErrorState,
  LoadingState,
} from "../../components/feedback/StateViews.jsx";
import { customerApi } from "../../lib/api-client.js";
import { formatBdt } from "../../lib/currency.js";

export function CheckoutHistoryPage() {
  const query = useQuery({
    queryKey: ["checkouts", 1],
    queryFn: ({ signal }) =>
      customerApi.listCheckouts({ page: 1, limit: 50, signal }),
    retry: false,
  });

  if (query.isPending)
    return (
      <main id="main-content" className="mx-auto max-w-5xl px-4 py-10">
        <LoadingState label="Loading checkout history…" />
      </main>
    );
  if (query.isError)
    return (
      <main id="main-content" className="mx-auto max-w-5xl px-4 py-10">
        <ErrorState
          title="Could not load checkout history"
          message={query.error.message}
        />
      </main>
    );

  const items = query.data.data.items;
  return (
    <main
      id="main-content"
      className="mx-auto max-w-5xl space-y-5 px-4 py-10 sm:px-6"
    >
      <h1 className="text-3xl font-bold text-slate-900">Your checkouts</h1>
      {items.length ? (
        <ul className="space-y-3">
          {items.map((checkout) => (
            <li
              key={checkout.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-white p-5"
            >
              <div>
                <p className="font-semibold text-slate-900">
                  {checkout.checkoutNumber}
                </p>
                <p className="mt-1 text-sm capitalize text-slate-600">
                  {checkout.checkoutStatus.replaceAll("_", " ")} ·{" "}
                  {checkout.paymentStatus}
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold text-emerald-900">
                  {formatBdt(checkout.totalAmount)}
                </p>
                <Link
                  to={`/checkouts/${checkout.id}`}
                  className="text-sm font-semibold text-emerald-800 hover:underline"
                >
                  Open checkout →
                </Link>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl bg-white p-5 text-slate-600">
          No checkouts yet.{" "}
          <Link
            to="/shop"
            className="font-semibold text-emerald-800 hover:underline"
          >
            Browse products
          </Link>
          .
        </p>
      )}
    </main>
  );
}
