import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ApiClientError,
  apiClient,
  customerApi,
  marketplaceApi,
} from "../lib/api-client.js";

describe("centralized API client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends same-origin credentials and returns the validated envelope", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true, data: { items: [] } }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await marketplaceApi.listProducts({ discounted: "true" });
    expect(result.data.items).toEqual([]);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/products?discounted=true",
      expect.objectContaining({
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
      }),
    );
  });

  it("requests the consolidated public homepage contract", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        data: {
          heroSlides: [],
          categories: [],
          featuredProducts: [],
          specialOffers: [],
          stores: [],
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const response = await marketplaceApi.getHome();
    expect(response.data).toMatchObject({
      heroSlides: [],
      categories: [],
      featuredProducts: [],
      specialOffers: [],
      stores: [],
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/home",
      expect.objectContaining({ method: "GET", credentials: "include" }),
    );
  });

  it("flattens the real product detail envelope into product-with-offers", async () => {
    const product = { id: "p1", name: "Sunflower Oil", offerSummary: {} };
    const offers = [{ id: "o1", effectivePrice: 16400 }];
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ success: true, data: { product, offers } }),
      }),
    );

    const result = await marketplaceApi.getProduct("p1");
    expect(result.success).toBe(true);
    expect(result.data).toEqual({ ...product, offers });
  });

  it("keeps the session CSRF token in memory for authenticated cart mutations", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: { user: { id: "customer-1" }, csrfToken: "csrf-session-token" },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ success: true, data: { cart: { items: [] } } }),
      });
    vi.stubGlobal("fetch", fetchMock);

    await customerApi.login({
      email: "customer@example.test",
      password: "Password123",
    });
    await customerApi.addCartItem({ storeProductId: "offer-1", quantity: 1 });

    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/v1/cart/items",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        headers: expect.objectContaining({
          "X-CSRF-Token": "csrf-session-token",
        }),
      }),
    );
  });

  it("maps backend errors into ApiClientError with code and details", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({
          success: false,
          error: {
            code: "RESOURCE_NOT_FOUND",
            message: "Store not found.",
            requestId: "req_1",
          },
        }),
      }),
    );

    await expect(marketplaceApi.getStore("abc")).rejects.toMatchObject({
      name: "ApiClientError",
      status: 404,
      code: "RESOURCE_NOT_FOUND",
      message: "Store not found.",
      requestId: "req_1",
    });
  });

  it("maps network failures to a retryable network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
    );

    await expect(apiClient.get("/categories")).rejects.toBeInstanceOf(
      ApiClientError,
    );
    await expect(apiClient.get("/categories")).rejects.toMatchObject({
      status: 0,
      code: "NETWORK_ERROR",
    });
  });
});
