//client/src/features/admin/AdminDashboardPage.jsx
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  ErrorState,
  LoadingState,
} from "../../components/feedback/StateViews.jsx";
import { customerApi } from "../../lib/api-client.js";
import { formatBdt } from "../../lib/currency.js";

export function AdminDashboardPage() {
  const overviewQuery = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: ({ signal }) => customerApi.getAdminOverview({ signal }),
    retry: false,
  });

  if (overviewQuery.isPending) {
    return (
      <main id="main-content" className="mx-auto max-w-6xl px-4 py-10">
        <LoadingState label="Loading platform overview…" />
      </main>
    );
  }

  if (overviewQuery.isError) {
    return (
      <main id="main-content" className="mx-auto max-w-6xl px-4 py-10">
        <ErrorState
          title="Admin dashboard unavailable"
          message={overviewQuery.error.message}
        />
      </main>
    );
  }

  const overview = overviewQuery.data?.data?.overview;

  return (
    <main
      id="main-content"
      className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6"
    >
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-slate-600">
          Platform-wide metrics and quick links to moderation queues.
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-emerald-100 bg-white p-4">
          <p className="text-xs font-medium uppercase text-slate-500">Users</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {overview.totalUsers}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-white p-4">
          <p className="text-xs font-medium uppercase text-slate-500">
            Active stores
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-800">
            {overview.activeStores}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-white p-4">
          <p className="text-xs font-medium uppercase text-slate-500">Orders</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {overview.totalOrders}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-xs font-medium uppercase text-amber-800">
            Pending sellers
          </p>
          <p className="mt-1 text-2xl font-bold text-amber-950">
            {overview.pendingSellerApps}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-white p-4">
          <p className="text-xs font-medium uppercase text-slate-500">GMV</p>
          <p className="mt-1 text-2xl font-bold text-emerald-900">
            {formatBdt(overview.grossMerchandiseValue)}
          </p>
        </div>
      </section>

      <section className="flex flex-wrap gap-3">
        <Link
          to="/admin/seller-applications"
          className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          Review Seller Applications
        </Link>
      </section>
    </main>
  );
}
