import axios from 'axios';

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api').replace(/\/+$/, '');
const API_BASE_URL = rawBaseUrl.endsWith('/api') ? rawBaseUrl : `${rawBaseUrl}/api`;

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

const isValidJwt = (token) => {
  if (typeof token !== 'string') return false;
  const parts = token.split('.');
  return parts.length === 3 && parts.every(Boolean);
};

  const toErrorMessage = (payload, fallbackMessage) => {
    if (!payload) return fallbackMessage;
    if (typeof payload === 'string') return payload || fallbackMessage;
    if (typeof payload !== 'object') return fallbackMessage;

    const fieldErrors = Object.entries(payload)
      .filter(([key, value]) => key && typeof value === 'string')
      .map(([key, value]) => `${key}: ${value}`);

    if (fieldErrors.length > 0) {
      return fieldErrors.join(', ');
    }

    return (
      payload.message ||
      payload.error ||
      payload.title ||
      payload.detail ||
      payload.path ||
      fallbackMessage
    );
  };

const toApiError = (axiosError) => {
  const status = axiosError?.response?.status;
  const data = axiosError?.response?.data;
  const fallbackMessage =
    status === 401
      ? 'Invalid email or password. Please try again.'
      : status === 403
      ? 'You do not have permission to perform this action.'
      : 'Something went wrong. Please try again.';

  let baseMessage = toErrorMessage(data, fallbackMessage);
  if (/^Request failed with status code \d+$/i.test(baseMessage)) {
    baseMessage = fallbackMessage;
  }

  const err = new Error(baseMessage);
  err.status = status;
  err.data = data;
  err.url = axiosError?.config?.url;
  return err;
};

const normalizeProduct = (product) => {
  if (!product || typeof product !== 'object') return product;

  const imageUrl = product.imageUrl ?? product.image ?? null;
  const images = Array.isArray(product.images) ? product.images.filter(Boolean) : [];
  const normalizedImages = images.length === 0 && imageUrl ? [imageUrl] : images;

  // Provide defaults for missing fields that frontend expects
  // Note: We don't set placeholder images here - let components handle it
  const defaults = {
    images: normalizedImages.length > 0 ? normalizedImages : (imageUrl ? [imageUrl] : []),
    colors: Array.isArray(product.colors) && product.colors.length > 0 
      ? product.colors 
      : [{ name: "Default", value: "default" }],
    sizes: Array.isArray(product.sizes) && product.sizes.length > 0 
      ? product.sizes 
      : ["S", "M", "L", "XL"],
    brand: product.brand || "GROOMUP",
    originalPrice: product.originalPrice || null,
    fitNote: product.fitNote || "",
    materials: product.materials || "Product materials information not available.",
    careGuide: product.careGuide || "Follow standard care instructions.",
    deliveryInfo: product.deliveryInfo || "Free shipping on orders above Rs. 999. Standard delivery in 3-5 business days.",
    reviews: typeof product.reviews === 'number' ? product.reviews : 0,
    rating: typeof product.rating === 'number' ? product.rating : 0,
    fit: product.fit && typeof product.fit === 'object' 
      ? product.fit 
      : { trueToSize: 50, length: 50, width: 50 },
  };

  return {
    ...product,
    ...defaults,
    imageUrl: imageUrl ?? normalizedImages[0] ?? defaults.images[0],
    images: normalizedImages.length > 0 ? normalizedImages : defaults.images,
  };
};

const normalizeProductsResponse = (payload) => {
  if (Array.isArray(payload)) return payload.map(normalizeProduct);
  if (payload?.content && Array.isArray(payload.content)) {
    return { ...payload, content: payload.content.map(normalizeProduct) };
  }
  return payload;
};

