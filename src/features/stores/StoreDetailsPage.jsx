import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { ProductCard } from "../../components/common/ProductCard.jsx";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/feedback/StateViews.jsx";
import { marketplaceApi } from "../../lib/api-client.js";

const PRODUCT_SORTS = [
  ["newest", "Newest"],
  ["name_asc", "Name (A–Z)"],
  ["name_desc", "Name (Z–A)"],
  ["price_asc", "Price (low to high)"],
  ["price_desc", "Price (high to low)"],
];

export function StoreDetailsPage() {
  const { storeId } = useParams();
  return <StoreDetailsContent key={storeId} storeId={storeId} />;
}

function StoreDetailsContent({ storeId }) {
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("newest");

  const storeQuery = useQuery({
    queryKey: ["store", storeId],
    queryFn: ({ signal }) => marketplaceApi.getStore(storeId, { signal }),
  });
  const productsQuery = useQuery({
    queryKey: ["products", "by-store", storeId, { page, sort }],
    queryFn: ({ signal }) =>
      marketplaceApi.listProducts(
        { storeId, page, sort, limit: 12 },
        { signal },
      ),
    enabled: !storeQuery.isError,
  });
  const categoriesQuery = useQuery({
    queryKey: ["categories", "public"],
    queryFn: ({ signal }) =>
      marketplaceApi.listCategories({ limit: 100, signal }),
  });

  if (storeQuery.isPending) {
    return (
      <main
        id="main-content"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <LoadingState label="Loading store…" />
      </main>
    );
  }

  if (storeQuery.isError) {
    return (
      <main
        id="main-content"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <ErrorState
          title={
            storeQuery.error.code === "RESOURCE_NOT_FOUND"
              ? "Store not found"
              : "Could not load store"
          }
          message={storeQuery.error.message}
          onRetry={
            storeQuery.error.code === "RESOURCE_NOT_FOUND"
              ? undefined
              : () => storeQuery.refetch()
          }
        />
        <div className="mt-6">
          <Link
            to="/stores"
            className="text-sm font-semibold text-emerald-700 hover:underline"
          >
            ← Back to stores
          </Link>
        </div>
      </main>
    );
  }

  const store = storeQuery.data.data.store;
  const categories = categoriesQuery.data?.data?.items ?? [];
  const categoryNames = new Map(categories.map((item) => [item.id, item.name]));
  const products = productsQuery.data?.data?.items ?? [];
  const pagination = productsQuery.data?.meta?.pagination;

  return (
    <main
      id="main-content"
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
    >
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-slate-600">
        <ol className="flex items-center gap-2">
          <li>
            <Link to="/" className="hover:text-emerald-700">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link to="/stores" className="hover:text-emerald-700">
              Stores
            </Link>
          </li>
        </ol>
      </nav>

      <section
        aria-label="Store profile"
        className="overflow-hidden rounded-3xl border border-emerald-100 bg-white shadow-sm"
      >
        {store.bannerUrl ? (
          <img
            src={store.bannerUrl}
            alt={`${store.name} banner`}
            className="h-44 w-full object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="h-28 bg-gradient-to-r from-emerald-700 to-lime-500"
          />
        )}
        <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
          {store.logoUrl ? (
            <img
              src={store.logoUrl}
              alt={`${store.name} logo`}
              className="h-16 w-16 rounded-2xl object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-3xl"
            >
              🏪
            </span>
          )}
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-slate-900">{store.name}</h1>
            <p className="text-xs text-slate-500">{store.slug}</p>
            <p className="mt-2 max-w-2xl text-sm text-slate-700">
              {store.description || "Active grocery store on GreenBasket."}
            </p>
          </div>
          <Link
            to={`/shop?storeId=${store.id}`}
            className="inline-flex self-start rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            Filter shop by this store
          </Link>
        </div>
      </section>

      <section aria-labelledby="store-products-heading" className="mt-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="store-products-heading"
              className="text-2xl font-bold text-slate-900"
            >
              Products from {store.name}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Active offers from this store, with backend-calculated effective
              prices.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label
              htmlFor="store-product-sort"
              className="text-xs font-semibold text-slate-700"
            >
              Sort by
            </label>
            <select
              id="store-product-sort"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-sm"
            >
              {PRODUCT_SORTS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {productsQuery.isPending ? (
          <LoadingState label="Loading store products…" />
        ) : productsQuery.isError ? (
          <ErrorState
            message={productsQuery.error.message}
            onRetry={() => productsQuery.refetch()}
          />
        ) : products.length === 0 ? (
          <EmptyState
            title="No active offers yet"
            message="This store does not have any eligible product offers at the moment."
          />
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  categoryName={categoryNames.get(product.categoryId)}
                />
              ))}
            </div>
            {pagination && pagination.totalPages > 1 ? (
              <nav
                aria-label="Store product pagination"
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
      </section>
    </main>
  );
}
