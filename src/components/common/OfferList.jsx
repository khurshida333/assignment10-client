import { formatBdt, formatDiscountPercent } from "../../lib/currency.js";

export function OfferList({ offers, onAddToCart, addingOfferId }) {
  if (!offers || offers.length === 0) {
    return (
      <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
        No eligible offers are currently available for this product.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {offers.map((offer) => (
        <li
          key={offer.id}
          className="flex flex-col gap-3 rounded-xl border border-emerald-100 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-3">
            {offer.store.logoUrl ? (
              <img
                src={offer.store.logoUrl}
                alt={`${offer.store.name} logo`}
                loading="lazy"
                className="h-10 w-10 rounded-lg object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-lg"
              >
                🏪
              </span>
            )}
            <div>
              <p className="font-semibold text-slate-900">{offer.store.name}</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {offer.isLowestPrice ? (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-900">
                    {offer.isUniqueLowestPrice
                      ? "Lowest price"
                      : "Tied lowest price"}
                  </span>
                ) : null}
                {offer.isFeatured ? (
                  <span className="rounded-full bg-lime-100 px-2 py-0.5 text-xs font-semibold text-lime-900">
                    Featured offer
                  </span>
                ) : null}
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    offer.inStock
                      ? "bg-emerald-50 text-emerald-800"
                      : "bg-rose-50 text-rose-800"
                  }`}
                >
                  {offer.inStock ? "In stock" : "Out of stock"}
                </span>
              </div>
            </div>
          </div>

          <div className="sm:text-right">
            <p className="text-xl font-bold text-emerald-900">
              {formatBdt(offer.effectivePrice) ?? "Price unavailable"}
            </p>
            {offer.effectivePrice < offer.regularPrice ? (
              <p className="text-xs text-slate-500">
                Regular{" "}
                <span className="line-through">
                  {formatBdt(offer.regularPrice)}
                </span>{" "}
                {formatDiscountPercent(offer.discountPercent) ? (
                  <span className="ml-1 font-semibold text-amber-800">
                    {formatDiscountPercent(offer.discountPercent)}
                  </span>
                ) : null}
              </p>
            ) : (
              <p className="text-xs text-slate-500">Regular price</p>
            )}
            {typeof offer.priceAdvantagePercent === "number" &&
            offer.priceAdvantagePercent > 0 ? (
              <p className="mt-1 text-xs font-medium text-emerald-700">
                {offer.priceAdvantagePercent.toFixed(1)}% less than the next
                cheapest store
              </p>
            ) : null}
            {onAddToCart && offer.inStock ? (
              <button
                type="button"
                disabled={addingOfferId === offer.id}
                onClick={() => onAddToCart(offer)}
                className="mt-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                {addingOfferId === offer.id ? "Adding…" : "Add to cart"}
              </button>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
