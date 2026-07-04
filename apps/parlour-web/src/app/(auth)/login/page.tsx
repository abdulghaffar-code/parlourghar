"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuthStore } from "@/store/authStore";
import { apiClient } from "@/lib/api-client";

const loginSchema = z.object({
  email: z.string().email("Valid email required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});
type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [error, setError] = useState("");

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(values: LoginForm) {
    setError("");
    try {
      const res = await apiClient.post("/auth/login", values);
      const { user, tokens } = res.data;
      if (user.role !== "SALON_OWNER") {
        setError("This portal is only for salon owners. Please use the client app.");
        return;
      }
      setAuth(user, tokens.accessToken, tokens.refreshToken);
      router.push("/dashboard");
    } catch (err: any) {
      const raw = err?.response?.data?.message;
      const msg =
        typeof raw === "string" ? raw
        : typeof raw?.message === "string" ? raw.message
        : "Invalid email or password.";
      setError(msg);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-extrabold text-brand-magenta-500">ParlourGhar</h1>
          <p className="mt-1 text-sm text-gray-500">Merchant Portal</p>
        </div>

        <div className="rounded-2xl border bg-white p-8 shadow-sm">
          <h2 className="mb-1 text-xl font-bold text-gray-900">Welcome back</h2>
          <p className="mb-6 text-sm text-gray-500">Sign in to manage your salon</p>

          {error && (
            <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Email Address</label>
              <input
                {...register("email")}
                type="email"
                placeholder="salon.owner@example.com"
                className="w-full rounded-xl border px-4 py-3 text-sm focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
              />
              {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Password</label>
              <input
                {...register("password")}
                type="password"
                placeholder="••••••••"
                className="w-full rounded-xl border px-4 py-3 text-sm focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
              />
              {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-brand-magenta-500 py-3 text-sm font-bold text-white transition hover:bg-brand-magenta-600 disabled:opacity-60"
            >
              {isSubmitting ? "Signing in…" : "Sign In to Merchant Portal"}
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-gray-400">
            Not a partner yet?{" "}
            <a href="/register" className="font-medium text-brand-purple-600 underline">
              Register your salon
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
