import { Link } from "react-router-dom";

export function StoreCard({ store }) {
  return (
    <article className="flex flex-col rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3">
        {store.logoUrl ? (
          <img
            src={store.logoUrl}
            alt={`${store.name} logo`}
            loading="lazy"
            className="h-12 w-12 rounded-xl object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-xl"
          >
            🏪
          </span>
        )}
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            <Link to={`/stores/${store.id}`} className="hover:text-emerald-700">
              {store.name}
            </Link>
          </h3>
          <p className="text-xs text-slate-500">{store.slug}</p>
        </div>
      </div>
      <p className="mt-3 line-clamp-3 flex-1 text-sm text-slate-600">
        {store.description || "Active grocery store on GreenBasket."}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          to={`/stores/${store.id}`}
          className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-50"
        >
          Store details
        </Link>
        <Link
          to={`/shop?storeId=${store.id}`}
          className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
        >
          Browse products
        </Link>
      </div>
    </article>
  );
}
