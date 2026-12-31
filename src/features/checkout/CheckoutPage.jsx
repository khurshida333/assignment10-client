// client/src/features/checkout/CheckoutPage.jsx
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import {
  ErrorState,
  LoadingState,
  NoticeBanner,
} from "../../components/feedback/StateViews.jsx";
import { customerApi } from "../../lib/api-client.js";
import { formatBdt } from "../../lib/currency.js";

const addressSchema = z.object({
  recipientName: z.string().trim().min(1, "Enter the recipient name.").max(120),
  phone: z.string().trim().min(7, "Enter a valid contact number.").max(32),
  addressLine: z.string().trim().min(1, "Enter a delivery address.").max(240),
  area: z.string().trim().max(80).default(""),
  city: z.string().trim().min(1, "Enter a city.").max(80),
  postalCode: z.string().trim().max(20).default(""),
});

const inputClass = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2";

function getIdempotencyKey() {
  const keyName = "greenbasket.checkout.idempotency-key";
  let key = window.sessionStorage.getItem(keyName);
  if (!key) {
    key = window.crypto.randomUUID();
    window.sessionStorage.setItem(keyName, key);
  }
  return key;
}

function addressesEqual(left, right) {
  if (!left || !right) return false;
  return (
    left.recipientName === right.recipientName &&
    left.phone === right.phone &&
    left.addressLine === right.addressLine &&
    (left.area ?? "") === (right.area ?? "") &&
    left.city === right.city &&
    (left.postalCode ?? "") === (right.postalCode ?? "")
  );
}

