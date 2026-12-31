// client/src/tests/checkout-journey.test.jsx
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { queryClient } from "../app/queryClient.js";
import { CheckoutPage } from "../features/checkout/CheckoutPage.jsx";
import { CheckoutDetailsPage } from "../features/checkout/CheckoutDetailsPage.jsx";
import { customerApi } from "../lib/api-client.js";

vi.mock("../lib/api-client.js", () => ({
  customerApi: {
    login: vi.fn(),
    getCurrentUser: vi.fn(),
    getCart: vi.fn(),
    addCartItem: vi.fn(),
    updateCartItem: vi.fn(),
    removeCartItem: vi.fn(),
    quoteCheckout: vi.fn(),
    createCheckout: vi.fn(),
    listCheckouts: vi.fn(),
    getCheckout: vi.fn(),
    getOrder: vi.fn(),
    cancelOrder: vi.fn(),
    initSslCommerzPayment: vi.fn(),
    confirmCodPayment: vi.fn(),
  },
  marketplaceApi: {},
}));

const CHECKOUT_ID = "60c72b2f9b1d8b2d88f10021";
const STORE_ORDER_ID = "60c72b2f9b1d8b2d88f10022";
const ADDRESS = {
  recipientName: "Ayesha Rahman",
  phone: "01700000000",
  addressLine: "12 Garden Road",
  area: "Dhanmondi",
  city: "Dhaka",
  postalCode: "1209",
};
const order = {
  id: STORE_ORDER_ID,
  orderNumber: "GB-O-20260101010101-1234567890",
  checkoutId: CHECKOUT_ID,
  storeId: "60c72b2f9b1d8b2d88f10023",
  items: [
    {
      storeProductId: "60c72b2f9b1d8b2d88f10024",
      productName: "Basmati Rice 1kg",
      storeName: "North Market",
      quantity: 2,
      unitPrice: 13200,
      lineTotal: 26400,
    },
  ],
  subtotal: 29000,
  productDiscount: 2600,
  couponDiscount: 0,
  deliveryFee: 0,
  totalAmount: 26400,
  paymentStatus: "pending",
  orderStatus: "pending",
};
const checkout = {
  id: CHECKOUT_ID,
  checkoutNumber: "GB-20260101010101-ABCDEFGHIJ",
  childOrderIds: [STORE_ORDER_ID],
  childOrders: [order],
  subtotal: 29000,
  productDiscount: 2600,
  couponDiscount: 0,
  deliveryFee: 0,
  totalAmount: 26400,
  paymentMethod: "sslcommerz",
  paymentStatus: "pending",
  checkoutStatus: "pending",
  deliveryAddress: {
    recipientName: ADDRESS.recipientName,
    phone: ADDRESS.phone,
    street: ADDRESS.addressLine,
    area: ADDRESS.area,
    city: ADDRESS.city,
    postalCode: ADDRESS.postalCode,
    country: "Bangladesh",
  },
};

function renderCheckout() {
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/checkout"]}>
        <Routes>
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route
            path="/checkouts/:checkoutId"
            element={<CheckoutDetailsPage />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("authenticated checkout journey UI", () => {
  beforeEach(() => {
    queryClient.clear();
    window.sessionStorage.clear();
    vi.mocked(customerApi.getCurrentUser).mockResolvedValue({
      success: true,
      data: {
        user: { id: "customer-1", name: "Ayesha Rahman", roles: ["customer"] },
        csrfToken: "csrf",
      },
    });
    vi.mocked(customerApi.quoteCheckout).mockResolvedValue({
      success: true,
      data: {
        stores: [
          {
            storeId: "store-1",
            storeName: "North Market",
            items: [
              {
                storeProductId: "offer-1",
                productName: "Basmati Rice 1kg",
                quantity: 2,
                lineTotal: 26400,
                available: true,
              },
            ],
            subtotal: 29000,
            productDiscount: 2600,
            couponDiscount: 0,
            deliveryFee: 0,
            totalAmount: 26400,
          },
        ],
        subtotal: 29000,
        productDiscount: 2600,
        couponDiscount: 0,
        deliveryFee: 0,
        totalAmount: 26400,
        canCheckout: true,
      },
    });
    vi.mocked(customerApi.createCheckout).mockResolvedValue({
      success: true,
      data: { checkout },
    });
    vi.mocked(customerApi.getCheckout).mockResolvedValue({
      success: true,
      data: { checkout },
    });
  });

  it("reviews server totals by store, confirms once, and navigates to parent/child orders", async () => {
    const user = userEvent.setup();
    renderCheckout();

    expect(
      await screen.findByRole("heading", { name: "Delivery details" }),
    ).toBeInTheDocument();
    await user.type(
      screen.getByLabelText("Recipient name"),
      ADDRESS.recipientName,
    );
    await user.type(screen.getByLabelText("Contact number"), ADDRESS.phone);
    await user.type(
      screen.getByLabelText("Delivery address"),
      ADDRESS.addressLine,
    );
    await user.type(screen.getByLabelText("Area"), ADDRESS.area);
    await user.type(screen.getByLabelText("City"), ADDRESS.city);
    await user.type(screen.getByLabelText("Postal code"), ADDRESS.postalCode);
    await user.click(screen.getByRole("button", { name: "Review checkout" }));

    expect(
      await screen.findByRole("heading", { name: "North Market" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("৳264.00").length).toBeGreaterThan(0);
    expect(
      screen.getByText(/Selected method:\s*SSLCommerz/i),
    ).toBeInTheDocument();
    expect(customerApi.quoteCheckout).toHaveBeenCalledWith({
      deliveryAddress: ADDRESS,
      couponCode: "",
    });

    await user.click(screen.getByRole("button", { name: "Confirm checkout" }));
    await waitFor(() =>
      expect(customerApi.createCheckout).toHaveBeenCalledTimes(1),
    );
    const [createBody, idempotencyKey] = vi.mocked(customerApi.createCheckout)
      .mock.calls[0];
    expect(createBody).toEqual({
      deliveryAddress: ADDRESS,
      couponCode: "",
      paymentMethod: "sslcommerz",
    });
    expect(idempotencyKey).toMatch(/^[\da-f-]{36}$/i);
    expect(
      await screen.findByRole("heading", { name: "Order summary" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(`Checkout ${checkout.checkoutNumber}`),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "View store order →" }),
    ).toHaveAttribute("href", `/orders/${STORE_ORDER_ID}`);
  });
});
