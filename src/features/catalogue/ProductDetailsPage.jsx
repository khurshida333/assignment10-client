import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { OfferList } from "../../components/common/OfferList.jsx";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  NoticeBanner,
} from "../../components/feedback/StateViews.jsx";
import { customerApi, marketplaceApi } from "../../lib/api-client.js";
import { formatBdt } from "../../lib/currency.js";
import { ProductComparisonPanel } from "../product-comparison/ProductComparisonPanel.jsx";

export function ProductDetailsPage() {
  const { productId } = useParams();

  const productQuery = useQuery({
    queryKey: ["product", productId],
    queryFn: ({ signal }) => marketplaceApi.getProduct(productId, { signal }),
  });
  const categoriesQuery = useQuery({
    queryKey: ["categories", "public"],
    queryFn: ({ signal }) =>
      marketplaceApi.listCategories({ limit: 100, signal }),
  });
  const queryClient = useQueryClient();
  const addToCartMutation = useMutation({
    mutationFn: (offer) =>
      customerApi.addCartItem({ storeProductId: offer.id, quantity: 1 }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["cart"] }),
  });
  const saveWishlistMutation = useMutation({
    mutationFn: () =>
      customerApi.addWishlistItem({
        productId: product.id,
        storeProductId: product.offers?.[0]?.id ?? null,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["wishlist"] }),
  });

  if (productQuery.isPending) {
    return (
      <main
        id="main-content"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <LoadingState label="Loading product details…" />
      </main>
    );
  }

  if (productQuery.isError) {
    return (
      <main
        id="main-content"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <ErrorState
          title={
            productQuery.error.code === "RESOURCE_NOT_FOUND"
              ? "Product not found"
              : "Could not load product"
          }
          message={productQuery.error.message}
          onRetry={
            productQuery.error.code === "RESOURCE_NOT_FOUND"
              ? undefined
              : () => productQuery.refetch()
          }
        />
        <div className="mt-6">
          <Link
            to="/shop"
            className="text-sm font-semibold text-emerald-700 hover:underline"
          >
            ← Back to shop
          </Link>
        </div>
      </main>
    );
  }

  const product = productQuery.data.data;
  const categories = categoriesQuery.data?.data?.items ?? [];
  const category = categories.find((item) => item.id === product.categoryId);
  const attributeEntries = Object.entries(product.attributes ?? {});

  return (
    <main
      id="main-content"
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
    >
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-slate-600">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link to="/" className="hover:text-emerald-700">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link to="/shop" className="hover:text-emerald-700">
              Shop
            </Link>
          </li>
          {category ? (
            <>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  to={`/shop?categoryId=${category.id}`}
                  className="hover:text-emerald-700"
                >
                  {category.name}
                </Link>
              </li>
            </>
          ) : null}
        </ol>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <section aria-label="Product information">
          {product.images?.[0] ? (
            <img
              src={product.images[0]}
              alt={product.name}
              className="w-full rounded-3xl border border-emerald-100 bg-white object-cover"
            />
          ) : (
            <div
              role="img"
              aria-label={product.name}
              className="flex h-80 w-full items-center justify-center rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-100 to-lime-100 text-8xl"
            >
              <span aria-hidden="true">🥬</span>
            </div>
          )}

          {product.images?.length > 1 ? (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {product.images.map((src, index) => (
                <img
                  key={`${src}-${index}`}
                  src={src}
                  alt={`${product.name} image ${index + 1}`}
                  loading="lazy"
                  className="h-16 w-16 rounded-lg border border-emerald-100 object-cover"
                />
              ))}
            </div>
          ) : null}
        </section>

        <section aria-label="Product summary" className="space-y-5">
          <div>
            <div className="flex flex-wrap gap-2 text-xs text-slate-600">
              {category?.id && category?.name ? (
                <Link
                  to={`/shop?categoryId=${encodeURIComponent(category.id)}`}
                  className="rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-800 hover:bg-emerald-100"
                >
                  {category.name}
                </Link>
              ) : null}
              {product.brand ? (
                <span className="rounded-full bg-slate-100 px-2.5 py-1">
                  {product.brand}
                </span>
              ) : null}
              {product.baseQuantity != null && product.unit ? (
                <span className="rounded-full bg-slate-100 px-2.5 py-1">
                  {product.baseQuantity} {product.unit}
                </span>
              ) : null}
            </div>

            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              {product.name}
            </h1>

            {product.description ? (
              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                {product.description}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-4 rounded-2xl border border-emerald-100 bg-white p-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                Best available effective price
              </p>
              <p className="mt-1 text-3xl font-bold text-emerald-900">
                {formatBdt(product.offerSummary?.lowestEffectivePrice) ??
                  "No offers yet"}
              </p>
              <p className="mt-2 text-sm text-slate-600">
                {product.offerSummary?.inStockOfferCount > 0
                  ? `In stock at ${product.offerSummary.inStockOfferCount} of ${product.offerSummary.offerCount} eligible store${product.offerSummary.offerCount === 1 ? "" : "s"}${product.offerSummary.hasDiscount ? " · Active discount available" : ""}`
                  : product.offerSummary?.offerCount > 0
                    ? "No eligible store currently has stock"
                    : "No eligible store offers yet"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={saveWishlistMutation.isPending}
                onClick={() => saveWishlistMutation.mutate()}
                className="rounded-lg border border-emerald-700 px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-60"
              >
                {saveWishlistMutation.isPending
                  ? "Saving…"
                  : "Save to wishlist"}
              </button>
              {saveWishlistMutation.isSuccess ? (
                <span
                  role="status"
                  className="text-sm font-medium text-emerald-800"
                >
                  Saved.{" "}
                  <Link to="/wishlist" className="underline">
                    View wishlist
                  </Link>
                </span>
              ) : null}
              {saveWishlistMutation.isError ? (
                <span className="text-sm text-rose-700">
                  {saveWishlistMutation.error.message}
                </span>
              ) : null}
            </div>
          </div>

          {attributeEntries.length > 0 ? (
            <div className="rounded-2xl border border-emerald-100 bg-white p-5 text-sm">
              <h2 className="font-semibold text-slate-900">Attributes</h2>
              <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
                {attributeEntries.map(([key, value]) => (
                  <div
                    key={key}
                    className="flex justify-between gap-3 border-t border-slate-100 py-1"
                  >
                    <dt className="text-slate-500">{key}</dt>
                    <dd className="font-medium text-slate-800">
                      {String(value)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}

          <NoticeBanner>
            Add eligible store offers to your cart below. Ratings and reviews
            are planned for a later phase; displayed prices and stock come from
            the backend.
          </NoticeBanner>
        </section>
      </div>

      <section aria-labelledby="offers-heading" className="mt-12">
        <h2 id="offers-heading" className="text-2xl font-bold text-slate-900">
          Store offers
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Only active offers from active stores are shown.
        </p>
        <div className="mt-4">
          {product.offers?.length ? (
            <OfferList
              offers={product.offers}
              onAddToCart={(offer) => addToCartMutation.mutate(offer)}
              addingOfferId={
                addToCartMutation.isPending
                  ? addToCartMutation.variables?.id
                  : null
              }
            />
          ) : (
            <EmptyState
              title="No eligible offers"
              message="This product has no active store offers at the moment."
            />
          )}
          {addToCartMutation.isSuccess ? (
            <p
              role="status"
              className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900"
            >
              Added to cart.{" "}
              <Link to="/cart" className="font-semibold underline">
                View cart
              </Link>
            </p>
          ) : null}
          {addToCartMutation.isError ? (
            <ErrorState
              title="Could not add offer to cart"
              message={addToCartMutation.error.message}
            />
          ) : null}
        </div>
      </section>

      <section
        aria-labelledby="comparison-heading"
        className="mt-12 border-t border-emerald-100 pt-10"
      >
        <ProductComparisonPanel productId={productId} />
      </section>
    </main>
  );
}
