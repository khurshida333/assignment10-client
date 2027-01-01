// client/src/features/admin/AdminDashboardPage.jsx
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/feedback/StateViews.jsx";
import { customerApi, marketplaceApi } from "../../lib/api-client.js";
import { formatBdt } from "../../lib/currency.js";

const INITIAL_CATEGORY_FORM = {
  name: "",
  slug: "",
  parentId: "",
  sortOrder: "0",
  description: "",
  image: "",
};

export function AdminDashboardPage() {
  const queryClient = useQueryClient();
  const [categoryForm, setCategoryForm] = useState(INITIAL_CATEGORY_FORM);
  const [categoryError, setCategoryError] = useState("");
  const [categorySuccess, setCategorySuccess] = useState("");

  const overviewQuery = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: ({ signal }) => customerApi.getAdminOverview({ signal }),
    retry: false,
  });

  const categoriesQuery = useQuery({
    queryKey: ["marketplace", "categories", "admin-dashboard"],
    queryFn: ({ signal }) =>
      marketplaceApi.listCategories({ limit: 100, signal }),
  });

  const createCategoryMutation = useMutation({
    mutationFn: (payload) => customerApi.createAdminCategory(payload),
    onSuccess: async (res) => {
      const createdName = res?.data?.category?.name || categoryForm.name.trim();
      setCategoryError("");
      setCategorySuccess(`Category "${createdName}" created.`);
      setCategoryForm(INITIAL_CATEGORY_FORM);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["marketplace", "categories"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin", "overview"],
        }),
      ]);
    },
    onError: (err) => {
      setCategorySuccess("");
      setCategoryError(err?.message || "Could not create category.");
    },
  });

  const handleCreateCategory = (e) => {
    e.preventDefault();
    setCategoryError("");
    setCategorySuccess("");

    const trimmedName = categoryForm.name.trim();
    if (trimmedName.length < 2) {
      setCategoryError("Category name must be at least 2 characters.");
      return;
    }

    const sortOrderNum = Number(categoryForm.sortOrder);
    if (!Number.isInteger(sortOrderNum) || sortOrderNum < 0) {
      setCategoryError("Sort order must be a non-negative whole number.");
      return;
    }

    const trimmedSlug = categoryForm.slug.trim().toLowerCase();
    const trimmedDesc = categoryForm.description.trim();
    const trimmedImage = categoryForm.image.trim();
    const trimmedParentId = categoryForm.parentId.trim();

    const payload = {
      name: trimmedName,
      sortOrder: sortOrderNum,
      ...(trimmedSlug ? { slug: trimmedSlug } : {}),
      ...(trimmedDesc ? { description: trimmedDesc } : {}),
      ...(trimmedImage ? { image: trimmedImage } : {}),
      ...(trimmedParentId ? { parentId: trimmedParentId } : {}),
    };

    createCategoryMutation.mutate(payload);
  };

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
  const categories = categoriesQuery.data?.data?.items ?? [];
  const categoryNameById = new Map(
    categories.map((c) => [String(c.id ?? c._id), c.name]),
  );

  return (
    <main
      id="main-content"
      className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6"
    >
      {/* Top Admin Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitor marketplace health, review seller applications, and maintain
            catalogue categories.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/admin/seller-applications"
            className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            Review seller applications
          </Link>
        </div>
      </header>

      {/* KPI Metrics */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Users
          </p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
            {overview.totalUsers}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Active stores
          </p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-emerald-800">
            {overview.activeStores}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Orders
          </p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
            {overview.totalOrders}
          </p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
            Pending sellers
          </p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-amber-950">
            {overview.pendingSellerApps}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            GMV
          </p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-emerald-900">
            {formatBdt(overview.grossMerchandiseValue)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Seller fees
          </p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-emerald-800">
            {formatBdt(overview.sellerOnboardingFees ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Activated sellers</p>
        </div>
      </section>

      {/* Category Creation & Directory */}
      <section className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleCreateCategory}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5"
        >
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Create Category
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Active categories appear in storefront filters and seller product
              forms.
            </p>
          </div>

          {categoryError ? (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
            >
              {categoryError}
            </div>
          ) : null}

          {categorySuccess ? (
            <div
              role="status"
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900"
            >
              {categorySuccess}
            </div>
          ) : null}

          <label className="block text-sm">
            <span className="font-medium text-slate-700">Category name *</span>
            <input
              type="text"
              required
              placeholder="e.g. Handmade Crafts"
              value={categoryForm.name}
              onChange={(e) =>
                setCategoryForm((prev) => ({ ...prev, name: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="font-medium text-slate-700">
                Slug (optional)
              </span>
              <input
                type="text"
                placeholder="handmade-crafts"
                value={categoryForm.slug}
                onChange={(e) =>
                  setCategoryForm((prev) => ({ ...prev, slug: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </label>

            <label className="block text-sm">
              <span className="font-medium text-slate-700">Sort order</span>
              <input
                type="number"
                min="0"
                step="1"
                value={categoryForm.sortOrder}
                onChange={(e) =>
                  setCategoryForm((prev) => ({
                    ...prev,
                    sortOrder: e.target.value,
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-emerald-600 focus:outline-none"
              />
            </label>
          </div>

          <label className="block text-sm">
            <span className="font-medium text-slate-700">
              Parent category (optional)
            </span>
            <select
              value={categoryForm.parentId}
              onChange={(e) =>
                setCategoryForm((prev) => ({
                  ...prev,
                  parentId: e.target.value,
                }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            >
              <option value="">Top-level category</option>
              {categories.map((cat) => {
                const id = String(cat.id ?? cat._id);
                return (
                  <option key={id} value={id}>
                    {cat.name}
                  </option>
                );
              })}
            </select>
          </label>

          <label className="block text-sm">
            <span className="font-medium text-slate-700">
              Image URL (optional)
            </span>
            <input
              type="url"
              placeholder="https://..."
              value={categoryForm.image}
              onChange={(e) =>
                setCategoryForm((prev) => ({ ...prev, image: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </label>

          <label className="block text-sm">
            <span className="font-medium text-slate-700">
              Description (optional)
            </span>
            <textarea
              rows={2}
              placeholder="Short description for shoppers and sellers..."
              value={categoryForm.description}
              onChange={(e) =>
                setCategoryForm((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={createCategoryMutation.isPending}
            className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            {createCategoryMutation.isPending
              ? "Creating category…"
              : "Create category"}
          </button>
        </form>

        <div className="space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Catalogue Categories ({categories.length})
            </h2>
          </div>

          {categoriesQuery.isPending ? (
            <LoadingState label="Loading categories…" />
          ) : categories.length === 0 ? (
            <EmptyState
              title="No categories yet"
              message="Create your first category on the left so sellers can list products."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Parent</th>
                    <th className="px-4 py-3">Order</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categories.map((cat) => {
                    const id = String(cat.id ?? cat._id);
                    const parentName = cat.parentId
                      ? categoryNameById.get(String(cat.parentId)) || "Parent"
                      : "Top-level";
                    return (
                      <tr key={id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">
                            {cat.name}
                          </p>
                          {cat.slug ? (
                            <p className="text-xs text-slate-500">/{cat.slug}</p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {parentName}
                        </td>
                        <td className="px-4 py-3 tabular-nums text-xs text-slate-600">
                          {cat.sortOrder ?? 0}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}