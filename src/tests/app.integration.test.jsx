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

const CATEGORY_ID = "60c72b2f9b1d8b2d88f10001";
const STORE_ID = "60c72b2f9b1d8b2d88f10002";
const PRODUCT_ID = "60c72b2f9b1d8b2d88f10003";
const OTHER_PRODUCT_ID = "60c72b2f9b1d8b2d88f10004";

const category = {
  id: CATEGORY_ID,
  name: "Cooking Oil",
  slug: "cooking-oil",
  description: "Everyday cooking oils",
  image: null,
  parentId: null,
  isActive: true,
  sortOrder: 1,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const store = {
  id: STORE_ID,
  name: "Green Valley Grocery",
  slug: "green-valley-grocery",
  description: "Fresh produce and essentials",
  logoUrl: null,
  bannerUrl: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const product = {
  id: PRODUCT_ID,
  name: "Sunflower Oil",
  slug: "sunflower-oil",
  brand: "FreshDrop",
  description: "Pure sunflower cooking oil",
  categoryId: CATEGORY_ID,
  unit: "litre",
  baseQuantity: 1,
  images: [],
  comparisonGroupId: "60c72b2f9b1d8b2d88f10009",
  attributes: { variant: "standard" },
  isActive: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  offerSummary: {
    offerCount: 2,
    inStockOfferCount: 2,
    lowestEffectivePrice: 16400,
    hasDiscount: true,
  },
};

const offer = {
  id: "60c72b2f9b1d8b2d88f10005",
  productId: PRODUCT_ID,
  store: {
    id: STORE_ID,
    name: store.name,
    slug: store.slug,
    logoUrl: null,
  },
  regularPrice: 18000,
  discountedPrice: 16400,
  effectivePrice: 16400,
  discountPercent: 8.9,
  inStock: true,
  isFeatured: true,
  isLowestPrice: true,
  isUniqueLowestPrice: true,
  nextCheapestPrice: 18000,
  priceDifferenceAmount: 1600,
  priceAdvantagePercent: 8.9,
};

const productDetail = { ...product, offers: [offer] };
const compatibleProduct = {
  ...product,
  id: OTHER_PRODUCT_ID,
  name: "Sunflower Oil Family Pack",
  offers: [],
  offerSummary: {
    offerCount: 0,
    inStockOfferCount: 0,
    lowestEffectivePrice: null,
    hasDiscount: false,
  },
};

function listResponse(items, page = 1, totalItems = items.length) {
  return {
    success: true,
    data: { items },
    meta: {
      pagination: {
        page,
        limit: 12,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / 12)),
        hasNextPage: page * 12 < totalItems,
        hasPreviousPage: page > 1,
      },
    },
  };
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

describe("GreenBasket public marketplace frontend", () => {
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
        ],
        categories: [category],
        featuredProducts: [product],
        specialOffers: [product],
        stores: [store],
      },
    });
    vi.mocked(marketplaceApi.listCategories).mockResolvedValue(
      listResponse([category]),
    );
    vi.mocked(marketplaceApi.listStores).mockResolvedValue(
      listResponse([store]),
    );
    vi.mocked(marketplaceApi.getStore).mockResolvedValue({
      success: true,
      data: { store },
    });
    vi.mocked(marketplaceApi.listProducts).mockResolvedValue(
      listResponse([product]),
    );
    vi.mocked(marketplaceApi.getProduct).mockResolvedValue({
      success: true,
      data: { product, offers: [offer] },
    });
    vi.mocked(marketplaceApi.compareProduct).mockResolvedValue({
      success: true,
      data: { anchor: productDetail, products: [compatibleProduct] },
    });
  });

  it("renders homepage sections from backend data and navigates by category", async () => {
    const user = userEvent.setup();
    renderAt("/");

    expect(
      await screen.findByRole("heading", { name: "Shop by category" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: "Cooking Oil" }),
    ).toBeInTheDocument();
    expect(
      (await screen.findAllByText("Sunflower Oil")).length,
    ).toBeGreaterThan(0);
    expect(
      (await screen.findAllByText("Green Valley Grocery")).length,
    ).toBeGreaterThan(0);

    expect(marketplaceApi.getHome).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("link", { name: /Browse category/ }));
    expect(
      await screen.findByRole("heading", { name: "Shop groceries" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(window.location.search).toContain(`categoryId=${CATEGORY_ID}`);
      expect(marketplaceApi.listProducts).toHaveBeenCalledWith(
        expect.objectContaining({ categoryId: CATEGORY_ID }),
      );
    });
  });

  it("synchronizes shop filters with URL query parameters", async () => {
    const user = userEvent.setup();
    renderAt("/shop?discounted=true&page=3&sort=price_asc");

    expect(await screen.findByText(/1 product found/)).toBeInTheDocument();
    expect(screen.getByLabelText("Discount")).toHaveValue("true");
    expect(screen.getByLabelText("Sort by")).toHaveValue("price_asc");

    await user.selectOptions(screen.getByLabelText("Availability"), "true");
    await waitFor(() => {
      expect(window.location.search).toContain("inStock=true");
      expect(window.location.search).not.toContain("page=3");
      expect(marketplaceApi.listProducts).toHaveBeenCalledWith(
        expect.objectContaining({
          discounted: "true",
          inStock: "true",
          page: 1,
          sort: "price_asc",
        }),
      );
    });

    await user.type(screen.getByLabelText("Search"), "oil{enter}");
    await waitFor(() => {
      expect(window.location.search).toContain("q=oil");
    });
  });

  it("shows empty and error states with retry in the shop", async () => {
    vi.mocked(marketplaceApi.listProducts).mockResolvedValueOnce(
      listResponse([]),
    );

    const user = userEvent.setup();
    renderAt("/shop");

    expect(await screen.findByText("No matching products")).toBeInTheDocument();

    vi.mocked(marketplaceApi.listProducts).mockRejectedValue(
      Object.assign(new Error("Backend unavailable"), {
        code: "NETWORK_ERROR",
      }),
    );
    await user.selectOptions(screen.getByLabelText("Discount"), "true");

    const alert = await screen.findByRole("alert", {}, { timeout: 5000 });
    expect(alert).toHaveTextContent("Backend unavailable");

    vi.mocked(marketplaceApi.listProducts).mockResolvedValue(
      listResponse([product]),
    );
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Sunflower Oil")).toBeInTheDocument();
  });

  it("renders product details, backend store offers, and compatible products", async () => {
    renderAt(`/products/${PRODUCT_ID}`);

    expect(
      await screen.findByRole("heading", { name: "Sunflower Oil" }),
    ).toBeInTheDocument();
    expect(await screen.findByText("Green Valley Grocery")).toBeInTheDocument();
    expect((await screen.findAllByText("৳164.00")).length).toBeGreaterThan(0);
    expect((await screen.findAllByText("8.9% off")).length).toBeGreaterThan(0);
    expect(
      (await screen.findAllByText("8.9% less than the next cheapest store"))
        .length,
    ).toBeGreaterThan(0);
    expect(
      await screen.findByRole("heading", {
        name: "Compare compatible products",
      }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Sunflower Oil Family Pack"),
    ).toBeInTheDocument();
  });

  it("handles unavailable comparison without inventing data", async () => {
    vi.mocked(marketplaceApi.compareProduct).mockRejectedValue(
      Object.assign(
        new Error("Comparison is not available for this product."),
        {
          code: "RESOURCE_NOT_FOUND",
        },
      ),
    );
    renderAt(`/products/${PRODUCT_ID}`);

    expect(
      await screen.findByText("Comparison is not available for this product"),
    ).toBeInTheDocument();
  });

  it("renders store listing and store product discovery", async () => {
    renderAt("/stores");

    expect(
      await screen.findByRole("heading", { name: "Grocery stores" }),
    ).toBeInTheDocument();
    const links = await screen.findAllByRole("link", { name: "Store details" });
    await userEvent.setup().click(links[0]);

    expect(
      await screen.findByRole("heading", { name: "Green Valley Grocery" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", {
        name: "Products from Green Valley Grocery",
      }),
    ).toBeInTheDocument();
    expect(await screen.findByText("Sunflower Oil")).toBeInTheDocument();
    expect(
      marketplaceApi.listProducts.mock.calls.some(
        ([params]) => params.storeId === STORE_ID,
      ),
    ).toBe(true);
  });

  it("shows a 404 page for unknown routes and keeps auth/cart links accessible", async () => {
    const user = userEvent.setup();
    renderAt("/does-not-exist");

    expect(
      await screen.findByRole("heading", {
        name: "We could not find that page",
      }),
    ).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Primary navigation" });
    expect(within(nav).getByRole("link", { name: "Login" })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(within(nav).getByRole("link", { name: "Cart" })).toHaveAttribute(
      "href",
      "/cart",
    );
    const registerLink = within(nav).getByRole("link", { name: "Register" });
    expect(registerLink).toHaveAttribute("href", "/register");

    await user.click(registerLink);
    expect(window.location.pathname).toBe("/register");
    expect(
      await screen.findByRole("button", { name: /create account|register/i }),
    ).toBeInTheDocument();
  });
});
