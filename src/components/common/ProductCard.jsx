import { motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";
import { formatBdt } from "../../lib/currency.js";

function ProductImage({ src, alt }) {
  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className="h-44 w-full object-cover"
      />
    );
  }
  return (
    <div
      role="img"
      aria-label={alt}
      className="flex h-44 w-full items-center justify-center bg-gradient-to-br from-emerald-100 to-lime-100 text-4xl"
    >
      <span aria-hidden="true">🥬</span>
    </div>
  );
}

export function ProductCard({ product, categoryName }) {
  const reduceMotion = useReducedMotion();
  const summary = product.offerSummary ?? {};
  const lowest = formatBdt(summary.lowestEffectivePrice);
  const inStock = summary.inStockOfferCount > 0;

  return (
    <motion.article
      whileHover={reduceMotion ? undefined : { y: -4 }}
      transition={{ duration: 0.18 }}
      className="flex flex-col overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm transition-shadow hover:shadow-md"
    >
      <Link to={`/products/${product.id}`} className="block">
        <ProductImage src={product.images?.[0]} alt={product.name} />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          {categoryName ? (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-800">
              {categoryName}
            </span>
          ) : null}
          {product.brand ? <span>{product.brand}</span> : null}
          <span>
            {product.baseQuantity} {product.unit}
          </span>
        </div>
        <h3 className="text-base font-semibold leading-snug text-slate-900">
          <Link
            to={`/products/${product.id}`}
            className="hover:text-emerald-700"
          >
            {product.name}
          </Link>
        </h3>
        <div className="mt-auto space-y-2 pt-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-lg font-bold text-emerald-900">
              {lowest ?? "No offers yet"}
            </span>
            {summary.hasDiscount ? (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                On offer
              </span>
            ) : null}
          </div>
          <p className="text-xs text-slate-600">
            {inStock
              ? `In stock at ${summary.inStockOfferCount} of ${summary.offerCount} store${summary.offerCount === 1 ? "" : "s"}`
              : summary.offerCount > 0
                ? "Currently out of stock"
                : "No store offers yet"}
          </p>
          <Link
            to={`/products/${product.id}`}
            className="inline-flex w-full items-center justify-center rounded-lg bg-emerald-700 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-800"
          >
            View offers
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
