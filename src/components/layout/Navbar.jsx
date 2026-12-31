// client/src/components/layout/Navbar.jsx
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { customerApi } from "../../lib/api-client.js";

const navLinkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? "bg-emerald-700 text-white"
      : "text-emerald-950 hover:bg-emerald-100"
  }`;

function BasketIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-5 w-5"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 10h18l-1.5 9h-15L3 10Zm3 0 3-6m9 6-3-6M9 14v3m6-3v3"
      />
    </svg>
  );
}

function NotificationBadge({ count }) {
  if (count <= 0) return null;
  return (
    <span className="ml-1.5 inline-flex items-center rounded-full bg-amber-500 px-1.5 py-0.5 text-xs font-bold text-white">
      {count}
    </span>
  );
}

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const meQuery = useQuery({
    queryKey: ["auth", "me"],
    queryFn: ({ signal }) => customerApi.getCurrentUser({ signal }),
    retry: false,
    staleTime: 60_000,
  });

  const user = meQuery.data?.data?.user ?? null;
  const roles = Array.isArray(user?.roles) ? user.roles : [];
  const isAdmin = roles.includes("admin");
  const isStoreManager = roles.includes("store_manager");
  const isCustomer =
    roles.includes("customer") || (!isAdmin && !isStoreManager);

  const notificationsQuery = useQuery({
    queryKey: ["notifications"],
    queryFn: ({ signal }) => customerApi.listNotifications({ signal }),
    enabled: Boolean(user),
    refetchInterval: 30_000,
    retry: false,
  });
  const unreadCount = notificationsQuery.data?.data?.unreadCount ?? 0;

  const logoutMutation = useMutation({
    mutationFn: () => customerApi.logout(),
    onSuccess: () => {
      queryClient.clear();
      setMenuOpen(false);
      navigate("/", { replace: true });
    },
  });

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-emerald-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={closeMenu}
          className="flex items-center gap-2 text-lg font-bold tracking-tight text-emerald-900"
        >
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white"
          >
            <BasketIcon />
          </span>
          GreenBasket
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 md:flex"
        >
          <NavLink to="/" end className={navLinkClass} onClick={closeMenu}>
            Home
          </NavLink>
          <NavLink to="/shop" className={navLinkClass} onClick={closeMenu}>
            Shop
          </NavLink>
          <NavLink to="/stores" className={navLinkClass} onClick={closeMenu}>
            Stores
          </NavLink>

          {user ? (
            <>
              {isCustomer ? (
                <>
                  <NavLink
                    to="/checkouts"
                    className={navLinkClass}
                    onClick={closeMenu}
                  >
                    Orders
                  </NavLink>
                  <NavLink
                    to="/wishlist"
                    className={navLinkClass}
                    onClick={closeMenu}
                  >
                    Wishlist
                  </NavLink>
                  {!isStoreManager ? (
                    <NavLink
                      to="/become-seller"
                      className={navLinkClass}
                      onClick={closeMenu}
                    >
                      Become Seller
                    </NavLink>
                  ) : null}
                </>
              ) : null}

              <NavLink
                to="/notifications"
                className={navLinkClass}
                onClick={closeMenu}
              >
                Notifications
                <NotificationBadge count={unreadCount} />
              </NavLink>

              <NavLink
                to="/profile"
                className={navLinkClass}
                onClick={closeMenu}
              >
                Profile
              </NavLink>

              {isStoreManager ? (
                <NavLink
                  to="/manager"
                  className={navLinkClass}
                  onClick={closeMenu}
                >
                  Store Dashboard
                </NavLink>
              ) : null}

              {isAdmin ? (
                <>
                  <NavLink
                    to="/admin"
                    end
                    className={navLinkClass}
                    onClick={closeMenu}
                  >
                    Admin Dashboard
                  </NavLink>
                  <NavLink
                    to="/admin/seller-applications"
                    className={navLinkClass}
                    onClick={closeMenu}
                  >
                    Seller Queue
                  </NavLink>
                </>
              ) : null}
            </>
          ) : null}

          <div className="ml-4 flex items-center gap-2">
            {!user || isCustomer ? (
              <Link
                to="/cart"
                onClick={closeMenu}
                aria-label="Cart"
                className="relative rounded-lg border border-emerald-200 p-2 text-emerald-900 hover:bg-emerald-50"
              >
                <BasketIcon />
              </Link>
            ) : null}

            {user ? (
              <>
                <span className="max-w-[140px] truncate px-2 text-sm font-medium text-emerald-950">
                  {user.name}
                </span>
                <button
                  type="button"
                  disabled={logoutMutation.isPending}
                  onClick={() => logoutMutation.mutate()}
                  className="rounded-lg border border-emerald-200 px-3 py-2 text-sm font-medium text-emerald-900 hover:bg-emerald-50 disabled:opacity-60"
                >
                  {logoutMutation.isPending ? "Signing out…" : "Logout"}
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-emerald-900 hover:bg-emerald-50"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={closeMenu}
                  className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-800"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </nav>

        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((open) => !open)}
          className="rounded-lg border border-emerald-200 p-2 text-emerald-900 md:hidden"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-5 w-5"
          >
            {menuOpen ? (
              <path strokeLinecap="round" d="m6 6 12 12M18 6 6 18" />
            ) : (
              <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </div>

      {menuOpen ? (
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          className="border-t border-emerald-100 bg-white px-4 pb-4 pt-2 md:hidden"
        >
          <div className="flex flex-col gap-1">
            <NavLink to="/" end className={navLinkClass} onClick={closeMenu}>
              Home
            </NavLink>
            <NavLink to="/shop" className={navLinkClass} onClick={closeMenu}>
              Shop
            </NavLink>
            <NavLink to="/stores" className={navLinkClass} onClick={closeMenu}>
              Stores
            </NavLink>

            {!user || isCustomer ? (
              <NavLink to="/cart" className={navLinkClass} onClick={closeMenu}>
                Cart and checkout
              </NavLink>
            ) : null}

            {user ? (
              <>
                {isCustomer ? (
                  <>
                    <NavLink
                      to="/checkouts"
                      className={navLinkClass}
                      onClick={closeMenu}
                    >
                      Orders
                    </NavLink>
                    <NavLink
                      to="/wishlist"
                      className={navLinkClass}
                      onClick={closeMenu}
                    >
                      Wishlist
                    </NavLink>
                    {!isStoreManager ? (
                      <NavLink
                        to="/become-seller"
                        className={navLinkClass}
                        onClick={closeMenu}
                      >
                        Become Seller
                      </NavLink>
                    ) : null}
                  </>
                ) : null}

                <NavLink
                  to="/notifications"
                  className={navLinkClass}
                  onClick={closeMenu}
                >
                  Notifications
                  <NotificationBadge count={unreadCount} />
                </NavLink>

                <NavLink
                  to="/profile"
                  className={navLinkClass}
                  onClick={closeMenu}
                >
                  Profile
                </NavLink>

                {isStoreManager ? (
                  <NavLink
                    to="/manager"
                    className={navLinkClass}
                    onClick={closeMenu}
                  >
                    Store Dashboard
                  </NavLink>
                ) : null}

                {isAdmin ? (
                  <>
                    <NavLink
                      to="/admin"
                      end
                      className={navLinkClass}
                      onClick={closeMenu}
                    >
                      Admin Dashboard
                    </NavLink>
                    <NavLink
                      to="/admin/seller-applications"
                      className={navLinkClass}
                      onClick={closeMenu}
                    >
                      Seller Queue
                    </NavLink>
                  </>
                ) : null}

                <button
                  type="button"
                  disabled={logoutMutation.isPending}
                  onClick={() => logoutMutation.mutate()}
                  className="rounded-lg px-3 py-2 text-left text-sm font-medium text-emerald-950 hover:bg-emerald-100 disabled:opacity-60"
                >
                  {logoutMutation.isPending
                    ? "Signing out…"
                    : `Logout (${user.name})`}
                </button>
              </>
            ) : (
              <>
                <NavLink
                  to="/login"
                  className={navLinkClass}
                  onClick={closeMenu}
                >
                  Login
                </NavLink>
                <NavLink
                  to="/register"
                  className={navLinkClass}
                  onClick={closeMenu}
                >
                  Register
                </NavLink>
              </>
            )}
          </div>
        </nav>
      ) : null}
    </header>
  );
}