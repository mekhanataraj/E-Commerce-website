/**
 * HTTP API client communicating with the existing LUXE. Python + SQLite backend.
 * Preserves cookies (luxe_guest, luxe_session) via credentials: "same-origin".
 */
export async function apiRequest(url, options = {}) {
  const opts = {
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  };

  const res = await fetch(url, opts);
  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }

  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const luxeApi = {
  getMe: () => apiRequest("/api/auth/me"),
  loginPassword: (email, password) =>
    apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ mode: "password", email, password })
    }),
  loginDemo: () =>
    apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ mode: "demo" })
    }),
  loginSocial: (email, name) =>
    apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ mode: "social", email, name })
    }),
  signup: (payload) =>
    apiRequest("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  logout: () => apiRequest("/api/auth/logout", { method: "POST" }),
  updateProfile: (payload) =>
    apiRequest("/api/auth/profile", {
      method: "PUT",
      body: JSON.stringify(payload)
    }),

  getProducts: (queryString = "") =>
    apiRequest(`/api/products${queryString ? `?${queryString}` : ""}`),
  getProductById: (id) => apiRequest(`/api/products/${encodeURIComponent(id)}`),
  submitReview: (id, payload) =>
    apiRequest(`/api/products/${encodeURIComponent(id)}/reviews`, {
      method: "POST",
      body: JSON.stringify(payload)
    }),

  getCart: () => apiRequest("/api/cart"),
  addToCart: (payload) =>
    apiRequest("/api/cart", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  updateCartQty: (cartItemId, qty) =>
    apiRequest(`/api/cart/${cartItemId}`, {
      method: "PATCH",
      body: JSON.stringify({ qty })
    }),
  removeCartItem: (cartItemId) =>
    apiRequest(`/api/cart/${cartItemId}`, { method: "DELETE" }),

  validatePromo: (code, subtotal) =>
    apiRequest("/api/promo/validate", {
      method: "POST",
      body: JSON.stringify({ code, subtotal })
    }),

  getWishlist: () => apiRequest("/api/wishlist"),
  toggleWishlist: (productId) =>
    apiRequest("/api/wishlist/toggle", {
      method: "POST",
      body: JSON.stringify({ productId })
    }),

  getAddresses: () => apiRequest("/api/addresses"),
  createAddress: (payload) =>
    apiRequest("/api/addresses", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  updateAddress: (id, payload) =>
    apiRequest(`/api/addresses/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload)
    }),
  setDefaultAddress: (id) =>
    apiRequest(`/api/addresses/${id}/default`, { method: "POST" }),
  deleteAddress: (id) =>
    apiRequest(`/api/addresses/${id}`, { method: "DELETE" }),

  getOrders: () => apiRequest("/api/orders"),
  getOrderByCode: (code) =>
    apiRequest(`/api/orders/${encodeURIComponent(code)}`),
  placeOrder: (payload) =>
    apiRequest("/api/orders", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  cancelOrder: (code) =>
    apiRequest(`/api/orders/${encodeURIComponent(code)}/cancel`, {
      method: "POST"
    }),

  subscribeNewsletter: (email) =>
    apiRequest("/api/newsletter", {
      method: "POST",
      body: JSON.stringify({ email })
    })
};
