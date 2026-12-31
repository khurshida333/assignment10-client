// client/src/features/checkout/OrderDetailsPage.jsx
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import {
  ErrorState,
  LoadingState,
} from "../../components/feedback/StateViews.jsx";
import { customerApi } from "../../lib/api-client.js";
import { formatBdt } from "../../lib/currency.js";

export function OrderDetailsPage() {
  const { orderId } = useParams();
  const queryClient = useQueryClient();
  const orderQuery = useQuery({
    queryKey: ["order", orderId],
    queryFn: ({ signal }) => customerApi.getOrder(orderId, { signal }),
    retry: false,
  });
  const cancelMutation = useMutation({
    mutationFn: () => customerApi.cancelOrder(orderId),
    onSuccess: async (response) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["order", orderId] }),
        queryClient.invalidateQueries({
          queryKey: ["checkout", response.data.checkout.id],
        }),
        queryClient.invalidateQueries({ queryKey: ["cart"] }),
      ]);
    },
  });

  if (orderQuery.isPending) {
    return (
      <main id="main-content" className="mx-auto max-w-4xl px-4 py-10">
        <LoadingState label="Loading store order…" />
      </main>
    );
  }
  if (orderQuery.isError) {
    return (
      <main id="main-content" className="mx-auto max-w-4xl px-4 py-10">
        <ErrorState
          title="Could not load store order"
          message={orderQuery.error.message}
        />
      </main>
    );
  }

  const order = orderQuery.data.data.order;
  return (
    <main
      id="main-content"
      className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6"
    >
      <div>
        <Link
          to={`/checkouts/${order.checkoutId}`}
          className="text-sm font-semibold text-emerald-800 hover:underline"
        >
          ← Parent checkout
        </Link>
        <h1 className="mt-3 text-3xl font-bold text-slate-900">
          {order.orderNumber}
        </h1>
        <p className="mt-1 text-sm capitalize text-slate-600">
          Order status: {order.orderStatus.replaceAll("_", " ")} · Payment
          status: {order.paymentStatus}
        </p>
      </div>
      {cancelMutation.isError ? (
        <ErrorState
          title="Could not cancel this order"
          message={cancelMutation.error.message}
        />
      ) : null}
      {cancelMutation.isSuccess ? (
        <p
          role="status"
          className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900"
        >
          This store order was cancelled. Other store orders remain unchanged.
        </p>
      ) : null}
      <section className="rounded-2xl border border-emerald-100 bg-white p-5">
        <h2 className="text-lg font-semibold text-slate-900">Items</h2>
        <ul className="mt-3 divide-y divide-slate-100">
          {order.items.map((item) => (
            <li
              key={item.storeProductId}
              className="flex justify-between gap-4 py-3 text-sm"
            >
              <span>
                {item.productName} · {item.quantity} ×{" "}
                {formatBdt(item.unitPrice)}
              </span>
              <span className="font-semibold">{formatBdt(item.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-2 border-t border-slate-100 pt-4 text-sm">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{formatBdt(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Product discounts</dt>
            <dd>−{formatBdt(order.productDiscount)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Delivery</dt>
            <dd>{formatBdt(order.deliveryFee)}</dd>
          </div>
          <div className="flex justify-between border-t border-slate-100 pt-3 text-lg font-bold">
            <dt>Order total</dt>
            <dd>{formatBdt(order.totalAmount)}</dd>
          </div>
        </dl>
      </section>
      {order.orderStatus === "pending" && order.paymentStatus !== "paid" ? (
        <button
          type="button"
          disabled={cancelMutation.isPending}
          onClick={() => cancelMutation.mutate()}
          className="rounded-lg border border-rose-300 px-4 py-2 font-semibold text-rose-800 hover:bg-rose-50 disabled:opacity-50"
        >
          {cancelMutation.isPending ? "Cancelling…" : "Cancel this store order"}
        </button>
      ) : null}
    </main>
  );
}
