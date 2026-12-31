import { Link } from "react-router-dom";

export function CategoryCard({ category }) {
  return (
    <Link
      to={`/shop?categoryId=${category.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm transition-shadow hover:shadow-md"
    >
      {category.image ? (
        <img
          src={category.image}
          alt={category.name}
          loading="lazy"
          className="h-32 w-full object-cover transition-transform group-hover:scale-105"
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex h-32 w-full items-center justify-center bg-gradient-to-br from-lime-100 to-emerald-200 text-4xl"
        >
          🧺
        </div>
      )}
      <div className="p-4">
        <h3 className="font-semibold text-slate-900 group-hover:text-emerald-700">
          {category.name}
        </h3>
        {category.description ? (
          <p className="mt-1 line-clamp-2 text-xs text-slate-600">
            {category.description}
          </p>
        ) : null}
        <span className="mt-3 inline-block text-xs font-semibold text-emerald-700">
          Browse category →
        </span>
      </div>
    </Link>
  );
}
