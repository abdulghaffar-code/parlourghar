import axios, { type AxiosInstance, type AxiosRequestConfig } from "axios";
import { resetUserScopedState } from "./session";

// Auth cookies are set with SameSite=Lax, which browsers only attach on
// same-site requests. If the page is opened via a LAN IP (e.g. from a phone)
// but this constant stays pinned to a different host (or a stale hardcoded
// one), every request becomes cross-site and the browser silently drops the
// cookie — login "succeeds" (200 + Set-Cookie) but the very next request
// (auth/me) comes back 401 and the app bounces straight back to /login.
// Default to whatever host the page itself was loaded from so it's always
// same-site; NEXT_PUBLIC_API_URL still wins when explicitly set (e.g. a
// real prod deployment where the API lives on its own domain) — EXCEPT in
// the browser, where it instead means "go through this app's own /api/*
// proxy" (see next.config.ts's rewrites()) rather than calling that other
// domain directly. A direct cross-domain call there needs SameSite=None
// cookies, and some mobile browsers (Safari's cross-site tracking
// protection, WhatsApp/Instagram's in-app browser) silently refuse to store
// those — OTP verification/login "succeeds" and the very next request
// already looks logged out. Routing through this app's own domain keeps
// every request same-site, which every browser honors.
function resolveApiUrl(): string {
  if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_API_URL) return "/api";
  if (process.env.NEXT_PUBLIC_API_URL) return process.env.NEXT_PUBLIC_API_URL;
  if (typeof window !== "undefined") return `http://${window.location.hostname}:3004`;
  return "http://localhost:3004";
}

const API_URL = resolveApiUrl();

/** Endpoints that must surface their own 401s (no silent refresh attempt). */
// logout included: logging out with an already-expired session shouldn't kick
// off a refresh → hard-redirect race with useLogout's own navigation.
const AUTH_SKIP_URLS = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/logout"];

function createApiClient(): AxiosInstance {
  const client = axios.create({
    baseURL: API_URL,
    // No hard-coded Content-Type: axios sets application/json for object bodies
    // and multipart/form-data (with boundary) for FormData uploads automatically.
    // Forcing application/json here broke file uploads (multer saw no file).
    timeout: 15_000,
    // Auth now rides on httpOnly cookies (pg_access_token / pg_refresh_token)
    // set by the API — send and store them automatically.
    withCredentials: true,
  });

  // No request interceptor needed: the browser attaches the httpOnly cookies.

  client.interceptors.response.use(
    (res) => res,
    async (error) => {
      const original = error.config as AxiosRequestConfig & { _retry?: boolean };

      // Skip the 401-interception for login/register (they show their own
      // errors) and for refresh itself (to avoid recursing into itself).
      if (
        error.response?.status === 401 &&
        !original._retry &&
        !AUTH_SKIP_URLS.some((p) => original.url?.endsWith(p))
      ) {
        original._retry = true;
        try {
          // The refresh token lives in the httpOnly cookie; on success the
          // server rotates BOTH cookies. Raw axios so this can't recurse.
          await axios.post(`${API_URL}/auth/refresh`, {}, { withCredentials: true });
          // eslint-disable-next-line no-console
          console.warn(`[auth] Access token expired on ${original.url} — refreshed OK, retrying.`);
          return client(original);
        } catch (refreshErr: any) {
          // Session ended (e.g. 24h cap) or refresh failed → full logout.
          // Logged plainly so a "why did my request just fail" report can
          // immediately tell "refresh itself failed" (and why) apart from
          // any other cause — this used to fail silently into a redirect.
          // eslint-disable-next-line no-console
          console.warn(
            `[auth] Access token expired on ${original.url} — refresh also failed` +
              (refreshErr?.response ? ` (${refreshErr.response.status}: ${refreshErr.response.data?.message ?? "no message"})` : " (no response — server unreachable?)") +
              ". Logging out."
          );
          // Wipe the persisted auth cache (v2 + legacy v1) and any locally-
          // cached draft state so it can't leak into whoever logs in next.
          sessionStorage.removeItem("parlourghar-auth");
          sessionStorage.removeItem("parlourghar-auth-v2");
          resetUserScopedState();
          window.location.href = `/login?redirect_to=${encodeURIComponent(window.location.pathname)}`;
        }
      }
      return Promise.reject(error);
    }
  );

  return client;
}

export const api = createApiClient();

