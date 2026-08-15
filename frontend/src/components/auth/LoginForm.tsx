"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Mail, Lock, ArrowRight, ArrowLeft, ShieldCheck, Eye, EyeOff, Store } from "lucide-react";
import { authApi } from "@/lib/api-client";
import { useAuthStore } from "@/store/authStore";
import { resolveDestination } from "@/lib/role-redirect";
import { GoogleSignInButton } from "./GoogleSignInButton";

interface LoginFormProps {
  redirectTo?: string;
}

export function LoginForm({ redirectTo }: LoginFormProps) {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await authApi.login(email, password);
      setAuth(data.user);
      router.push(resolveDestination(data.user, redirectTo));
    } catch (err: unknown) {
      const response = (err as { response?: { data?: { message?: string; code?: string } } })?.response?.data;

      // Unverified account → send the user to the OTP verification page.
      if (response?.code === "EMAIL_NOT_VERIFIED") {
        const next = redirectTo || "/";
        router.push(`/verify-email?email=${encodeURIComponent(email)}&next=${encodeURIComponent(next)}`);
        return;
      }

      setError(
        response?.message ??
          "Invalid email or password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-5xl">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Left — form */}
        <div className="overflow-hidden rounded-2xl bg-white shadow-xl">
          <div className="px-8 py-10">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                aria-label="Back to home"
                title="Back to home"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800"
              >
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                Welcome Back
              </h1>
            </div>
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
                <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-[#B8536B] focus-within:ring-2 focus-within:ring-[#B8536B]/10">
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
                    className="text-xs font-medium text-[#B8536B] hover:underline"
                  >
                    Forgot Password?
                  </Link>
                </div>
                <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-[#B8536B] focus-within:ring-2 focus-within:ring-[#B8536B]/10">
                  <Lock className="h-4 w-4 shrink-0 text-gray-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="flex-1 bg-transparent text-sm outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="shrink-0 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] py-3 text-sm font-semibold text-white transition-all hover:from-[#A05A65] hover:to-[#B8536B] disabled:opacity-60 shadow-md shadow-[#B8536B]/20"
              >
                {loading ? "Signing in…" : "Sign In to Portal / Aayein"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-gray-200" />
              <span className="text-xs font-medium text-gray-400">OR</span>
              <div className="h-px flex-1 bg-gray-200" />
            </div>

            <GoogleSignInButton
              onSuccess={(user) => router.push(resolveDestination(user, redirectTo))}
              onError={setError}
            />

            <p className="mt-6 text-center text-sm text-gray-500">
              Don&apos;t have an account?{" "}
              <Link
                href={`/register${redirectTo ? `?redirect_to=${encodeURIComponent(redirectTo)}` : ""}`}
                className="font-semibold text-[#B8536B] hover:underline"
              >
                Register Now
              </Link>
            </p>

            <Link
              href="/parlour/onboarding/basic-info"
              className="mt-3 flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#B8536B]/30 py-2.5 text-sm font-semibold text-[#B8536B] hover:bg-[#B8536B]/5"
            >
              <Store className="h-4 w-4" />
              Register your parlour
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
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

          <div className="rounded-2xl border bg-[#FBF1F3] p-5">
            <div className="flex items-center gap-2 text-[#B8536B]">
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
