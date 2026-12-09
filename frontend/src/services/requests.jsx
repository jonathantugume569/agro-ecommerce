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
    const refreshRes = await fetch(
      `${API_BASE_URL}/api/accounts/token/refresh/`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          refresh: localStorage.getItem(STORAGE_KEYS.REFRESH),
        }),
      },
    );

    if (refreshRes.ok) {
      const { access } = await refreshRes.json();
      localStorage.setItem(STORAGE_KEYS.ACCESS, access);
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
        Object.values(errData).flat().join(", ") ||
        `Request failed (${res.status})`;
    throw new Error(message);
  }

  if (res.status === 204) return undefined;
  return res.json();
}

// ============================================================================
// Endpoint Helpers built on top of `apiRequest`
// ============================================================================

// --- Auth & Accounts ---
export const loginUser = (username, password) =>
  apiRequest("/api/accounts/login/", {
    method: "POST",
    body: { username, password },
    auth: false,
  });

export const registerUser = (payload) =>
  apiRequest("/api/accounts/register/", {
    method: "POST",
    body: payload,
    auth: false,
  });

export const fetchCurrentUser = () => apiRequest("/api/accounts/me/");

export const fetchDealers = (params = { page_size: 50 }) =>
  apiRequest("/api/accounts/dealers/", { params, auth: false });

export const fetchDealerById = (id) =>
  apiRequest(`/api/accounts/dealers/${id}/`, { auth: false });

// --- Catalog ---
export const fetchCategories = () =>
  apiRequest("/api/catalog/categories/", { auth: false });

export const fetchProducts = (params = { page_size: 50 }) =>
  apiRequest("/api/catalog/products/", { params, auth: false });

export const compareProductPrices = (productId) =>
  apiRequest(`/api/catalog/products/${productId}/compare/`, { auth: false });

export const fetchListings = (params = { in_stock: true, page_size: 50 }) =>
  apiRequest("/api/catalog/listings/", { params, auth: false });

export const fetchMyListings = (params = { page_size: 50 }) =>
  apiRequest("/api/catalog/listings/mine/", { params });

// --- Orders ---
export const fetchOrders = (params = { page_size: 50 }) =>
  apiRequest("/api/orders/", { params });

export const fetchOrderById = (orderId) =>
  apiRequest(`/api/orders/${orderId}/`);

export const createOrder = (orderPayload) =>
  apiRequest("/api/orders/", {
    method: "POST",
    body: orderPayload,
  });

export const cancelOrderRequest = (orderId) =>
  apiRequest(`/api/orders/${orderId}/cancel/`, { method: "POST" });

export const acceptOrderRequest = (orderId) =>
  apiRequest(`/api/orders/${orderId}/accept/`, { method: "POST" });

export const rejectOrderRequest = (orderId) =>
  apiRequest(`/api/orders/${orderId}/reject/`, { method: "POST" });

// --- Logistics ---
export const fetchOrderDelivery = (orderId) =>
  apiRequest(`/api/logistics/orders/${orderId}/`);

export const updateDeliveryStatus = (orderId, status, note = "") =>
  apiRequest(`/api/logistics/orders/${orderId}/status/`, {
    method: "POST",
    body: { status, note },
  });

export const confirmOrderReceipt = (orderId) =>
  apiRequest(`/api/logistics/orders/${orderId}/confirm/`, { method: "POST" });
