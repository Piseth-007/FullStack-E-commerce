import axios from "axios";

// Normalize the API base URL: trim spaces, drop trailing slashes, ensure it ends with /api
const normalizeBaseUrl = (url) => {
  const cleaned = String(url || "").trim().replace(/\/+$/, "");
  if (!cleaned) return "http://127.0.0.1:8000/api";
  return cleaned.endsWith("/api") ? cleaned : `${cleaned}/api`;
};

const api = axios.create({
  baseURL: normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL),
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    }

    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");

      const isAdmin = window.location.pathname.startsWith("/admin");
      const targetLogin = isAdmin ? "/admin/login" : "/login";

      if (window.location.pathname !== targetLogin) {
        window.location.href = targetLogin;
      }
    }

    return Promise.reject(error);
  },
);

export default api;
