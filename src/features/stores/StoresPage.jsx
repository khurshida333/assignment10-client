import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { StoreCard } from "../../components/common/StoreCard.jsx";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/feedback/StateViews.jsx";
import { marketplaceApi } from "../../lib/api-client.js";

const STORE_SORTS = [
  ["name_asc", "Name (A–Z)"],
  ["name_desc", "Name (Z–A)"],
  ["newest", "Newest"],
];

export function StoresPage() {
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("name_asc");

  const storesQuery = useQuery({
    queryKey: ["stores", "public", { page, sort }],
    queryFn: ({ signal }) =>
      marketplaceApi.listStores({ page, sort, limit: 12, signal }),
  });

  const items = storesQuery.data?.data?.items ?? [];
  const pagination = storesQuery.data?.meta?.pagination;

  return (
    <main
      id="main-content"
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Grocery stores
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Active stores on GreenBasket. Select a store to browse its products.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label
            htmlFor="store-sort"
            className="text-xs font-semibold text-slate-700"
          >
            Sort by
          </label>
          <select
            id="store-sort"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-sm"
          >
            {STORE_SORTS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {storesQuery.isPending ? (
        <LoadingState label="Loading stores…" />
      ) : storesQuery.isError ? (
        <ErrorState
          message={storesQuery.error.message}
          onRetry={() => storesQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="No active stores yet"
          message="Active grocery stores will appear here once they are approved."
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((store) => (
              <StoreCard key={store.id} store={store} />
            ))}
          </div>
          {pagination && pagination.totalPages > 1 ? (
            <nav
              aria-label="Store pagination"
              className="mt-8 flex items-center justify-between rounded-xl border border-emerald-100 bg-white px-4 py-3"
            >
              <button
                type="button"
                disabled={!pagination.hasPreviousPage}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-emerald-200 px-3 py-1.5 text-sm font-medium text-emerald-900 disabled:opacity-40"
              >
                ← Previous
              </button>
              <p className="text-sm text-slate-700">
                Page {pagination.page} of {pagination.totalPages}
              </p>
              <button
                type="button"
                disabled={!pagination.hasNextPage}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-emerald-200 px-3 py-1.5 text-sm font-medium text-emerald-900 disabled:opacity-40"
              >
                Next →
              </button>
            </nav>
          ) : null}
        </>
      )}
    </main>
  );
}
