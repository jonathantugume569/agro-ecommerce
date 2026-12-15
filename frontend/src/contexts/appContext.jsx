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
  acceptOrderItem,
  confirmOrderPayment,
  createOrder,
  fetchCategories,
  fetchCurrentUser,
  fetchDealerOrderItems,
  fetchDealerships,
  fetchOrders,
  fetchProducts,
  fulfillOrderItem,
  asList,
  loginUser,
  rejectOrderItem,
  registerDealer,
  registerFarmer,
  setUnauthorizedHandler,
  updateDelivery,
} from "../services/requests";
import { STORAGE_KEYS } from "../common/types";

const AppContext = createContext(undefined);

/**
 * @typedef {import("../common/types").User} User
 * @typedef {import("../common/types").Category} Category
 * @typedef {import("../common/types").Product} Product
 * @typedef {import("../common/types").Dealership} Dealership
 * @typedef {import("../common/types").Order} Order
 * @typedef {import("../common/types").OrderItem} OrderItem
 * @typedef {import("../common/types").CartItem} CartItem
 * @typedef {import("../common/types").ModalConfig} ModalConfig
 */

export function AppProvider({ children }) {
  const [isInitializing, setIsInitializing] = useState(true);
  const [user, setUser] = useState(/** @type {User | null} */ (null));

  // Domain Data
  const [categories, setCategories] = useState(/** @type {Category[]} */ ([]));
  const [products, setProducts] = useState(/** @type {Product[]} */ ([]));
  const [dealerships, setDealerships] = useState(/** @type {Dealership[]} */ ([]));
  const [orders, setOrders] = useState(/** @type {Order[]} */ ([]));
  const [dealerOrderItems, setDealerOrderItems] = useState(
    /** @type {OrderItem[]} */ ([]),
  );

  // Cart State (stores { product, quantity })
  const [cart, setCart] = useState(/** @returns {CartItem[]} */ () => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.CART));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  // Modal State
  const [modal, setModal] = useState(/** @type {ModalConfig} */ ({ isOpen: false }));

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
    setDealerOrderItems([]);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
  }, [logout]);

  // Catalog & Map Bounds Loader
  const refreshCatalog = useCallback(async (productParams = {}) => {
    const [catData, prodData, dealerData] = await Promise.all([
      fetchCategories(),
      fetchProducts(productParams),
      fetchDealerships(),
    ]);

    const productList = asList(prodData);
    setCategories(asList(catData));
    setProducts(productList);
    setDealerships(asList(dealerData));
    // Keep cart snapshots (price, stock) in step with the latest catalogue
    setCart((prev) =>
      prev.map((item) => ({
        ...item,
        product:
          productList.find((p) => p.id === item.product.id) || item.product,
      })),
    );
  }, []);

  // Role-Aware Order Loaders
  const refreshOrders = useCallback(
    async (activeUser, params = {}) => {
      if (!localStorage.getItem(STORAGE_KEYS.ACCESS) || !activeUser) return;

      if (activeUser.role === "FARMER") {
        const data = await fetchOrders(params);
        setOrders(asList(data));
      } else if (activeUser.role === "DEALER" && activeUser.is_verified) {
        const data = await fetchDealerOrderItems(params);
        setDealerOrderItems(asList(data));
      }
    },
    []
  );

  const refreshMe = useCallback(async () => {
    if (!localStorage.getItem(STORAGE_KEYS.ACCESS)) return null;
    const me = await fetchCurrentUser();
    setUser(me);
    return me;
  }, []);

  const init = useCallback(async () => {
    setIsInitializing(true);
    try {
      const tasks = [refreshCatalog()];

      if (localStorage.getItem(STORAGE_KEYS.ACCESS)) {
        tasks.push(
          fetchCurrentUser().then(async (me) => {
            setUser(me);
            await refreshOrders(me);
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
      await refreshOrders(data.user).catch(() => {}); // the dashboard reloads and reports it
      return data.user;
    },
    [notify, refreshOrders]
  );

  const register = useCallback(
    async (role, payload) => {
      const createAccount = role === "DEALER" ? registerDealer : registerFarmer;
      await notify.promise(createAccount(payload), {
        loading: "Creating your account...",
        success: "Account created. Signing you in...",
        error: (err) =>
          err instanceof Error ? err.message : "Could not create account",
      });
      return login(payload.username.trim(), payload.password);
    },
    [login, notify]
  );

  // Cart Actions (Product-based)
  const addToCart = useCallback(
    (product, quantity = 1) => {
      if (!product.is_available || product.stock_quantity < 1) {
        notify.warning("This product is currently out of stock.");
        return;
      }

      const existing = cart.find((item) => item.product.id === product.id);
      const nextQty = Math.min(
        (existing?.quantity || 0) + quantity,
        product.stock_quantity
      );
      if (existing && nextQty === existing.quantity) {
        notify.info(
          `Maximum available stock (${product.stock_quantity}) reached.`
        );
        return;
      }

      // Toasts stay out of the state updater: React may run updaters twice.
      setCart((prev) =>
        existing
          ? prev.map((item) =>
              item.product.id === product.id
                ? { ...item, quantity: nextQty }
                : item
            )
          : [...prev, { product, quantity: nextQty }]
      );
      notify.success(
        existing
          ? `Updated ${product.name} quantity (${nextQty})`
          : `Added ${product.name} to cart`
      );
    },
    [cart, notify]
  );

  const updateCartQuantity = useCallback((productId, quantity) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId
          ? { ...item, quantity: Math.min(quantity, item.product.stock_quantity) }
          : item
      )
    );
  }, []);

  const removeFromCart = useCallback(
    (productId) => {
      setCart((prev) => prev.filter((item) => item.product.id !== productId));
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
        (sum, item) => sum + parseFloat(item.product.price) * item.quantity,
        0
      ),
    [cart]
  );

  // Farmer Checkout & Payment Confirmation
  const placeOrder = useCallback(
    async (payload) => {
      if (cart.length === 0) {
        notify.warning("Your cart is empty.");
        return null;
      }

      const body = {
        ...payload,
        items: cart.map((c) => ({
          product_id: c.product.id,
          quantity: c.quantity,
        })),
      };

      const createdOrder = await notify.promise(createOrder(body), {
        loading: "Placing your order...",
        success: "Order placed successfully!",
        error: (err) =>
          err instanceof Error ? err.message : "Could not place order",
      });

      clearCart();
      // The order exists now, so a failed refresh must not look like a failed order.
      await Promise.allSettled([refreshOrders(user), refreshCatalog()]);
      return createdOrder;
    },
    [cart, clearCart, notify, refreshCatalog, refreshOrders, user]
  );

  const confirmPayment = useCallback(
    async (orderId, payload) => {
      const updated = await notify.promise(
        confirmOrderPayment(orderId, payload),
        {
          loading: "Confirming payment...",
          success: "Payment recorded.",
          error: (err) =>
            err instanceof Error ? err.message : "Payment confirmation failed",
        }
      );
      await refreshOrders(user);
      return updated;
    },
    [notify, refreshOrders, user]
  );

  // Dealer Order Item & Delivery Actions
  const handleAcceptOrderItem = useCallback(
    async (itemId, dropoffCoords = {}) => {
      const updated = await notify.promise(
        acceptOrderItem(itemId, dropoffCoords),
        {
          loading: "Accepting order item...",
          success: "Order item accepted.",
          error: (err) =>
            err instanceof Error ? err.message : "Failed to accept item",
        }
      );
      await refreshOrders(user);
      return updated;
    },
    [notify, refreshOrders, user]
  );

  const handleRejectOrderItem = useCallback(
    async (itemId) => {
      const updated = await notify.promise(rejectOrderItem(itemId), {
        loading: "Rejecting order item...",
        success: "Item rejected and stock restored.",
        error: (err) =>
          err instanceof Error ? err.message : "Failed to reject item",
      });
      await Promise.allSettled([refreshOrders(user), refreshCatalog()]);
      return updated;
    },
    [notify, refreshCatalog, refreshOrders, user]
  );

  const handleFulfillOrderItem = useCallback(
    async (itemId) => {
      const updated = await notify.promise(fulfillOrderItem(itemId), {
        loading: "Completing fulfillment...",
        success: "Order item marked as fulfilled.",
        error: (err) =>
          err instanceof Error ? err.message : "Failed to fulfill item",
      });
      await refreshOrders(user);
      return updated;
    },
    [notify, refreshOrders, user]
  );

  const handleUpdateDelivery = useCallback(
    async (deliveryId, payload) => {
      const updated = await notify.promise(
        updateDelivery(deliveryId, payload),
        {
          loading: "Updating delivery tracking...",
          success: "Delivery status updated.",
          error: (err) =>
            err instanceof Error ? err.message : "Failed to update delivery",
        }
      );
      await refreshOrders(user);
      return updated;
    },
    [notify, refreshOrders, user]
  );

  // Product Selectors (UUID strings)
  const getProductById = useCallback(
    (productId) => products.find((p) => p.id === String(productId)) || null,
    [products]
  );

  const getSimilarProducts = useCallback(
    (productId, sortBy = "price") => {
      const id = String(productId);
      const target = products.find((p) => String(p.id) === id);
      if (!target) return [];

      const stopWords = new Set([
        "the", "and", "for", "with", "per", "from", "that", "this",
        "pack", "bag", "bottle", "kg", "g", "ml", "l", "ltr",
      ]);

      const tokenize = (text) =>
        (text || "")
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, " ")
          .split(/\s+/)
          .filter((w) => w.length >= 2 && !stopWords.has(w));

      const targetNameTokens = new Set(tokenize(target.name));
      const targetDescTokens = new Set(tokenize(target.description));
      const targetPrice = parseFloat(target.price) || 0;
      const targetLoc = (target.dealership_location_label || "").toLowerCase();

      const scoreProduct = (p) => {
        let score = 0;
        const nameTokens = tokenize(p.name);
        const descTokens = tokenize(p.description);

        for (const t of nameTokens) {
          if (targetNameTokens.has(t)) score += 3;
          else if (targetDescTokens.has(t)) score += 1;
        }
        for (const t of descTokens) {
          if (targetNameTokens.has(t)) score += 1;
        }
        if (target.unit && p.unit === target.unit) score += 2;
        if (targetPrice > 0) {
          const pPrice = parseFloat(p.price) || 0;
          if (pPrice > 0 && Math.abs(pPrice - targetPrice) / targetPrice <= 0.5) {
            score += 1;
          }
        }
        return score;
      };

      const pool = products
        .filter((p) => p.category === target.category && String(p.id) !== id)
        .map((p) => ({ product: p, score: scoreProduct(p) }));

      pool.sort((a, b) => {
        // 1. Prioritize products that actually share keywords/unit with target
        const aRelevant = a.score > 0 ? 1 : 0;
        const bRelevant = b.score > 0 ? 1 : 0;
        if (aRelevant !== bRelevant) return bRelevant - aRelevant;

        // 2. Sort by user-selected comparison criterion
        const pa = a.product;
        const pb = b.product;
        let cmp = 0;

        if (sortBy === "price") {
          const priceA = parseFloat(pa.price);
          const priceB = parseFloat(pb.price);
          cmp =
            (Number.isFinite(priceA) ? priceA : Infinity) -
            (Number.isFinite(priceB) ? priceB : Infinity);
        } else if (sortBy === "dealership") {
          cmp = (pa.dealership_name || "").localeCompare(pb.dealership_name || "");
        } else if (sortBy === "location") {
          const locA = (pa.dealership_location_label || "").toLowerCase();
          const locB = (pb.dealership_location_label || "").toLowerCase();
          const aSame = targetLoc && locA === targetLoc ? 1 : 0;
          const bSame = targetLoc && locB === targetLoc ? 1 : 0;
          if (aSame !== bSame) {
            cmp = bSame - aSame;
          } else {
            cmp = (pa.dealership_location_label || "").localeCompare(
              pb.dealership_location_label || ""
            );
          }
        } else if (sortBy === "stock") {
          cmp = (pb.stock_quantity || 0) - (pa.stock_quantity || 0);
        }

        if (cmp !== 0) return cmp;

        // 3. Tie-break by similarity score, then price
        if (b.score !== a.score) return b.score - a.score;
        return (parseFloat(pa.price) || 0) - (parseFloat(pb.price) || 0);
      });

      return pool.map((item) => item.product);
    },
    [products]
  );

  const value = {
    isInitializing,
    user,
    init,
    login,
    register,
    logout,
    refreshMe,
    categories,
    products,
    dealerships,
    refreshCatalog,
    cart,
    cartCount,
    cartTotal,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    orders,
    dealerOrderItems,
    refreshOrders,
    placeOrder,
    confirmPayment,
    handleAcceptOrderItem,
    handleRejectOrderItem,
    handleFulfillOrderItem,
    handleUpdateDelivery,
    modal,
    openModal,
    closeModal,
    notify,
    getProductById,
    getSimilarProducts,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within an AppProvider");
  return ctx;
}