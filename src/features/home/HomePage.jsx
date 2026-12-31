//client/src/features/home/HomePage.jsx
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";
import { CategoryCard } from "../../components/common/CategoryCard.jsx";
import { ProductCard } from "../../components/common/ProductCard.jsx";
import { StoreCard } from "../../components/common/StoreCard.jsx";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  NoticeBanner,
} from "../../components/feedback/StateViews.jsx";
import heroGroceryIllustration from "../../assets/hero-grocery.svg";
import { marketplaceApi } from "../../lib/api-client.js";

const HERO_ACCENTS = [
  "from-emerald-800 via-emerald-700 to-lime-600",
  "from-amber-700 via-orange-600 to-amber-500",
  "from-teal-800 via-emerald-800 to-green-700",
];

const BENEFITS = [
  {
    title: "Fresh and quality products",
    description:
      "Browse canonical grocery items with clear units and quantities.",
  },
  {
    title: "Affordable prices",
    description:
      "Compare effective prices across eligible active store offers.",
  },
  {
    title: "Multi-store cart & checkout",
    description:
      "Build a cart across stores, place a checkout, and track your orders.",
  },
  {
    title: "Backend-verified totals",
    description:
      "Item prices, reservations, and order totals are calculated on the server.",
  },
];

const STEPS = [
  "Search or filter the catalogue by category, brand, store, price, or availability.",
  "Open a product to review every eligible store offer and its regular or discounted price.",
  "Check compatible products in the comparison view before choosing a store.",
];

function Section({ id, title, subtitle, action, children }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.section
      id={id}
      aria-labelledby={`${id}-heading`}
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.25 }}
      className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id={`${id}-heading`}
            className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
          >
            {title}
          </h2>
          {subtitle ? (
            <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </motion.section>
  );
}

function ProductRow({ query, items, emptyTitle, emptyMessage }) {
  if (query.isPending) {
    return <LoadingState label="Loading products…" />;
  }
  if (query.isError) {
    return (
      <ErrorState
        message={query.error.message}
        onRetry={() => query.refetch()}
      />
    );
  }
  if (items.length === 0) {
    return <EmptyState title={emptyTitle} message={emptyMessage} />;
  }
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

function HeroSlider({ slides }) {
  const [active, setActive] = useState(0);
  const reduceMotion = useReducedMotion();
  const slide = slides[active] ?? slides[0];
  const accent = HERO_ACCENTS[active % HERO_ACCENTS.length];

  useEffect(() => {
    if (reduceMotion || slides.length < 2) return undefined;
    const timer = setInterval(() => {
      setActive((index) => (index + 1) % slides.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [reduceMotion, slides.length]);

  if (!slide) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="GreenBasket highlights"
      className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8"
    >
      <motion.div
        key={slide.id}
        initial={reduceMotion ? false : { opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.35 }}
        className={`relative overflow-hidden rounded-3xl bg-gradient-to-r ${accent} px-6 py-10 text-white shadow-lg sm:px-12 sm:py-16`}
      >
        <div className="relative z-10 max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-lime-100">
            {slide.eyebrow}
          </p>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-5xl">
            {slide.heading}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/90 sm:text-base">
            {slide.description}
          </p>
          <Link
            to={slide.ctaHref}
            className="mt-7 inline-flex items-center rounded-xl bg-white px-5 py-3 text-sm font-semibold text-emerald-900 hover:bg-lime-50"
          >
            {slide.ctaLabel} →
          </Link>
        </div>
        <div className="pointer-events-none absolute -right-8 -top-6 h-36 w-36 opacity-50 sm:right-5 sm:top-1/2 sm:h-64 sm:w-64 sm:-translate-y-1/2 sm:opacity-95">
          <img
            src={heroGroceryIllustration}
            alt="Fresh groceries in a reusable market bag"
            className="h-full w-full object-contain drop-shadow-xl"
          />
        </div>
      </motion.div>

      <div className="mt-4 flex items-center justify-between gap-4">
        <div
          className="flex items-center gap-2"
          role="tablist"
          aria-label="Slides"
        >
          {slides.map((item, index) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active === index}
              aria-label={`Show slide ${index + 1}: ${item.heading}`}
              onClick={() => setActive(index)}
              className={`h-2.5 rounded-full transition-all ${
                active === index
                  ? "w-8 bg-emerald-700"
                  : "w-2.5 bg-emerald-300 hover:bg-emerald-500"
              }`}
            />
          ))}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() =>
              setActive((index) => (index - 1 + slides.length) % slides.length)
            }
            aria-label="Previous slide"
            className="rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-sm font-medium text-emerald-900 hover:bg-emerald-50"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => setActive((index) => (index + 1) % slides.length)}
            aria-label="Next slide"
            className="rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-sm font-medium text-emerald-900 hover:bg-emerald-50"
          >
            →
          </button>
        </div>
      </div>
    </section>
  );
}

