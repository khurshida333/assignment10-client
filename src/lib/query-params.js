import { catalogueSearchSchema } from "./validation.js";

export const DEFAULT_PAGE_SIZE = 12;
export const DEFAULT_SORT = "newest";

export function parseCatalogueParams(searchParams) {
  const raw = {};
  for (const [key, value] of searchParams.entries()) {
    raw[key] = value;
  }

  const parsed = catalogueSearchSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      filters: {},
      apiParams: {
        page: 1,
        limit: DEFAULT_PAGE_SIZE,
        sort: DEFAULT_SORT,
      },
      invalid: true,
    };
  }

  const {
    page = 1,
    limit = DEFAULT_PAGE_SIZE,
    sort = DEFAULT_SORT,
    ...filters
  } = parsed.data;

  return {
    filters,
    apiParams: {
      page,
      limit,
      sort,
      ...filters,
    },
    invalid: false,
  };
}

export function buildCatalogueSearch(filters, { page = 1, limit, sort } = {}) {
  const params = new URLSearchParams();
  const entries = { ...filters };
  if (sort && sort !== DEFAULT_SORT) {
    entries.sort = sort;
  }
  if (limit && limit !== DEFAULT_PAGE_SIZE) {
    entries.limit = limit;
  }
  if (page > 1) {
    entries.page = page;
  }

  for (const [key, value] of Object.entries(entries)) {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  }
  const search = params.toString();
  return search ? `?${search}` : "";
}

export function withFilterPatch(searchParams, patch) {
  const { filters, apiParams } = parseCatalogueParams(searchParams);
  const next = { ...filters, ...patch };
  for (const [key, value] of Object.entries(next)) {
    if (value === undefined || value === null || value === "") {
      delete next[key];
    }
  }
  return buildCatalogueSearch(next, {
    page: 1,
    limit: apiParams.limit,
    sort: apiParams.sort,
  });
}

export function withSortChange(searchParams, sort) {
  const { filters, apiParams } = parseCatalogueParams(searchParams);
  return buildCatalogueSearch(filters, {
    page: 1,
    limit: apiParams.limit,
    sort,
  });
}

export function withPageChange(searchParams, page) {
  const { filters, apiParams } = parseCatalogueParams(searchParams);
  return buildCatalogueSearch(filters, {
    page,
    limit: apiParams.limit,
    sort: apiParams.sort,
  });
}
