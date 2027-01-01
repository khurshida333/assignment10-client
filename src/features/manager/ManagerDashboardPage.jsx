// client/src/features/manager/ManagerDashboardPage.jsx
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/feedback/StateViews.jsx";
import { customerApi, marketplaceApi } from "../../lib/api-client.js";
import { formatBdt } from "../../lib/currency.js";
import { ShopSetupTab } from "./ShopSetupTab.jsx";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "offers", label: "Products & Offers" },
  { id: "orders", label: "Orders" },
  { id: "setup", label: "Shop Setup & Design" },
];

const UNIT_OPTIONS = [
  { value: "piece", label: "Piece (piece)" },
  { value: "g", label: "Gram (g)" },
  { value: "kg", label: "Kilogram (kg)" },
  { value: "ml", label: "Milliliter (ml)" },
  { value: "litre", label: "Litre (litre)" },
];

const DECIMAL_UNITS = new Set(["g", "kg", "ml", "litre"]);

const INITIAL_NEW_PRODUCT_FORM = {
  name: "",
  brand: "",
  categoryId: "",
  unit: "piece",
  baseQuantity: "1",
  description: "",
  imageUrl: "",
  sku: "",
  regularPrice: "",
  discountedPrice: "",
  stockOnHand: "10",
  status: "active",
};

const INITIAL_EXISTING_OFFER_FORM = {
  productId: "",
  sku: "",
  regularPrice: "",
  discountedPrice: "",
  stockOnHand: "10",
  status: "active",
};

