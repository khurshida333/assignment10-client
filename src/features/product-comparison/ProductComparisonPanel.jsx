import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { OfferList } from "../../components/common/OfferList.jsx";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/feedback/StateViews.jsx";
import { formatBdt } from "../../lib/currency.js";
import { marketplaceApi } from "../../lib/api-client.js";

function ComparedProduct({ product, heading, showOffers = true }) {
  return (
    <article className="rounded-2xl border border-emerald-100 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            {heading}
          </p>
          <h3 className="mt-1 text-lg font-semibold text-slate-900">
            {product.name}
          </h3>
          <p className="text-xs text-slate-600">
            {product.brand} · {product.baseQuantity} {product.unit}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm font-bold text-emerald-900">
            {formatBdt(product.offerSummary?.lowestEffectivePrice) ??
              "No in-stock price"}
          </p>
          <p className="text-xs text-slate-500">
            Lowest in-stock effective price
          </p>
        </div>
      </div>
      {showOffers ? (
        <div className="mt-4">
          <OfferList offers={product.offers} />
        </div>
      ) : null}
    </article>
  );
}

export function ProductComparisonPanel({ productId }) {
  const query = useQuery({
    queryKey: ["product", productId, "compare"],
    queryFn: ({ signal }) =>
      marketplaceApi.compareProduct(productId, { signal }),
    retry: (failureCount, error) =>
      error?.code === "RESOURCE_NOT_FOUND" ? false : failureCount < 1,
  });

  if (query.isPending) {
    return <LoadingState label="Loading compatible products…" />;
  }

  if (query.isError) {
    if (query.error.code === "RESOURCE_NOT_FOUND") {
      return (
        <EmptyState
          title="Comparison is not available for this product"
          message="A comparison requires compatible active products in the same comparison group with matching category, unit, base quantity, and variant."
        />
      );
    }
    return (
      <ErrorState
        title="Could not load comparison"
        message={query.error.message}
        onRetry={() => query.refetch()}
      />
    );
  }

  const { anchor, products } = query.data.data;

  return (
    <div className="space-y-6">
      <div>
        <h2
          id="comparison-heading"
          className="text-2xl font-bold text-slate-900"
        >
          Compare compatible products
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Only backend-approved compatible products in the same comparison group
          are shown, sorted by lowest in-stock effective price.
        </p>
      </div>

      {/* The selected product's offers are already shown in the Store offers
          section above; avoid duplicating them inside the comparison panel. */}
      <ComparedProduct
        product={anchor}
        heading="Selected product"
        showOffers={false}
      />

      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-900">
          {products.length} compatible product{products.length === 1 ? "" : "s"}
        </h3>
        {products.map((product) => (
          <div key={product.id} className="space-y-2">
            <ComparedProduct product={product} heading="Compatible product" />
            <Link
              to={`/products/${product.id}`}
              className="inline-block text-xs font-semibold text-emerald-700 hover:underline"
            >
              Open product details →
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
