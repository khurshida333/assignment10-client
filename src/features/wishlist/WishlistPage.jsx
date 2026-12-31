// client/src/features/wishlist/WishlistPage.jsx
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "react-router-dom";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/feedback/StateViews.jsx";
import { customerApi } from "../../lib/api-client.js";
import { formatBdt } from "../../lib/currency.js";

export function WishlistPage() {
  const location = useLocation();
  const queryClient = useQueryClient();
  const [statusMessage, setStatusMessage] = useState("");
  const [actionError, setActionError] = useState(null);

  const wishlistQuery = useQuery({
    queryKey: ["wishlist"],
    queryFn: ({ signal }) => customerApi.getWishlist({ signal }),
    retry: false,
  });

  const addToCartMutation = useMutation({
    mutationFn: (storeProductId) =>
      customerApi.addCartItem({ storeProductId, quantity: 1 }),
    onSuccess: async () => {
      setActionError(null);
      setStatusMessage("Added item to your cart.");
      await queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
    onError: (err) => {
      setStatusMessage("");
      setActionError(err.message);
    },
  });

  const removeMutation = useMutation({
    mutationFn: (productId) => customerApi.removeWishlistItem(productId),
    onSuccess: async () => {
      setActionError(null);
      setStatusMessage("Removed item from wishlist.");
      await queryClient.invalidateQueries({ queryKey: ["wishlist"] });
    },
    onError: (err) => {
      setStatusMessage("");
      setActionError(err.message);
    },
  });

  if (wishlistQuery.isPending) {
    return (
      <main id="main-content" className="mx-auto max-w-5xl px-4 py-10">
        <LoadingState label="Loading your wishlist…" />
      </main>
    );
  }

  if (wishlistQuery.isError) {
    if (wishlistQuery.error.status === 401) {
      return (
        <main
          id="main-content"
          className="mx-auto max-w-5xl space-y-4 px-4 py-10"
        >
          <h1 className="text-3xl font-bold text-slate-900">Wishlist</h1>
          <p className="text-slate-700">
            Sign in to view and manage your saved items.
          </p>
          <Link
            to="/login"
            state={{ from: location.pathname }}
            className="inline-flex rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800"
          >
            Sign in
          </Link>
        </main>
      );
    }

    return (
      <main id="main-content" className="mx-auto max-w-5xl px-4 py-10">
        <ErrorState
          title="Could not load wishlist"
          message={wishlistQuery.error.message}
          onRetry={() => wishlistQuery.refetch()}
        />
      </main>
    );
  }

  const items = wishlistQuery.data?.data?.items ?? [];

  return (
    <main
      id="main-content"
      className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Wishlist</h1>
          <p className="mt-1 text-sm text-slate-600">
            Saved products, current best offer prices, and stock availability.
          </p>
        </div>
        <Link
          to="/shop"
          className="text-sm font-semibold text-emerald-700 hover:text-emerald-900"
        >
          Browse more products →
        </Link>
      </div>

      {statusMessage ? (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
        >
          {statusMessage}
        </p>
      ) : null}

      {actionError ? (
        <ErrorState title="Wishlist action failed" message={actionError} />
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          title="Your wishlist is empty"
          message="Save products from the shop or product details page to compare prices later."
        />
      ) : (
        <ul className="space-y-4">
          {items.map((item) => {
            const bestOffer = item.bestOffer;
            const canAddToCart = Boolean(
              item.available && bestOffer?.storeProductId && bestOffer?.inStock,
            );

            return (
              <li
                key={item.productId}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-100 bg-white p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/products/${item.productId}`}
                      className="text-lg font-semibold text-slate-900 hover:text-emerald-800"
                    >
                      {item.name}
                    </Link>
                    {canAddToCart ? (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                        In stock ({bestOffer.availableQuantity})
                      </span>
                    ) : (
                      <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700">
                        Out of stock / unavailable
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600">
                    {[
                      item.brand,
                      item.baseQuantity && item.unit
                        ? `${item.baseQuantity} ${item.unit}`
                        : null,
                      bestOffer?.storeName
                        ? `Store: ${bestOffer.storeName}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="text-sm font-semibold text-emerald-900">
                    {bestOffer?.effectivePrice != null
                      ? formatBdt(bestOffer.effectivePrice)
                      : "Price unavailable"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!canAddToCart || addToCartMutation.isPending}
                    onClick={() =>
                      addToCartMutation.mutate(bestOffer.storeProductId)
                    }
                    className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    {addToCartMutation.isPending &&
                    addToCartMutation.variables === bestOffer?.storeProductId
                      ? "Adding…"
                      : "Add to cart"}
                  </button>
                  <button
                    type="button"
                    disabled={removeMutation.isPending}
                    onClick={() => removeMutation.mutate(item.productId)}
                    className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    {removeMutation.isPending &&
                    removeMutation.variables === item.productId
                      ? "Removing…"
                      : "Remove"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
