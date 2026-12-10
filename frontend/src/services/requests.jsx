import { STORAGE_KEYS } from "../common/types";

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "http://localhost:8000";

let onUnauthorizedCallback = null;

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
    const refreshRes = await fetch(`${API_BASE_URL}/api/auth/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        refresh: localStorage.getItem(STORAGE_KEYS.REFRESH),
      }),
    });

    if (refreshRes.ok) {
      const { access, refresh } = await refreshRes.json();
      localStorage.setItem(STORAGE_KEYS.ACCESS, access);
      if (refresh) {
        localStorage.setItem(STORAGE_KEYS.REFRESH, refresh);
      }
      res = await fetch(url, {
        ...fetchOptions,
        headers: buildHeaders(access),
      });
    } else {
      localStorage.removeItem(STORAGE_KEYS.ACCESS);
      localStorage.removeItem(STORAGE_KEYS.REFRESH);
      onUnauthorizedCallback?.();
      throw new Error("Session expired. Please log in again.");
    }
  }

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    const message = Array.isArray(errData.detail)
      ? errData.detail.join(", ")
      : errData.detail ||
        Object.entries(errData)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
          .join(" | ") ||
        `Request failed (${res.status})`;
    throw new Error(message);
  }

  if (res.status === 204) return undefined;
  return res.json();
}

// ============================================================================
// Endpoint Helpers built on top of `apiRequest`
// ============================================================================

// --- Auth & Profiles ---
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

export const fetchCurrentUser = () => apiRequest("/api/auth/me/");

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
export const fetchDealerships = (params = {}) =>
  apiRequest("/api/dealerships/", { params, auth: false });

export const fetchDealershipById = (id) =>
  apiRequest(`/api/dealerships/${id}/`, { auth: false });

export const fetchMyDealership = () => apiRequest("/api/dealerships/mine/");

export const createDealership = (payload) =>
  apiRequest("/api/dealerships/", {
    method: "POST",
    body: payload, // Pass FormData when uploading registration_document / logo
  });

export const updateDealership = (id, payload) =>
  apiRequest(`/api/dealerships/${id}/`, {
    method: "PATCH",
    body: payload,
  });

export const fetchVerifications = (params = {}) =>
  apiRequest("/api/verifications/", { params });

export const approveVerification = (id, admin_notes = "") =>
  apiRequest(`/api/verifications/${id}/approve/`, {
    method: "POST",
    body: { admin_notes },
  });

export const rejectVerification = (id, admin_notes) =>
  apiRequest(`/api/verifications/${id}/reject/`, {
    method: "POST",
    body: { admin_notes },
  });

// --- Categories & Products ---
export const fetchCategories = () =>
  apiRequest("/api/categories/", { auth: false });

export const fetchProducts = (params = {}) =>
  apiRequest("/api/products/", { params, auth: false });

export const fetchMyProducts = (params = {}) =>
  apiRequest("/api/products/", { params: { ...params, mine: true } });

export const fetchProductById = (id) =>
  apiRequest(`/api/products/${id}/`, { auth: false });

export const createProduct = (payload) =>
  apiRequest("/api/products/", {
    method: "POST",
    body: payload, // Supports FormData for product image
  });

export const updateProduct = (id, payload) =>
  apiRequest(`/api/products/${id}/`, {
    method: "PATCH",
    body: payload,
  });

export const deleteProduct = (id) =>
  apiRequest(`/api/products/${id}/`, { method: "DELETE" });

// --- Farmer Orders & Payments ---
export const fetchOrders = (params = {}) =>
  apiRequest("/api/orders/", { params });

export const fetchOrderById = (orderId) =>
  apiRequest(`/api/orders/${orderId}/`);

export const createOrder = (orderPayload) =>
  apiRequest("/api/orders/", {
    method: "POST",
    body: orderPayload,
  });

export const confirmOrderPayment = (orderId, payload) =>
  apiRequest(`/api/orders/${orderId}/confirm-payment/`, {
    method: "POST",
    body: payload,
  });

// --- Dealer Incoming Order Items ---
export const fetchDealerOrderItems = (params = {}) =>
  apiRequest("/api/dealer/order-items/", { params });

export const acceptOrderItem = (itemId, dropoffCoords = {}) =>
  apiRequest(`/api/dealer/order-items/${itemId}/accept/`, {
    method: "POST",
    body: dropoffCoords,
  });

export const rejectOrderItem = (itemId) =>
  apiRequest(`/api/dealer/order-items/${itemId}/reject/`, {
    method: "POST",
  });

export const fulfillOrderItem = (itemId) =>
  apiRequest(`/api/dealer/order-items/${itemId}/fulfill/`, {
    method: "POST",
  });

export const cancelOrderRequest = (orderId) =>
  apiRequest(`/api/orders/${orderId}/cancel/`, { method: "POST" });

// --- Live Leaflet Delivery Tracking ---
export const fetchDeliveries = (params = {}) =>
  apiRequest("/api/deliveries/", { params });

export const fetchDeliveryById = (deliveryId) =>
  apiRequest(`/api/deliveries/${deliveryId}/`);

export const updateDelivery = (deliveryId, payload) =>
  apiRequest(`/api/deliveries/${deliveryId}/`, {
    method: "PATCH",
    body: payload,
  });