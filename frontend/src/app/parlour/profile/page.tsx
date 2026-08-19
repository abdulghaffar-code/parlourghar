"use client";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { User, Mail, Phone, BadgeCheck, KeyRound, Loader2 } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useToastStore } from "@/store/toastStore";
import { authApi } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getInitials } from "@/lib/utils";

/**
 * The owner's own personal account (name, login email, phone, password) —
 * separate from /parlour/settings, which is the SALON's business config
 * (working hours, business contact numbers, location, emergency shutdown).
 * Previously the "Profile" avatar just pointed at Settings since there was
 * nowhere else for it to go; now it has an actual home, matching the admin
 * side's own Profile/Settings split.
 */
export default function ParlourProfilePage() {
  const { user, updateUser } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const mutation = useMutation({
    mutationFn: (body: Record<string, unknown>) => authApi.updateProfile(body).then((r) => r.data),
    onSuccess: (data) => {
      updateUser({ name: data.name, phone: data.phone });
      setCurrentPassword("");
      setNewPassword("");
      pushToast({ variant: "success", title: "Profile updated", description: "Your account details have been saved." });
    },
    onError: (err: any) => {
      pushToast({
        variant: "error",
        title: "Update failed",
        description: err?.response?.data?.message ?? "Please check your details and try again.",
      });
    },
  });

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const body: Record<string, unknown> = { name, phone: phone || undefined };
    if (newPassword) {
      body.currentPassword = currentPassword;
      body.newPassword = newPassword;
    }
    mutation.mutate(body);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-brand-purple-700">My Profile</h1>
        <p className="text-sm text-gray-500">Your personal account details — separate from your salon's business settings.</p>
      </div>

      {/* Identity card */}
      <div className="relative overflow-hidden rounded-2xl border border-brand-magenta-100 bg-white p-6 shadow-soft">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-brand-purple-100 opacity-40 blur-3xl" />
        <div className="relative flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-purple-500 to-brand-magenta-500 text-xl font-extrabold text-white shadow-lg shadow-brand-purple-500/20">
            {name ? getInitials(name) : "?"}
          </div>
          <div>
            <p className="text-lg font-bold text-gray-900">{name || "Salon Owner"}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-gray-500">
              <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" /> Salon Owner
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {/* Account details */}
        <div className="space-y-4 rounded-2xl border border-brand-magenta-100 bg-white p-6 shadow-soft">
          <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900">
            <User className="h-4 w-4 text-brand-purple-600" /> Account Details
          </h3>

          <div>
            <Label>Full Name</Label>
            <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-input px-3 py-2 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
              <User className="h-4 w-4 shrink-0 text-gray-400" />
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <Label>Email Address</Label>
            <div className="mt-1.5 flex items-center gap-2 rounded-xl border bg-gray-50 px-3 py-2">
              <Mail className="h-4 w-4 shrink-0 text-gray-400" />
              <input value={user?.email ?? ""} disabled className="min-w-0 flex-1 bg-transparent text-sm text-gray-500 outline-none" />
            </div>
            <p className="mt-1 text-xs text-gray-400">Email is your login and cannot be changed.</p>
          </div>

          <div>
            <Label>Phone Number</Label>
            <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-input px-3 py-2 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
              <Phone className="h-4 w-4 shrink-0 text-gray-400" />
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                type="tel"
                placeholder="+92 3xx xxxxxxx"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              />
            </div>
            <p className="mt-1 text-xs text-gray-400">
              Your own contact number — different from the salon&apos;s business number on{" "}
              <span className="font-medium text-gray-500">Settings</span>.
            </p>
          </div>
        </div>

        {/* Password change */}
        <div className="space-y-4 rounded-2xl border border-brand-magenta-100 bg-white p-6 shadow-soft">
          <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900">
            <KeyRound className="h-4 w-4 text-amber-600" /> Change Password
          </h3>
          <p className="text-xs text-gray-400">Leave blank to keep your current password.</p>

          <div>
            <Label>Current Password</Label>
            <Input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5"
            />
          </div>

          <div>
            <Label>New Password</Label>
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="mt-1.5"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" variant="magenta" disabled={mutation.isPending} className="gap-2">
            {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  );
}
