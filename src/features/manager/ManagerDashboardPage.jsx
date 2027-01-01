//client/src/features/manager/ManagerDashboardPage.jsx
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
import { ShopSetupTab } from "./ShopSetupTab.jsx";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "setup", label: "Shop Setup & Design" },
  { id: "offers", label: "Products & Offers" },
  { id: "orders", label: "Orders" },
];

export function ManagerDashboardPage() {
  const queryClient = useQueryClient();
  const [selectedStoreId, setSelectedStoreId] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [restockDeltas, setRestockDeltas] = useState({});
  const [offerForm, setOfferForm] = useState({
    productId: "",
    sku: "",
    regularPrice: "",
    discountedPrice: "",
    stockOnHand: "10",
    status: "active",
  });
  const [offerFormError, setOfferFormError] = useState("");

  const storesQuery = useQuery({
    queryKey: ["manager", "stores"],
    queryFn: ({ signal }) => customerApi.listManagerStores({ signal }),
    retry: false,
  });

  const stores = storesQuery.data?.data?.items ?? [];
  const activeStore =
    stores.find((s) => s.id === selectedStoreId) ?? stores[0] ?? null;
  const activeStoreId = activeStore?.id ?? "";

  const offersQuery = useQuery({
    queryKey: ["manager", "offers", activeStoreId],
    queryFn: ({ signal }) =>
      customerApi.listManagerOffers(activeStoreId, { signal }),
    enabled: Boolean(activeStoreId),
  });

  const analyticsQuery = useQuery({
    queryKey: ["manager", "analytics", activeStoreId],
    queryFn: ({ signal }) =>
      customerApi.getManagerAnalytics(activeStoreId, { signal }),
    enabled: Boolean(activeStoreId),
  });

  const ordersQuery = useQuery({
    queryKey: ["manager", "orders"],
    queryFn: ({ signal }) => customerApi.listManagerOrders({ signal }),
    enabled: Boolean(activeStoreId),
  });

  const productsQuery = useQuery({
    queryKey: ["marketplace", "products", "manager-picker"],
    queryFn: ({ signal }) => marketplaceApi.listProducts({ limit: 100, signal }),
    enabled: activeTab === "offers",
  });

  const restockMutation = useMutation({
    mutationFn: ({ storeId, storeProductId, quantityDelta }) =>
      customerApi.adjustManagerInventory(storeId, storeProductId, {
        type: "restock",
        quantityDelta,
        note: "Quick restock from manager dashboard",
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["manager", "offers", activeStoreId],
      });
    },
  });

  const createOfferMutation = useMutation({
    mutationFn: (payload) =>
      customerApi.createManagerOffer(activeStoreId, payload),
    onSuccess: async () => {
      setOfferFormError("");
      setOfferForm((prev) => ({
        ...prev,
        sku: "",
        regularPrice: "",
        discountedPrice: "",
        stockOnHand: "10",
      }));
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["manager", "offers", activeStoreId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["manager", "analytics", activeStoreId],
        }),
      ]);
    },
    onError: (err) => {
      setOfferFormError(err?.message || "Could not create store offer.");
    },
  });

  const orderStatusMutation = useMutation({
    mutationFn: ({ orderId, orderStatus }) =>
      customerApi.updateManagerOrderStatus(orderId, { orderStatus }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["manager", "orders"] }),
        queryClient.invalidateQueries({
          queryKey: ["manager", "analytics", activeStoreId],
        }),
      ]);
    },
  });

  const handleCreateOffer = (e) => {
    e.preventDefault();
    setOfferFormError("");

    const regularPriceNum = Number(offerForm.regularPrice);
    const discountedPriceNum =
      offerForm.discountedPrice === "" ? null : Number(offerForm.discountedPrice);
    const stockOnHandNum = Number(offerForm.stockOnHand);

    if (!/^[a-f\d]{24}$/i.test(offerForm.productId.trim())) {
      setOfferFormError(
        "Select a valid product or enter a 24-character product ID.",
      );
      return;
    }
    if (!offerForm.sku.trim()) {
      setOfferFormError("SKU is required.");
      return;
    }
    if (!Number.isInteger(regularPriceNum) || regularPriceNum < 1) {
      setOfferFormError("Regular price must be a whole number of at least 1.");
      return;
    }
    if (
      discountedPriceNum !== null &&
      (!Number.isInteger(discountedPriceNum) || discountedPriceNum < 1)
    ) {
      setOfferFormError(
        "Discounted price must be a whole number of at least 1.",
      );
      return;
    }
    if (discountedPriceNum !== null && discountedPriceNum >= regularPriceNum) {
      setOfferFormError("Discounted price must be less than regular price.");
      return;
    }
    if (!Number.isInteger(stockOnHandNum) || stockOnHandNum < 0) {
      setOfferFormError("Initial stock must be 0 or a positive whole number.");
      return;
    }

    createOfferMutation.mutate({
      productId: offerForm.productId.trim(),
      sku: offerForm.sku.trim(),
      regularPrice: regularPriceNum,
      discountedPrice: discountedPriceNum,
      stockOnHand: stockOnHandNum,
      status: offerForm.status,
    });
  };

  if (storesQuery.isPending) {
    return (
      <main id="main-content" className="mx-auto max-w-6xl px-4 py-10">
        <LoadingState label="Loading manager dashboard…" />
      </main>
    );
  }

  if (storesQuery.isError) {
    return (
      <main id="main-content" className="mx-auto max-w-6xl px-4 py-10">
        <ErrorState
          title="Manager dashboard unavailable"
          message={storesQuery.error.message}
        />
      </main>
    );
  }

  if (!activeStore) {
    return (
      <main id="main-content" className="mx-auto max-w-6xl px-4 py-10">
        <EmptyState
          title="No managed stores found"
          message="Complete seller onboarding payment on the Become Seller page to activate your store."
        />
      </main>
    );
  }

  const analytics = analyticsQuery.data?.data?.analytics;
  const offers = offersQuery.data?.data?.items ?? [];
  const orders = ordersQuery.data?.data?.items ?? [];

  return (
    <main
      id="main-content"
      className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            {activeStore.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Seller workspace · Manage branding, inventory, and customer orders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={`/stores/${activeStore.id}`}
            className="rounded-lg border border-emerald-200 px-3.5 py-2 text-sm font-medium text-emerald-900 hover:bg-emerald-50"
          >
            View live storefront
          </Link>
          {stores.length > 1 ? (
            <select
              value={activeStoreId}
              onChange={(e) => setSelectedStoreId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          ) : null}
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Seller dashboard sections"
        className="flex flex-wrap gap-2 border-b border-emerald-100 pb-3"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === tab.id
                ? "bg-emerald-700 text-white"
                : "bg-emerald-50/70 text-emerald-950 hover:bg-emerald-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "overview" ? (
        <div className="space-y-6">
          {analytics ? (
            <section className="grid gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-emerald-100 bg-white p-4">
                <p className="text-xs font-medium uppercase text-slate-500">
                  Total orders
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {analytics.totalOrders}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-100 bg-white p-4">
                <p className="text-xs font-medium uppercase text-slate-500">
                  Delivered
                </p>
                <p className="mt-1 text-2xl font-bold text-emerald-800">
                  {analytics.deliveredOrders}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-100 bg-white p-4">
                <p className="text-xs font-medium uppercase text-slate-500">
                  Cancelled
                </p>
                <p className="mt-1 text-2xl font-bold text-rose-700">
                  {analytics.cancelledOrders}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-100 bg-white p-4">
                <p className="text-xs font-medium uppercase text-slate-500">
                  Gross revenue
                </p>
                <p className="mt-1 text-2xl font-bold text-emerald-900">
                  {formatBdt(analytics.grossRevenue)}
                </p>
              </div>
            </section>
          ) : null}

          <section className="rounded-2xl border border-emerald-100 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">Quick actions</h2>
            <p className="mt-1 text-xs text-slate-600">
              Active listings: {offers.length} · Pending/open orders:{" "}
              {orders.length}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setActiveTab("setup")}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Customize shop design
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("offers")}
                className="rounded-lg border border-emerald-200 px-4 py-2 text-sm font-semibold text-emerald-900 hover:bg-emerald-50"
              >
                Manage inventory
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("orders")}
                className="rounded-lg border border-emerald-200 px-4 py-2 text-sm font-semibold text-emerald-900 hover:bg-emerald-50"
              >
                Process orders
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {activeTab === "setup" ? <ShopSetupTab store={activeStore} /> : null}

      {activeTab === "offers" ? (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Store Offers & Inventory
          </h2>

          <form
            onSubmit={handleCreateOffer}
            className="space-y-4 rounded-2xl border border-emerald-100 bg-white p-5"
          >
            <h3 className="text-base font-bold text-slate-900">
              Add Product Offer to Store
            </h3>

            {offerFormError ? (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {offerFormError}
              </p>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="block text-sm">
                <span className="font-medium text-slate-700">
                  Catalogue Product
                </span>
                <select
                  value={offerForm.productId}
                  onChange={(e) =>
                    setOfferForm((prev) => ({
                      ...prev,
                      productId: e.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">Select a product…</option>
                  {(productsQuery.data?.data?.items ?? []).map((prod) => (
                    <option
                      key={prod.id ?? prod._id}
                      value={prod.id ?? prod._id}
                    >
                      {prod.name ?? prod.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm">
                <span className="font-medium text-slate-700">SKU</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. CFB-BAG-01"
                  value={offerForm.sku}
                  onChange={(e) =>
                    setOfferForm((prev) => ({ ...prev, sku: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </label>

              <label className="block text-sm">
                <span className="font-medium text-slate-700">
                  Regular Price (BDT)
                </span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={offerForm.regularPrice}
                  onChange={(e) =>
                    setOfferForm((prev) => ({
                      ...prev,
                      regularPrice: e.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </label>

              <label className="block text-sm">
                <span className="font-medium text-slate-700">
                  Discounted Price (optional)
                </span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={offerForm.discountedPrice}
                  onChange={(e) =>
                    setOfferForm((prev) => ({
                      ...prev,
                      discountedPrice: e.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </label>

              <label className="block text-sm">
                <span className="font-medium text-slate-700">Initial Stock</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={offerForm.stockOnHand}
                  onChange={(e) =>
                    setOfferForm((prev) => ({
                      ...prev,
                      stockOnHand: e.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </label>

              <label className="block text-sm">
                <span className="font-medium text-slate-700">Status</span>
                <select
                  value={offerForm.status}
                  onChange={(e) =>
                    setOfferForm((prev) => ({ ...prev, status: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="active">active</option>
                  <option value="inactive">inactive</option>
                </select>
              </label>
            </div>

            <button
              type="submit"
              disabled={createOfferMutation.isPending}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {createOfferMutation.isPending
                ? "Adding offer…"
                : "Add store offer"}
            </button>
          </form>

          {offers.length === 0 ? (
            <EmptyState
              title="No store offers"
              message="Create offers via the manager API or catalogue form."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-emerald-100 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Available</th>
                    <th className="px-4 py-3">Restock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {offers.map((offer) => (
                    <tr key={offer.id}>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {offer.productName}{" "}
                        <span className="text-xs text-slate-500">
                          ({offer.sku})
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {formatBdt(offer.discountedPrice ?? offer.regularPrice)}
                      </td>
                      <td className="px-4 py-3">
                        {offer.availableStock} / {offer.stockOnHand}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="1"
                            value={restockDeltas[offer.id] ?? 10}
                            onChange={(e) =>
                              setRestockDeltas((prev) => ({
                                ...prev,
                                [offer.id]: Number(e.target.value),
                              }))
                            }
                            className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            disabled={restockMutation.isPending}
                            onClick={() =>
                              restockMutation.mutate({
                                storeId: activeStoreId,
                                storeProductId: offer.id,
                                quantityDelta: restockDeltas[offer.id] ?? 10,
                              })
                            }
                            className="rounded-lg bg-emerald-700 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            Add stock
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      {activeTab === "orders" ? (
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-slate-900">Order Queue</h2>
          {orders.length === 0 ? (
            <EmptyState
              title="No orders yet"
              message="Orders placed for your store will appear here."
            />
          ) : (
            <ul className="space-y-3">
              {orders.map((order) => (
                <li
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-white p-4"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {order.orderNumber} · {formatBdt(order.totalAmount)}
                    </p>
                    <p className="text-xs text-slate-600">
                      Status: {order.orderStatus.replaceAll("_", " ")} ·
                      Payment: {order.paymentStatus}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {order.orderStatus === "confirmed" ? (
                      <button
                        type="button"
                        onClick={() =>
                          orderStatusMutation.mutate({
                            orderId: order.id,
                            orderStatus: "processing",
                          })
                        }
                        className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Start processing
                      </button>
                    ) : null}
                    {order.orderStatus === "processing" ? (
                      <button
                        type="button"
                        onClick={() =>
                          orderStatusMutation.mutate({
                            orderId: order.id,
                            orderStatus: "ready_for_delivery",
                          })
                        }
                        className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Ready for delivery
                      </button>
                    ) : null}
                    {order.orderStatus === "ready_for_delivery" ? (
                      <button
                        type="button"
                        onClick={() =>
                          orderStatusMutation.mutate({
                            orderId: order.id,
                            orderStatus: "out_for_delivery",
                          })
                        }
                        className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Out for delivery
                      </button>
                    ) : null}
                    {order.orderStatus === "out_for_delivery" ? (
                      <button
                        type="button"
                        onClick={() =>
                          orderStatusMutation.mutate({
                            orderId: order.id,
                            orderStatus: "delivered",
                          })
                        }
                        className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Mark delivered
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </main>
  );
}