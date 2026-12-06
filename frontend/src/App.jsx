import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import AppRoutes from "./routes/AppRoutes";
import { Toaster } from "sonner";
import { AppProvider } from "./context/AppContext";
import AppModal from "./components/common/Modal";

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AuthProvider>
          <CartProvider>
            <AppRoutes />
            <AppModal />
            <Toaster
              position="top-right"
              richColors
              closeButton
              duration={4000}
              visibleToasts={4}
            />
          </CartProvider>
        </AuthProvider>
      </AppProvider>
    </BrowserRouter>
  );
}