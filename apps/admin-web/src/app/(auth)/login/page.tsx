"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Shield } from "lucide-react";
import { useAdminAuthStore } from "@/store/adminAuthStore";
import { adminApiClient } from "@/lib/api-client";
import { Providers } from "@/app/providers";

function LoginForm() {
  const router = useRouter();
  const { setAuth } = useAdminAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await adminApiClient.post("/auth/login", { email, password });
      const { user, tokens } = res.data;
      if (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") {
        setError("Access denied. Admin credentials required.");
        return;
      }
      setAuth(user, tokens.accessToken, tokens.refreshToken);
      router.push("/dashboard");
    } catch (err: any) {
      const raw = err?.response?.data?.message;
      const msg = typeof raw === "string" ? raw
        : typeof raw?.message === "string" ? raw.message
        : "Invalid credentials.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-purple-50 to-gray-100 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-purple-600 shadow-lg shadow-brand-purple-200">
            <Shield className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-gray-900">ParlourGhar</h1>
          <p className="mt-1 text-sm font-medium text-gray-500">Control Room — Admin Access Only</p>
        </div>

        <div className="rounded-2xl border bg-white p-8 shadow-sm">
          <h2 className="mb-6 text-lg font-bold text-gray-900">Admin Sign In</h2>

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 border border-red-100">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@parlourghar.com"
                required
                className="w-full rounded-xl border px-4 py-2.5 text-sm focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full rounded-xl border px-4 py-2.5 text-sm focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-brand-purple-600 py-3 text-sm font-bold text-white hover:bg-brand-purple-700 disabled:opacity-60 transition-colors"
            >
              {loading ? "Authenticating…" : "Access Control Room"}
            </button>
          </form>
        </div>

        <p className="mt-4 text-center text-xs text-gray-400">
          Restricted to ParlourGhar administrative personnel only.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return <Providers><LoginForm /></Providers>;
}