export function CheckoutPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [reviewedAddress, setReviewedAddress] = useState(null);
  const [couponCode, setCouponCode] = useState("");
  const [reviewedCouponCode, setReviewedCouponCode] = useState("");
  const [addressDirty, setAddressDirty] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("sslcommerz");

  const sessionQuery = useQuery({
    queryKey: ["customer", "session"],
    queryFn: ({ signal }) => customerApi.getCurrentUser({ signal }),
    retry: false,
  });

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      recipientName: "",
      phone: "",
      addressLine: "",
      area: "",
      city: "",
      postalCode: "",
    },
  });

  const quoteMutation = useMutation({
    mutationFn: ({ deliveryAddress, coupon }) =>
      customerApi.quoteCheckout({ deliveryAddress, couponCode: coupon }),
    onSuccess: (_response, { deliveryAddress, coupon }) => {
      setReviewedAddress(deliveryAddress);
      setReviewedCouponCode((coupon ?? "").trim().toUpperCase());
      setAddressDirty(false);
    },
  });

  const createMutation = useMutation({
    mutationFn: ({ deliveryAddress, coupon, method, idempotencyKey }) =>
      customerApi.createCheckout(
        {
          deliveryAddress,
          couponCode: coupon,
          paymentMethod: method,
        },
        idempotencyKey,
      ),
    onSuccess: async (response) => {
      window.sessionStorage.removeItem("greenbasket.checkout.idempotency-key");
      await queryClient.invalidateQueries({ queryKey: ["cart"] });
      const checkout = response.data.checkout;
      navigate(`/checkouts/${checkout.id}`, { replace: true });
    },
  });

  if (sessionQuery.isPending) {
    return (
      <main id="main-content" className="mx-auto max-w-5xl px-4 py-10">
        <LoadingState label="Checking your session…" />
      </main>
    );
  }
  if (sessionQuery.isError) {
    return (
      <main
        id="main-content"
        className="mx-auto max-w-5xl space-y-4 px-4 py-10"
      >
        <h1 className="text-3xl font-bold text-slate-900">Checkout</h1>
        <p className="text-slate-700">
          Sign in to review and submit your checkout.
        </p>
        <Link
          to="/login"
          state={{ from: location.pathname }}
          className="inline-flex rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white"
        >
          Sign in
        </Link>
      </main>
    );
  }

  const quote = quoteMutation.data?.data;
  const normalizedCoupon = couponCode.trim().toUpperCase();
  const reviewCurrent = Boolean(
    reviewedAddress && !addressDirty && reviewedCouponCode === normalizedCoupon,
  );

  const markAddressChanged = () => {
    if (reviewedAddress) {
      setAddressDirty(true);
    }
  };

  const onReview = handleSubmit((values) => {
    setReviewedAddress(null);
    setReviewedCouponCode("");
    setAddressDirty(false);
    quoteMutation.mutate({
      deliveryAddress: values,
      coupon: couponCode,
    });
  });

  const onConfirm = () => {
    const latestValues = addressSchema.safeParse(getValues());
    if (
      !reviewedAddress ||
      !reviewCurrent ||
      !quote?.canCheckout ||
      !latestValues.success ||
      !addressesEqual(latestValues.data, reviewedAddress)
    ) {
      return;
    }
    createMutation.mutate({
      deliveryAddress: reviewedAddress,
      coupon: reviewedCouponCode,
      method: paymentMethod,
      idempotencyKey: getIdempotencyKey(),
    });
  };

  return (
    <main
      id="main-content"
      className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6"
    >
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Checkout</h1>
        <p className="mt-1 text-sm text-slate-600">
          Your cart, prices, and stock are revalidated by the server before
          order creation.
        </p>
      </div>

      {quoteMutation.isError || createMutation.isError ? (
        <ErrorState
          title="Checkout needs attention"
          message={(createMutation.error ?? quoteMutation.error).message}
          onRetry={
            createMutation.isError && reviewedAddress && quote?.canCheckout
              ? () =>
                  createMutation.mutate({
                    deliveryAddress: reviewedAddress,
                    coupon: reviewedCouponCode,
                    method: paymentMethod,
                    idempotencyKey: getIdempotencyKey(),
                  })
              : undefined
          }
        />
      ) : null}

      <section
        aria-labelledby="address-heading"
        className="rounded-2xl border border-emerald-100 bg-white p-5 sm:p-7"
      >
        <h2
          id="address-heading"
          className="text-xl font-semibold text-slate-900"
        >
          Delivery details
        </h2>
        <form
          className="mt-5 grid gap-4 sm:grid-cols-2"
          onSubmit={onReview}
          onChange={markAddressChanged}
        >
          <label className="text-sm font-medium text-slate-800">
            Recipient name
            <input
              autoComplete="name"
              {...register("recipientName")}
              className={inputClass}
            />
            {errors.recipientName ? (
              <span className="mt-1 block text-rose-700">
                {errors.recipientName.message}
              </span>
            ) : null}
          </label>
          <label className="text-sm font-medium text-slate-800">
            Contact number
            <input
              autoComplete="tel"
              {...register("phone")}
              className={inputClass}
            />
            {errors.phone ? (
              <span className="mt-1 block text-rose-700">
                {errors.phone.message}
              </span>
            ) : null}
          </label>
          <label className="text-sm font-medium text-slate-800 sm:col-span-2">
            Delivery address
            <input
              autoComplete="street-address"
              {...register("addressLine")}
              className={inputClass}
            />
            {errors.addressLine ? (
              <span className="mt-1 block text-rose-700">
                {errors.addressLine.message}
              </span>
            ) : null}
          </label>
          <label className="text-sm font-medium text-slate-800">
            Area
            <input
              autoComplete="address-level3"
              {...register("area")}
              className={inputClass}
            />
          </label>
          <label className="text-sm font-medium text-slate-800">
            City
            <input
              autoComplete="address-level2"
              {...register("city")}
              className={inputClass}
            />
            {errors.city ? (
              <span className="mt-1 block text-rose-700">
                {errors.city.message}
              </span>
            ) : null}
          </label>
          <label className="text-sm font-medium text-slate-800">
            Postal code
            <input
              autoComplete="postal-code"
              {...register("postalCode")}
              className={inputClass}
            />
          </label>
          <label className="text-sm font-medium text-slate-800 sm:col-span-2">
            Coupon code (optional)
            <input
              type="text"
              value={couponCode}
              onChange={(event) => setCouponCode(event.target.value)}
              placeholder="SAVE10"
              className={inputClass}
            />
          </label>
          <fieldset className="space-y-2 sm:col-span-2">
            <legend className="text-sm font-medium text-slate-800">
              Payment method
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 text-sm">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="sslcommerz"
                  checked={paymentMethod === "sslcommerz"}
                  onChange={() => setPaymentMethod("sslcommerz")}
                  className="mt-1"
                />
                <span>
                  <span className="block font-semibold text-slate-900">
                    SSLCommerz
                  </span>
                  <span className="block text-xs text-slate-600">
                    Pay online via cards, mobile banking, or net banking.
                  </span>
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 text-sm">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  checked={paymentMethod === "cod"}
                  onChange={() => setPaymentMethod("cod")}
                  className="mt-1"
                />
                <span>
                  <span className="block font-semibold text-slate-900">
                    Cash on Delivery
                  </span>
                  <span className="block text-xs text-slate-600">
                    Pay in cash when your order arrives.
                  </span>
                </span>
              </label>
            </div>
          </fieldset>
          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              disabled={quoteMutation.isPending}
              className="rounded-lg bg-emerald-700 px-5 py-2.5 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {quoteMutation.isPending
                ? "Refreshing quote…"
                : "Review checkout"}
            </button>
          </div>
        </form>
      </section>

      {quoteMutation.isPending ? (
        <LoadingState label="Rechecking prices and stock…" />
      ) : null}
      {quote ? (
        <section aria-labelledby="review-heading" className="space-y-5">
          <h2 id="review-heading" className="text-2xl font-bold text-slate-900">
            Review by store
          </h2>
          {!reviewCurrent ? (
            <NoticeBanner>
              Delivery details or coupon code changed. Request a new quote
              before confirming.
            </NoticeBanner>
          ) : null}
          {!quote.canCheckout ? (
            <ErrorState
              title="Some cart items are unavailable"
              message="Update or remove unavailable items from your cart, then request a new quote."
            />
          ) : null}
          {quote.stores.map((store) => (
            <article
              key={store.storeId}
              className="rounded-2xl border border-emerald-100 bg-white p-5"
            >
              <h3 className="text-lg font-semibold text-slate-900">
                {store.storeName}
              </h3>
              <ul className="mt-3 divide-y divide-slate-100">
                {store.items.map((item) => (
                  <li
                    key={item.storeProductId}
                    className="flex justify-between gap-4 py-3 text-sm"
                  >
                    <span>
                      {item.productName} × {item.quantity}
                      {!item.available ? (
                        <span className="ml-2 font-semibold text-rose-700">
                          Stock changed
                        </span>
                      ) : null}
                    </span>
                    <span className="whitespace-nowrap font-medium">
                      {formatBdt(item.lineTotal) ?? "Unavailable"}
                    </span>
                  </li>
                ))}
              </ul>
              <dl className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-sm">
                <div className="flex justify-between">
                  <dt>Subtotal</dt>
                  <dd>{formatBdt(store.subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Product discounts</dt>
                  <dd>−{formatBdt(store.productDiscount)}</dd>
                </div>
                {store.couponDiscount > 0 ? (
                  <div className="flex justify-between">
                    <dt>Coupon discount</dt>
                    <dd>−{formatBdt(store.couponDiscount)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between">
                  <dt>Delivery</dt>
                  <dd>{formatBdt(store.deliveryFee)}</dd>
                </div>
                <div className="flex justify-between font-semibold">
                  <dt>Store total</dt>
                  <dd>{formatBdt(store.totalAmount)}</dd>
                </div>
              </dl>
            </article>
          ))}
          <div className="rounded-2xl bg-emerald-950 p-5 text-white sm:p-7">
            <dl className="space-y-2">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd>{formatBdt(quote.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Product discounts</dt>
                <dd>−{formatBdt(quote.productDiscount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>
                  Coupon discount
                  {quote.couponCode ? ` (${quote.couponCode})` : ""}
                </dt>
                <dd>
                  {quote.couponDiscount > 0 ? "−" : ""}
                  {formatBdt(quote.couponDiscount)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>Delivery</dt>
                <dd>{formatBdt(quote.deliveryFee)} · free delivery</dd>
              </div>
              <div className="flex justify-between border-t border-white/20 pt-3 text-xl font-bold">
                <dt>Payable total</dt>
                <dd>{formatBdt(quote.totalAmount)}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={onConfirm}
              disabled={
                !quote.canCheckout || !reviewCurrent || createMutation.isPending
              }
              className="mt-5 rounded-lg bg-white px-5 py-2.5 font-semibold text-emerald-950 hover:bg-emerald-50 disabled:opacity-50"
            >
              {createMutation.isPending
                ? "Creating orders…"
                : "Confirm checkout"}
            </button>
            <p className="mt-2 text-xs text-emerald-100">
              Selected method:{" "}
              {paymentMethod === "cod" ? "Cash on Delivery" : "SSLCommerz"}.
            </p>
          </div>
        </section>
      ) : null}
    </main>
  );
}
