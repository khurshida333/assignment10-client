<!-- client/README.md -->

# GreenBasket Client

React 19 + Vite 8 public marketplace frontend for GreenBasket (Stages 5–6: Catalogue, Public Marketplace, and customer checkout). It consumes the real backend APIs with no hardcoded catalogue or checkout prices.

## Requirements

- Node.js 22 or newer
- npm
- A running GreenBasket API server (`server/`) and MongoDB deployment; for local catalogue data, run `npm run seed:dev` in `server/` first

## Setup

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

Vite serves the app at `http://localhost:5173` and proxies `/api` requests to `VITE_API_PROXY_TARGET` (`http://localhost:4000` by default). Start the backend with `npm run dev` from `server/` and seed development data with `npm run seed:dev`.

## Environment variables

All `VITE_*` variables are embedded in the client bundle at build time. Never put secrets in them.

| Variable                | Description                                                                                               | Default                 |
| ----------------------- | --------------------------------------------------------------------------------------------------------- | ----------------------- |
| `VITE_API_BASE_URL`     | Base URL for API requests; `/api/v1` uses the Vite dev proxy or a same-origin reverse proxy in production | `/api/v1`               |
| `VITE_API_PROXY_TARGET` | Backend origin proxied by Vite for `/api` requests during `npm run dev`                                   | `http://localhost:4000` |

For a deployed frontend on a separate origin, set `VITE_API_BASE_URL` to the deployed API base URL (for example `https://api.example.com/api/v1`) and ensure the server's `CORS_ALLOWED_ORIGINS` includes the frontend origin. See `server/README.md` and `server/.env.example` for backend configuration.

## Scripts

| Script                 | Purpose                                             |
| ---------------------- | --------------------------------------------------- |
| `npm run dev`          | Start the Vite development server                   |
| `npm run build`        | Create a production bundle in `dist/`               |
| `npm run preview`      | Serve the production bundle locally                 |
| `npm test`             | Run Vitest + React Testing Library tests once       |
| `npm run lint`         | Run ESLint                                          |
| `npm run format`       | Format with Prettier                                |
| `npm run format:check` | Check formatting without changing files             |
| `npm run check`        | Lint, formatting check, tests, and production build |

## Implemented public routes

| Route                    | Page                                                                                                                                   | Backend data                                                                           |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `/`                      | Homepage: backend-provided hero slides, featured products, special offers, shop by category, store discovery, comparison highlights    | `GET /home`, `GET /products` (comparison preview)                                      |
| `/shop`                  | Search, category/store/brand/price/availability/discount/featured filters, sorting, pagination; URL-synced via `react-hook-form` + Zod | `GET /categories`, `GET /stores`, `GET /products`                                      |
| `/products/:productId`   | Canonical product details, eligible store offers with verified prices and stock, compatible-product comparison panel                   | `GET /products/:productId`, `GET /categories`, `GET /products/:productId/compare`      |
| `/stores`                | Active store listing with sorting and pagination                                                                                       | `GET /stores`                                                                          |
| `/stores/:storeId`       | Active store detail and store product discovery with sorting and pagination                                                            | `GET /stores/:storeId`, `GET /products?storeId=...`                                    |
| `/login`                 | Customer email/password sign-in and CSRF-session bootstrap                                                                             | `POST /auth/login`, `GET /auth/me`                                                     |
| `/cart`                  | Owner-scoped live cart with quantity/removal controls                                                                                  | `GET /cart`, `PATCH /cart/items/:storeProductId`, `DELETE /cart/items/:storeProductId` |
| `/checkout`              | Validated delivery address, server quote grouped by store, final unpaid checkout confirmation                                          | `POST /checkouts/quote`, `POST /checkouts`                                             |
| `/checkouts`             | Customer checkout history                                                                                                              | `GET /checkouts`                                                                       |
| `/checkouts/:checkoutId` | Parent checkout summary and child-order navigation                                                                                     | `GET /checkouts/:checkoutId`                                                           |
| `/orders/:orderId`       | Store-specific order snapshot/status and eligible pending cancellation                                                                 | `GET /orders/:orderId`, `POST /orders/:orderId/cancel`                                 |
| `*`                      | Not-found page with navigation back to the shop                                                                                        | —                                                                                      |

The homepage consumes the consolidated public `GET /home` contract (see `API_SPEC.md` §7.3), which supplies the hero slides and bounded category, featured-product, special-offer, and store sections from the same public presenters used by the catalogue APIs. The separate comparison preview still uses `GET /products`; other sections refresh together from the homepage query.

## Architecture

- `src/app/App.jsx` — BrowserRouter, shared shell (`SiteHeader`, `SiteFooter`), route table, and global loading/error boundaries.
- `src/lib/api-client.js` — centralized credentialed `fetch` wrapper with strict success-envelope validation, safe backend errors, and in-memory CSRF-token handling for customer cart/checkout mutations. `getProduct` normalizes the backend's `{ product, offers }` detail envelope.
- `src/lib/currency.js` — integer poisha to BDT formatting (`16400` → `৳164.00`).
- `src/lib/query-params.js` and `src/lib/validation.js` — allow-listed shop query parameters and Zod form validation.
- `src/components/` — product/category/store cards, offer list, and loading/empty/error/notice state views.
- `src/features/` — homepage, catalogue, product comparison, stores, customer sign-in, cart, checkout, checkout history, and order detail.
- Tailwind CSS v4 with theme tokens in `src/styles/index.css`; Motion animations respect `useReducedMotion()` and `MotionConfig reducedMotion="always"` in tests.

The Stage 6 customer flow adds sign-in, cart, checkout quote/confirmation, parent/child order views, and pending-order cancellation. Payment is deliberately not simulated; checkout records remain unpaid until Phase 7. Coupons are explicitly deferred for Stage 6 and supplied codes are rejected. Registration, wishlist, newsletter, reviews, AI planning, Store Manager tools, and Admin dashboards remain out of scope.

## Testing

```bash
npm test
npm run check
```

Vitest runs in jsdom with `@testing-library/react`, `@testing-library/user-event`, and `@testing-library/jest-dom`. Tests cover the centralized API client and CSRF header, currency/query helpers, the multi-store checkout review/confirmation flow, route-level integration, and the public marketplace journey (homepage → filtered shop → product details → comparison → stores). `src/tests/setup.js` provides `matchMedia`, `ResizeObserver`, and `IntersectionObserver` stubs needed by Motion and jsdom.

Production build output is written to `client/dist/` and emits a chunk-size advisory for the bundled React/Motion vendor code; the build still succeeds.
