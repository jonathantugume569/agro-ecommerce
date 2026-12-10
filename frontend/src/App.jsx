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
import { SkeletonTheme } from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <SkeletonTheme baseColor="#e2e8f0" highlightColor="#f8fafc">
      <AppProvider>
        <Router>
          <ScrollToTop />
          <Header />
          <main className="flex flex-col min-h-screen mx-auto max-w-7xl">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/products/:id" element={<ProductDetails />} />
              <Route path="/dealers" element={<DealersPage />} />
              <Route path="/dealers/:id" element={<DealerDetails />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/dashboard/*" element={<DashboardPage />} />
              <Route path="*" element={<div>404 Not Found</div>} />
            </Routes>
          </main>

          <Footer />
        </Router>

        <Toaster
          position="top-right"
          closeButton
          duration={4000}
          visibleToasts={4}
        />
        <ModalCard />
      </AppProvider>
    </SkeletonTheme>
  );
}