export function ManagerDashboardPage() {
  const queryClient = useQueryClient();
  const [selectedStoreId, setSelectedStoreId] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [createMode, setCreateMode] = useState("new_product");
  const [restockDeltas, setRestockDeltas] = useState({});

  const [newProductForm, setNewProductForm] = useState(
    INITIAL_NEW_PRODUCT_FORM,
  );
  const [existingOfferForm, setExistingOfferForm] = useState(
    INITIAL_EXISTING_OFFER_FORM,
  );
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  const storesQuery = useQuery({
    queryKey: ["manager", "stores"],
    queryFn: ({ signal }) => customerApi.listManagerStores({ signal }),
    retry: false,
  });

  const stores = storesQuery.data?.data?.items ?? [];
  const activeStore =
    stores.find((s) => s.id === selectedStoreId) ?? stores[0] ?? null;
  const activeStoreId = activeStore?.id ?? "";

  const offersQuery = useQuery({
    queryKey: ["manager", "offers", activeStoreId],
    queryFn: ({ signal }) =>
      customerApi.listManagerOffers(activeStoreId, { signal }),
    enabled: Boolean(activeStoreId),
  });

  const analyticsQuery = useQuery({
    queryKey: ["manager", "analytics", activeStoreId],
    queryFn: ({ signal }) =>
      customerApi.getManagerAnalytics(activeStoreId, { signal }),
    enabled: Boolean(activeStoreId),
  });

  const ordersQuery = useQuery({
    queryKey: ["manager", "orders"],
    queryFn: ({ signal }) => customerApi.listManagerOrders({ signal }),
    enabled: Boolean(activeStoreId),
  });

  const categoriesQuery = useQuery({
    queryKey: ["marketplace", "categories", "manager-picker"],
    queryFn: ({ signal }) =>
      marketplaceApi.listCategories({ limit: 100, signal }),
    enabled: activeTab === "offers",
  });

  const productsQuery = useQuery({
    queryKey: ["marketplace", "products", "manager-picker"],
    queryFn: ({ signal }) => marketplaceApi.listProducts({ limit: 100, signal }),
    enabled: activeTab === "offers" && createMode === "existing_product",
  });

  const invalidateStoreInventory = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["manager", "offers", activeStoreId],
      }),
      queryClient.invalidateQueries({
        queryKey: ["manager", "analytics", activeStoreId],
      }),
      queryClient.invalidateQueries({
        queryKey: ["marketplace", "products"],
      }),
    ]);
  };

  const createProductAndOfferMutation = useMutation({
    mutationFn: (payload) =>
      customerApi.createManagerProductOffer(activeStoreId, payload),
    onSuccess: async (res) => {
      const createdName = res?.data?.product?.name || "New product";
      setFormError("");
      setFormSuccess(
        `"${createdName}" created and added to ${activeStore.name}.`,
      );
      setNewProductForm((prev) => ({
        ...INITIAL_NEW_PRODUCT_FORM,
        brand: prev.brand,
        categoryId: prev.categoryId,
      }));
      await invalidateStoreInventory();
    },
    onError: (err) => {
      setFormSuccess("");
      setFormError(err?.message || "Could not create product and offer.");
    },
  });

  const createOfferMutation = useMutation({
    mutationFn: (payload) =>
      customerApi.createManagerOffer(activeStoreId, payload),
    onSuccess: async () => {
      setFormError("");
      setFormSuccess("Catalogue product offer added to your store.");
      setExistingOfferForm(INITIAL_EXISTING_OFFER_FORM);
      await invalidateStoreInventory();
    },
    onError: (err) => {
      setFormSuccess("");
      setFormError(err?.message || "Could not create store offer.");
    },
  });

  const restockMutation = useMutation({
    mutationFn: ({ storeId, storeProductId, quantityDelta }) =>
      customerApi.adjustManagerInventory(storeId, storeProductId, {
        type: "restock",
        quantityDelta,
        note: "Quick restock from manager dashboard",
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["manager", "offers", activeStoreId],
      });
    },
  });

  const orderStatusMutation = useMutation({
    mutationFn: ({ orderId, orderStatus }) =>
      customerApi.updateManagerOrderStatus(orderId, { orderStatus }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["manager", "orders"] }),
        queryClient.invalidateQueries({
          queryKey: ["manager", "analytics", activeStoreId],
        }),
      ]);
    },
  });

  const validateOfferPricingAndStock = ({
    sku,
    regularPrice,
    discountedPrice,
    stockOnHand,
  }) => {
    const regularPriceNum = Number(regularPrice);
    const discountedPriceNum =
      discountedPrice === "" ? null : Number(discountedPrice);
    const stockOnHandNum = Number(stockOnHand);

    if (!sku.trim()) {
      return { error: "SKU is required." };
    }
    if (!Number.isInteger(regularPriceNum) || regularPriceNum < 1) {
      return { error: "Regular price must be a whole number of at least 1." };
    }
    if (
      discountedPriceNum !== null &&
      (!Number.isInteger(discountedPriceNum) || discountedPriceNum < 1)
    ) {
      return {
        error: "Discounted price must be a whole number of at least 1.",
      };
    }
    if (discountedPriceNum !== null && discountedPriceNum >= regularPriceNum) {
      return { error: "Discounted price must be less than regular price." };
    }
    if (!Number.isInteger(stockOnHandNum) || stockOnHandNum < 0) {
      return { error: "Initial stock must be 0 or a positive whole number." };
    }

    return {
      regularPriceNum,
      discountedPriceNum,
      stockOnHandNum,
    };
  };

  const handleCreateNewProduct = (e) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");

    if (newProductForm.name.trim().length < 2) {
      setFormError("Product name must be at least 2 characters.");
      return;
    }
    if (!newProductForm.brand.trim()) {
      setFormError("Brand name is required.");
      return;
    }
    if (!/^[a-f\d]{24}$/i.test(newProductForm.categoryId.trim())) {
      setFormError("Please select a category.");
      return;
    }

    const baseQtyNum = Number(newProductForm.baseQuantity);
    if (!Number.isFinite(baseQtyNum) || baseQtyNum <= 0) {
      setFormError("Base quantity must be greater than 0.");
      return;
    }
    if (newProductForm.unit === "piece") {
      if (!Number.isInteger(baseQtyNum)) {
        setFormError(
          "Base quantity must be a whole number when unit is Piece.",
        );
        return;
      }
    } else if (!DECIMAL_UNITS.has(newProductForm.unit)) {
      setFormError("Please select a valid unit.");
      return;
    }

    const pricing = validateOfferPricingAndStock(newProductForm);
    if (pricing.error) {
      setFormError(pricing.error);
      return;
    }

    const trimmedImage = newProductForm.imageUrl.trim();

    createProductAndOfferMutation.mutate({
      name: newProductForm.name.trim(),
      brand: newProductForm.brand.trim(),
      categoryId: newProductForm.categoryId.trim(),
      unit: newProductForm.unit,
      baseQuantity: baseQtyNum,
      description: newProductForm.description.trim(),
      images: trimmedImage ? [trimmedImage] : [],
      sku: newProductForm.sku.trim(),
      regularPrice: pricing.regularPriceNum,
      discountedPrice: pricing.discountedPriceNum,
      stockOnHand: pricing.stockOnHandNum,
      status: newProductForm.status,
    });
  };

  const handleCreateExistingOffer = (e) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");

    if (!/^[a-f\d]{24}$/i.test(existingOfferForm.productId.trim())) {
      setFormError("Please select a catalogue product.");
      return;
    }

    const pricing = validateOfferPricingAndStock(existingOfferForm);
    if (pricing.error) {
      setFormError(pricing.error);
      return;
    }

    createOfferMutation.mutate({
      productId: existingOfferForm.productId.trim(),
      sku: existingOfferForm.sku.trim(),
      regularPrice: pricing.regularPriceNum,
      discountedPrice: pricing.discountedPriceNum,
      stockOnHand: pricing.stockOnHandNum,
      status: existingOfferForm.status,
    });
  };

  if (storesQuery.isPending) {
    return (
      <main id="main-content" className="mx-auto max-w-6xl px-4 py-10">
        <LoadingState label="Loading manager dashboard…" />
      </main>
    );
  }

  if (storesQuery.isError) {
    return (
      <main id="main-content" className="mx-auto max-w-6xl px-4 py-10">
        <ErrorState
          title="Manager dashboard unavailable"
          message={storesQuery.error.message}
        />
      </main>
    );
  }

  if (!activeStore) {
    return (
      <main id="main-content" className="mx-auto max-w-6xl px-4 py-10">
        <EmptyState
          title="No managed stores found"
          message="Complete seller onboarding payment on the Become Seller page to activate your store."
        />
      </main>
    );
  }

  const analytics = analyticsQuery.data?.data?.analytics;
  const offers = offersQuery.data?.data?.items ?? [];
  const orders = ordersQuery.data?.data?.items ?? [];
  const categories = categoriesQuery.data?.data?.items ?? [];
  const lowStockCount = offers.filter((o) => o.availableStock <= 5).length;
  const isSubmittingOffer =
    createProductAndOfferMutation.isPending || createOfferMutation.isPending;

  return (
    <main
      id="main-content"
      className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6"
    >
      {/* Top Store Workbench Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {activeStore.name}
            </h1>
            <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-emerald-800">
              {activeStore.status || "active"}
            </span>
          </div>
          <p className="text-sm text-slate-600">
            Store workbench · Create products, manage stock levels, and fulfill
            customer orders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setActiveTab("offers");
              setCreateMode("new_product");
            }}
            className="rounded-lg bg-emerald-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            + New product
          </button>
          <Link
            to={`/stores/${activeStore.id}`}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            View storefront
          </Link>
          {stores.length > 1 ? (
            <select
              aria-label="Select managed store"
              value={activeStoreId}
              onChange={(e) => setSelectedStoreId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
            >
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          ) : null}
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav
        role="tablist"
        aria-label="Seller dashboard sections"
        className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-50/80 p-1.5"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveTab(tab.id);
                setFormError("");
                setFormSuccess("");
              }}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                active
                  ? "bg-white text-emerald-900 shadow-xs ring-1 ring-slate-200"
                  : "text-slate-600 hover:bg-white/70 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Overview Tab */}
      {activeTab === "overview" ? (
        <div className="space-y-6">
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Active listings
              </p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
                {offers.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {lowStockCount} low or out of stock
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total orders
              </p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
                {analytics?.totalOrders ?? orders.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {analytics?.deliveredOrders ?? 0} delivered
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Cancelled orders
              </p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-rose-700">
                {analytics?.cancelledOrders ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Lifetime cancellations
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Gross revenue
              </p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-emerald-800">
                {formatBdt(analytics?.grossRevenue ?? 0)}
              </p>
              <p className="mt-1 text-xs text-slate-500">Excludes cancelled</p>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">
              Quick workflow
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Start by creating a product with pricing and stock, customize your
              storefront banner/logo, or move orders through fulfillment.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("offers");
                  setCreateMode("new_product");
                }}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Create new product
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("orders")}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                Manage orders ({orders.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("setup")}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                Shop setup & design
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {/* Products & Offers Tab */}
      {activeTab === "offers" ? (
        <section className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {createMode === "new_product"
                    ? "Create New Product & Store Listing"
                    : "List Existing Catalogue Product"}
                </h2>
                <p className="text-sm text-slate-600">
                  {createMode === "new_product"
                    ? "Publish a new product and set its SKU, price, and starting stock for this store."
                    : "Add an offer for a product already in the GreenBasket catalogue."}
                </p>
              </div>

              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setCreateMode("new_product");
                    setFormError("");
                    setFormSuccess("");
                  }}
                  className={`rounded-md px-3 py-1.5 transition ${
                    createMode === "new_product"
                      ? "bg-white text-emerald-900 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  New product
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCreateMode("existing_product");
                    setFormError("");
                    setFormSuccess("");
                  }}
                  className={`rounded-md px-3 py-1.5 transition ${
                    createMode === "existing_product"
                      ? "bg-white text-emerald-900 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Existing product
                </button>
              </div>
            </div>

            {formError ? (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
              >
                {formError}
              </div>
            ) : null}

            {formSuccess ? (
              <div
                role="status"
                className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900"
              >
                {formSuccess}
              </div>
            ) : null}

            {createMode === "new_product" ? (
              <form onSubmit={handleCreateNewProduct} className="mt-4 space-y-5">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <label className="block text-sm">
                    <span className="font-medium text-slate-700">
                      Product name *
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Handwoven Jute Tote Bag"
                      value={newProductForm.name}
                      onChange={(e) =>
                        setNewProductForm((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                    />
                  </label>

                  <label className="block text-sm">
                    <span className="font-medium text-slate-700">Brand *</span>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Crafts Forum BD"
                      value={newProductForm.brand}
                      onChange={(e) =>
                        setNewProductForm((prev) => ({
                          ...prev,
                          brand: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                    />
                  </label>

                  <label className="block text-sm">
                    <span className="font-medium text-slate-700">
                      Category *
                    </span>
                    <select
                      required
                      value={newProductForm.categoryId}
                      onChange={(e) =>
                        setNewProductForm((prev) => ({
                          ...prev,
                          categoryId: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                    >
                      <option value="">Select a category…</option>
                      {categories.map((cat) => (
                        <option
                          key={cat.id ?? cat._id}
                          value={cat.id ?? cat._id}
                        >
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block text-sm">
                    <span className="font-medium text-slate-700">Unit</span>
                    <select
                      value={newProductForm.unit}
                      onChange={(e) =>
                        setNewProductForm((prev) => ({
                          ...prev,
                          unit: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                    >
                      {UNIT_OPTIONS.map((u) => (
                        <option key={u.value} value={u.value}>
                          {u.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block text-sm">
                    <span className="font-medium text-slate-700">
                      Base quantity *
                    </span>
                    <input
                      type="number"
                      min="0.000001"
                      step={newProductForm.unit === "piece" ? "1" : "any"}
                      required
                      value={newProductForm.baseQuantity}
                      onChange={(e) =>
                        setNewProductForm((prev) => ({
                          ...prev,
                          baseQuantity: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                    />
                  </label>

                  <label className="block text-sm">
                    <span className="font-medium text-slate-700">SKU *</span>
                    <input
                      type="text"
                      required
                      placeholder="e.g. CFB-JUTE-01"
                      value={newProductForm.sku}
                      onChange={(e) =>
                        setNewProductForm((prev) => ({
                          ...prev,
                          sku: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                    />
                  </label>

                  <label className="block text-sm">
                    <span className="font-medium text-slate-700">
                      Regular price (BDT) *
                    </span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      required
                      placeholder="e.g. 650"
                      value={newProductForm.regularPrice}
                      onChange={(e) =>
                        setNewProductForm((prev) => ({
                          ...prev,
                          regularPrice: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                    />
                  </label>

                  <label className="block text-sm">
                    <span className="font-medium text-slate-700">
                      Discounted price (optional)
                    </span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      placeholder="e.g. 550"
                      value={newProductForm.discountedPrice}
                      onChange={(e) =>
                        setNewProductForm((prev) => ({
                          ...prev,
                          discountedPrice: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                    />
                  </label>

                  <label className="block text-sm">
                    <span className="font-medium text-slate-700">
                      Initial stock
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={newProductForm.stockOnHand}
                      onChange={(e) =>
                        setNewProductForm((prev) => ({
                          ...prev,
                          stockOnHand: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                    />
                  </label>

                  <label className="block text-sm">
                    <span className="font-medium text-slate-700">
                      Listing status
                    </span>
                    <select
                      value={newProductForm.status}
                      onChange={(e) =>
                        setNewProductForm((prev) => ({
                          ...prev,
                          status: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                    >
                      <option value="active">Active (visible in store)</option>
                      <option value="inactive">Inactive (draft / hidden)</option>
                    </select>
                  </label>

                  <label className="block text-sm sm:col-span-2">
                    <span className="font-medium text-slate-700">
                      Product image URL (optional)
                    </span>
                    <input
                      type="url"
                      placeholder="https://res.cloudinary.com/..."
                      value={newProductForm.imageUrl}
                      onChange={(e) =>
                        setNewProductForm((prev) => ({
                          ...prev,
                          imageUrl: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                    />
                  </label>

                  <label className="block text-sm sm:col-span-2 lg:col-span-3">
                    <span className="font-medium text-slate-700">
                      Description (optional)
                    </span>
                    <textarea
                      rows={2}
                      placeholder="Materials, dimensions, care notes, or product highlights..."
                      value={newProductForm.description}
                      onChange={(e) =>
                        setNewProductForm((prev) => ({
                          ...prev,
                          description: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                    />
                  </label>
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="submit"
                    disabled={isSubmittingOffer}
                    className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    {createProductAndOfferMutation.isPending
                      ? "Creating product…"
                      : "Create product & add offer"}
                  </button>
                </div>
              </form>
            ) : (
              <form
                onSubmit={handleCreateExistingOffer}
                className="mt-4 space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <label className="block text-sm">
                    <span className="font-medium text-slate-700">
                      Catalogue product *
                    </span>
                    <select
                      required
                      value={existingOfferForm.productId}
                      onChange={(e) =>
                        setExistingOfferForm((prev) => ({
                          ...prev,
                          productId: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="">Select a product…</option>
                      {(productsQuery.data?.data?.items ?? []).map((prod) => (
                        <option
                          key={prod.id ?? prod._id}
                          value={prod.id ?? prod._id}
                        >
                          {prod.name ?? prod.title}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block text-sm">
                    <span className="font-medium text-slate-700">SKU *</span>
                    <input
                      type="text"
                      required
                      placeholder="e.g. CFB-BAG-01"
                      value={existingOfferForm.sku}
                      onChange={(e) =>
                        setExistingOfferForm((prev) => ({
                          ...prev,
                          sku: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </label>

                  <label className="block text-sm">
                    <span className="font-medium text-slate-700">
                      Regular price (BDT) *
                    </span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      required
                      value={existingOfferForm.regularPrice}
                      onChange={(e) =>
                        setExistingOfferForm((prev) => ({
                          ...prev,
                          regularPrice: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </label>

                  <label className="block text-sm">
                    <span className="font-medium text-slate-700">
                      Discounted price (optional)
                    </span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={existingOfferForm.discountedPrice}
                      onChange={(e) =>
                        setExistingOfferForm((prev) => ({
                          ...prev,
                          discountedPrice: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </label>

                  <label className="block text-sm">
                    <span className="font-medium text-slate-700">
                      Initial stock
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={existingOfferForm.stockOnHand}
                      onChange={(e) =>
                        setExistingOfferForm((prev) => ({
                          ...prev,
                          stockOnHand: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </label>

                  <label className="block text-sm">
                    <span className="font-medium text-slate-700">Status</span>
                    <select
                      value={existingOfferForm.status}
                      onChange={(e) =>
                        setExistingOfferForm((prev) => ({
                          ...prev,
                          status: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="active">active</option>
                      <option value="inactive">inactive</option>
                    </select>
                  </label>
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="submit"
                    disabled={isSubmittingOffer}
                    className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    {createOfferMutation.isPending
                      ? "Adding offer…"
                      : "Add store offer"}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Inventory & Active Store Offers Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Store Inventory ({offers.length})
              </h3>
            </div>

            {offers.length === 0 ? (
              <EmptyState
                title="No store offers yet"
                message="Use the form above to create your first product and listing."
              />
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Product & SKU</th>
                      <th className="px-4 py-3">Price</th>
                      <th className="px-4 py-3">Stock</th>
                      <th className="px-4 py-3">Quick restock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {offers.map((offer) => {
                      const isLow = offer.availableStock <= 5;
                      return (
                        <tr key={offer.id} className="hover:bg-slate-50/60">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">
                              {offer.productName}
                            </p>
                            <p className="text-xs text-slate-500">
                              SKU: {offer.sku}
                              {offer.unit
                                ? ` · ${offer.baseQuantity ?? ""} ${offer.unit}`
                                : ""}
                            </p>
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            <span className="font-semibold text-slate-900">
                              {formatBdt(
                                offer.discountedPrice ?? offer.regularPrice,
                              )}
                            </span>
                            {offer.discountedPrice ? (
                              <span className="ml-1.5 text-xs text-slate-400 line-through">
                                {formatBdt(offer.regularPrice)}
                              </span>
                            ) : null}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                offer.availableStock === 0
                                  ? "bg-rose-50 text-rose-700"
                                  : isLow
                                    ? "bg-amber-50 text-amber-800"
                                    : "bg-emerald-50 text-emerald-800"
                              }`}
                            >
                              {offer.availableStock} avail / {offer.stockOnHand}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min="1"
                                aria-label={`Restock quantity for ${offer.productName}`}
                                value={restockDeltas[offer.id] ?? 10}
                                onChange={(e) =>
                                  setRestockDeltas((prev) => ({
                                    ...prev,
                                    [offer.id]: Number(e.target.value),
                                  }))
                                }
                                className="w-20 rounded-lg border border-slate-300 px-2.5 py-1 text-xs tabular-nums"
                              />
                              <button
                                type="button"
                                disabled={restockMutation.isPending}
                                onClick={() =>
                                  restockMutation.mutate({
                                    storeId: activeStoreId,
                                    storeProductId: offer.id,
                                    quantityDelta: restockDeltas[offer.id] ?? 10,
                                  })
                                }
                                className="rounded-lg bg-emerald-700 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                              >
                                Add stock
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      ) : null}

      {/* Orders Tab */}
      {activeTab === "orders" ? (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">
            Order Fulfillment Queue
          </h2>
          {orders.length === 0 ? (
            <EmptyState
              title="No orders yet"
              message="Orders placed for your store will appear here."
            />
          ) : (
            <ul className="space-y-3">
              {orders.map((order) => (
                <li
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div>
                    <p className="font-semibold text-slate-900 tabular-nums">
                      {order.orderNumber} · {formatBdt(order.totalAmount)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Status:{" "}
                      <span className="font-medium capitalize text-slate-800">
                        {order.orderStatus.replaceAll("_", " ")}
                      </span>{" "}
                      · Payment:{" "}
                      <span className="font-medium capitalize text-slate-800">
                        {order.paymentStatus}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {order.orderStatus === "confirmed" ? (
                      <button
                        type="button"
                        onClick={() =>
                          orderStatusMutation.mutate({
                            orderId: order.id,
                            orderStatus: "processing",
                          })
                        }
                        className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        Start processing
                      </button>
                    ) : null}
                    {order.orderStatus === "processing" ? (
                      <button
                        type="button"
                        onClick={() =>
                          orderStatusMutation.mutate({
                            orderId: order.id,
                            orderStatus: "ready_for_delivery",
                          })
                        }
                        className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        Ready for delivery
                      </button>
                    ) : null}
                    {order.orderStatus === "ready_for_delivery" ? (
                      <button
                        type="button"
                        onClick={() =>
                          orderStatusMutation.mutate({
                            orderId: order.id,
                            orderStatus: "out_for_delivery",
                          })
                        }
                        className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        Out for delivery
                      </button>
                    ) : null}
                    {order.orderStatus === "out_for_delivery" ? (
                      <button
                        type="button"
                        onClick={() =>
                          orderStatusMutation.mutate({
                            orderId: order.id,
                            orderStatus: "delivered",
                          })
                        }
                        className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        Mark delivered
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {/* Shop Setup Tab */}
      {activeTab === "setup" ? <ShopSetupTab store={activeStore} /> : null}
    </main>
  );
}