"use client";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { User, Phone, MapPin, Lock } from "lucide-react";
import { registerSchema, type RegisterFormValues } from "@/lib/validators/auth";
import { useRegister } from "@/hooks/useAuth";
import { KARACHI_AREAS } from "@/lib/mock-data";

export default function RegisterPage() {
  const { mutate: register, isPending, error } = useRegister();

  const {
    register: field,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = (values: RegisterFormValues) => register(values);

  return (
    <div className="w-full max-w-lg">
      <div className="overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Purple header */}
        <div className="bg-brand-purple-600 px-8 py-6">
          <h1 className="text-xl font-bold text-white">
            Create Your Account / Join ParlourGhar
          </h1>
          <p className="mt-1 text-sm text-white/75">
            To maintain secure bookings and accurate distance maps, please
            register as a Client.
          </p>
        </div>

        <div className="px-8 py-8">
          {error && (
            <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              Registration failed. Please check your details and try again.
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Full Name */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Full Name
              </label>
              <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                <User className="h-4 w-4 shrink-0 text-gray-400" />
                <input
                  {...field("name")}
                  placeholder="e.g. Sana Ahmed"
                  className="flex-1 bg-transparent text-sm outline-none"
                />
              </div>
              {errors.name && (
                <p className="mt-1 text-xs text-red-500">{errors.name.message}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Email Address
              </label>
              <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                <input
                  {...field("email")}
                  type="email"
                  placeholder="name@example.com"
                  className="flex-1 bg-transparent text-sm outline-none"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>
              )}
            </div>

            {/* Phone */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Verified Mobile Number
              </label>
              <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                <Phone className="h-4 w-4 shrink-0 text-gray-400" />
                <input
                  {...field("phone")}
                  placeholder="+923xxxxxxxxx"
                  className="flex-1 bg-transparent text-sm outline-none"
                />
              </div>
              {errors.phone && (
                <p className="mt-1 text-xs text-red-500">{errors.phone.message}</p>
              )}
            </div>

            {/* Area */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Active Karachi Area Hub
              </label>
              <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                <MapPin className="h-4 w-4 shrink-0 text-gray-400" />
                <select
                  {...field("area")}
                  className="flex-1 bg-transparent text-sm outline-none"
                >
                  <option value="">Select your area</option>
                  {KARACHI_AREAS.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>
              {errors.area && (
                <p className="mt-1 text-xs text-red-500">{errors.area.message}</p>
              )}
            </div>

            {/* Passwords */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Password
                </label>
                <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                  <Lock className="h-4 w-4 shrink-0 text-gray-400" />
                  <input
                    {...field("password")}
                    type="password"
                    placeholder="••••••••"
                    className="flex-1 bg-transparent text-sm outline-none"
                  />
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-red-500">{errors.password.message}</p>
                )}
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Confirm Password
                </label>
                <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                  <Lock className="h-4 w-4 shrink-0 text-gray-400" />
                  <input
                    {...field("confirmPassword")}
                    type="password"
                    placeholder="••••••••"
                    className="flex-1 bg-transparent text-sm outline-none"
                  />
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="mt-2 w-full rounded-xl bg-brand-magenta-500 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-magenta-600 disabled:opacity-60"
            >
              {isPending ? "Creating account…" : "Register & Show Nearby Parlours"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-gray-500">
            Already have an account?{" "}
            <Link
              href="/login"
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
