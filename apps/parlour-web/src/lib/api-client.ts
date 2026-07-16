import axios from "axios";
import { authWebUrl } from "./auth-redirect";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3004";

export const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
});

// Attach Bearer token from localStorage; strip Content-Type for FormData so browser sets boundary
apiClient.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const raw = localStorage.getItem("pg-merchant-auth");
    if (raw) {
      try {
        const { state } = JSON.parse(raw);
        if (state?.accessToken) {
          config.headers.Authorization = `Bearer ${state.accessToken}`;
        }
      } catch {}
    }
  }
  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }
  return config;
});

// Auto-retry on 401 with refresh token
apiClient.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const raw = localStorage.getItem("pg-merchant-auth");
        if (raw) {
          const { state } = JSON.parse(raw);
          const { data } = await axios.post(`${BASE_URL}/auth/refresh`, {
            refreshToken: state?.refreshToken,
          });
          original.headers.Authorization = `Bearer ${data.accessToken}`;
          return apiClient(original);
        }
      } catch {
        localStorage.removeItem("pg-merchant-auth");
        window.location.href = authWebUrl("/login", window.location.pathname);
      }
    }
    return Promise.reject(err);
  }
);

export const onboardingApi = {
  getProgress: () => apiClient.get("/onboarding/progress"),
  saveStep1: (data: unknown) => apiClient.post("/onboarding/step/1", data),
  saveStep2: (data: unknown) => apiClient.post("/onboarding/step/2", data),
  saveStep3: (data: unknown) => apiClient.post("/onboarding/step/3", data),
  saveStep4: (data: unknown) => apiClient.post("/onboarding/step/4", data),
};

export const dashboardApi = {
  getStats: () => apiClient.get("/merchant-dashboard/stats"),
  getTodaySchedule: () => apiClient.get("/merchant-dashboard/today-schedule"),
  getClients: (params?: Record<string, unknown>) =>
    apiClient.get("/merchant-dashboard/clients", { params }),
  exportClients: () => apiClient.get("/merchant-dashboard/clients/export", { responseType: "blob" }),
  updateAcceptingBookings: (value: boolean) =>
    apiClient.patch("/merchant-dashboard/accepting-bookings", { value }),
};

export const merchantBookingsApi = {
  list: (params?: Record<string, unknown>) => apiClient.get("/merchant-dashboard/bookings", { params }),
  updateStatus: (id: string, status: string) =>
    apiClient.patch(`/bookings/${id}/status`, { status }),
};

export const staffApi = {
  list: () => apiClient.get("/staff"),
  create: (data: unknown) => apiClient.post("/staff", data),
  update: (id: string, data: unknown) => apiClient.patch(`/staff/${id}`, data),
  remove: (id: string) => apiClient.delete(`/staff/${id}`),
  getSchedule: (date?: string) => apiClient.get("/staff/schedule", { params: { date } }),
};

export const servicesApi = {
  list: () => apiClient.get("/merchant-dashboard/services"),
  create: (data: unknown) => apiClient.post("/merchant-dashboard/services", data),
  update: (id: string, data: unknown) => apiClient.patch(`/merchant-dashboard/services/${id}`, data),
  remove: (id: string) => apiClient.delete(`/merchant-dashboard/services/${id}`),
  quickPriceUpdate: (serviceId: string, price: number) =>
    apiClient.patch(`/merchant-dashboard/services/${serviceId}/price`, { price }),
};

export const reviewsApi = {
  list: (params?: Record<string, unknown>) =>
    apiClient.get("/merchant-dashboard/reviews", { params }),
  submitReply: (reviewId: string, reply: string) =>
    apiClient.patch(`/reviews/${reviewId}/reply`, { merchantReply: reply }),
};

export const payoutsApi = {
  getSettings: () => apiClient.get("/payouts/settings"),
  updateSettings: (data: unknown) => apiClient.put("/payouts/settings", data),
  getAlerts: () => apiClient.get("/payouts/alerts"),
  markAlertsRead: () => apiClient.patch("/payouts/alerts/read"),
  toggleEmergencyShutdown: (value: boolean) =>
    apiClient.patch("/payouts/emergency-shutdown", { value }),
  updatePassword: (data: unknown) => apiClient.patch("/auth/password", data),
};

export const uploadsApi = {
  uploadFile: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiClient.post<{ url: string }>("/uploads/file", form);
  },
};
