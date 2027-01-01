//client/src/features/manager/ShopSetupTab.jsx
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ErrorState } from "../../components/feedback/StateViews.jsx";
import { customerApi } from "../../lib/api-client.js";

function buildStoreForm(store) {
  return {
    name: store?.name ?? "",
    description: store?.description ?? "",
    logoUrl: store?.logoUrl ?? "",
    bannerUrl: store?.bannerUrl ?? "",
    phone: store?.phone ?? "",
    email: store?.email ?? "",
  };
}

export function ShopSetupTab({ store }) {
  const queryClient = useQueryClient();
  const storeKey = store?.id ?? "";
  const [draft, setDraft] = useState(() => ({
    storeKey,
    values: null,
  }));
  const [savedBanner, setSavedBanner] = useState(false);

  const form =
    draft.storeKey === storeKey && draft.values
      ? draft.values
      : buildStoreForm(store);

  const updateForm = (updater) => {
    setDraft((prev) => {
      const base =
        prev.storeKey === storeKey && prev.values
          ? prev.values
          : buildStoreForm(store);
      return {
        storeKey,
        values: typeof updater === "function" ? updater(base) : updater,
      };
    });
  };

  const updateMutation = useMutation({
    mutationFn: (payload) => customerApi.updateManagerStore(store.id, payload),
    onSuccess: async () => {
      setSavedBanner(true);
      await queryClient.invalidateQueries({ queryKey: ["manager", "stores"] });
      setDraft({ storeKey, values: null });
      setTimeout(() => setSavedBanner(false), 3000);
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    updateMutation.mutate({
      name: form.name.trim(),
      description: form.description.trim(),
      logoUrl: form.logoUrl.trim() || null,
      bannerUrl: form.bannerUrl.trim() || null,
      phone: form.phone.trim() || null,
      email: form.email.trim() || null,
    });
  };

  const formattedAddress = [
    store?.address?.street,
    store?.address?.area,
    store?.address?.city,
    store?.address?.country,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-emerald-100 bg-white p-6"
      >
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Shop Design & Details
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Customize how your store appears to customers across GreenBasket.
          </p>
        </div>

        {updateMutation.isError ? (
          <ErrorState
            title="Could not save shop settings"
            message={updateMutation.error.message}
          />
        ) : null}

        {savedBanner ? (
          <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
            Shop branding and details updated.
          </p>
        ) : null}

        <label className="block text-sm font-medium text-slate-800">
          Store name
          <input
            required
            value={form.name}
            onChange={(e) =>
              updateForm((p) => ({ ...p, name: e.target.value }))
            }
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </label>

        <label className="block text-sm font-medium text-slate-800">
          Store description / tagline
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) =>
              updateForm((p) => ({ ...p, description: e.target.value }))
            }
            placeholder="Fresh daily produce, pantry staples, and local specialties..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </label>

        <label className="block text-sm font-medium text-slate-800">
          Banner image URL
          <input
            type="url"
            value={form.bannerUrl}
            onChange={(e) =>
              updateForm((p) => ({ ...p, bannerUrl: e.target.value }))
            }
            placeholder="https://example.com/banner.jpg"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </label>

        <label className="block text-sm font-medium text-slate-800">
          Logo image URL
          <input
            type="url"
            value={form.logoUrl}
            onChange={(e) =>
              updateForm((p) => ({ ...p, logoUrl: e.target.value }))
            }
            placeholder="https://example.com/logo.png"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-800">
            Contact phone
            <input
              value={form.phone}
              onChange={(e) =>
                updateForm((p) => ({ ...p, phone: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block text-sm font-medium text-slate-800">
            Support email
            <input
              type="email"
              value={form.email}
              onChange={(e) =>
                updateForm((p) => ({ ...p, email: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={updateMutation.isPending}
          className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {updateMutation.isPending ? "Saving shop…" : "Save shop setup"}
        </button>
      </form>

      <aside className="space-y-3 rounded-2xl border border-emerald-100 bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            Live Storefront Preview
          </h2>
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold uppercase text-emerald-900">
            {store?.status ?? "active"}
          </span>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200">
          <div className="h-32 w-full bg-gradient-to-r from-emerald-800 to-emerald-600">
            {form.bannerUrl ? (
              <img
                src={form.bannerUrl}
                alt={`${form.name || "Store"} banner`}
                className="h-full w-full object-cover"
              />
            ) : null}
          </div>
          <div className="p-4">
            <div className="flex items-center gap-3">
              {form.logoUrl ? (
                <img
                  src={form.logoUrl}
                  alt={`${form.name || "Store"} logo`}
                  className="-mt-10 h-14 w-14 rounded-xl border-2 border-white bg-white object-cover shadow"
                />
              ) : (
                <div className="-mt-10 flex h-14 w-14 items-center justify-center rounded-xl border-2 border-white bg-emerald-700 text-lg font-bold text-white shadow">
                  {(form.name || "S").slice(0, 1).toUpperCase()}
                </div>
              )}
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {form.name || "Your Store Name"}
                </h3>
                <p className="text-xs text-slate-500">/{store?.slug}</p>
              </div>
            </div>

            <p className="mt-3 text-sm text-slate-700">
              {form.description ||
                "Add a description to tell shoppers what makes your store special."}
            </p>

            <div className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600">
              {formattedAddress ? <p>Location: {formattedAddress}</p> : null}
              {form.phone ? <p>Phone: {form.phone}</p> : null}
              {form.email ? <p>Email: {form.email}</p> : null}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}