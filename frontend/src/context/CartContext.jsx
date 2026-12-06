import { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { getListing } from "../api/productsApi";
import useAuth from "../hooks/useAuth";
import { listingToCartItem } from "../utils/orderHelpers";

export const CartContext = createContext(null);

const keyFor = (user) => (user ? `cart_${user.id}` : null);

function load(key) {
  if (!key) return [];
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const { user } = useAuth();
  const key = keyFor(user);
  const [items, setItems] = useState(() => load(key));
  const itemsRef = useRef(items);

  useEffect(() => {
    setItems(load(key));
  }, [key]);

  useEffect(() => {
    itemsRef.current = items;
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify(items));
    } catch {
      // The cart remains usable in memory if browser storage is unavailable.
    }
  }, [items, key]);

  const addItem = useCallback((item, quantity = 1) => {
    setItems((current) => {
      const existing = current.find((entry) => entry.listingId === item.listingId);
      const max = item.stock ?? existing?.stock ?? Infinity;
      if (existing) {
        return current.map((entry) =>
          entry.listingId === item.listingId
            ? { ...entry, ...item, quantity: Math.min(entry.quantity + quantity, max) }
            : entry
        );
      }
      return [...current, { ...item, quantity: Math.min(quantity, max) }];
    });
  }, []);

  const updateQuantity = useCallback((listingId, quantity) => {
    setItems((current) =>
      current.map((item) =>
        item.listingId === listingId
          ? { ...item, quantity: Math.max(1, Math.min(quantity, item.stock ?? Infinity)) }
          : item
      )
    );
  }, []);

  const removeItem = useCallback((listingId) => {
    setItems((current) => current.filter((item) => item.listingId !== listingId));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const refreshCart = useCallback(async () => {
    const current = itemsRef.current;
    if (current.length === 0) return;

    const results = await Promise.allSettled(current.map((item) => getListing(item.listingId)));
    const patches = new Map();
    let priceChanged = false;

    results.forEach((result, index) => {
      const item = current[index];
      if (result.status === "rejected") {
        if (result.reason?.response?.status === 404) {
          patches.set(item.listingId, { unavailable: true });
        }
        return;
      }

      const listing = result.value;
      const fresh = listingToCartItem(listing);
      if (fresh.price !== Number(item.price)) priceChanged = true;
      patches.set(item.listingId, {
        ...fresh,
        unavailable: !listing.is_active || listing.stock < 1,
      });
    });

    setItems((latest) =>
      latest.map((item) => {
        const patch = patches.get(item.listingId);
        if (!patch) return item;
        const stock = patch.stock ?? item.stock;
        const quantity = patch.unavailable
          ? item.quantity
          : Math.max(1, Math.min(item.quantity, stock));
        return { ...item, ...patch, quantity };
      })
    );

    if (priceChanged) toast.info("Some prices in your cart have changed.");
  }, []);

  const value = useMemo(
    () => ({
      items,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      refreshCart,
      hasUnavailable: items.some((item) => item.unavailable),
      totalItems: items.reduce((sum, item) => sum + item.quantity, 0),
      totalPrice: items
        .filter((item) => !item.unavailable)
        .reduce((sum, item) => sum + item.quantity * Number(item.price), 0),
    }),
    [items, addItem, updateQuantity, removeItem, clearCart, refreshCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
