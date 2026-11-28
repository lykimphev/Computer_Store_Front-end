import { Suspense, lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import { ScrollToTop } from "../components/ScrollToTop";
import { HomePage } from "../pages/HomePage";
import { CartPage } from "../pages/CartPage";
import { OrderSuccessPage } from "../pages/OrderSuccessPage";

// Heavier or rarely visited screens are split into their own bundles so the
// storefront's first load stays small. Admin code never reaches shoppers' browsers
// until someone opens /admin.
const PCBuilderPage = lazy(() => import("../pages/PCBuilderPage").then((m) => ({ default: m.PCBuilderPage })));
const ProfilePage = lazy(() => import("../pages/ProfilePage").then((m) => ({ default: m.ProfilePage })));
const LoginPage = lazy(() => import("../pages/LoginPage").then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import("../pages/RegisterPage").then((m) => ({ default: m.RegisterPage })));
const AdminPage = lazy(() => import("../pages/AdminPage").then((m) => ({ default: m.AdminPage })));
const ForgotPasswordPage = lazy(() =>
  import("../pages/ResetPasswordPage").then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import("../pages/ResetPasswordPage").then((m) => ({ default: m.ResetPasswordPage }))
);

const PageLoader = () => (
  <div className="container py-5 text-center text-secondary">
    <div className="spinner-border spinner-border-sm me-2" role="status" />
    Loading...
  </div>
);

/**
 * APPLICATION ROUTES COMPONENT
 * ============================
 * Storefront pages load eagerly; secondary pages load on demand.
 */
export function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/pc-builder" element={<PCBuilderPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/order-success" element={<OrderSuccessPage />} />
          </Route>

          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/admin" element={<AdminPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  );
}

export default AppRoutes;
