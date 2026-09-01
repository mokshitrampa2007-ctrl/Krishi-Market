// =======================================================
// KRISHI MARKET - GLOBAL CONFIGURATION
// Universal Multi-Device & Cloud Deployment Configuration
// Supports Localhost, Wi-Fi LAN, Vercel, Render, Railway, etc.
// =======================================================

(function (global) {
  function getBackendBaseUrl() {
    if (typeof window !== 'undefined') {
      // 1. Manual runtime override (window variable)
      if (window.KRISHI_BACKEND_URL && typeof window.KRISHI_BACKEND_URL === 'string') {
        return window.KRISHI_BACKEND_URL.replace(/\/+$/, '');
      }

      // 2. HTML Meta tag override (<meta name="backend-url" content="https://...">)
      try {
        const metaTag = document.querySelector('meta[name="backend-url"]');
        if (metaTag && metaTag.content && metaTag.content.trim() !== '') {
          return metaTag.content.trim().replace(/\/+$/, '');
        }
      } catch (e) {
        // Ignore DOM query errors in non-browser envs
      }

      // 3. LocalStorage override
      try {
        const storedUrl = localStorage.getItem('krishi_backend_url');
        if (storedUrl && storedUrl.trim() !== '') {
          return storedUrl.trim().replace(/\/+$/, '');
        }
      } catch (e) {
        // localStorage may be restricted or disabled
      }

      // 4. Derive dynamically from browser window location
      if (window.location && window.location.protocol && window.location.protocol.startsWith('http')) {
        const { protocol, hostname, port, origin } = window.location;

        // If served unified from Express backend (port 5000) or standard cloud/production ports (empty, 80, 443)
        if (!port || port === '5000' || port === '80' || port === '443') {
          return origin || `${protocol}//${hostname}${port ? ':' + port : ''}`;
        }

        // If served via a separate dev static server (e.g. Live Server 5500, Vite 5173, Python 8000, Webpack 3000)
        // connect to Express backend running on port 5000 of the SAME host/IP (works for localhost & phone on LAN Wi-Fi)
        return `${protocol}//${hostname}:5000`;
      }
    }

    // 5. Safe fallback
    return 'http://localhost:5000';
  }

  const BASE_URL = getBackendBaseUrl();
  const API_URL = `${BASE_URL}/api`;
  const UPLOAD_URL = `${BASE_URL}/uploads`;

  // Safe fallback placeholder SVG for products without images
  const DEFAULT_PRODUCT_IMAGE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='200' viewBox='0 0 300 200'%3E%3Crect width='300' height='200' fill='%23e8f5e9'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='18' fill='%232e7d32'%3E%F0%9F%8C%BE Krishi Market%3C/text%3E%3C/svg%3E";

  function getImageUrl(imageName, fallback = DEFAULT_PRODUCT_IMAGE) {
    if (!imageName) return fallback;
    if (typeof imageName === 'string') {
      if (imageName.startsWith('http://') || imageName.startsWith('https://') || imageName.startsWith('data:')) {
        return imageName;
      }
      // Remove any leading slashes or uploads/ prefix to prevent double-pathing
      const cleanName = imageName.replace(/^\/?(uploads\/)?/, '');
      return `${UPLOAD_URL}/${cleanName}`;
    }
    return fallback;
  }

  const config = {
    BASE_URL,
    API_URL,
    UPLOAD_URL,
    getImageUrl,
    endpoints: {
      auth: {
        login: `${API_URL}/auth/login`,
        register: `${API_URL}/auth/register`,
        profile: `${API_URL}/auth/profile`,
        forgotPassword: `${API_URL}/auth/forgot-password`,
        verifyOtp: `${API_URL}/auth/verify-otp`,
        resetPassword: `${API_URL}/auth/reset-password`
      },
      products: {
        all: `${API_URL}/products`,
        byId: (id) => `${API_URL}/products/${id}`,
        myProducts: `${API_URL}/products/my-products`
      },
      cart: {
        get: `${API_URL}/cart`,
        add: `${API_URL}/cart`,
        update: (id) => `${API_URL}/cart/${id}`,
        remove: (id) => `${API_URL}/cart/${id}`,
        clear: `${API_URL}/cart`
      },
      orders: {
        all: `${API_URL}/orders`,
        byId: (id) => `${API_URL}/orders/${id}`,
        pay: (id) => `${API_URL}/orders/${id}/pay`,
        deliver: (id) => `${API_URL}/orders/${id}/deliver`
      },
      wishlist: {
        get: `${API_URL}/wishlist`,
        add: `${API_URL}/wishlist`,
        remove: (id) => `${API_URL}/wishlist/${id}`
      },
      reviews: {
        byProduct: (id) => `${API_URL}/reviews/product/${id}`,
        create: (id) => `${API_URL}/reviews/${id}`
      },
      users: {
        all: `${API_URL}/users`,
        byId: (id) => `${API_URL}/users/${id}`
      },
      payments: {
        create: `${API_URL}/payments`,
        all: `${API_URL}/payments`
      },
      notifications: {
        all: `${API_URL}/notifications`,
        markRead: (id) => `${API_URL}/notifications/${id}`,
        delete: (id) => `${API_URL}/notifications/${id}`
      }
    }
  };

  // Expose globally
  global.config = config;
  global.API_URL = API_URL;
  global.BASE_URL = BASE_URL;
  global.UPLOAD_URL = UPLOAD_URL;
  global.getImageUrl = getImageUrl;
})(typeof window !== 'undefined' ? window : this);