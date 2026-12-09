import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { toast } from "sonner";
import {
  cancelOrderRequest,
  createOrder,
  fetchCategories,
  fetchCurrentUser,
  fetchDealers,
  fetchListings,
  fetchOrders,
  fetchProducts,
  loginUser,
  setUnauthorizedHandler,
} from "../services/requests";
import { STORAGE_KEYS } from "../common/types";

const AppContext = createContext(undefined);

export function AppProvider({ children }) {
  const [isInitializing, setIsInitializing] = useState(true);
  const [user, setUser] = useState(null);

  // Domain Data
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [listings, setListings] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [orders, setOrders] = useState([]);

  // Cart State
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CART);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Modal State
  const [modal, setModal] = useState({ isOpen: false });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
  }, [cart]);

  // Sonner Toast Helpers
  const notify = useMemo(
    () => ({
      success: (message, description) => toast.success(message, { description }),
      error: (message, description) => toast.error(message, { description }),
      info: (message, description) => toast.info(message, { description }),
      warning: (message, description) => toast.warning(message, { description }),
      promise: (promise, msgs) => {
        toast.promise(promise, msgs);
        return promise;
      },
    }),
    []
  );

  // Modal Controls
  const openModal = useCallback((config) => {
    setModal({ ...config, isOpen: true });
  }, []);

  const closeModal = useCallback(() => {
    setModal((prev) => ({ ...prev, isOpen: false }));
  }, []);

  // Auth Controls
  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.ACCESS);
    localStorage.removeItem(STORAGE_KEYS.REFRESH);
    setUser(null);
    setOrders([]);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
  }, [logout]);

  // Loaders & Init
  const refreshCatalog = useCallback(async () => {
    const [catData, prodData, listData, dealerData] = await Promise.all([
      fetchCategories(),
      fetchProducts({ page_size: 50 }),
      fetchListings({ in_stock: true, page_size: 50 }),
      fetchDealers({ page_size: 50 }),
    ]);

    setCategories(catData);
    setProducts(prodData.results);
    setListings(listData.results);
    setDealers(dealerData.results);
  }, []);

  const refreshOrders = useCallback(async (status) => {
    if (!localStorage.getItem(STORAGE_KEYS.ACCESS)) return;
    const data = await fetchOrders({ status, page_size: 50 });
    setOrders(data.results);
  }, []);

  const init = useCallback(async () => {
    setIsInitializing(true);
    try {
      const tasks = [refreshCatalog()];

      if (localStorage.getItem(STORAGE_KEYS.ACCESS)) {
        tasks.push(
          fetchCurrentUser().then(async (me) => {
            setUser(me);
            await refreshOrders();
          })
        );
      }

      await Promise.all(tasks);
    } catch (err) {
      notify.error(
        "Failed to initialize application",
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setIsInitializing(false);
    }
  }, [notify, refreshCatalog, refreshOrders]);

  useEffect(() => {
    init();
  }, [init]);

  const login = useCallback(
    async (username, password) => {
      const data = await notify.promise(loginUser(username, password), {
        loading: "Signing in...",
        success: (res) => `Welcome back, ${res.user.username}`,
        error: (err) =>
          err instanceof Error ? err.message : "Invalid credentials",
      });

      localStorage.setItem(STORAGE_KEYS.ACCESS, data.access);
      localStorage.setItem(STORAGE_KEYS.REFRESH, data.refresh);
      setUser(data.user);
      await refreshOrders();
    },
    [notify, refreshOrders]
  );

  // Cart Actions
  const addToCart = useCallback(
    (listing, quantity = 1) => {
      if (!listing.is_active || listing.stock < 1) {
        notify.warning("This listing is currently out of stock.");
        return;
      }

      setCart((prev) => {
        const existing = prev.find((item) => item.listing.id === listing.id);
        if (existing) {
          const nextQty = Math.min(existing.quantity + quantity, listing.stock);
          if (nextQty === existing.quantity) {
            notify.info(`Maximum available stock (${listing.stock}) reached.`);
            return prev;
          }
          notify.success(`Updated ${listing.product.name} quantity (${nextQty})`);
          return prev.map((item) =>
            item.listing.id === listing.id
              ? { ...item, quantity: nextQty }
              : item
          );
        }

        const safeQty = Math.min(quantity, listing.stock);
        notify.success(`Added ${listing.product.name} to cart`);
        return [...prev, { listing, quantity: safeQty }];
      });
    },
    [notify]
  );

  const updateCartQuantity = useCallback((listingId, quantity) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.listing.id !== listingId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.listing.id === listingId
          ? { ...item, quantity: Math.min(quantity, item.listing.stock) }
          : item
      )
    );
  }, []);

  const removeFromCart = useCallback(
    (listingId) => {
      setCart((prev) => prev.filter((item) => item.listing.id !== listingId));
      notify.info("Item removed from cart");
    },
    [notify]
  );

  const clearCart = useCallback(() => setCart([]), []);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartTotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + parseFloat(item.listing.price) * item.quantity,
        0
      ),
    [cart]
  );

  // Order Actions
  const placeOrder = useCallback(
    async (payload) => {
      if (cart.length === 0) {
        notify.warning("Your cart is empty.");
        return [];
      }

      const body = {
        ...payload,
        items: cart.map((c) => ({
          listing: c.listing.id,
          quantity: c.quantity,
        })),
        expected_total: cartTotal.toFixed(2),
      };

      const createdOrders = await notify.promise(createOrder(body), {
        loading: "Placing your order...",
        success: (res) =>
          `Placed ${res.length} order${res.length > 1 ? "s" : ""} successfully!`,
        error: (err) =>
          err instanceof Error ? err.message : "Could not place order",
      });

      clearCart();
      await Promise.all([refreshOrders(), refreshCatalog()]);
      return createdOrders;
    },
    [cart, cartTotal, clearCart, notify, refreshCatalog, refreshOrders]
  );

  const cancelOrder = useCallback(
    async (orderId) => {
      await notify.promise(cancelOrderRequest(orderId), {
        loading: "Cancelling order...",
        success: "Order cancelled and stock restored.",
        error: (err) =>
          err instanceof Error ? err.message : "Failed to cancel order",
      });
      await Promise.all([refreshOrders(), refreshCatalog()]);
    },
    [notify, refreshCatalog, refreshOrders]
  );

  const getProductById = useCallback(
    (productId) => {
      const numericId = Number(productId);
      return products.find((p) => p.id === numericId) || null;
    },
    [products]
  );

  const getListingsForProduct = useCallback(
    (productId) => {
      const numericId = Number(productId);
      return listings.filter((l) => l.product?.id === numericId);
    },
    [listings]
  );

  const getSimilarListings = useCallback(
    (productId, sortBy = "price") => {
      const numericId = Number(productId);
      const target = products.find((p) => p.id === numericId);

      // Compare offers for the same product + same-category alternatives
      const pool = listings.filter(
        (l) =>
          l.product?.id === numericId ||
          (target && l.product?.category === target.category)
      );

      return [...pool].sort((a, b) => {
        if (sortBy === "price") {
          return parseFloat(a.price) - parseFloat(b.price);
        }
        if (sortBy === "dealer") {
          return (a.dealer?.business_name || "").localeCompare(
            b.dealer?.business_name || ""
          );
        }
        if (sortBy === "location") {
          return (a.location || a.dealer?.district || "").localeCompare(
            b.location || b.dealer?.district || ""
          );
        }
        if (sortBy === "stock") {
          return (b.stock || 0) - (a.stock || 0);
        }
        return 0;
      });
    },
    [listings, products]
  );

  const value = {
    isInitializing,
    user,
    init,
    login,
    logout,
    categories,
    products,
    listings,
    dealers,
    refreshCatalog,
    cart,
    cartCount,
    cartTotal,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    orders,
    refreshOrders,
    placeOrder,
    cancelOrder,
    modal,
    openModal,
    closeModal,
    notify,
    getProductById,
    getListingsForProduct,
    getSimilarListings,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within an AppProvider");
  return ctx;
}