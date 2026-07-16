import axios, { type AxiosInstance, type AxiosRequestConfig } from "axios";
import { authWebUrl } from "./auth-redirect";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3004";

function createApiClient(): AxiosInstance {
  const client = axios.create({
    baseURL: API_URL,
    headers: { "Content-Type": "application/json" },
    timeout: 15_000,
  });

  client.interceptors.request.use((config) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("accessToken");
      if (token) config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  client.interceptors.response.use(
    (res) => res,
    async (error) => {
      const original = error.config as AxiosRequestConfig & { _retry?: boolean };
      if (error.response?.status === 401 && !original._retry) {
        original._retry = true;
        try {
          const refreshToken = localStorage.getItem("refreshToken");
          const { data } = await axios.post(`${API_URL}/auth/refresh`, {
            refreshToken,
          });
          localStorage.setItem("accessToken", data.accessToken);
          localStorage.setItem("refreshToken", data.refreshToken);
          if (original.headers) {
            original.headers.Authorization = `Bearer ${data.accessToken}`;
          }
          return client(original);
        } catch {
          localStorage.removeItem("accessToken");
          localStorage.removeItem("refreshToken");
          window.location.href = authWebUrl("/login", window.location.pathname);
        }
      }
      return Promise.reject(error);
    }
  );

  return client;
}

export const api = createApiClient();

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    api.post("/auth/login", { email, password }),
  register: (body: {
    name: string;
    email: string;
    phone: string;
    area: string;
    password: string;
    role?: string;
  }) => api.post("/auth/register", body),
  refresh: (refreshToken: string) =>
    api.post("/auth/refresh", { refreshToken }),
  me: () => api.get("/auth/me"),
};

// ─── Salons ───────────────────────────────────────────────────────────────────
export const salonsApi = {
  list: (params?: Record<string, unknown>) => api.get("/salons", { params }),
  featured: () => api.get("/salons/featured"),
  bySlug: (slug: string) => api.get(`/salons/${slug}`),
  services: (salonId: string) => api.get(`/salons/${salonId}/services`),
  reviews: (salonId: string) => api.get(`/salons/${salonId}/reviews`),
};

// ─── Bookings ─────────────────────────────────────────────────────────────────
export const bookingsApi = {
  myBookings: () => api.get("/bookings/my"),
  create: (body: Record<string, unknown>) => api.post("/bookings", body),
  cancel: (id: string) => api.patch(`/bookings/${id}/cancel`),
};

// ─── Favorites ────────────────────────────────────────────────────────────────
export const favoritesApi = {
  list: () => api.get("/favorites"),
  add: (body: { salonId?: string; stylistId?: string }) =>
    api.post("/favorites", body),
  remove: (id: string) => api.delete(`/favorites/${id}`),
};

// ─── Reviews ─────────────────────────────────────────────────────────────────
export const reviewsApi = {
  submit: (body: { salonId: string; rating: number; comment: string }) =>
    api.post("/reviews", body),
};

// ─── Offers ──────────────────────────────────────────────────────────────────
export const offersApi = {
  list: () => api.get("/offers"),
};

// ─── Support ─────────────────────────────────────────────────────────────────
export const supportApi = {
  submitFeedback: (body: {
    serviceId?: string;
    rating: number;
    comment: string;
  }) => api.post("/support/feedback", body),
  createTicket: (body: { subject: string; message: string }) =>
    api.post("/support/ticket", body),
};
