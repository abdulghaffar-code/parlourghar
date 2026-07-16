import axios from "axios";
import { authWebUrl } from "./auth-redirect";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3004";

export const adminApiClient = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
});

adminApiClient.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const raw = localStorage.getItem("pg-admin-auth");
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

adminApiClient.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const raw = localStorage.getItem("pg-admin-auth");
        if (raw) {
          const { state } = JSON.parse(raw);
          const { data } = await axios.post(`${BASE_URL}/auth/refresh`, {
            refreshToken: state?.refreshToken,
          });
          original.headers.Authorization = `Bearer ${data.accessToken}`;
          return adminApiClient(original);
        }
      } catch {
        localStorage.removeItem("pg-admin-auth");
        window.location.href = authWebUrl(window.location.pathname);
      }
    }
    return Promise.reject(err);
  }
);

export const adminDashboardApi = {
  getStats: () => adminApiClient.get("/admin/dashboard/stats"),
  getWeeklyVelocity: () => adminApiClient.get("/admin/dashboard/weekly-velocity"),
  getTopLocations: () => adminApiClient.get("/admin/dashboard/top-locations"),
  getRecentEvents: () => adminApiClient.get("/admin/dashboard/recent-events"),
};

export const merchantsApi = {
  list: (params?: Record<string, unknown>) => adminApiClient.get("/admin/salons", { params }),
  suspend: (id: string) => adminApiClient.patch(`/admin/salons/${id}/suspend`),
  flag: (id: string, reason: string) => adminApiClient.patch(`/admin/salons/${id}/flag`, { reason }),
  releaseFlag: (id: string) => adminApiClient.patch(`/admin/salons/${id}/release-flag`),
  updateCommission: (id: string, rate: number) =>
    adminApiClient.patch(`/admin/salons/${id}/commission`, { rate }),
};

export const adminClientsApi = {
  list: (params?: Record<string, unknown>) => adminApiClient.get("/admin/clients", { params }),
  suspend: (id: string) => adminApiClient.patch(`/admin/clients/${id}/suspend`),
  reactivate: (id: string) => adminApiClient.patch(`/admin/clients/${id}/reactivate`),
  exportCsv: () => adminApiClient.get("/admin/clients/export", { responseType: "blob" }),
};

export const disputesApi = {
  list: () => adminApiClient.get("/admin/disputes"),
  getOne: (id: string) => adminApiClient.get(`/admin/disputes/${id}`),
  addMessage: (id: string, message: string, senderType: string) =>
    adminApiClient.post(`/admin/disputes/${id}/messages`, { message, senderType }),
  resolve: (id: string, action: "RESOLVED_PAID" | "RESOLVED_REFUNDED") =>
    adminApiClient.patch(`/admin/disputes/${id}/resolve`, { action }),
  create: (data: unknown) => adminApiClient.post("/admin/disputes", data),
};

export const broadcastsApi = {
  list: () => adminApiClient.get("/admin/broadcasts"),
  create: (data: unknown) => adminApiClient.post("/admin/broadcasts", data),
};

export const approvalsApi = {
  listPending: () => adminApiClient.get("/admin/approvals"),
  getOne: (id: string) => adminApiClient.get(`/admin/approvals/${id}`),
  approve: (id: string) => adminApiClient.patch(`/admin/approvals/${id}/approve`),
  reject: (id: string, note: string) =>
    adminApiClient.patch(`/admin/approvals/${id}/reject`, { note }),
};

export const financialsApi = {
  getSummary: () => adminApiClient.get("/admin/financials/summary"),
  getCommissions: () => adminApiClient.get("/admin/financials/commissions"),
};
