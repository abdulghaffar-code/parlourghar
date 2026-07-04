"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/store/authStore";
import { apiClient } from "@/lib/api-client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

const schema = z
  .object({
    name: z.string().min(2, "Full name required"),
    email: z.string().email("Valid email required"),
    phone: z.string().min(10, "Valid phone number required"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type RegisterForm = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({ resolver: zodResolver(schema) });

  async function onSubmit(values: RegisterForm) {
    setError("");
    try {
      const res = await apiClient.post("/auth/register", {
        name: values.name,
        email: values.email,
        phone: values.phone,
        password: values.password,
        role: "SALON_OWNER",
      });
      const { user, tokens } = res.data;
      setAuth(user, tokens.accessToken, tokens.refreshToken);
      router.push("/onboarding/basic-info");
    } catch (err: any) {
      const raw = err?.response?.data?.message;
      const msg =
        typeof raw === "string"
          ? raw
          : typeof raw?.message === "string"
          ? raw.message
          : Array.isArray(raw)
          ? raw.join(", ")
          : "Registration failed. Please try again.";
      setError(msg);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-extrabold text-brand-magenta-500">ParlourGhar</h1>
          <p className="mt-1 text-sm text-gray-500">Merchant Portal — New Partner Registration</p>
        </div>

        <div className="rounded-2xl border bg-white p-8 shadow-sm">
          <h2 className="mb-1 text-xl font-bold text-gray-900">Create Your Account</h2>
          <p className="mb-6 text-sm text-gray-500">
            Register as a salon owner to start the onboarding process.
          </p>

          {error && (
            <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Label>Full Name</Label>
              <Input {...register("name")} placeholder="Nida Ahmed" />
              {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name.message}</p>}
            </div>

            <div>
              <Label>Email Address</Label>
              <Input {...register("email")} type="email" placeholder="salon.owner@example.com" />
              {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
            </div>

            <div>
              <Label>Phone Number (WhatsApp)</Label>
              <Input {...register("phone")} placeholder="+923001234567" />
              {errors.phone && <p className="mt-1 text-xs text-red-500">{errors.phone.message}</p>}
            </div>

            <div>
              <Label>Password</Label>
              <Input {...register("password")} type="password" placeholder="Minimum 8 characters" />
              {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password.message}</p>}
            </div>

            <div>
              <Label>Confirm Password</Label>
              <Input {...register("confirmPassword")} type="password" placeholder="Re-enter password" />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-red-500">{errors.confirmPassword.message}</p>
              )}
            </div>

            <Button
              type="submit"
              variant="magenta"
              size="lg"
              disabled={isSubmitting}
              className="w-full"
            >
              {isSubmitting ? "Creating account…" : "Register & Start Onboarding"}
            </Button>
          </form>

          <p className="mt-4 text-center text-xs text-gray-400">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-brand-purple-600 underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
