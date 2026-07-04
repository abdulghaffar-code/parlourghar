"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { User, Phone, MapPin, Lock } from "lucide-react";
import { Modal } from "./Modal";
import { registerSchema, type RegisterFormValues } from "@/lib/validators/auth";
import { useRegister } from "@/hooks/useAuth";
import { useUiStore } from "@/store/uiStore";
import { KARACHI_AREAS } from "@/lib/mock-data";

export function RegistrationGateModal() {
  const { registrationModalOpen, closeRegistrationModal } = useUiStore();
  const { mutate: register, isPending } = useRegister();

  const {
    register: field,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = (values: RegisterFormValues) => {
    register(values);
    closeRegistrationModal();
  };

  return (
    <Modal
      open={registrationModalOpen}
      onClose={closeRegistrationModal}
      title="Create Your Account / Join ParlourGhar"
      description="To maintain secure bookings and accurate distance maps, please register as a Client."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Full Name */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Full Name
          </label>
          <div className="flex items-center gap-2 rounded-xl border bg-gray-50 px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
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

        {/* Phone */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Verified Mobile Number
          </label>
          <div className="flex items-center gap-2 rounded-xl border bg-gray-50 px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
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

        {/* Hidden email (required by schema — prompt for it) */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Email Address
          </label>
          <div className="flex items-center gap-2 rounded-xl border bg-gray-50 px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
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

        {/* Area */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Active Karachi Area Hub
          </label>
          <div className="flex items-center gap-2 rounded-xl border bg-gray-50 px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
            <MapPin className="h-4 w-4 shrink-0 text-gray-400" />
            <select
              {...field("area")}
              className="flex-1 bg-transparent text-sm outline-none"
            >
              <option value="">Select area</option>
              {KARACHI_AREAS.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Passwords side by side */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Password</label>
            <div className="flex items-center gap-2 rounded-xl border bg-gray-50 px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
              <Lock className="h-4 w-4 shrink-0 text-gray-400" />
              <input
                {...field("password")}
                type="password"
                placeholder="••••••••"
                className="flex-1 bg-transparent text-sm outline-none"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Confirm</label>
            <div className="flex items-center gap-2 rounded-xl border bg-gray-50 px-3 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
              <Lock className="h-4 w-4 shrink-0 text-gray-400" />
              <input
                {...field("confirmPassword")}
                type="password"
                placeholder="••••••••"
                className="flex-1 bg-transparent text-sm outline-none"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="mt-1 w-full rounded-xl bg-brand-magenta-500 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-magenta-600 disabled:opacity-60"
        >
          {isPending ? "Registering…" : "Register & Show Nearby Parlours"}
        </button>

        <p className="text-center text-sm text-gray-500">
          Already have an account?{" "}
          <Link
            href="/login"
            onClick={closeRegistrationModal}
            className="font-semibold text-brand-purple-600 hover:underline"
          >
            Sign In
          </Link>
        </p>
      </form>
    </Modal>
  );
}
