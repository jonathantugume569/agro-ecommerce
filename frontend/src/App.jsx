import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
import { Toaster } from "sonner";
import { AppProvider } from "./contexts/appContext";
import ModalCard from "./components/modal";
import Header from "./components/header";
import Footer from "./components/footer";
import HomePage from "./pages/home";
import ProductDetails from "./pages/productDetails";
import { useEffect } from "react";
import CartPage from "./pages/cart";
import DealersPage from "./pages/dealers";
import DealerDetails from "./pages/dealerDetails";
import DashboardPage from "./pages/dashboard";
import CategoriesPage from "./pages/categories";
import { SkeletonTheme } from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function AppLayout() {
  const { pathname } = useLocation();
  const isDashboard = pathname.startsWith("/dashboard");

  return (
    <>
      <ScrollToTop />
      <Header />
      <main
        className={
          isDashboard
            ? "h-[calc(100dvh-4rem)] w-full max-w-none overflow-hidden"
            : "mx-auto flex min-h-screen w-full max-w-7xl flex-col"
        }
      >
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/products/:id" element={<ProductDetails />} />
          <Route path="/dealers" element={<DealersPage />} />
          <Route path="/dealers/:id" element={<DealerDetails />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/dashboard/*" element={<DashboardPage />} />
          <Route path="*" element={<div>404 Not Found</div>} />
        </Routes>
      </main>
      {!isDashboard && <Footer />}
    </>
  );
}

export default function App() {
  return (
    <SkeletonTheme baseColor="#e5e7eb" highlightColor="#f9fafb">
      <AppProvider>
        <Router>
          <AppLayout />
          {/* Inside the Router: modal content (e.g. AgroMap) uses router hooks */}
          <ModalCard />
        </Router>
        <Toaster
          position="top-right"
          closeButton
          duration={4000}
          visibleToasts={4}
        />
      </AppProvider>
    </SkeletonTheme>
  );
}