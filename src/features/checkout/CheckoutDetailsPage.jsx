// client/src/features/checkout/CheckoutDetailsPage.jsx
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import {
  ErrorState,
  LoadingState,
} from "../../components/feedback/StateViews.jsx";
import { customerApi } from "../../lib/api-client.js";
import { formatBdt } from "../../lib/currency.js";

export function CheckoutDetailsPage() {
  const { checkoutId } = useParams();
  const checkoutQuery = useQuery({
    queryKey: ["checkout", checkoutId],
    queryFn: ({ signal }) => customerApi.getCheckout(checkoutId, { signal }),
    retry: false,
  });

  if (checkoutQuery.isPending) {
    return (
      <main id="main-content" className="mx-auto max-w-5xl px-4 py-10">
        <LoadingState label="Loading checkout…" />
      </main>
    );
  }
  if (checkoutQuery.isError) {
    return (
      <main id="main-content" className="mx-auto max-w-5xl px-4 py-10">
        <ErrorState
          title="Could not load checkout"
          message={checkoutQuery.error.message}
        />
      </main>
    );
  }

  const checkout = checkoutQuery.data.data.checkout;
  return (
    <main
      id="main-content"
      className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6"
    >
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-800">
          Checkout {checkout.checkoutNumber}
        </p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">
          Order summary
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Status: {checkout.checkoutStatus.replaceAll("_", " ")} · Payment:{" "}
          {checkout.paymentStatus}
        </p>
      </div>
      <section className="rounded-2xl border border-emerald-100 bg-white p-5">
        <h2 className="text-lg font-semibold text-slate-900">Delivery to</h2>
        <address className="mt-2 not-italic text-sm leading-6 text-slate-700">
          {checkout.deliveryAddress.recipientName}
          <br />
          {checkout.deliveryAddress.phone}
          <br />
          {checkout.deliveryAddress.street}
          {checkout.deliveryAddress.area
            ? `, ${checkout.deliveryAddress.area}`
            : ""}
          <br />
          {checkout.deliveryAddress.city} {checkout.deliveryAddress.postalCode}
        </address>
        <dl className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{formatBdt(checkout.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Product discounts</dt>
            <dd>−{formatBdt(checkout.productDiscount)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Coupon discount</dt>
            <dd>{formatBdt(checkout.couponDiscount)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Delivery</dt>
            <dd>{formatBdt(checkout.deliveryFee)}</dd>
          </div>
          <div className="flex justify-between border-t border-slate-100 pt-3 text-lg font-bold">
            <dt>Total</dt>
            <dd>{formatBdt(checkout.totalAmount)}</dd>
          </div>
        </dl>
      </section>
      <section aria-labelledby="child-orders-heading" className="space-y-3">
        <h2
          id="child-orders-heading"
          className="text-xl font-bold text-slate-900"
        >
          Store orders
        </h2>
        {checkout.childOrders.map((order) => (
          <article
            key={order.id}
            className="rounded-2xl border border-emerald-100 bg-white p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-slate-900">
                  {order.items[0]?.storeName ?? "Store"}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  {order.orderNumber} · {order.orderStatus.replaceAll("_", " ")}
                </p>
              </div>
              <Link
                to={`/orders/${order.id}`}
                className="text-sm font-semibold text-emerald-800 hover:underline"
              >
                View store order →
              </Link>
            </div>
            <p className="mt-3 text-sm text-slate-700">
              {order.items
                .map((item) => `${item.productName} × ${item.quantity}`)
                .join(", ")}
            </p>
            <p className="mt-2 font-semibold text-emerald-900">
              {formatBdt(order.totalAmount)}
            </p>
          </article>
        ))}
      </section>
      <p className="text-sm text-slate-600">
        <Link
          to="/checkouts"
          className="font-semibold text-emerald-800 hover:underline"
        >
          View your checkout history
        </Link>
      </p>
    </main>
  );
}
