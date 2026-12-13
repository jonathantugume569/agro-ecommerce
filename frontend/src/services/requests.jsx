import { STORAGE_KEYS } from "../common/types";

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "http://localhost:8000";

/**
 * @typedef {import("../common/types").User} User
 * @typedef {import("../common/types").Dealership} Dealership
 * @typedef {import("../common/types").Verification} Verification
 * @typedef {import("../common/types").Category} Category
 * @typedef {import("../common/types").Product} Product
 * @typedef {import("../common/types").Order} Order
 * @typedef {import("../common/types").OrderItem} OrderItem
 * @typedef {import("../common/types").Delivery} Delivery
 * @typedef {import("../common/types").AuthResponse} AuthResponse
 * @typedef {import("../common/types").CheckoutPayload} CheckoutPayload
 * @typedef {import("../common/types").PaymentUpdatePayload} PaymentUpdatePayload
 * @typedef {import("../common/types").DeliveryUpdatePayload} DeliveryUpdatePayload
 */

let onUnauthorizedCallback = null;
let refreshing = null;

/**
 * Normalise a DRF list response (plain array or paginated) to an array.
 * @template T
 * @param {import("../common/types").ApiList<T> | null | undefined} value
 * @returns {T[]}
 */
export const asList = (value) =>
  Array.isArray(value) ? value : value?.results || [];

/**
 * Refresh the access token once, however many requests hit a 401 at the same
 * time. Parallel refreshes would reuse a rotated refresh token and fail.
 * @returns {Promise<string | null>} the new access token, or null if the session is over
 */
