import { API_URL } from "./config";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "CLIENT" | "SALON_OWNER" | "ADMIN" | "SUPER_ADMIN";
  onboardingStatus?: "DRAFT" | "PENDING_REVIEW" | "APPROVED" | "REJECTED" | null;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  user: AuthUser;
  tokens: AuthTokens;
  exchangeToken: string;
}

export interface ApiErrorBody {
  message?: string | string[];
  statusCode?: number;
}

async function post<T>(path: string, body: unknown): Promise<{ ok: boolean; status: number; data: T | ApiErrorBody }> {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export const authApi = {
  login: (email: string, password: string) =>
    post<AuthResponse>("/auth/login", { email, password }),
  register: (body: {
    name: string;
    email: string;
    phone?: string;
    area?: string;
    password: string;
    role?: "CLIENT" | "SALON_OWNER";
  }) => post<AuthResponse>("/auth/register", body),
};
