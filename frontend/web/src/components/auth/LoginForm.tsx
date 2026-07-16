"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Mail, Lock, ArrowRight, ShieldCheck } from "lucide-react";
import { RoleTabs, type CustomerOrSalonRole } from "./RoleTabs";
import { authApi } from "@/lib/api-client";
import { useAuthStore } from "@/store/authStore";
import { resolveDestination } from "@/lib/role-redirect";

interface LoginFormProps {
  redirectTo?: string;
  initialRole?: CustomerOrSalonRole;
}

export function LoginForm({ redirectTo, initialRole = "CLIENT" }: LoginFormProps) {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [role, setRole] = useState<CustomerOrSalonRole>(initialRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await authApi.login(email, password);
      setAuth(data.user, data.tokens.accessToken, data.tokens.refreshToken);
      router.push(resolveDestination(data.user, redirectTo));
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Invalid email or password. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-5xl">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Left — form */}
        <div className="overflow-hidden rounded-2xl bg-white shadow-xl">
          <RoleTabs value={role} onChange={setRole} />

          <div className="px-8 py-10">
            <h1 className="text-2xl font-bold text-gray-900">Welcome Back</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Access your personalized beauty experience
            </p>

            {error && (
              <div className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Email Address
                </label>
                <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                  <Mail className="h-4 w-4 shrink-0 text-gray-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="flex-1 bg-transparent text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-sm font-medium text-gray-700">Password</label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-brand-purple-600 hover:underline"
                  >
                    Forgot Password?
                  </Link>
                </div>
                <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                  <Lock className="h-4 w-4 shrink-0 text-gray-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="flex-1 bg-transparent text-sm outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-magenta-500 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-magenta-600 disabled:opacity-60"
              >
                {loading ? "Signing in…" : "Sign In to Portal / Aayein"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-gray-500">
              Don&apos;t have an account?{" "}
              <Link
                href={`/register${redirectTo ? `?redirect_to=${encodeURIComponent(redirectTo)}` : ""}`}
                className="font-semibold text-brand-magenta-500 hover:underline"
              >
                Register Now
              </Link>
            </p>
          </div>
        </div>

        {/* Right — image + trust badge */}
        <div className="hidden flex-col gap-4 lg:flex">
          <div className="relative flex-1 overflow-hidden rounded-2xl shadow-xl">
            <Image
              src="https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=600&q=80"
              alt="Beauty professional using phone"
              fill
              sizes="(min-width: 1024px) 496px, 0px"
              className="object-cover"
            />
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6">
              <p className="text-lg font-bold text-white">
                Karachi&apos;s Premier Beauty Network
              </p>
              <p className="text-sm text-white/80">
                Join thousands of professionals and customers today.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border bg-brand-purple-50 p-5">
            <div className="flex items-center gap-2 text-brand-purple-600">
              <ShieldCheck className="h-5 w-5" />
              <p className="font-semibold">Trusted &amp; Secure</p>
            </div>
            <p className="mt-2 text-sm text-gray-600">
              Every booking on ParlourGhar is encrypted and managed with premium care for
              your safety and convenience.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
