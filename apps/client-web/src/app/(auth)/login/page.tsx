"use client";
import Link from "next/link";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Lock, ArrowRight, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { loginSchema, type LoginFormValues } from "@/lib/validators/auth";
import { useLogin } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

type Tab = "customer" | "salon";

export default function LoginPage() {
  const [activeTab, setActiveTab] = useState<Tab>("customer");
  const { mutate: login, isPending, error } = useLogin();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = (values: LoginFormValues) => login(values);

  return (
    <div className="w-full max-w-5xl">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Left — form */}
        <div className="overflow-hidden rounded-2xl bg-white shadow-xl">
          {/* Tabs */}
          <div className="grid grid-cols-2">
            <button
              onClick={() => setActiveTab("customer")}
              className={cn(
                "py-4 text-sm font-semibold transition-colors",
                activeTab === "customer"
                  ? "border-b-2 border-brand-purple-500 bg-white text-brand-purple-600"
                  : "bg-gray-50 text-gray-500 hover:bg-gray-100"
              )}
            >
              Login as Customer
            </button>
            <button
              onClick={() => setActiveTab("salon")}
              className={cn(
                "py-4 text-sm font-semibold transition-colors",
                activeTab === "salon"
                  ? "border-b-2 border-brand-purple-500 bg-white text-brand-purple-600"
                  : "bg-gray-50 text-gray-500 hover:bg-gray-100"
              )}
            >
              Login as Salon Owner
            </button>
          </div>

          {/* Form body */}
          <div className="px-8 py-10">
            <h1 className="text-2xl font-bold text-gray-900">Welcome Back</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Access your personalized beauty experience
            </p>

            {error && (
              <div className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                Invalid email or password. Please try again.
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
              {/* Email */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Email Address
                </label>
                <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                  <Mail className="h-4 w-4 shrink-0 text-gray-400" />
                  <input
                    {...register("email")}
                    type="email"
                    placeholder="name@example.com"
                    className="flex-1 bg-transparent text-sm outline-none"
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>
                )}
              </div>

              {/* Password */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-sm font-medium text-gray-700">Password</label>
                  <Link
                    href="#"
                    className="text-xs font-medium text-brand-purple-600 hover:underline"
                  >
                    Forgot Password?
                  </Link>
                </div>
                <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                  <Lock className="h-4 w-4 shrink-0 text-gray-400" />
                  <input
                    {...register("password")}
                    type="password"
                    placeholder="••••••••"
                    className="flex-1 bg-transparent text-sm outline-none"
                  />
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-red-500">{errors.password.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-magenta-500 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-magenta-600 disabled:opacity-60"
              >
                {isPending ? "Signing in…" : "Sign In to Portal / Aayein"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-gray-500">
              Don&apos;t have an account?{" "}
              <Link
                href="/register"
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
