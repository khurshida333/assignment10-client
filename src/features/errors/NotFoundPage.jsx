import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <main
      id="main-content"
      className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center"
    >
      <p className="text-6xl font-extrabold text-emerald-700">404</p>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">
        We could not find that page
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        The link may be out of date, or the product or store may no longer be
        available.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          to="/"
          className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          Home
        </Link>
        <Link
          to="/shop"
          className="rounded-lg border border-emerald-200 px-4 py-2 text-sm font-semibold text-emerald-900 hover:bg-emerald-50"
        >
          Shop
        </Link>
      </div>
    </main>
  );
}
