import { Navigate, Route, Routes } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import AccountPage from "../pages/AccountPage";
import CartPage from "../pages/CartPage";
import CheckoutPage from "../pages/CheckoutPage";
import HomePage from "../pages/HomePage";
import LoginPage from "../pages/LoginPage";
import OrderSuccessPage from "../pages/OrderSuccessPage";
import ProductDetailPage from "../pages/ProductDetailPage";
import ProductsPage from "../pages/ProductsPage";
import SignupPage from "../pages/SignupPage";

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/index.html" element={<Navigate to="/" replace />} />

        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products.html" element={<ProductsPage />} />

        <Route path="/product" element={<ProductDetailPage />} />
        <Route path="/product/:id" element={<ProductDetailPage />} />
        <Route path="/product.html" element={<ProductDetailPage />} />

        <Route path="/cart" element={<CartPage />} />
        <Route path="/cart.html" element={<CartPage />} />

        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/checkout.html" element={<CheckoutPage />} />

        <Route path="/success" element={<OrderSuccessPage />} />
        <Route path="/success.html" element={<OrderSuccessPage />} />

        <Route path="/account" element={<AccountPage />} />
        <Route path="/account.html" element={<AccountPage />} />

        <Route path="/login" element={<LoginPage />} />
        <Route path="/login.html" element={<LoginPage />} />

        <Route path="/signup" element={<SignupPage />} />
        <Route path="/signup.html" element={<SignupPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