export function HomePage() {
  const homeQuery = useQuery({
    queryKey: ["home", "public"],
    queryFn: ({ signal }) => marketplaceApi.getHome({ signal }),
  });

  const multiStoreQuery = useQuery({
    queryKey: ["products", "multi-store-preview"],
    queryFn: ({ signal }) =>
      marketplaceApi.listProducts({ limit: 40, sort: "newest" }, { signal }),
  });

  const home = homeQuery.data?.data;
  const categories = home?.categories ?? [];
  const categoryNames = new Map(categories.map((item) => [item.id, item.name]));
  const multiStoreProducts = (multiStoreQuery.data?.data?.items ?? [])
    .filter((product) => product.offerSummary?.offerCount > 1)
    .slice(0, 4);
  const stores = home?.stores ?? [];

  return (
    <main id="main-content">
      <HeroSlider slides={home?.heroSlides ?? []} />

      <Section
        id="categories"
        title="Shop by category"
        subtitle="Choose a category to filter the full catalogue."
        action={
          <Link
            to="/shop"
            className="text-sm font-semibold text-emerald-700 hover:text-emerald-900"
          >
            View all products →
          </Link>
        }
      >
        {homeQuery.isPending ? (
          <LoadingState label="Loading categories…" />
        ) : homeQuery.isError ? (
          <ErrorState
            message={homeQuery.error.message}
            onRetry={() => homeQuery.refetch()}
          />
        ) : categories.length === 0 ? (
          <EmptyState
            title="No active categories yet"
            message="Categories will appear here once they are added to the catalogue."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {categories.map((category) => (
              <CategoryCard key={category.id} category={category} />
            ))}
          </div>
        )}
      </Section>

      <Section
        id="featured"
        title="Featured products"
        subtitle="Products with featured active store offers, loaded from the catalogue."
        action={
          <Link
            to="/shop?featured=true"
            className="text-sm font-semibold text-emerald-700 hover:text-emerald-900"
          >
            See all featured →
          </Link>
        }
      >
        <ProductRow
          query={homeQuery}
          items={home?.featuredProducts ?? []}
          emptyTitle="No featured products yet"
          emptyMessage="Featured store offers will show here when they are available."
        />
      </Section>

      <Section
        id="special-offers"
        title="Special offers"
        subtitle="Products with active discounts on eligible store offers."
        action={
          <Link
            to="/shop?discounted=true"
            className="text-sm font-semibold text-emerald-700 hover:text-emerald-900"
          >
            See all offers →
          </Link>
        }
      >
        <ProductRow
          query={homeQuery}
          items={home?.specialOffers ?? []}
          emptyTitle="No discounted products yet"
          emptyMessage="Products with active store discounts will appear here."
        />
      </Section>

      <Section
        id="compare-teaser"
        title="Compare prices across stores"
        subtitle="Open any product with multiple offers to see equivalent products and store prices."
      >
        {multiStoreQuery.isPending ? (
          <LoadingState label="Loading comparison picks…" />
        ) : multiStoreQuery.isError ? (
          <ErrorState
            message={multiStoreQuery.error.message}
            onRetry={() => multiStoreQuery.refetch()}
          />
        ) : multiStoreProducts.length === 0 ? (
          <EmptyState
            title="Multi-store offers are coming soon"
            message="Products available from more than one active store will appear here."
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {multiStoreProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                categoryName={categoryNames.get(product.categoryId)}
              />
            ))}
          </div>
        )}
      </Section>

      <Section id="why-us" title="Why choose GreenBasket?">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((benefit) => (
            <article
              key={benefit.title}
              className="rounded-2xl border border-emerald-100 bg-white p-5"
            >
              <h3 className="font-semibold text-emerald-900">
                {benefit.title}
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                {benefit.description}
              </p>
            </article>
          ))}
        </div>
      </Section>

      <Section
        id="stores"
        title="Browse grocery stores"
        subtitle="Active stores on GreenBasket, sorted by name."
      >
        {homeQuery.isPending ? (
          <LoadingState label="Loading stores…" />
        ) : homeQuery.isError ? (
          <ErrorState
            message={homeQuery.error.message}
            onRetry={() => homeQuery.refetch()}
          />
        ) : stores.length === 0 ? (
          <EmptyState
            title="No active stores yet"
            message="Active grocery stores will appear here once onboarded."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stores.map((store) => (
              <StoreCard key={store.id} store={store} />
            ))}
          </div>
        )}
      </Section>

      <Section id="how-it-works" title="How GreenBasket works">
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li
              key={step}
              className="rounded-2xl border border-emerald-100 bg-white p-5"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-700 text-sm font-bold text-white">
                {index + 1}
              </span>
              <p className="mt-3 text-sm text-slate-700">{step}</p>
            </li>
          ))}
        </ol>
        <NoticeBanner className="mt-6">
          Browse products, compare store offers, and manage your cart,
          checkouts, and orders directly from the app. Reviews, AI planning, and
          newsletter subscriptions are coming in later updates.
        </NoticeBanner>
      </Section>
    </main>
  );
}