/**
 * Silent "am I already logged in?" check for app boot — restores a session
 * from the httpOnly refresh-token cookie (valid up to 7 days) after e.g. a
 * browser restart, where the sessionStorage-cached isAuthenticated flag is
 * gone but the cookie itself is still good.
 *
 * Deliberately bypasses the shared `api` instance's interceptor: that
 * interceptor hard-redirects to /login when a 401 survives a refresh
 * attempt, which is correct for a page the user is actively using with a
 * session that just expired, but wrong here — most visitors are anonymous,
 * so "not logged in" is an expected, harmless outcome on boot, not a broken
 * session to bounce them out of the page for. Still attempts one silent
 * refresh (mirroring the interceptor) since the 15-minute access token is
 * very likely expired by the time someone reopens the browser.
 */
export async function authBootCheck() {
  try {
    return await axios.get(`${API_URL}/auth/me`, { withCredentials: true });
  } catch (err: any) {
    if (err?.response?.status !== 401) throw err;
    await axios.post(`${API_URL}/auth/refresh`, {}, { withCredentials: true });
    return axios.get(`${API_URL}/auth/me`, { withCredentials: true });
  }
}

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
  google: (idToken: string) => api.post("/auth/google", { idToken }),
  verifyOtp: (email: string, otp: string) =>
    api.post("/auth/verify-otp", { email, otp }),
  resendOtp: (email: string) =>
    api.post("/auth/resend-otp", { email }),
  forgotPassword: (email: string) => api.post("/auth/forgot-password", { email }),
  resetPassword: (email: string, otp: string, newPassword: string) =>
    api.post("/auth/reset-password", { email, otp, newPassword }),
  refresh: () => api.post("/auth/refresh"),
  logout: () => api.post("/auth/logout"),
  me: () => api.get("/auth/me"),
  updateProfile: (body: {
    name?: string;
    phone?: string;
    area?: string;
    avatarUrl?: string | null;
    gender?: string;
    dateOfBirth?: string | null;
    currentPassword?: string;
    newPassword?: string;
  }) => api.patch("/auth/me", body),
};

