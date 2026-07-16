"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, Mail, Phone, MapPin, Lock } from "lucide-react";
import { RoleTabs, type CustomerOrSalonRole } from "./RoleTabs";
import { authApi } from "@/lib/api-client";
import { useAuthStore } from "@/store/authStore";
import { resolveDestination } from "@/lib/role-redirect";

const KARACHI_AREAS = [
  "Clifton", "Defence (DHA)", "Gulshan-e-Iqbal", "North Nazimabad", "Bahadurabad",
  "PECHS", "Gulistan-e-Jauhar", "Malir", "Korangi", "Saddar",
];

interface RegisterFormProps {
  redirectTo?: string;
  initialRole?: CustomerOrSalonRole;
}

export function RegisterForm({ redirectTo, initialRole = "CLIENT" }: RegisterFormProps) {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [role, setRole] = useState<CustomerOrSalonRole>(initialRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await authApi.register({ name, email, phone, area, password, role });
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
        <RoleTabs value={role} onChange={setRole} mode="register" />

        <div className="bg-brand-purple-600 px-8 py-6">
          <h1 className="text-xl font-bold text-white">
            Create Your Account / Join ParlourGhar
          </h1>
          <p className="mt-1 text-sm text-white/75">
            {role === "SALON_OWNER"
              ? "Register your salon and start accepting bookings from day one."
              : "To maintain secure bookings and accurate distance maps, please register as a Client."}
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
                  className="flex-1 bg-transparent text-sm outline-none"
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
                  className="flex-1 bg-transparent text-sm outline-none"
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
                  className="flex-1 bg-transparent text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Active Karachi Area Hub
              </label>
              <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                <MapPin className="h-4 w-4 shrink-0 text-gray-400" />
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="flex-1 bg-transparent text-sm outline-none"
                >
                  <option value="">Select your area</option>
                  {KARACHI_AREAS.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Password
                </label>
                <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                  <Lock className="h-4 w-4 shrink-0 text-gray-400" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="flex-1 bg-transparent text-sm outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Confirm Password
                </label>
                <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                  <Lock className="h-4 w-4 shrink-0 text-gray-400" />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="flex-1 bg-transparent text-sm outline-none"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full rounded-xl bg-brand-magenta-500 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-magenta-600 disabled:opacity-60"
            >
              {loading
                ? "Creating account…"
                : role === "SALON_OWNER"
                  ? "Register & Start Onboarding"
                  : "Register & Show Nearby Parlours"}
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
        </div>
      </div>
    </div>
  );
}
