"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, Mail, Phone, Lock, Eye, EyeOff, Store, ArrowRight, ArrowLeft, MessageCircle } from "lucide-react";
import { authApi } from "@/lib/api-client";
import { useAuthStore } from "@/store/authStore";
import { useToastStore } from "@/store/toastStore";
import { resolveDestination } from "@/lib/role-redirect";
import { LocationPicker, type LocationValue } from "@/components/shared/LocationPicker";
import { GoogleSignInButton } from "./GoogleSignInButton";

interface RegisterFormProps {
  redirectTo?: string;
}

/** Client-only registration. Salon owners start from the onboarding wizard instead — see /parlour/onboarding/basic-info. */
export function RegisterForm({ redirectTo }: RegisterFormProps) {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState<LocationValue>({ label: "" });
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    // These validation errors, and any server-side failure below, show as a
    // toast popup (top-level, hard to miss) instead of the small inline
    // banner this form used to show above "Full Name" — that banner sat
    // above the fold on a long form and easily went unnoticed, leaving
    // "why didn't this work?" with no visible answer.
    if (!location.label) {
      pushToast({ variant: "error", title: "Location required", description: "Please select or enter your location." });
      return;
    }
    if (password !== confirmPassword) {
      pushToast({ variant: "error", title: "Passwords don't match", description: "Please make sure both password fields are the same." });
      return;
    }

    setLoading(true);
    try {
      const { data } = await authApi.register({
        name,
        email,
        phone,
        area: location.label,
        password,
        role: "CLIENT",
      });

      // Account verification is required before the account can log in — send
      // the user to the OTP page. The real 6-digit code is sent via WhatsApp.
      if (data.requiresVerification) {
        const next = redirectTo || "/";
        router.push(`/verify-email?email=${encodeURIComponent(email)}&next=${encodeURIComponent(next)}`);
        return;
      }

      // Legacy path (shouldn't happen for CLIENT, kept for safety).
      setAuth(data.user);
      router.push(resolveDestination(data.user, redirectTo));
    } catch (err: any) {
      pushToast({
        variant: "error",
        title: "Registration failed",
        description: err?.response?.data?.message ?? "Please check your details and try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-0 w-full max-w-lg">
      <div className="overflow-hidden rounded-2xl bg-white p-0 shadow-2xl">
        <div className="bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] px-5 py-6 sm:px-8">
          <div className="mb-1 flex items-center gap-3">
            <Link
              href="/"
              aria-label="Back to home"
              title="Back to home"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/15"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <h1 className="text-xl font-bold text-white">Create Your Account</h1>
          </div>
          <p className="text-sm text-white/75">
            To maintain secure bookings and accurate distance maps, please register as a Client.
          </p>
        </div>

        <div className="px-5 py-5 sm:px-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Full Name
              </label>
              <div className="flex items-center gap-2 rounded-xl border px-3 py-2 focus-within:border-[#B8536B] focus-within:ring-2 focus-within:ring-[#B8536B]/10">
                <User className="h-4 w-4 shrink-0 text-gray-400" />
                <input
                  required
                  name="name"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Sana Ahmed"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Email Address
              </label>
              <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-[#B8536B] focus-within:ring-2 focus-within:ring-[#B8536B]/10">
                <Mail className="h-4 w-4 shrink-0 text-gray-400" />
                <input
                  type="email"
                  required
                  name="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                WhatsApp Number
              </label>
              <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-[#B8536B] focus-within:ring-2 focus-within:ring-[#B8536B]/10">
                <Phone className="h-4 w-4 shrink-0 text-gray-400" />
                <input
                  type="tel"
                  required
                  name="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+923xxxxxxxxx"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
              </div>
              <p className="mt-1.5 flex items-center gap-1 text-[11px] text-gray-400">
                <MessageCircle className="h-3 w-3" />
                A real verification code will be sent to this number via WhatsApp after signup.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Active Karachi Area Hub
              </label>
              <LocationPicker
                value={location}
                onChange={setLocation}
                placeholder="Select your area or add a custom location"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Password
              </label>
              <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-[#B8536B] focus-within:ring-2 focus-within:ring-[#B8536B]/10">
                <Lock className="h-4 w-4 shrink-0 text-gray-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  name="new-password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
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

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Confirm Password
              </label>
              <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-[#B8536B] focus-within:ring-2 focus-within:ring-[#B8536B]/10">
                <Lock className="h-4 w-4 shrink-0 text-gray-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  name="confirm-password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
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
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full rounded-xl bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] py-3 text-sm font-semibold text-white transition-all hover:from-[#A05A65] hover:to-[#B8536B] disabled:opacity-60 shadow-md shadow-[#B8536B]/20"
            >
              {loading ? "Creating account…" : "Register & Verify via WhatsApp"}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-gray-200" />
            <span className="text-xs font-medium text-gray-400">OR</span>
            <div className="h-px flex-1 bg-gray-200" />
          </div>

          <GoogleSignInButton
            onSuccess={(user) => router.push(resolveDestination(user, redirectTo))}
            onError={(msg) => pushToast({ variant: "error", title: "Google sign-in failed", description: msg })}
          />

          <p className="mt-5 text-center text-sm text-gray-500">
            Already have an account?{" "}
            <Link
              href={`/login${redirectTo ? `?redirect_to=${encodeURIComponent(redirectTo)}` : ""}`}
              className="font-semibold text-[#B8536B] hover:underline"
            >
              Sign In
            </Link>
          </p>

          <Link
            href="/parlour/onboarding/basic-info"
            className="mt-3 flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#B8536B]/30 py-2.5 text-sm font-semibold text-[#B8536B] hover:bg-[#B8536B]/5"
          >
            <Store className="h-4 w-4" />
            Register your parlour instead
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
