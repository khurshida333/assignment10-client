// client/src/lib/api-client.js
export const API_BASE_URL = (
  import.meta.env?.VITE_API_BASE_URL ?? "/api/v1"
).replace(/\/$/, "");

let csrfToken = null;

export class ApiClientError extends Error {
  constructor({ status, code, message, details, requestId, cause }) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
    this.cause = cause;
  }
}

function buildUrl(path, params) {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  if (!params) {
    return url;
  }

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  }
  const search = query.toString();
  return search ? `${url}?${search}` : url;
}

async function request(
  path,
  { method = "GET", params, body, signal, headers: extraHeaders } = {},
) {
  let response;
  try {
    response = await fetch(buildUrl(path, params), {
      method,
      credentials: "include",
      signal,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(csrfToken && method !== "GET" ? { "X-CSRF-Token": csrfToken } : {}),
        ...extraHeaders,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch (error) {
    throw new ApiClientError({
      status: 0,
      code: "NETWORK_ERROR",
      message: "Unable to reach GreenBasket. Check your connection and retry.",
      cause: error,
    });
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ApiClientError({
      status: response.status,
      code: "INVALID_RESPONSE",
      message: "The server returned an unreadable response.",
    });
  }

  if (!response.ok || payload?.success !== true) {
    const error = payload?.error ?? {};
    throw new ApiClientError({
      status: response.status,
      code: error.code ?? "REQUEST_FAILED",
      message: error.message ?? "The request could not be completed.",
      details: error.details,
      requestId: error.requestId,
    });
  }

  return payload;
}

export const apiClient = {
  get: (path, options) => request(path, options),
  post: (path, body, options = {}) =>
    request(path, { ...options, method: "POST", body }),
  patch: (path, body, options = {}) =>
    request(path, { ...options, method: "PATCH", body }),
  delete: (path, options = {}) =>
    request(path, { ...options, method: "DELETE" }),
};

async function requireCsrfToken() {
  if (!csrfToken) {
    await customerApi.getCurrentUser();
  }
  return csrfToken;
}

export const customerApi = {
  async register(details) {
    const response = await apiClient.post("/auth/register", details);
    csrfToken = response.data?.csrfToken ?? null;
    return response;
  },
  async login(credentials) {
    const response = await apiClient.post("/auth/login", credentials);
    csrfToken = response.data?.csrfToken ?? null;
    return response;
  },
  async loginWithGoogle(idToken) {
    const response = await apiClient.post("/auth/google", { idToken });
    csrfToken = response.data?.csrfToken ?? null;
    return response;
  },

  async logout() {
    await requireCsrfToken();
    const response = await apiClient.post("/auth/logout", {});
    csrfToken = null;
    return response;
  },

  async getCurrentUser({ signal } = {}) {
    const response = await apiClient.get("/auth/me", { signal });
    csrfToken = response.data?.csrfToken ?? null;
    return response;
  },
  async getProfile({ signal } = {}) {
    return apiClient.get("/users/me", { signal });
  },
  async updateProfile(updates) {
    await requireCsrfToken();
    return apiClient.patch("/users/me", updates);
  },
  async getWishlist({ signal } = {}) {
    return apiClient.get("/wishlist", { signal });
  },
  async addWishlistItem({ productId, storeProductId = null }) {
    await requireCsrfToken();
    return apiClient.post("/wishlist/items", { productId, storeProductId });
  },
  async removeWishlistItem(productId) {
    await requireCsrfToken();
    return apiClient.delete(`/wishlist/items/${productId}`);
  },
  async getCart({ signal } = {}) {
    return apiClient.get("/cart", { signal });
  },
  async addCartItem(item) {
    await requireCsrfToken();
    return apiClient.post("/cart/items", item);
  },
  async updateCartItem(storeProductId, quantity) {
    await requireCsrfToken();
    return apiClient.patch(`/cart/items/${storeProductId}`, { quantity });
  },
  async removeCartItem(storeProductId) {
    await requireCsrfToken();
    return apiClient.delete(`/cart/items/${storeProductId}`);
  },
  async quoteCheckout({ deliveryAddress, couponCode }, { signal } = {}) {
    const payload = {
      deliveryAddress,
      ...(couponCode && couponCode.trim()
        ? { couponCode: couponCode.trim() }
        : {}),
    };
    return apiClient.post("/checkouts/quote", payload, { signal });
  },
  async createCheckout(
    { deliveryAddress, couponCode, paymentMethod = "sslcommerz" },
    idempotencyKey,
  ) {
    await requireCsrfToken();
    const payload = {
      deliveryAddress,
      paymentMethod,
      ...(couponCode && couponCode.trim()
        ? { couponCode: couponCode.trim() }
        : {}),
    };
    return apiClient.post("/checkouts", payload, {
      headers: { "Idempotency-Key": idempotencyKey },
    });
  },
  async initSslCommerzPayment(checkoutId) {
    await requireCsrfToken();
    return apiClient.post("/payments/sslcommerz/init", { checkoutId });
  },
  async confirmCodPayment(checkoutId) {
    await requireCsrfToken();
    return apiClient.post("/payments/cod/confirm", { checkoutId });
  },

  async listCheckouts({ page = 1, limit = 20, signal } = {}) {
    return apiClient.get("/checkouts", { params: { page, limit }, signal });
  },
  async getCheckout(checkoutId, { signal } = {}) {
    return apiClient.get(`/checkouts/${checkoutId}`, { signal });
  },
  async getOrder(orderId, { signal } = {}) {
    return apiClient.get(`/orders/${orderId}`, { signal });
  },
  async cancelOrder(orderId) {
    await requireCsrfToken();
    return apiClient.post(`/orders/${orderId}/cancel`, {});
  },
  async listSellerApplications({ signal } = {}) {
    return apiClient.get("/seller-applications", { signal });
  },
  async submitSellerApplication(payload) {
    await requireCsrfToken();
    return apiClient.post("/seller-applications", payload);
  },
  async replySellerApplication(applicationId, payload) {
    await requireCsrfToken();
    return apiClient.post(
      `/seller-applications/${applicationId}/replies`,
      payload,
    );
  },
  async initSellerOnboardingPayment(applicationId) {
    await requireCsrfToken();
    return apiClient.post(
      `/seller-applications/${applicationId}/onboarding-payment/init`,
      {},
    );
  },
  async completeSellerOnboardingPayment(applicationId, payload = {}) {
    await requireCsrfToken();
    return apiClient.post(
      `/seller-applications/${applicationId}/onboarding-payment/complete`,
      payload,
    );
  },
    async listAdminSellerApplications({ status, signal } = {}) {
    return apiClient.get("/admin/seller-applications", {
      ...(status ? { params: { status } } : {}),
      signal,
    });
  },


  async reviewSellerApplication(applicationId, payload) {
    await requireCsrfToken();
    return apiClient.post(
      `/admin/seller-applications/${applicationId}/review`,
      payload,
    );
  },
  async listManagerStores({ signal } = {}) {
    return apiClient.get("/manager/stores", { signal });
  },
  async listManagerOffers({ storeId, page = 1, limit = 50, signal } = {}) {
    return apiClient.get("/manager/offers", {
      params: { storeId, page, limit },
      signal,
    });
  },
  async adjustManagerInventory(storeProductId, payload) {
    await requireCsrfToken();
    return apiClient.patch(
      `/manager/offers/${storeProductId}/inventory`,
      payload,
    );
  },
  async listManagerOrders({
    storeId,
    status,
    page = 1,
    limit = 20,
    signal,
  } = {}) {
    return apiClient.get("/manager/orders", {
      params: { storeId, status, page, limit },
      signal,
    });
  },
  async updateManagerOrderStatus(orderId, payload) {
    await requireCsrfToken();
    return apiClient.patch(`/manager/orders/${orderId}/status`, payload);
  },
  async getManagerAnalytics({ storeId, windowDays = 30, signal } = {}) {
    return apiClient.get("/manager/analytics", {
      params: { storeId, windowDays },
      signal,
    });
  },
  async sendAiChat(payload, options = {}) {
    return request("/ai/chat", {
      method: "POST",
      body: payload,
      ...options,
    });
  },
    async getAdminOverview({ signal } = {}) {
    return apiClient.get("/admin/overview", { signal });
  },
    async listNotifications({ unreadOnly = false, signal } = {}) {
    return apiClient.get("/notifications", {
      ...(unreadOnly ? { params: { unreadOnly: "true" } } : {}),
      signal,
    });
  },
  async markNotificationRead(notificationId) {
    return apiClient.patch(`/notifications/${notificationId}/read`, {});
  },
  async markAllNotificationsRead() {
    return apiClient.patch("/notifications/read-all", {});
  },
  async updateManagerStore(storeId, payload) {
    return apiClient.patch(`/manager/stores/${storeId}`, payload);
  },

  async createManagerOffer(storeId, payload) {
    await requireCsrfToken();
    return apiClient.post(`/manager/stores/${storeId}/products`, payload);
  },
  async createManagerProductOffer(storeId, payload) {
    await requireCsrfToken();
    return apiClient.post(`/manager/stores/${storeId}/products/new`, payload);
  },
  async listAdminCategories({ page = 1, limit = 100, signal } = {}) {
    return apiClient.get("/admin/categories", {
      params: { page, limit },
      signal,
    });
  },
  async createAdminCategory(payload) {
    await requireCsrfToken();
    return apiClient.post("/admin/categories", payload);
  },

};

export const marketplaceApi = {
  getHome: ({ signal } = {}) => apiClient.get("/home", { signal }),
  listCategories: ({ page = 1, limit = 100, parentId, signal } = {}) =>
    apiClient.get("/categories", {
      params: { page, limit, parentId },
      signal,
    }),
  getCategory: (categoryId, { signal } = {}) =>
    apiClient.get(`/categories/${categoryId}`, { signal }),

  listStores: ({ page = 1, limit = 20, sort = "name_asc", signal } = {}) =>
    apiClient.get("/stores", { params: { page, limit, sort }, signal }),
  getStore: (storeId, { signal } = {}) =>
    apiClient.get(`/stores/${storeId}`, { signal }),

   listProducts: (params, { signal } = {}) => {
    const { signal: paramSignal, ...cleanParams } = params ?? {};
    return apiClient.get("/products", {
      params: cleanParams,
      signal: signal ?? paramSignal,
    });
  },

  getProduct: async (productId, { signal } = {}) => {
    const response = await apiClient.get(`/products/${productId}`, { signal });
    // GET /products/:productId returns data: { product, offers }.
    // Flatten it so consumers use the same product-with-offers shape as
    // catalogue items and comparison anchors.
    return response.data?.product
      ? {
          ...response,
          data: {
            ...response.data.product,
            offers: response.data.offers ?? [],
          },
        }
      : response;
  },
  compareProduct: (productId, { signal } = {}) =>
    apiClient.get(`/products/${productId}/compare`, { signal }),
};