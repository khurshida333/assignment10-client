import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-emerald-100 bg-emerald-950 text-emerald-50">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <p className="text-lg font-bold">GreenBasket</p>
          <p className="mt-2 text-sm text-emerald-200">
            A multi-vendor grocery marketplace where you can compare equivalent
            products across active stores using backend-verified prices.
          </p>
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
            Explore
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-emerald-200">
            <li>
              <Link to="/" className="hover:text-white">
                Home
              </Link>
            </li>
            <li>
              <Link to="/shop" className="hover:text-white">
                Shop all products
              </Link>
            </li>
            <li>
              <Link to="/stores" className="hover:text-white">
                Grocery stores
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
            Support and contact
          </h2>
          <p className="mt-3 text-sm text-emerald-200">
            Customer support and contact channels will be available in a later
            release.
          </p>
          <p className="mt-2 text-sm text-emerald-200">
            Social links coming soon.
          </p>
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
            Newsletter
          </h2>
          <p className="mt-3 text-sm text-emerald-200">
            Newsletter subscription is not available yet.
          </p>
          <button
            type="button"
            disabled
            className="mt-3 rounded-lg border border-emerald-700 px-3 py-2 text-xs text-emerald-300 opacity-70"
          >
            Subscribe (coming soon)
          </button>
        </div>
      </div>

      <div className="border-t border-emerald-900 px-4 py-5 text-center text-xs text-emerald-300">
        © {new Date().getFullYear()} GreenBasket. All rights reserved.
      </div>
    </footer>
  );
}
