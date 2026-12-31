//client/src/features/manager/ManagerDashboardPage.jsx
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/feedback/StateViews.jsx";
import { customerApi } from "../../lib/api-client.js";
import { formatBdt } from "../../lib/currency.js";

export function ManagerDashboardPage() {
  const queryClient = useQueryClient();
  const [selectedStoreId, setSelectedStoreId] = useState("");
  const [restockDeltas, setRestockDeltas] = useState({});

  const storesQuery = useQuery({
    queryKey: ["manager", "stores"],
    queryFn: ({ signal }) => customerApi.listManagerStores({ signal }),
    retry: false,
  });

  const stores = storesQuery.data?.data?.items ?? [];
  const activeStoreId = selectedStoreId || stores[0]?.id || "";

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

  if (stores.length === 0) {
    return (
      <main id="main-content" className="mx-auto max-w-6xl px-4 py-10">
        <EmptyState
          title="No managed stores found"
          message="Apply and complete seller onboarding to manage a store."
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
      className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Store Manager Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage store inventory, pricing, incoming orders, and analytics.
          </p>
        </div>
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

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-slate-900">
          Store Offers & Inventory
        </h2>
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
                    Status: {order.orderStatus.replaceAll("_", " ")} · Payment:{" "}
                    {order.paymentStatus}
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
    </main>
  );
}
