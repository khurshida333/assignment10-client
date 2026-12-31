import { formatBdt, formatDiscountPercent } from "../../lib/currency.js";

export function PriceDisplay({
  regularPrice,
  discountedPrice,
  effectivePrice,
  discountPercent,
  size = "md",
}) {
  const hasDiscount =
    effectivePrice !== null &&
    effectivePrice !== undefined &&
    regularPrice !== null &&
    regularPrice !== undefined &&
    effectivePrice < regularPrice;
  const label = discountPercent
    ? formatDiscountPercent(discountPercent)
    : hasDiscount
      ? "Discounted price"
      : null;
  const priceClass = size === "lg" ? "text-3xl" : "text-lg";

  return (
    <div className="flex flex-wrap items-baseline gap-2">
      <span className={`font-bold text-emerald-900 ${priceClass}`}>
        {formatBdt(effectivePrice ?? discountedPrice ?? regularPrice) ??
          "Price unavailable"}
      </span>
      {hasDiscount ? (
        <>
          <span className="text-sm text-slate-500 line-through">
            {formatBdt(regularPrice)}
          </span>
          {label ? (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
              {label}
            </span>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
