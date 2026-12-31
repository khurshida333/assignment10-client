import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { App } from "../app/App.jsx";
import { queryClient } from "../app/queryClient.js";
import { marketplaceApi } from "../lib/api-client.js";

vi.mock("../lib/api-client.js", () => ({
  marketplaceApi: {
    getHome: vi.fn(),
    listCategories: vi.fn(),
    getCategory: vi.fn(),
    listStores: vi.fn(),
    getStore: vi.fn(),
    listProducts: vi.fn(),
    getProduct: vi.fn(),
    compareProduct: vi.fn(),
  },
}));

const CATEGORY_IDS = {
  oil: "60c72b2f9b1d8b2d88f10001",
  rice: "60c72b2f9b1d8b2d88f10002",
};
const STORE_IDS = {
  greenValley: "60c72b2f9b1d8b2d88f10003",
  cityFresh: "60c72b2f9b1d8b2d88f10004",
};
const PRODUCT_IDS = {
  freshDropOil: "60c72b2f9b1d8b2d88f10005",
  goldenSunOil: "60c72b2f9b1d8b2d88f10006",
  basmatiRice: "60c72b2f9b1d8b2d88f10007",
};
const COMPARISON_GROUP_ID = "60c72b2f9b1d8b2d88f10009";

const categories = [
  {
    id: CATEGORY_IDS.oil,
    name: "Cooking Oil",
    slug: "cooking-oil",
    description: "Everyday cooking oils",
    image: null,
    parentId: null,
    isActive: true,
    sortOrder: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: CATEGORY_IDS.rice,
    name: "Rice and Grains",
    slug: "rice-and-grains",
    description: "Rice and grains",
    image: null,
    parentId: null,
    isActive: true,
    sortOrder: 2,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

const stores = [
  {
    id: STORE_IDS.greenValley,
    name: "Green Valley Grocery",
    slug: "green-valley-grocery",
    description: "Fresh produce and essentials",
    logoUrl: null,
    bannerUrl: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: STORE_IDS.cityFresh,
    name: "City Fresh Market",
    slug: "city-fresh-market",
    description: "Neighborhood groceries",
    logoUrl: null,
    bannerUrl: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

function makeOffer({
  id,
  productId,
  store,
  regularPrice,
  discountedPrice = null,
  inStock = true,
  isFeatured = false,
}) {
  const effectivePrice = discountedPrice ?? regularPrice;
  return {
    id,
    productId,
    store,
    regularPrice,
    discountedPrice,
    effectivePrice,
    discountPercent: discountedPrice
      ? Math.round(((regularPrice - discountedPrice) / regularPrice) * 1000) /
        10
      : 0,
    inStock,
    isFeatured,
    isLowestPrice: false,
    isUniqueLowestPrice: false,
    nextCheapestPrice: null,
    priceDifferenceAmount: null,
    priceAdvantagePercent: null,
  };
}

const storeSummaryA = {
  id: stores[0].id,
  name: stores[0].name,
  slug: stores[0].slug,
  logoUrl: null,
};
const storeSummaryB = {
  id: stores[1].id,
  name: stores[1].name,
  slug: stores[1].slug,
  logoUrl: null,
};

const offersByProduct = {
  [PRODUCT_IDS.freshDropOil]: [
    makeOffer({
      id: "60c72b2f9b1d8b2d88f10010",
      productId: PRODUCT_IDS.freshDropOil,
      store: storeSummaryA,
      regularPrice: 18000,
      discountedPrice: 16400,
      isFeatured: true,
    }),
    makeOffer({
      id: "60c72b2f9b1d8b2d88f10011",
      productId: PRODUCT_IDS.freshDropOil,
      store: storeSummaryB,
      regularPrice: 18500,
    }),
  ],
  [PRODUCT_IDS.goldenSunOil]: [
    makeOffer({
      id: "60c72b2f9b1d8b2d88f10012",
      productId: PRODUCT_IDS.goldenSunOil,
      store: storeSummaryB,
      regularPrice: 18000,
    }),
  ],
  [PRODUCT_IDS.basmatiRice]: [
    makeOffer({
      id: "60c72b2f9b1d8b2d88f10013",
      productId: PRODUCT_IDS.basmatiRice,
      store: storeSummaryA,
      regularPrice: 14500,
      discountedPrice: 13200,
      isFeatured: true,
    }),
  ],
};

// Mirror the backend's in-stock offer ranking analytics.
Object.values(offersByProduct).forEach((offers) => {
  const inStockPrices = offers
    .filter((offer) => offer.inStock)
    .map((offer) => offer.effectivePrice)
    .sort((a, b) => a - b);
  offers.forEach((offer) => {
    const isLowestPrice =
      offer.inStock && inStockPrices[0] === offer.effectivePrice;
    const nextCheapestPrice =
      inStockPrices.find((price) => price > offer.effectivePrice) ?? null;
    const priceDifferenceAmount =
      nextCheapestPrice !== null
        ? nextCheapestPrice - offer.effectivePrice
        : null;
    offer.isLowestPrice = isLowestPrice;
    offer.isUniqueLowestPrice =
      isLowestPrice &&
      inStockPrices.filter((price) => price === offer.effectivePrice).length ===
        1;
    offer.nextCheapestPrice = nextCheapestPrice;
    offer.priceDifferenceAmount = priceDifferenceAmount;
    offer.priceAdvantagePercent =
      priceDifferenceAmount !== null && isLowestPrice
        ? Math.round((priceDifferenceAmount / nextCheapestPrice) * 1000) / 10
        : null;
  });
});

function makeProduct({
  id,
  name,
  slug,
  brand,
  categoryId,
  comparisonGroupId = null,
}) {
  const offers = offersByProduct[id] ?? [];
  const inStockOffers = offers.filter((offer) => offer.inStock);
  return {
    id,
    name,
    slug,
    brand,
    description: `${name} from ${brand}.`,
    categoryId,
    unit: categoryId === CATEGORY_IDS.oil ? "litre" : "kg",
    baseQuantity: 1,
    images: [],
    comparisonGroupId,
    attributes: { variant: "standard" },
    isActive: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    offerSummary: {
      offerCount: offers.length,
      inStockOfferCount: inStockOffers.length,
      lowestEffectivePrice: inStockOffers.length
        ? Math.min(...inStockOffers.map((offer) => offer.effectivePrice))
        : null,
      hasDiscount: inStockOffers.some(
        (offer) => offer.discountedPrice !== null,
      ),
    },
  };
}

const products = [
  makeProduct({
    id: PRODUCT_IDS.freshDropOil,
    name: "Sunflower Cooking Oil 1L",
    slug: "freshdrop-sunflower-cooking-oil-1l",
    brand: "FreshDrop",
    categoryId: CATEGORY_IDS.oil,
    comparisonGroupId: COMPARISON_GROUP_ID,
  }),
  makeProduct({
    id: PRODUCT_IDS.goldenSunOil,
    name: "Golden Sun Cooking Oil 1L",
    slug: "golden-sun-cooking-oil-1l",
    brand: "Golden Sun",
    categoryId: CATEGORY_IDS.oil,
    comparisonGroupId: COMPARISON_GROUP_ID,
  }),
  makeProduct({
    id: PRODUCT_IDS.basmatiRice,
    name: "Basmati Rice 1kg",
    slug: "aroma-fields-basmati-rice-1kg",
    brand: "Aroma Fields",
    categoryId: CATEGORY_IDS.rice,
  }),
];

function listResponse(items, params = {}) {
  const page = Number(params.page ?? 1);
  const limit = Number(params.limit ?? 12);
  const start = (page - 1) * limit;
  return {
    success: true,
    data: { items: items.slice(start, start + limit) },
    meta: {
      pagination: {
        page,
        limit,
        totalItems: items.length,
        totalPages: Math.max(1, Math.ceil(items.length / limit)),
        hasNextPage: start + limit < items.length,
        hasPreviousPage: page > 1,
      },
    },
  };
}

function filterProducts(params = {}) {
  const q = params.q?.toLowerCase();
  return products.filter((product) => {
    const offers = offersByProduct[product.id] ?? [];
    if (q && !`${product.name} ${product.brand}`.toLowerCase().includes(q)) {
      return false;
    }
    if (params.categoryId && product.categoryId !== params.categoryId) {
      return false;
    }
    if (params.brand && product.brand !== params.brand) {
      return false;
    }
    if (
      params.storeId &&
      !offers.some((offer) => offer.store.id === params.storeId)
    ) {
      return false;
    }
    if (params.inStock !== undefined) {
      if (
        !offers.some(
          (offer) =>
            offer.inStock ===
            (params.inStock === "true" || params.inStock === true),
        )
      ) {
        return false;
      }
    }
    if (params.discounted !== undefined) {
      const wantsDiscount =
        params.discounted === "true" || params.discounted === true;
      const hasDiscount = offers.some(
        (offer) =>
          offer.discountedPrice !== null &&
          offer.discountedPrice < offer.regularPrice,
      );
      if (wantsDiscount !== hasDiscount) return false;
    }
    if (params.featured !== undefined) {
      const wantsFeatured =
        params.featured === "true" || params.featured === true;
      const isFeatured = offers.some((offer) => offer.isFeatured === true);
      if (wantsFeatured !== isFeatured) return false;
    }
    return true;
  });
}

function sortProducts(items, sort) {
  const sorted = [...items];
  if (sort === "name_asc") {
    return sorted.sort((a, b) => a.name.localeCompare(b.name));
  }
  if (sort === "price_asc") {
    return sorted.sort(
      (a, b) =>
        (a.offerSummary.lowestEffectivePrice ?? Infinity) -
        (b.offerSummary.lowestEffectivePrice ?? Infinity),
    );
  }
  return sorted;
}

function renderAt(path) {
  window.history.pushState({}, "", path);
  return render(
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="always">
        <App />
      </MotionConfig>
    </QueryClientProvider>,
  );
}

describe("End-to-end public marketplace journey", () => {
  beforeEach(() => {
    queryClient.clear();
    vi.mocked(marketplaceApi.getHome).mockResolvedValue({
      success: true,
      data: {
        heroSlides: [
          {
            id: "compare-prices",
            eyebrow: "Compare before you buy",
            heading: "Everyday groceries, clearer prices",
            description: "Compare active store offers.",
            imageUrl: null,
            icon: "🥦",
            ctaLabel: "Shop now",
            ctaHref: "/shop",
          },
          {
            id: "special-offers",
            eyebrow: "Special offers",
            heading: "Spot real discounts on pantry staples",
            description: "Browse active discounts.",
            imageUrl: null,
            icon: "🏷️",
            ctaLabel: "Shop now",
            ctaHref: "/shop?discounted=true",
          },
          {
            id: "local-stores",
            eyebrow: "Active grocery stores",
            heading: "Explore trusted neighborhood stores",
            description: "Find active stores.",
            imageUrl: null,
            icon: "🛒",
            ctaLabel: "Shop now",
            ctaHref: "/stores",
          },
        ],
        categories,
        featuredProducts: sortProducts(
          filterProducts({ featured: "true" }),
          "price_asc",
        ).slice(0, 8),
        specialOffers: sortProducts(
          filterProducts({ discounted: "true" }),
          "price_asc",
        ).slice(0, 8),
        stores: [...stores]
          .sort((a, b) => a.name.localeCompare(b.name))
          .slice(0, 6),
      },
    });
    vi.mocked(marketplaceApi.listCategories).mockResolvedValue(
      listResponse(categories),
    );
    vi.mocked(marketplaceApi.listStores).mockImplementation(
      async (params = {}) => {
        const sorted = [...stores].sort((a, b) =>
          params.sort === "name_desc"
            ? b.name.localeCompare(a.name)
            : a.name.localeCompare(b.name),
        );
        return listResponse(sorted, params);
      },
    );
    vi.mocked(marketplaceApi.getStore).mockImplementation(async (storeId) => ({
      success: true,
      data: { store: stores.find((item) => item.id === storeId) },
    }));
    vi.mocked(marketplaceApi.listProducts).mockImplementation(
      async (params = {}) =>
        listResponse(sortProducts(filterProducts(params), params.sort), params),
    );
    // Mirror the real backend envelope: data: { product, offers }.
    vi.mocked(marketplaceApi.getProduct).mockImplementation(
      async (productId) => {
        const product = products.find((item) => item.id === productId);
        return {
          success: true,
          data: { product, offers: offersByProduct[productId] ?? [] },
        };
      },
    );
    vi.mocked(marketplaceApi.compareProduct).mockResolvedValue({
      success: true,
      data: {
        anchor: {
          ...products[0],
          offers: offersByProduct[PRODUCT_IDS.freshDropOil],
        },
        products: [
          {
            ...products[1],
            offers: offersByProduct[PRODUCT_IDS.goldenSunOil],
          },
        ],
      },
    });
  });

  it("moves from homepage to filtered shop, product details, comparison, and store discovery", async () => {
    const user = userEvent.setup();
    renderAt("/");

    // Homepage sections backed by real catalogue data.
    expect(
      await screen.findByRole("heading", { name: "Shop by category" }),
    ).toBeInTheDocument();
    const heroImage = await screen.findByRole("img", {
      name: "Fresh groceries in a reusable market bag",
    });
    expect(heroImage).toBeVisible();
    expect(heroImage.getAttribute("src")).toContain("data:image/svg+xml");
    await user.click(
      screen.getByRole("tab", {
        name: "Show slide 2: Spot real discounts on pantry staples",
      }),
    );
    expect(
      await screen.findByRole("heading", {
        name: "Spot real discounts on pantry staples",
      }),
    ).toBeInTheDocument();
    const secondSlideImage = screen.getByRole("img", {
      name: "Fresh groceries in a reusable market bag",
    });
    expect(secondSlideImage).toBeVisible();
    expect(secondSlideImage.getAttribute("src")).toContain(
      "data:image/svg+xml",
    );
    await user.click(
      screen.getByRole("tab", {
        name: "Show slide 3: Explore trusted neighborhood stores",
      }),
    );
    expect(
      await screen.findByRole("heading", {
        name: "Explore trusted neighborhood stores",
      }),
    ).toBeInTheDocument();
    const thirdSlideImage = screen.getByRole("img", {
      name: "Fresh groceries in a reusable market bag",
    });
    expect(thirdSlideImage).toBeVisible();
    expect(thirdSlideImage.getAttribute("src")).toContain("data:image/svg+xml");
    await user.click(
      screen.getByRole("tab", {
        name: "Show slide 1: Everyday groceries, clearer prices",
      }),
    );
    expect(
      await screen.findByRole("heading", {
        name: "Everyday groceries, clearer prices",
      }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: "Featured products" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: "Special offers" }),
    ).toBeInTheDocument();
    expect(
      (await screen.findAllByText("Green Valley Grocery")).length,
    ).toBeGreaterThan(0);

    const shopLinks = screen.getAllByRole("link", {
      name: "View all products →",
    });
    await user.click(shopLinks[0]);
    expect(
      await screen.findByRole("heading", { name: "Shop groceries" }),
    ).toBeInTheDocument();

    // Filter by category, discount, availability, search, sort, and verify URL sync.
    await user.selectOptions(
      screen.getByLabelText("Category"),
      CATEGORY_IDS.oil,
    );
    await user.selectOptions(screen.getByLabelText("Discount"), "true");
    await user.selectOptions(screen.getByLabelText("Availability"), "true");
    await user.selectOptions(screen.getByLabelText("Sort by"), "price_asc");
    await user.type(screen.getByLabelText("Search"), "sunflower{enter}");

    await waitFor(() => {
      const search = new URLSearchParams(window.location.search);
      expect(search.get("categoryId")).toBe(CATEGORY_IDS.oil);
      expect(search.get("discounted")).toBe("true");
      expect(search.get("inStock")).toBe("true");
      expect(search.get("sort")).toBe("price_asc");
      expect(search.get("q")).toBe("sunflower");
    });

    const oilLinks = await screen.findAllByRole("link", {
      name: "Sunflower Cooking Oil 1L",
    });
    expect(oilLinks.length).toBeGreaterThan(0);
    expect(screen.queryByText("Basmati Rice 1kg")).not.toBeInTheDocument();

    // Product details + offers + comparison.
    await user.click(oilLinks[0]);
    expect(
      await screen.findByRole("heading", { name: "Sunflower Cooking Oil 1L" }),
    ).toBeInTheDocument();
    expect((await screen.findAllByText("৳164.00")).length).toBeGreaterThan(0);
    expect((await screen.findAllByText("8.9% off")).length).toBeGreaterThan(0);
    expect(
      (await screen.findAllByText("11.4% less than the next cheapest store"))
        .length,
    ).toBeGreaterThan(0);
    expect(
      await screen.findByRole("heading", {
        name: "Compare compatible products",
      }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Golden Sun Cooking Oil 1L"),
    ).toBeInTheDocument();

    // Open the compatible product from the comparison panel.
    await user.click(
      screen.getByRole("link", { name: "Open product details →" }),
    );
    expect(
      await screen.findByRole("heading", { name: "Golden Sun Cooking Oil 1L" }),
    ).toBeInTheDocument();
    expect((await screen.findAllByText("৳180.00")).length).toBeGreaterThan(0);

    // Stores navigation, store detail, and store product discovery.
    const primaryNav = screen.getByRole("navigation", {
      name: "Primary navigation",
    });
    await user.click(within(primaryNav).getByRole("link", { name: "Stores" }));
    expect(
      await screen.findByRole("heading", { name: "Grocery stores" }),
    ).toBeInTheDocument();
    await user.click(
      (await screen.findAllByRole("link", { name: "Store details" }))[0],
    );
    expect(
      await screen.findByRole("heading", { name: "City Fresh Market" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", {
        name: "Products from City Fresh Market",
      }),
    ).toBeInTheDocument();
    expect(
      (await screen.findAllByText("Golden Sun Cooking Oil 1L")).length,
    ).toBeGreaterThan(0);

    expect(
      within(primaryNav).getByRole("link", { name: "Login" }),
    ).toHaveAttribute("href", "/login");
  });
});
