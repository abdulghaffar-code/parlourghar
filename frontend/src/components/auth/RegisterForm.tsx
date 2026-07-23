"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, Mail, Phone, MapPin, Lock, LocateFixed, Eye, EyeOff, Store, ArrowRight } from "lucide-react";
import { authApi } from "@/lib/api-client";
import { useAuthStore } from "@/store/authStore";
import { resolveDestination } from "@/lib/role-redirect";

const KARACHI_AREAS = [
  "Clifton", "Defence (DHA)", "Gulshan-e-Iqbal", "North Nazimabad", "Bahadurabad",
  "PECHS", "Gulistan-e-Jauhar", "Malir", "Korangi", "Saddar",
];

interface RegisterFormProps {
  redirectTo?: string;
}

/** Client-only registration. Salon owners start from the onboarding wizard instead — see /parlour/onboarding/basic-info. */
export function RegisterForm({ redirectTo }: RegisterFormProps) {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Location input mode: pick from list / custom text / auto-detect
  const [locMode, setLocMode] = useState<"select" | "custom">("select");
  const [locating, setLocating] = useState(false);

  function detectCurrentLocation() {
    if (!navigator.geolocation) {
      setError("Location isn't supported on this browser.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setArea(`Current Location (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`);
        setLocMode("select");
        setLocating(false);
      },
      () => {
        setLocating(false);
        setError("Couldn't access your location. Please allow location access.");
      }
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await authApi.register({ name, email, phone, area, password, role: "CLIENT" });
      setAuth(data.user, data.tokens.accessToken, data.tokens.refreshToken);
      router.push(resolveDestination(data.user, redirectTo));
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Registration failed. Please check your details and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className=" p-0 w-full max-w-lg">
      <div className="overflow-hidden rounded-2xl bg-white p-0 shadow-2xl">
        <div className="bg-brand-purple-600 px-8 py-6">
          <h1 className="text-xl font-bold text-white">Create Your Account</h1>
          <p className="mt-1 text-sm text-white/75">
            To maintain secure bookings and accurate distance maps, please register as a Client.
          </p>
        </div>

        <div className="px-8 py-5">
          {error && (
            <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Full Name
              </label>
              <div className="flex items-center gap-2 rounded-xl border px-3 py-2 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                <User className="h-4 w-4 shrink-0 text-gray-400" />
                <input
                  required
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
              <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                <Mail className="h-4 w-4 shrink-0 text-gray-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Verified Mobile Number
              </label>
              <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                <Phone className="h-4 w-4 shrink-0 text-gray-400" />
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+923xxxxxxxxx"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="block text-sm font-medium text-gray-700">
                  Active Karachi Area Hub{" "}
                  <span className="font-normal text-gray-400">(optional)</span>
                </label>
                <button
                  type="button"
                  onClick={detectCurrentLocation}
                  disabled={locating}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-purple-600 hover:underline disabled:opacity-60"
                >
                  <LocateFixed className="h-3.5 w-3.5" />
                  {locating ? "Detecting…" : "Use current location"}
                </button>
              </div>

              {locMode === "custom" ? (
                <div className="flex items-center gap-2">
                  <div className="flex flex-1 items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                    <MapPin className="h-4 w-4 shrink-0 text-gray-400" />
                    <input
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="Type your address or area"
                      autoFocus
                      className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setLocMode("select")}
                    className="shrink-0 rounded-xl border px-3 py-2.5 text-xs font-semibold text-gray-500 hover:bg-gray-50"
                  >
                    List
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                  <MapPin className="h-4 w-4 shrink-0 text-gray-400" />
                  <select
                    value={KARACHI_AREAS.includes(area) ? area : ""}
                    onChange={(e) => {
                      if (e.target.value === "__custom__") {
                        setArea("");
                        setLocMode("custom");
                      } else {
                        setArea(e.target.value);
                      }
                    }}
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                  >
                    <option value="">
                      {area && !KARACHI_AREAS.includes(area) ? area : "Select your area"}
                    </option>
                    <option value="__custom__">✏️ Enter a custom location…</option>
                    {KARACHI_AREAS.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Password
              </label>
              <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                <Lock className="h-4 w-4 shrink-0 text-gray-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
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
              <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                <Lock className="h-4 w-4 shrink-0 text-gray-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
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
              className="mt-2 w-full rounded-xl bg-brand-magenta-500 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-magenta-600 disabled:opacity-60"
            >
              {loading ? "Creating account…" : "Register & Show Nearby Parlours"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-gray-500">
            Already have an account?{" "}
            <Link
              href={`/login${redirectTo ? `?redirect_to=${encodeURIComponent(redirectTo)}` : ""}`}
              className="font-semibold text-brand-purple-600 hover:underline"
            >
              Sign In
            </Link>
          </p>

          <Link
            href="/parlour/onboarding/basic-info"
            className="mt-3 flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-brand-purple-200 py-2.5 text-sm font-semibold text-brand-purple-600 hover:bg-brand-purple-50"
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
