// client/src/features/cart/CartPage.jsx
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ErrorState,
  LoadingState,
} from "../../components/feedback/StateViews.jsx";
import { customerApi } from "../../lib/api-client.js";
import { formatBdt } from "../../lib/currency.js";

export function CartPage() {
  const location = useLocation();
  const queryClient = useQueryClient();
  const [quantities, setQuantities] = useState({});
  const sessionQuery = useQuery({
    queryKey: ["customer", "session"],
    queryFn: ({ signal }) => customerApi.getCurrentUser({ signal }),
    retry: false,
  });
  const cartQuery = useQuery({
    queryKey: ["cart"],
    queryFn: ({ signal }) => customerApi.getCart({ signal }),
    enabled: sessionQuery.isSuccess,
    retry: false,
  });
  const updateMutation = useMutation({
    mutationFn: ({ storeProductId, quantity }) =>
      customerApi.updateCartItem(storeProductId, quantity),
    onSuccess: (_response, variables) => {
      setQuantities((current) => {
        const next = { ...current };
        delete next[variables.storeProductId];
        return next;
      });
      return queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
    onError: (_error, variables) => {
      setQuantities((current) => {
        const next = { ...current };
        delete next[variables.storeProductId];
        return next;
      });
      return queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
  const removeMutation = useMutation({
    mutationFn: (storeProductId) => customerApi.removeCartItem(storeProductId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["cart"] }),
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
        className="mx-auto max-w-5xl space-y-5 px-4 py-10"
      >
        <h1 className="text-3xl font-bold text-slate-900">Your cart</h1>
        <p className="text-slate-700">Sign in to see and manage your cart.</p>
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
  if (cartQuery.isPending) {
    return (
      <main id="main-content" className="mx-auto max-w-5xl px-4 py-10">
        <LoadingState label="Loading your cart…" />
      </main>
    );
  }
  if (cartQuery.isError) {
    return (
      <main id="main-content" className="mx-auto max-w-5xl px-4 py-10">
        <ErrorState
          title="Could not load your cart"
          message={cartQuery.error.message}
          onRetry={() => cartQuery.refetch()}
        />
      </main>
    );
  }

  const cart = cartQuery.data.data.cart;
  const items = cart.items ?? [];
  const canCheckout = items.length > 0 && items.every((item) => item.available);

  return (
    <main
      id="main-content"
      className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Your cart</h1>
          <p className="mt-1 text-sm text-slate-600">
            Prices and availability are refreshed by the backend at checkout.
          </p>
        </div>
        <Link
          to="/shop"
          className="text-sm font-semibold text-emerald-800 hover:underline"
        >
          Continue shopping
        </Link>
      </div>

      {updateMutation.isError || removeMutation.isError ? (
        <ErrorState
          title="Cart update failed"
          message={(updateMutation.error ?? removeMutation.error).message}
          onRetry={() => cartQuery.refetch()}
        />
      ) : null}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-emerald-200 bg-white p-8 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            Your cart is empty
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Browse the catalogue and add a store offer to continue.
          </p>
          <Link
            to="/shop"
            className="mt-4 inline-flex rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white"
          >
            Browse products
          </Link>
        </div>
      ) : (
        <>
          <ul className="space-y-3">
            {items.map((item) => (
              <li
                key={item.storeProductId}
                className="flex flex-col gap-4 rounded-2xl border border-emerald-100 bg-white p-4 sm:flex-row sm:items-center"
              >
                {item.images?.[0] ? (
                  <img
                    src={item.images[0]}
                    alt=""
                    className="h-20 w-20 rounded-xl object-cover"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex h-20 w-20 items-center justify-center rounded-xl bg-emerald-50 text-3xl"
                  >
                    🥬
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/products/${item.productId}`}
                    className="font-semibold text-slate-900 hover:text-emerald-800"
                  >
                    {item.name}
                  </Link>
                  <p className="text-sm text-slate-600">
                    {item.storeName} · {item.baseQuantity} {item.unit}
                  </p>
                  <p className="mt-1 font-semibold text-emerald-900">
                    {formatBdt(item.effectivePrice) ?? "Price unavailable"} each
                  </p>
                  {!item.available ? (
                    <p className="mt-1 text-sm font-medium text-rose-700">
                      {item.unavailableReason} Available quantity:{" "}
                      {item.availableQuantity}.
                    </p>
                  ) : null}
                </div>
                <label className="text-sm text-slate-700">
                  Quantity
                  <input
                    aria-label={`Quantity for ${item.name} at ${item.storeName}`}
                    type="number"
                    min="1"
                    max={Math.max(item.availableQuantity, 1)}
                    value={
                      quantities[item.storeProductId] ?? String(item.quantity)
                    }
                    onChange={(event) =>
                      setQuantities((current) => ({
                        ...current,
                        [item.storeProductId]: event.target.value,
                      }))
                    }
                    onBlur={() => {
                      const value = quantities[item.storeProductId];
                      if (value === undefined) return;
                      const quantity = Number(value);
                      if (
                        Number.isSafeInteger(quantity) &&
                        quantity > 0 &&
                        quantity !== item.quantity
                      ) {
                        updateMutation.mutate({
                          storeProductId: item.storeProductId,
                          quantity,
                        });
                      } else {
                        setQuantities((current) => {
                          const next = { ...current };
                          delete next[item.storeProductId];
                          return next;
                        });
                      }
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") event.currentTarget.blur();
                    }}
                    className="ml-2 w-20 rounded-lg border border-slate-300 px-2 py-1"
                  />
                </label>
                <div className="text-right">
                  <p className="font-bold text-slate-900">
                    {formatBdt(item.lineTotal) ?? "—"}
                  </p>
                  <button
                    type="button"
                    onClick={() => removeMutation.mutate(item.storeProductId)}
                    disabled={removeMutation.isPending}
                    className="mt-1 text-sm font-semibold text-rose-700 hover:underline disabled:opacity-50"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-emerald-950 p-5 text-white">
            <p className="text-sm text-emerald-100">
              Final prices, stock, delivery charges, and discounts are confirmed
              in the checkout quote.
            </p>
            {canCheckout ? (
              <Link
                to="/checkout"
                className="rounded-lg bg-white px-5 py-2.5 font-semibold text-emerald-950"
              >
                Proceed to checkout
              </Link>
            ) : (
              <span className="rounded-lg bg-white/15 px-4 py-2 text-sm">
                Resolve unavailable items before checkout
              </span>
            )}
          </div>
        </>
      )}
    </main>
  );
}