// ─── Salons ───────────────────────────────────────────────────────────────────
export const salonsApi = {
  list: (params?: Record<string, unknown>) => api.get("/salons", { params }),
  all: () => api.get("/salons/all"),
  featured: () => api.get("/salons/featured"),
  nearby: (lat: number, lng: number, radiusKm: number) =>
    api.get("/salons/nearby", { params: { lat, lng, radiusKm } }),
  bySlug: (slug: string) => api.get(`/salons/${slug}`),
  services: (salonId: string) => api.get(`/salons/${salonId}/services`),
  reviews: (salonId: string) => api.get(`/salons/${salonId}/reviews`),
  staff: (salonId: string) => api.get(`/salons/${salonId}/staff`),
  /** ISO slotTimes already booked (any active status) for this salon on `date` (YYYY-MM-DD). */
  bookedSlots: (salonId: string, date: string) =>
    api.get<string[]>(`/salons/${salonId}/booked-slots`, { params: { date } }),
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

// ─── Notifications (server-pushed — currently just admin broadcasts) ───────────
export const notificationsApi = {
  list: () => api.get("/notifications"),
  markAllRead: () => api.patch("/notifications/read-all"),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`),
};

// ─── Reviews ─────────────────────────────────────────────────────────────────
export const reviewsApi = {
  submit: (body: { salonId: string; bookingId: string; rating: number; comment: string }) =>
    api.post("/reviews", body),
  my: () => api.get("/reviews/my"),
  latest: (limit = 6) => api.get("/reviews/latest", { params: { limit } }),
};

// ─── Directions (Mapbox proxy) ─────────────────────────────────────────────────
export const directionsApi = {
  route: (originLat: number, originLng: number, destLat: number, destLng: number) =>
    api.get("/directions/route", { params: { originLat, originLng, destLat, destLng } }),
};

// ─── Offers ──────────────────────────────────────────────────────────────────
export const offersApi = {
  list: () => api.get("/offers"),
};

// ─── Blog (public) ──────────────────────────────────────────────────────────────
export const blogApi = {
  list: (params?: { tag?: string; page?: number; limit?: number }) => api.get("/blog", { params }),
  tags: () => api.get<string[]>("/blog/tags"),
  bySlug: (slug: string) => api.get(`/blog/${slug}`),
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
};

export const dashboardApi = {
  getStats: () => api.get("/merchant-dashboard/stats"),
  getTodaySchedule: () => api.get("/merchant-dashboard/today-schedule"),
  getClients: (params?: Record<string, unknown>) =>
    api.get("/merchant-dashboard/clients", { params }),
  updateAcceptingBookings: (value: boolean) =>
    api.patch("/merchant-dashboard/accepting-bookings", { value }),
  getMedia: () => api.get("/merchant-dashboard/media"),
  updateMedia: (data: unknown) => api.put("/merchant-dashboard/media", data),
  getSettings: () => api.get("/merchant-dashboard/settings"),
  updateSettings: (data: unknown) => api.put("/merchant-dashboard/settings", data),
  /** Whether this salon has a location pin, media, services & staff — required for public visibility. */
  getCompleteness: () => api.get("/merchant-dashboard/completeness"),
};

export const merchantBookingsApi = {
  list: (params?: Record<string, unknown>) => api.get("/merchant-dashboard/bookings", { params }),
  updateStatus: (id: string, status: string) => api.patch(`/bookings/${id}/status`, { status }),
  /** Records a walk-in / offline booking entered by the salon owner. */
  create: (data: Record<string, unknown>) => api.post("/merchant-dashboard/bookings", data),
  /** Working hours + already-booked slot times for a given date (YYYY-MM-DD). */
  availability: (date: string) =>
    api.get("/merchant-dashboard/bookings/availability", { params: { date } }),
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
    // Files go up to 5MB (see ImageUploadTile's maxSizeMB) and this round-trips
    // through Cloudinary, not just our own API — the client's default 15s
    // timeout (fine for ordinary JSON calls) was cutting off legitimate
    // uploads on real-world upload speeds well before they'd have finished,
    // surfacing as a generic "Upload failed" with no clue it was just slow.
    return api.post<{ url: string }>("/uploads/file", form, { timeout: 60_000 });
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
  detail: (id: string) => api.get(`/admin/salons/${id}`),
  suspend: (id: string) => api.patch(`/admin/salons/${id}/suspend`),
  flag: (id: string, reason: string) => api.patch(`/admin/salons/${id}/flag`, { reason }),
  releaseFlag: (id: string) => api.patch(`/admin/salons/${id}/release-flag`),
};

export const adminClientsApi = {
  list: (params?: Record<string, unknown>) => api.get("/admin/clients", { params }),
  detail: (id: string) => api.get(`/admin/clients/${id}`),
  suspend: (id: string) => api.patch(`/admin/clients/${id}/suspend`),
  reactivate: (id: string) => api.patch(`/admin/clients/${id}/reactivate`),
  exportCsv: () => api.get("/admin/clients/export", { responseType: "blob" }),
};

export const adminReviewsApi = {
  list: () => api.get("/admin/reviews"),
  setHidden: (reviewId: string, hidden: boolean) =>
    api.patch(`/admin/reviews/${reviewId}/hidden`, { hidden }),
  remove: (reviewId: string) => api.delete(`/admin/reviews/${reviewId}`),
};

export const adminNotificationsApi = {
  getFeed: (limit?: number) => api.get("/admin/notifications", { params: { limit } }),
  markAllRead: () => api.patch("/admin/notifications/read"),
};

export const adminSettingsApi = {
  getAll: () => api.get("/admin/settings"),
  updateAll: (data: Record<string, string>) => api.put("/admin/settings", data),
};

export const adminBlogApi = {
  list: (params?: { search?: string; status?: string }) => api.get("/admin/blog", { params }),
  detail: (id: string) => api.get(`/admin/blog/${id}`),
  create: (data: unknown) => api.post("/admin/blog", data),
  update: (id: string, data: unknown) => api.patch(`/admin/blog/${id}`, data),
  setStatus: (id: string, status: "DRAFT" | "PUBLISHED") => api.patch(`/admin/blog/${id}/status`, { status }),
  remove: (id: string) => api.delete(`/admin/blog/${id}`),
};

export const broadcastsApi = {
  list: () => api.get("/admin/broadcasts"),
  create: (data: unknown) => api.post("/admin/broadcasts", data),
};

export const approvalsApi = {
  listPending: () => api.get("/admin/approvals"),
  getOneBySlug: (slug: string) => api.get(`/admin/approvals/slug/${slug}`),
  approve: (id: string) => api.patch(`/admin/approvals/${id}/approve`),
  reject: (id: string, note: string) => api.patch(`/admin/approvals/${id}/reject`, { note }),
};
