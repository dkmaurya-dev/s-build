import axios from "axios";

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BASE_API_URL,
});

// ✅ Request Interceptor
apiClient.interceptors.request.use(
  (config) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (token) config.headers.Authorization = `Bearer ${token}`;

    // ✅ Headers configuration
    // Let Axios/Browser handle Content-Type for FormData (includes boundary)
    if (!(config.data instanceof FormData)) {
      config.headers["Content-Type"] = "application/json";
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ✅ Response Interceptor
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && typeof window !== "undefined") {
      const status = error.response.status;
      const detail = error.response.data?.detail || "";

      if (status === 401) {
        localStorage.removeItem("token");
        document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
        sessionStorage.clear();
        window.dispatchEvent(new Event("sessionExpired"));
      } else if (status === 403 && (detail.toLowerCase().includes("subscription") || detail.toLowerCase().includes("expired") || detail.toLowerCase().includes("deactivated"))) {
        localStorage.removeItem("token");
        document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
        sessionStorage.clear();
        window.dispatchEvent(new CustomEvent("subscriptionExpired", { detail: detail }));
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
