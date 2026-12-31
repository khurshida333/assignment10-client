// client/src/app/App.jsx
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { SiteLayout } from "../components/layout/SiteLayout.jsx";
import { ProductDetailsPage } from "../features/catalogue/ProductDetailsPage.jsx";
import { ShopPage } from "../features/catalogue/ShopPage.jsx";
import { NotFoundPage } from "../features/errors/NotFoundPage.jsx";
import { CartPage } from "../features/cart/CartPage.jsx";
import { CheckoutPage } from "../features/checkout/CheckoutPage.jsx";
import { CheckoutDetailsPage } from "../features/checkout/CheckoutDetailsPage.jsx";
import { CheckoutHistoryPage } from "../features/checkout/CheckoutHistoryPage.jsx";
import { OrderDetailsPage } from "../features/checkout/OrderDetailsPage.jsx";
import { LoginPage } from "../features/auth/LoginPage.jsx";
import { ProfilePage } from "../features/auth/ProfilePage.jsx";
import { RegisterPage } from "../features/auth/RegisterPage.jsx";
import { HomePage } from "../features/home/HomePage.jsx";
import { AdminDashboardPage } from "../features/admin/AdminDashboardPage.jsx";
import { ManagerDashboardPage } from "../features/manager/ManagerDashboardPage.jsx";
import { NotificationsPage } from "../features/notifications/NotificationsPage.jsx";
import { GroceryPlannerPage } from "../features/planner/GroceryPlannerPage.jsx";
import { AdminSellerApplicationsPage } from "../features/seller/AdminSellerApplicationsPage.jsx";
import { SellerApplicationPage } from "../features/seller/SellerApplicationPage.jsx";
import { StoreDetailsPage } from "../features/stores/StoreDetailsPage.jsx";
import { StoresPage } from "../features/stores/StoresPage.jsx";
import { WishlistPage } from "../features/wishlist/WishlistPage.jsx";
import { AppProviders } from "./providers.jsx";

export function App() {
  return (
    <AppProviders>
      <BrowserRouter>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route
              path="/products/:productId"
              element={<ProductDetailsPage />}
            />
            <Route path="/stores" element={<StoresPage />} />
            <Route path="/stores/:storeId" element={<StoreDetailsPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/checkouts" element={<CheckoutHistoryPage />} />
            <Route
              path="/checkouts/:checkoutId"
              element={<CheckoutDetailsPage />}
            />
            <Route path="/orders/:orderId" element={<OrderDetailsPage />} />
            <Route path="/planner" element={<GroceryPlannerPage />} />
            <Route path="/manager" element={<ManagerDashboardPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/become-seller" element={<SellerApplicationPage />} />
            <Route
              path="/admin/seller-applications"
              element={<AdminSellerApplicationsPage />}
            />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProviders>
  );
}