function refreshAccessToken() {
  refreshing ??= (async () => {
    const res = await fetch(`${API_BASE_URL}/api/auth/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        refresh: localStorage.getItem(STORAGE_KEYS.REFRESH),
      }),
    });
    if (res.status >= 500) throw new Error("Server unavailable. Please try again.");
    if (!res.ok) {
      localStorage.removeItem(STORAGE_KEYS.ACCESS);
      localStorage.removeItem(STORAGE_KEYS.REFRESH);
      return null;
    }
    const { access, refresh } = await res.json();
    localStorage.setItem(STORAGE_KEYS.ACCESS, access);
    if (refresh) localStorage.setItem(STORAGE_KEYS.REFRESH, refresh);
    return access;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/**
 * Register a global handler (e.g. context logout) when token refresh fails.
 * @param {() => void} cb
 */
export function setUnauthorizedHandler(cb) {
  onUnauthorizedCallback = cb;
}

/**
 * Build query string from an object, omitting undefined/null/empty values.
 * @param {Record<string, any>} [params]
 */
function buildQueryString(params) {
  if (!params) return "";
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      search.append(key, String(value));
    }
  });
  const str = search.toString();
  return str ? `?${str}` : "";
}

/**
 * Master HTTP request function for all Django REST endpoints.
 *
 * @template T
 * @param {string} endpoint - API path starting with `/` (e.g. "/api/orders/")
 * @param {Object} [config]
 * @param {string} [config.method="GET"]
 * @param {any} [config.body] - Plain object (auto-JSON stringified) or FormData
 * @param {Record<string, any>} [config.params] - Query parameters
 * @param {boolean} [config.auth=true] - Attach Bearer token if present
 * @param {Record<string, string>} [config.headers]
 * @returns {Promise<T>}
 */
export async function apiRequest(endpoint, config = {}) {
  const {
    method = "GET",
    body,
    params,
    auth = true,
    headers: customHeaders = {},
  } = config;

  const url = `${API_BASE_URL}${endpoint}${buildQueryString(params)}`;
  const isFormData = body instanceof FormData;

  const buildHeaders = (token) => {
    const headers = new Headers(customHeaders);
    if (auth && token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    if (!isFormData && body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    return headers;
  };

  const fetchOptions = {
    method,
    headers: buildHeaders(localStorage.getItem(STORAGE_KEYS.ACCESS)),
    body:
      body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  };

  let res = await fetch(url, fetchOptions);

  // Silent JWT refresh on 401
  if (
    res.status === 401 &&
    auth &&
    localStorage.getItem(STORAGE_KEYS.REFRESH)
  ) {
    const access = await refreshAccessToken();
    if (!access) {
      onUnauthorizedCallback?.();
      throw new Error("Session expired. Please log in again.");
    }
    res = await fetch(url, { ...fetchOptions, headers: buildHeaders(access) });
  }

  if (!res.ok) {
    const errData = (await res.json().catch(() => null)) || {};
    const message = Array.isArray(errData.detail)
      ? errData.detail.join(", ")
      : errData.detail ||
        Object.entries(errData)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
          .join(" | ") ||
        `Request failed (${res.status})`;
    throw new Error(message);
  }

  const text = await res.text();
  return text ? JSON.parse(text) : undefined;
}

// ============================================================================
// Endpoint Helpers built on top of `apiRequest`
// ============================================================================

// --- Auth & Profiles ---
/** @returns {Promise<AuthResponse>} */
export const loginUser = (username, password) =>
  apiRequest("/api/auth/login/", {
    method: "POST",
    body: { username, password },
    auth: false,
  });

export const registerFarmer = (payload) =>
  apiRequest("/api/auth/register/farmer/", {
    method: "POST",
    body: payload,
    auth: false,
  });

export const registerDealer = (payload) =>
  apiRequest("/api/auth/register/dealer/", {
    method: "POST",
    body: payload,
    auth: false,
  });

/** @returns {Promise<User>} */
export const fetchCurrentUser = () => apiRequest("/api/auth/me/");

/** @returns {Promise<User>} */
export const updateCurrentUser = (payload) =>
  apiRequest("/api/auth/me/", {
    method: "PATCH",
    body: payload,
  });

export const updateFarmerLocation = (payload) =>
  apiRequest("/api/auth/me/farmer-location/", {
    method: "PATCH",
    body: payload,
  });

// --- Dealerships & Admin Verification ---
/** @returns {Promise<import("../common/types").ApiList<Dealership>>} */
export const fetchDealerships = (params = {}) =>
  apiRequest("/api/dealerships/", { params, auth: false });

/** @returns {Promise<Dealership>} */
export const fetchDealershipById = (id) =>
  apiRequest(`/api/dealerships/${id}/`, { auth: false });

/** @returns {Promise<Dealership>} */
export const fetchMyDealership = () => apiRequest("/api/dealerships/mine/");

/** @param {FormData} payload
 * @returns {Promise<Dealership>} */
export const createDealership = (payload) =>
  apiRequest("/api/dealerships/", {
    method: "POST",
    body: payload, // Pass FormData when uploading registration_document / logo
  });

/** @returns {Promise<Dealership>} */
export const updateDealership = (id, payload) =>
  apiRequest(`/api/dealerships/${id}/`, {
    method: "PATCH",
    body: payload,
  });

/** @returns {Promise<import("../common/types").ApiList<Verification>>} */
export const fetchVerifications = (params = {}) =>
  apiRequest("/api/verifications/", { params });

/** @returns {Promise<Verification>} */
export const approveVerification = (id, admin_notes = "") =>
  apiRequest(`/api/verifications/${id}/approve/`, {
    method: "POST",
    body: { admin_notes },
  });

/** @returns {Promise<Verification>} */
export const rejectVerification = (id, admin_notes) =>
  apiRequest(`/api/verifications/${id}/reject/`, {
    method: "POST",
    body: { admin_notes },
  });

// --- Categories & Products ---
/** @returns {Promise<import("../common/types").ApiList<Category>>} */
export const fetchCategories = () =>
  apiRequest("/api/categories/", { auth: false });

/** @returns {Promise<import("../common/types").ApiList<Product>>} */
export const fetchProducts = (params = {}) =>
  apiRequest("/api/products/", { params, auth: false });

/** @returns {Promise<import("../common/types").ApiList<Product>>} */
export const fetchMyProducts = (params = {}) =>
  apiRequest("/api/products/", { params: { ...params, mine: true } });

/** @returns {Promise<Product>} */
export const fetchProductById = (id) =>
  apiRequest(`/api/products/${id}/`, { auth: false });

export const fetchProductReviews = (productId) =>
  apiRequest("/api/reviews/", {
    params: { product: productId },
    auth: false,
  });

export const createProductReview = (payload) =>
  apiRequest("/api/reviews/", {
    method: "POST",
    body: payload,
  });

/** @returns {Promise<Product>} */
export const createProduct = (payload) =>
  apiRequest("/api/products/", {
    method: "POST",
    body: payload, // Supports FormData for product image
  });

/** @returns {Promise<Product>} */
export const updateProduct = (id, payload) =>
  apiRequest(`/api/products/${id}/`, {
    method: "PATCH",
    body: payload,
  });

export const deleteProduct = (id) =>
  apiRequest(`/api/products/${id}/`, { method: "DELETE" });

// --- Farmer Orders & Payments ---
/** @returns {Promise<import("../common/types").ApiList<Order>>} */
export const fetchOrders = (params = {}) =>
  apiRequest("/api/orders/", { params });

/** @returns {Promise<Order>} */
export const fetchOrderById = (orderId) =>
  apiRequest(`/api/orders/${orderId}/`);

/** @param {CheckoutPayload & { items: { product_id: string, quantity: number }[] }} orderPayload
 * @returns {Promise<Order>} */
export const createOrder = (orderPayload) =>
  apiRequest("/api/orders/", {
    method: "POST",
    body: orderPayload,
  });

/** @param {string} orderId
 * @param {PaymentUpdatePayload} payload
 * @returns {Promise<Order>} */
export const confirmOrderPayment = (orderId, payload) =>
  apiRequest(`/api/orders/${orderId}/confirm-payment/`, {
    method: "POST",
    body: payload,
  });

// --- Dealer Incoming Order Items ---
/** @returns {Promise<import("../common/types").ApiList<OrderItem>>} */
export const fetchDealerOrderItems = (params = {}) =>
  apiRequest("/api/dealer/order-items/", { params });

/** @returns {Promise<OrderItem>} */
export const acceptOrderItem = (itemId, dropoffCoords = {}) =>
  apiRequest(`/api/dealer/order-items/${itemId}/accept/`, {
    method: "POST",
    body: dropoffCoords,
  });

/** @returns {Promise<OrderItem>} */
export const rejectOrderItem = (itemId) =>
  apiRequest(`/api/dealer/order-items/${itemId}/reject/`, {
    method: "POST",
  });

/** @returns {Promise<OrderItem>} */
export const fulfillOrderItem = (itemId) =>
  apiRequest(`/api/dealer/order-items/${itemId}/fulfill/`, {
    method: "POST",
  });

export const cancelOrderRequest = (orderId) =>
  apiRequest(`/api/orders/${orderId}/cancel/`, { method: "POST" });

// --- Live Leaflet Delivery Tracking ---
/** @returns {Promise<import("../common/types").ApiList<Delivery>>} */
export const fetchDeliveries = (params = {}) =>
  apiRequest("/api/deliveries/", { params });

/** @returns {Promise<Delivery>} */
export const fetchDeliveryById = (deliveryId) =>
  apiRequest(`/api/deliveries/${deliveryId}/`);

/** @param {string} deliveryId
 * @param {DeliveryUpdatePayload} payload
 * @returns {Promise<Delivery>} */
export const updateDelivery = (deliveryId, payload) =>
  apiRequest(`/api/deliveries/${deliveryId}/`, {
    method: "PATCH",
    body: payload,
  });