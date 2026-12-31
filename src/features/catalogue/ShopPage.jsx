import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSearchParams } from "react-router-dom";
import { ProductCard } from "../../components/common/ProductCard.jsx";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  NoticeBanner,
} from "../../components/feedback/StateViews.jsx";
import { marketplaceApi } from "../../lib/api-client.js";
import {
  DEFAULT_SORT,
  parseCatalogueParams,
  withFilterPatch,
  withPageChange,
  withSortChange,
} from "../../lib/query-params.js";
import { shopFilterFormSchema } from "../../lib/validation.js";

const SORT_OPTIONS = [
  ["newest", "Newest"],
  ["name_asc", "Name (A–Z)"],
  ["name_desc", "Name (Z–A)"],
  ["price_asc", "Price (low to high)"],
  ["price_desc", "Price (high to low)"],
];

const inputClass =
  "w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600";
const labelClass = "block text-xs font-semibold text-slate-700";

function SelectControl({ id, label, value, options, onChange }) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <select
        id={id}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        className={`${inputClass} mt-1`}
      >
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue || "any"} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </div>
  );
}

export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { filters, apiParams, invalid } = parseCatalogueParams(searchParams);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(shopFilterFormSchema),
    defaultValues: {
      q: filters.q ?? "",
      brand: filters.brand ?? "",
      minPrice: filters.minPrice ?? "",
      maxPrice: filters.maxPrice ?? "",
    },
  });

  useEffect(() => {
    reset({
      q: filters.q ?? "",
      brand: filters.brand ?? "",
      minPrice: filters.minPrice ?? "",
      maxPrice: filters.maxPrice ?? "",
    });
  }, [filters.q, filters.brand, filters.minPrice, filters.maxPrice, reset]);

  const applyPatch = (patch) => {
    setSearchParams(withFilterPatch(searchParams, patch));
  };

  const onFilterSubmit = (values) => {
    applyPatch({
      q: values.q || undefined,
      brand: values.brand || undefined,
      minPrice: values.minPrice || undefined,
      maxPrice: values.maxPrice || undefined,
    });
  };

  const categoriesQuery = useQuery({
    queryKey: ["categories", "public"],
    queryFn: ({ signal }) =>
      marketplaceApi.listCategories({ limit: 100, signal }),
  });
  const storesQuery = useQuery({
    queryKey: ["stores", "public", { limit: 100 }],
    queryFn: ({ signal }) => marketplaceApi.listStores({ limit: 100, signal }),
  });
  const productsQuery = useQuery({
    queryKey: ["products", "public", apiParams],
    queryFn: ({ signal }) =>
      marketplaceApi.listProducts({ ...apiParams, signal }),
  });

  const categories = categoriesQuery.data?.data?.items ?? [];
  const stores = storesQuery.data?.data?.items ?? [];
  const categoryNames = new Map(categories.map((item) => [item.id, item.name]));
  const items = productsQuery.data?.data?.items ?? [];
  const pagination = productsQuery.data?.meta?.pagination;
  const activeFilterCount = Object.values(filters).filter(
    (value) => value !== undefined && value !== "",
  ).length;

  return (
    <main
      id="main-content"
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Shop groceries
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Search and filter the live catalogue. Every price and availability
          value comes from the backend.
        </p>
      </div>

      {invalid ? (
        <NoticeBanner className="mb-4">
          Some URL filter values were invalid and have been ignored. Apply the
          filters below to update the address bar.
        </NoticeBanner>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
        <aside
          aria-label="Catalogue filters"
          className="h-fit rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Filters</h2>
            {activeFilterCount > 0 ? (
              <button
                type="button"
                onClick={() => setSearchParams(new URLSearchParams())}
                className="text-xs font-semibold text-emerald-700 hover:underline"
              >
                Clear all
              </button>
            ) : null}
          </div>

          <form onSubmit={handleSubmit(onFilterSubmit)} className="space-y-4">
            <div>
              <label htmlFor="filter-q" className={labelClass}>
                Search
              </label>
              <input
                id="filter-q"
                type="search"
                placeholder="Product, brand, attribute…"
                className={`${inputClass} mt-1`}
                {...register("q")}
              />
              {errors.q ? (
                <p role="alert" className="mt-1 text-xs text-rose-700">
                  {errors.q.message}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="filter-brand" className={labelClass}>
                Brand
              </label>
              <input
                id="filter-brand"
                type="text"
                placeholder="e.g. FreshDrop"
                className={`${inputClass} mt-1`}
                {...register("brand")}
              />
              {errors.brand ? (
                <p role="alert" className="mt-1 text-xs text-rose-700">
                  {errors.brand.message}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="filter-min-price" className={labelClass}>
                  Min (poisha)
                </label>
                <input
                  id="filter-min-price"
                  inputMode="numeric"
                  placeholder="10000"
                  className={`${inputClass} mt-1`}
                  {...register("minPrice")}
                />
                {errors.minPrice ? (
                  <p role="alert" className="mt-1 text-xs text-rose-700">
                    {errors.minPrice.message}
                  </p>
                ) : null}
              </div>
              <div>
                <label htmlFor="filter-max-price" className={labelClass}>
                  Max (poisha)
                </label>
                <input
                  id="filter-max-price"
                  inputMode="numeric"
                  placeholder="50000"
                  className={`${inputClass} mt-1`}
                  {...register("maxPrice")}
                />
                {errors.maxPrice ? (
                  <p role="alert" className="mt-1 text-xs text-rose-700">
                    {errors.maxPrice.message}
                  </p>
                ) : null}
              </div>
            </div>
            <p className="text-xs text-slate-500">100 poisha = ৳1.00</p>

            <button
              type="submit"
              className="w-full rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Apply search &amp; price
            </button>
          </form>

          <div className="mt-5 space-y-4 border-t border-emerald-100 pt-5">
            <SelectControl
              id="filter-category"
              label="Category"
              value={filters.categoryId}
              onChange={(value) =>
                applyPatch({ categoryId: value || undefined })
              }
              options={[
                ["", "All categories"],
                ...categories.map((category) => [category.id, category.name]),
              ]}
            />
            <SelectControl
              id="filter-store"
              label="Store"
              value={filters.storeId}
              onChange={(value) => applyPatch({ storeId: value || undefined })}
              options={[
                ["", "All stores"],
                ...stores.map((store) => [store.id, store.name]),
              ]}
            />
            <SelectControl
              id="filter-stock"
              label="Availability"
              value={filters.inStock}
              onChange={(value) =>
                applyPatch({ inStock: value ? value : undefined })
              }
              options={[
                ["", "Any availability"],
                ["true", "In stock"],
                ["false", "Out of stock"],
              ]}
            />
            <SelectControl
              id="filter-discounted"
              label="Discount"
              value={filters.discounted}
              onChange={(value) =>
                applyPatch({ discounted: value ? value : undefined })
              }
              options={[
                ["", "Any price"],
                ["true", "Discounted offers"],
                ["false", "No discount"],
              ]}
            />
            <SelectControl
              id="filter-featured"
              label="Featured offers"
              value={filters.featured}
              onChange={(value) =>
                applyPatch({ featured: value ? value : undefined })
              }
              options={[
                ["", "Any offer"],
                ["true", "Featured"],
                ["false", "Not featured"],
              ]}
            />
          </div>
        </aside>

        <section aria-label="Product results">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-white px-4 py-3">
            <p className="text-sm text-slate-700" role="status">
              {productsQuery.isPending
                ? "Loading products…"
                : productsQuery.isError
                  ? "Could not load products"
                  : `${pagination?.totalItems ?? 0} product${pagination?.totalItems === 1 ? "" : "s"} found`}
            </p>
            <div className="flex items-center gap-2">
              <label
                htmlFor="sort-products"
                className="text-xs font-semibold text-slate-700"
              >
                Sort by
              </label>
              <select
                id="sort-products"
                value={apiParams.sort ?? DEFAULT_SORT}
                onChange={(event) =>
                  setSearchParams(
                    withSortChange(searchParams, event.target.value),
                  )
                }
                className="rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-sm"
              >
                {SORT_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {productsQuery.isPending ? (
            <LoadingState label="Loading products…" />
          ) : productsQuery.isError ? (
            <ErrorState
              message={productsQuery.error.message}
              onRetry={() => productsQuery.refetch()}
            />
          ) : items.length === 0 ? (
            <EmptyState
              title="No matching products"
              message="Try removing a filter or searching for another product."
              action={
                activeFilterCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => setSearchParams(new URLSearchParams())}
                    className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
                  >
                    Clear filters
                  </button>
                ) : null
              }
            />
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    categoryName={categoryNames.get(product.categoryId)}
                  />
                ))}
              </div>

              {pagination && pagination.totalPages > 1 ? (
                <nav
                  aria-label="Pagination"
                  className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-white px-4 py-3"
                >
                  <button
                    type="button"
                    disabled={!pagination.hasPreviousPage}
                    onClick={() =>
                      setSearchParams(
                        withPageChange(searchParams, pagination.page - 1),
                      )
                    }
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
                    onClick={() =>
                      setSearchParams(
                        withPageChange(searchParams, pagination.page + 1),
                      )
                    }
                    className="rounded-lg border border-emerald-200 px-3 py-1.5 text-sm font-medium text-emerald-900 disabled:opacity-40"
                  >
                    Next →
                  </button>
                </nav>
              ) : null}
            </>
          )}

          <p className="mt-6 text-xs text-slate-500">
            Cart, ratings, and reviews are not available yet.
          </p>
        </section>
      </div>
    </main>
  );
}
