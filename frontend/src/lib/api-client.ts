import axios, { type AxiosInstance, type AxiosRequestConfig } from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3004";

function createApiClient(): AxiosInstance {
  const client = axios.create({
    baseURL: API_URL,
    // No hard-coded Content-Type: axios sets application/json for object bodies
    // and multipart/form-data (with boundary) for FormData uploads automatically.
    // Forcing application/json here broke file uploads (multer saw no file).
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
          // Session ended (e.g. 24h cap) or refresh failed → full logout
          localStorage.removeItem("accessToken");
          localStorage.removeItem("refreshToken");
          localStorage.removeItem("parlourghar-auth"); // clears persisted auth store
          window.location.href = `/login?redirect_to=${encodeURIComponent(window.location.pathname)}`;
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
  logout: (refreshToken: string) =>
    api.post("/auth/logout", { refreshToken }),
  me: () => api.get("/auth/me"),
};

// ─── Salons ───────────────────────────────────────────────────────────────────
export const salonsApi = {
  list: (params?: Record<string, unknown>) => api.get("/salons", { params }),
  featured: () => api.get("/salons/featured"),
  nearby: (lat: number, lng: number, radiusKm: number) =>
    api.get("/salons/nearby", { params: { lat, lng, radiusKm } }),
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

// ─── Parlour (SALON_OWNER) ─────────────────────────────────────────────────────
export const onboardingApi = {
  getProgress: () => api.get("/onboarding/progress"),
  saveStep1: (data: unknown) => api.post("/onboarding/step/1", data),
  saveStep2: (data: unknown) => api.post("/onboarding/step/2", data),
  saveStep3: (data: unknown) => api.post("/onboarding/step/3", data),
  saveStep4: (data: unknown) => api.post("/onboarding/step/4", data),
};

export const dashboardApi = {
  getStats: () => api.get("/merchant-dashboard/stats"),
  getTodaySchedule: () => api.get("/merchant-dashboard/today-schedule"),
  getClients: (params?: Record<string, unknown>) =>
    api.get("/merchant-dashboard/clients", { params }),
  updateAcceptingBookings: (value: boolean) =>
    api.patch("/merchant-dashboard/accepting-bookings", { value }),
};

export const merchantBookingsApi = {
  list: (params?: Record<string, unknown>) => api.get("/merchant-dashboard/bookings", { params }),
  updateStatus: (id: string, status: string) => api.patch(`/bookings/${id}/status`, { status }),
};

export const staffApi = {
  list: () => api.get("/staff"),
  create: (data: unknown) => api.post("/staff", data),
  update: (id: string, data: unknown) => api.patch(`/staff/${id}`, data),
  remove: (id: string) => api.delete(`/staff/${id}`),
  getSchedule: (date?: string) => api.get("/staff/schedule", { params: { date } }),
};

export const servicesApi = {
  list: () => api.get("/merchant-dashboard/services"),
  create: (data: unknown) => api.post("/merchant-dashboard/services", data),
  update: (id: string, data: unknown) => api.patch(`/merchant-dashboard/services/${id}`, data),
  remove: (id: string) => api.delete(`/merchant-dashboard/services/${id}`),
  quickPriceUpdate: (serviceId: string, price: number) =>
    api.patch(`/merchant-dashboard/services/${serviceId}/price`, { price }),
};

export const merchantOffersApi = {
  list: () => api.get("/merchant-dashboard/offers"),
  create: (data: unknown) => api.post("/merchant-dashboard/offers", data),
  update: (id: string, data: unknown) => api.patch(`/merchant-dashboard/offers/${id}`, data),
  remove: (id: string) => api.delete(`/merchant-dashboard/offers/${id}`),
};

export const merchantReviewsApi = {
  list: () => api.get("/merchant-dashboard/reviews"),
  submitReply: (reviewId: string, reply: string) =>
    api.patch(`/reviews/${reviewId}/reply`, { merchantReply: reply }),
};

export const payoutsApi = {
  getSettings: () => api.get("/payouts/settings"),
  updateSettings: (data: unknown) => api.put("/payouts/settings", data),
  getAlerts: () => api.get("/payouts/alerts"),
  markAlertsRead: () => api.patch("/payouts/alerts/read"),
  toggleEmergencyShutdown: (value: boolean) =>
    api.patch("/payouts/emergency-shutdown", { value }),
};

export const uploadsApi = {
  uploadFile: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api.post<{ url: string }>("/uploads/file", form);
  },
};

// ─── Admin (ADMIN | SUPER_ADMIN) ────────────────────────────────────────────────
export const adminDashboardApi = {
  getStats: () => api.get("/admin/dashboard/stats"),
  getWeeklyVelocity: () => api.get("/admin/dashboard/weekly-velocity"),
  getTopLocations: () => api.get("/admin/dashboard/top-locations"),
  getRecentEvents: () => api.get("/admin/dashboard/recent-events"),
};

export const merchantsApi = {
  list: (params?: Record<string, unknown>) => api.get("/admin/salons", { params }),
  suspend: (id: string) => api.patch(`/admin/salons/${id}/suspend`),
  flag: (id: string, reason: string) => api.patch(`/admin/salons/${id}/flag`, { reason }),
  releaseFlag: (id: string) => api.patch(`/admin/salons/${id}/release-flag`),
  updateCommission: (id: string, rate: number) =>
    api.patch(`/admin/salons/${id}/commission`, { rate }),
};

export const adminClientsApi = {
  list: (params?: Record<string, unknown>) => api.get("/admin/clients", { params }),
  suspend: (id: string) => api.patch(`/admin/clients/${id}/suspend`),
  reactivate: (id: string) => api.patch(`/admin/clients/${id}/reactivate`),
  exportCsv: () => api.get("/admin/clients/export", { responseType: "blob" }),
};

export const disputesApi = {
  list: () => api.get("/admin/disputes"),
  getOne: (id: string) => api.get(`/admin/disputes/${id}`),
  addMessage: (id: string, message: string, senderType: string) =>
    api.post(`/admin/disputes/${id}/messages`, { message, senderType }),
  resolve: (id: string, action: "RESOLVED_PAID" | "RESOLVED_REFUNDED") =>
    api.patch(`/admin/disputes/${id}/resolve`, { action }),
  create: (data: unknown) => api.post("/admin/disputes", data),
};

export const broadcastsApi = {
  list: () => api.get("/admin/broadcasts"),
  create: (data: unknown) => api.post("/admin/broadcasts", data),
};

export const approvalsApi = {
  listPending: () => api.get("/admin/approvals"),
  getOne: (id: string) => api.get(`/admin/approvals/${id}`),
  approve: (id: string) => api.patch(`/admin/approvals/${id}/approve`),
  reject: (id: string, note: string) => api.patch(`/admin/approvals/${id}/reject`, { note }),
};

export const financialsApi = {
  getSummary: () => api.get("/admin/financials/summary"),
  getCommissions: () => api.get("/admin/financials/commissions"),
};