// Request interceptor for adding auth token
api.interceptors.request.use(
  (config) => {
    let user = null;
    try {
      user = JSON.parse(localStorage.getItem('groomupUser') || 'null');
    } catch {
      localStorage.removeItem('groomupUser');
    }
    if (isValidJwt(user?.token)) {
      config.headers.Authorization = `Bearer ${user.token}`;
    } else {
      if (config.headers?.Authorization) delete config.headers.Authorization;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    const hadAuthHeader = Boolean(error.config?.headers?.Authorization);

    if (hadAuthHeader && (status === 401 || status === 403)) {
      localStorage.removeItem('groomupUser');
      window.dispatchEvent(new CustomEvent('groomup:open-auth', { detail: { mode: 'signin' } }));
    }
    return Promise.reject(toApiError(error));
  }
);

// Auth Services
export const authService = {
  login: async (credentials) => {
    return api.post('/auth/login', credentials);
  },
  register: async (userData) => {
    return api.post('/auth/register', userData);
  },
  sendRegistrationOtp: async (target, channel) => {
    return api.post('/auth/otp/send', { target, channel });
  },
  verifyRegistrationOtp: async (target, channel, otp) => {
    return api.post('/auth/otp/verify', { target, channel, otp });
  },
  logout: async () => {
    return api.post('/auth/logout');
  },
};

// User Services
export const userService = {
  getProfile: async () => {
    return api.get('/users/me');
  },
  updateProfile: async (data) => {
    return api.put('/users/me', data);
  },
  getAddresses: async () => {
    return [];
  },
  getOrders: async () => {
    return api.get('/orders');
  }
};

// Product Services
export const productService = {
  getAllProducts: async (params) => {
    const data = await api.get('/products', { params });
    const normalized = normalizeProductsResponse(data);
    if (Array.isArray(normalized)) return normalized;
    if (normalized?.content && Array.isArray(normalized.content)) return normalized.content;
    return [];
  },
  getProductById: async (id) => {
    const data = await api.get(`/products/${id}`);
    return normalizeProduct(data);
  },
  searchProducts: async (query) => {
    const q = String(query ?? "").trim();
    if (!q) return [];

    const normalize = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const nq = normalize(q);
    const nq2 = nq.endsWith('s') ? nq.slice(0, -1) : nq;

    const productsPayload = await api.get('/products');
    const products = Array.isArray(productsPayload)
      ? productsPayload.map(normalizeProduct)
      : productsPayload?.content?.map?.(normalizeProduct) ?? [];

    return products.filter((p) => {
      const name = normalize(p.name);
      const category = normalize(p.category);
      const description = normalize(p.description);

      return (
        name.includes(nq) ||
        category.includes(nq) ||
        description.includes(nq) ||
        (nq2 && (name.includes(nq2) || category.includes(nq2) || description.includes(nq2)))
      );
    });
  }
};

// Cart Services
export const cartService = {
  getCart: async () => {
    return api.get('/cart');
  },
  addToCart: async (item) => {
    return api.post('/cart/add', item);
  },
  updateCartItem: async (itemId, quantity) => {
    return api.put(`/cart/items/${itemId}`, { quantity });
  },
  removeFromCart: async (itemId) => {
    return api.delete(`/cart/items/${itemId}`);
  },
  clearCart: async () => {
    return api.delete('/cart');
  }
};

// Order Services
export const orderService = {
  createOrder: async (shippingAddress) => {
    return api.post('/orders', { shippingAddress });
  },
  getMyOrders: async () => {
    return api.get('/orders');
  },
  getOrderById: async (orderId) => {
    return api.get(`/orders/${orderId}`);
  }
};

  // Payment Services
  export const paymentService = {
    createPayment: async (orderId, provider = 'RAZORPAY') => {
      return api.post('/payments', { orderId, provider });
    },
    getLatestPayment: async (orderId) => {
      return api.get(`/payments/order/${orderId}/latest`);
    },
    verifyPayment: async (orderId) => {
      return api.get(`/payments/order/${orderId}/latest`);
    },
    verifyRazorpayPayment: async (payload) => {
      return api.post('/payments/verify/razorpay', payload);
    }
  };

// Favorites Services
export const favoritesService = {
  getFavorites: async () => {
    const data = await api.get('/favorites');
    if (Array.isArray(data)) return data.map(normalizeProduct);
    return [];
  },
  addFavorite: async (productId) => {
    const data = await api.post(`/favorites/${productId}`);
    if (Array.isArray(data)) return data.map(normalizeProduct);
    return data;
  },
  removeFavorite: async (productId) => {
    const data = await api.delete(`/favorites/${productId}`);
    if (Array.isArray(data)) return data.map(normalizeProduct);
    return data;
  },
};


export default api;
