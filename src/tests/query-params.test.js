import { describe, expect, it } from "vitest";
import {
  buildCatalogueSearch,
  parseCatalogueParams,
  withFilterPatch,
  withPageChange,
  withSortChange,
} from "../lib/query-params.js";

describe("catalogue URL query parameters", () => {
  it("parses strict valid parameters into API parameters", () => {
    const params = new URLSearchParams(
      "q=rice&categoryId=60c72b2f9b1d8b2d88f10001" +
        "&storeId=60c72b2f9b1d8b2d88f10002&brand=FreshDrop" +
        "&minPrice=10000&maxPrice=50000&inStock=true" +
        "&discounted=true&featured=false&sort=price_asc&page=2&limit=24",
    );

    const result = parseCatalogueParams(params);
    expect(result.invalid).toBe(false);
    expect(result.apiParams).toEqual({
      q: "rice",
      categoryId: "60c72b2f9b1d8b2d88f10001",
      storeId: "60c72b2f9b1d8b2d88f10002",
      brand: "FreshDrop",
      minPrice: "10000",
      maxPrice: "50000",
      inStock: "true",
      discounted: "true",
      featured: "false",
      sort: "price_asc",
      page: 2,
      limit: 24,
    });
  });

  it("ignores invalid parameters and reports invalid URL state", () => {
    const result = parseCatalogueParams(
      new URLSearchParams("discounted=1&sort=popular&page=0"),
    );
    expect(result.invalid).toBe(true);
    expect(result.apiParams).toEqual({ page: 1, limit: 12, sort: "newest" });
  });

  it("builds a canonical search string omitting defaults", () => {
    expect(buildCatalogueSearch({ discounted: "true" }, { page: 1 })).toBe(
      "?discounted=true",
    );
    expect(
      buildCatalogueSearch(
        { inStock: "true" },
        { page: 3, sort: "price_asc", limit: 24 },
      ),
    ).toBe("?inStock=true&sort=price_asc&limit=24&page=3");
  });

  it("resets to page 1 when filters or sort change", () => {
    const current = new URLSearchParams(
      "page=4&discounted=true&sort=price_asc",
    );
    expect(withFilterPatch(current, { inStock: "true" })).toBe(
      "?discounted=true&inStock=true&sort=price_asc",
    );
    expect(withSortChange(current, "name_asc")).toBe(
      "?discounted=true&sort=name_asc",
    );
    expect(withPageChange(current, 5)).toBe(
      "?discounted=true&sort=price_asc&page=5",
    );
  });

  it("removes cleared filter values", () => {
    expect(
      withFilterPatch(new URLSearchParams("brand=FreshDrop&page=2"), {
        brand: undefined,
      }),
    ).toBe("");
  });
});
