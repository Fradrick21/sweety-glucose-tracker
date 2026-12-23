import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Automatically attach JWT token
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Handle expired or invalid sessions
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const token = sessionStorage.getItem("token");

    if (
      error.response?.status === 401 &&
      token &&
      !error.config?.url?.startsWith("/auth/login")
    ) {
      sessionStorage.removeItem("token");
      window.dispatchEvent(new Event("auth-expired"));
    }

    return Promise.reject(error);
  }
);

export default api;