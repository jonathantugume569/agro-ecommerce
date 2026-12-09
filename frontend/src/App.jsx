import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { AppProvider } from "./contexts/appContext";
import ModalCard from "./components/modal";
import Header from "./components/header";
import Footer from "./components/footer";
import HomePage from "./pages/home";
import ProductDetails from "./pages/productDetails";
import { useEffect } from "react";
import CartPage from "./pages/cart";

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <AppProvider>
      <Router>
        <ScrollToTop />
        <Header />
        <main class="flex flex-col min-h-screen mx-auto max-w-7xl">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/products/:id" element={<ProductDetails />} />
            <Route path="/cart" element={<CartPage />} />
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
  );
}
