import { Navigate, Route, Routes } from "react-router-dom";
import RoleRoute from "./RoleRoute";
import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import Profile from "../pages/farmer/Profile";
import VerificationRequest from "../pages/dealer/VerificationRequest";
import VerifyDealers from "../pages/admin/VerifyDealers";
import ManageUsers from "../pages/admin/ManageUsers";
import Cart from "../pages/farmer/Cart";
import Checkout from "../pages/farmer/Checkout";
import CheckoutPayment from "../pages/farmer/CheckoutPayment";
import MyOrders from "../pages/farmer/MyOrders";
import OrderDetail from "../pages/farmer/OrderDetail";
import DealerOrders from "../pages/dealer/DealerOrders";
import HomePage from "../pages/farmer/HomePage";
import Footer from "../components/common/Footer";
import Header from "../components/common/Header";
import MyListings from "../pages/dealer/MyListings";
import ListingForm from "../pages/dealer/ListingForm";
import AdminDashboard from "../pages/admin/Dashboard";
import DealerDashboard from "../pages/dealer/Dashboard";
import TrackDelivery from "../pages/farmer/TrackDelivery";
import UpdateDelivery from "../pages/dealer/UpdateDelivery";
import Categories from "../pages/admin/Categories";
// Payments pages: uncomment these two lines once the files are in your project.
// import PremiumPlans from "../pages/dealer/PremiumPlans";
// import CommissionReport from "../pages/admin/CommissionReport";

// The demo payment page (fixed items, no API) is only reachable when you run
// the dev server with VITE_LOCAL_CHECKOUT=true in frontend/.env
const localCheckoutEnabled =
  import.meta.env.DEV && import.meta.env.VITE_LOCAL_CHECKOUT === "true";

const Placeholder = ({ title }) => (
  <div className="page">
    <h1>{title}</h1>
    <p className="muted">Coming soon.</p>
  </div>
);

export default function AppRoutes() {
  return (
    <>
      <Header />

      <main className="bg-gray-100">
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/products" element={<HomePage />} />

          <Route element={<RoleRoute allowedRoles={["farmer", "dealer"]} />}>
            <Route path="/profile" element={<Profile />} />
          </Route>

          {/* FARMER ROUTES */}
          <Route element={<RoleRoute allowedRoles={["farmer"]} />}>
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            {localCheckoutEnabled && (
              <Route path="/checkout/payment" element={<CheckoutPayment />} />
            )}
            <Route path="/orders" element={<MyOrders />} />
            <Route path="/orders/:id" element={<OrderDetail />} />
            <Route path="/orders/:orderId/delivery" element={<TrackDelivery />} />
          </Route>

          {/* DEALER ROUTES */}
          <Route element={<RoleRoute allowedRoles={["dealer"]} />}>
            <Route path="/dealer/dashboard" element={<DealerDashboard />} />
            <Route path="/dealer/verification" element={<VerificationRequest />} />
            <Route path="/dealer/listings" element={<MyListings />} />
            <Route path="/dealer/listings/new" element={<ListingForm />} />
            <Route path="/dealer/listings/:id/edit" element={<ListingForm />} />
            <Route path="/dealer/orders" element={<DealerOrders />} />
            <Route path="/dealer/orders/:orderId/delivery" element={<UpdateDelivery />} />
            {/* <Route path="/dealer/premium" element={<PremiumPlans />} /> */}
          </Route>

          {/* ADMIN ROUTES */}
          <Route element={<RoleRoute allowedRoles={["admin"]} />}>
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/verifications" element={<VerifyDealers />} />
            <Route path="/admin/users" element={<ManageUsers />} />
            <Route path="/admin/categories" element={<Categories />} />
            {/* <Route path="/admin/commissions" element={<CommissionReport />} /> */}
          </Route>

          <Route path="*" element={<Placeholder title="Page not found" />} />
        </Routes>
      </main>

      <Footer />
    </>
  );
}