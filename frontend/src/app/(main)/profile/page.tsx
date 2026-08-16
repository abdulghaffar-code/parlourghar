"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import {
  BadgeCheck, Smartphone, LogOut, Info, ChevronDown, LocateFixed,
  Bell, Globe, Moon, RefreshCw, Camera, Loader2,
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useLogout } from "@/hooks/useAuth";
import { useHydration } from "@/hooks/useHydration";
import { useToastStore } from "@/store/toastStore";
import { KARACHI_AREAS } from "@/lib/mock-data";
import { getInitials } from "@/lib/utils";
import { reverseGeocode } from "@/lib/geocode";
import { authApi, uploadsApi } from "@/lib/api-client";

const PREFERENCES = [
  { icon: Bell, title: "App Notifications", sub: "Always On" },
  { icon: Globe, title: "Language", sub: "English (US)" },
  { icon: Moon, title: "Theme", sub: "System Default" },
  { icon: RefreshCw, title: "Auto-Sync", sub: "Enabled" },
];

export default function ProfilePage() {
  const router = useRouter();
  const hydrated = useHydration();
  const { user, isAuthenticated, updateUser } = useAuthStore();
  const logout = useLogout();
  const pushToast = useToastStore((s) => s.push);

  const initial = useMemo(() => {
    return {
      // Full name is collected as one field during signup — keep it whole.
      fullName: user?.name ?? "",
      email: user?.email ?? "",
      phone: user?.phone ?? "",
      gender: user?.gender ?? "",
      // Stored as a date-only column; take just the YYYY-MM-DD the <input type="date"> wants.
      dob: user?.dateOfBirth ? user.dateOfBirth.slice(0, 10) : "",
      area: user?.area ?? "",
    };
  }, [user]);

  const [form, setForm] = useState(initial);
  useEffect(() => setForm(initial), [initial]);

  // Location input mode: pick from list, type a custom address, or auto-detect
  const [locMode, setLocMode] = useState<"select" | "custom">("select");
  const [locating, setLocating] = useState(false);

  // Avatar upload
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const saveMutation = useMutation({
    mutationFn: (body: Record<string, unknown>) => authApi.updateProfile(body).then((r) => r.data),
    onSuccess: (data) => {
      updateUser({
        name: data.name, phone: data.phone, area: data.area, avatarUrl: data.avatarUrl,
        gender: data.gender, dateOfBirth: data.dateOfBirth,
      });
      pushToast({ variant: "success", title: "Profile updated", description: "Your changes have been saved." });
    },
    onError: (err: any) => {
      pushToast({
        variant: "error",
        title: "Update failed",
        description: err?.response?.data?.message ?? "Please try again.",
      });
    },
  });

  async function handleAvatarChange(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      pushToast({ variant: "error", title: "Invalid file", description: "Please choose an image file." });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      pushToast({ variant: "error", title: "File too large", description: "Please choose an image under 5MB." });
      return;
    }

    setUploadingAvatar(true);
    try {
      const { data: uploaded } = await uploadsApi.uploadFile(file);
      const { data } = await authApi.updateProfile({ avatarUrl: uploaded.url });
      updateUser({ avatarUrl: data.avatarUrl });
      pushToast({ variant: "success", title: "Profile photo updated" });
    } catch {
      pushToast({ variant: "error", title: "Upload failed", description: "Please try again." });
    } finally {
      setUploadingAvatar(false);
    }
  }

  function detectCurrentLocation() {
    if (!navigator.geolocation) {
      pushToast({ variant: "error", title: "Not supported", description: "Location isn't available on this browser." });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        // Reverse-geocode to a readable address instead of raw coordinates.
        const geo = await reverseGeocode(latitude, longitude);
        const label = geo?.shortLabel ?? `Current Location (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`;
        setForm((f) => ({ ...f, area: label }));
        setLocMode("select");
        setLocating(false);
        pushToast({ variant: "success", title: "Location detected", description: geo ? label : "Using your coordinates." });
      },
      () => {
        setLocating(false);
        pushToast({ variant: "error", title: "Access denied", description: "Please allow location access to use this." });
      }
    );
  }

  // Redirect to login if not signed in (after hydration)
  useEffect(() => {
    if (hydrated && !isAuthenticated) {
      router.replace("/login?redirect_to=%2Fprofile");
    }
  }, [hydrated, isAuthenticated, router]);

  if (!hydrated || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-purple-600 border-t-transparent" />
      </div>
    );
  }

  const dirty =
    form.fullName !== initial.fullName ||
    form.phone !== initial.phone ||
    form.area !== initial.area ||
    form.gender !== initial.gender ||
    form.dob !== initial.dob;

  function handleSave() {
    saveMutation.mutate({
      name: form.fullName.trim(),
      phone: form.phone || undefined,
      area: form.area || undefined,
      gender: form.gender,
      dateOfBirth: form.dob || null,
    });
  }

  return (
    <div className="min-h-screen bg-[#FBF4F1] py-8">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_1fr]">
          {/* ── Left card ── */}
          <aside className="flex flex-col">
            <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-black/5">
              <div className="relative mx-auto h-28 w-28">
                <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full ring-4 ring-brand-purple-100">
                  {user.avatarUrl ? (
                    <Image src={user.avatarUrl} alt={user.name} fill sizes="112px" className="object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-brand-purple-100 text-2xl font-bold text-brand-purple-700">
                      {getInitials(user.name) || <Camera className="h-8 w-8 text-brand-purple-400" />}
                    </div>
                  )}
                  {uploadingAvatar && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                      <Loader2 className="h-6 w-6 animate-spin text-white" />
                    </div>
                  )}
                </div>

                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleAvatarChange(e.target.files)}
                />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={uploadingAvatar}
                  aria-label="Change profile photo"
                  className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-brand-purple-700 text-white shadow-md ring-2 ring-white transition-colors hover:bg-brand-purple-800 disabled:opacity-60"
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
              </div>
              <h2 className="mt-4 text-xl font-bold text-gray-900">{user.name}</h2>
              <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand-purple-700 px-3 py-1 text-xs font-semibold text-white">
                <BadgeCheck className="h-3.5 w-3.5" />
                GOLD MEMBER
              </span>

              <div className="mt-5 space-y-2 border-t pt-4 text-left text-sm">
                <p className="flex items-center gap-2 text-gray-600">
                  <BadgeCheck className="h-4 w-4 shrink-0 text-brand-purple-500" />
                  <span className="truncate">{user.email}</span>
                </p>
                {user.phone && (
                  <p className="flex items-center gap-2 text-gray-600">
                    <Smartphone className="h-4 w-4 shrink-0 text-brand-purple-500" />
                    {user.phone}
                  </p>
                )}
              </div>
            </div>

            <button
              onClick={logout}
              className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-white px-6 py-4 text-sm font-semibold text-red-600 shadow-sm ring-1 ring-black/5 hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </aside>

          {/* ── Right panel ── */}
          <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Personal Information</h1>
              <span className="hidden items-center gap-1.5 text-xs font-medium text-brand-purple-600 sm:flex">
                <Info className="h-3.5 w-3.5" />
                Auto-saved to cloud
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Full Name">
                  <input
                    value={form.fullName}
                    onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                    className="input"
                  />
                </Field>
              </div>

              <Field label="Email Address" action={<span className="text-brand-purple-600">Change</span>}>
                <div className="flex items-center gap-2 rounded-xl bg-brand-purple-50 px-4 py-3 ring-1 ring-brand-purple-100">
                  <input
                    value={form.email}
                    readOnly
                    className="flex-1 bg-transparent text-sm text-gray-600 outline-none"
                  />
                  <BadgeCheck className="h-4 w-4 shrink-0 text-green-500" />
                </div>
              </Field>
              <Field label="Phone Number">
                <div className="flex items-center gap-2 rounded-xl border px-4 py-2.5 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                  <input
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="+92 3xx xxxxxxx"
                    className="flex-1 bg-transparent text-sm outline-none"
                  />
                  {form.phone && (
                    <span className="shrink-0 rounded bg-green-100 px-1.5 py-0.5 text-[10px] font-bold text-green-700">
                      VERIFIED
                    </span>
                  )}
                </div>
              </Field>

              <Field label="Gender">
                <div className="relative">
                  <select
                    value={form.gender}
                    onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))}
                    className="input appearance-none pr-9"
                  >
                    <option value="">Prefer not to say</option>
                    <option>Female</option>
                    <option>Male</option>
                    <option>Other</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                </div>
              </Field>
              <Field label="Date of Birth">
                <input
                  type="date"
                  value={form.dob}
                  onChange={(e) => setForm((f) => ({ ...f, dob: e.target.value }))}
                  className="input"
                />
              </Field>

              <div className="sm:col-span-2">
                <Field
                  label="Preferred Location"
                  action={
                    <button
                      type="button"
                      onClick={detectCurrentLocation}
                      disabled={locating}
                      className="inline-flex items-center gap-1 text-brand-purple-600 hover:underline disabled:opacity-60"
                    >
                      <LocateFixed className="h-3.5 w-3.5" />
                      {locating ? "Detecting…" : "Use current location"}
                    </button>
                  }
                >
                  {locMode === "custom" ? (
                    <div className="flex items-center gap-2">
                      <input
                        value={form.area}
                        onChange={(e) => setForm((f) => ({ ...f, area: e.target.value }))}
                        placeholder="Type your address or area"
                        autoFocus
                        className="input flex-1"
                      />
                      <button
                        type="button"
                        onClick={() => setLocMode("select")}
                        className="shrink-0 rounded-xl border border-gray-200 px-3 py-2.5 text-xs font-semibold text-gray-500 hover:bg-gray-50"
                      >
                        List
                      </button>
                    </div>
                  ) : (
                    <div className="relative">
                      <select
                        value={KARACHI_AREAS.includes(form.area) ? form.area : ""}
                        onChange={(e) => {
                          if (e.target.value === "__custom__") {
                            setForm((f) => ({ ...f, area: "" }));
                            setLocMode("custom");
                          } else {
                            setForm((f) => ({ ...f, area: e.target.value }));
                          }
                        }}
                        className="input appearance-none pr-9"
                      >
                        <option value="">
                          {form.area && !KARACHI_AREAS.includes(form.area) ? form.area : "Select your area"}
                        </option>
                        <option value="__custom__">Enter a custom location…</option>
                        {KARACHI_AREAS.map((a) => (
                          <option key={a} value={a}>{a}, Karachi</option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                    </div>
                  )}
                </Field>
              </div>
            </div>

            {/* Quick preferences */}
            <h3 className="mt-8 border-t pt-6 text-xl font-bold text-gray-900">Quick Preferences</h3>
            <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
              {PREFERENCES.map(({ icon: Icon, title, sub }) => (
                <div key={title} className="rounded-xl border border-gray-200 p-4">
                  <Icon className="h-5 w-5 text-brand-purple-600" />
                  <p className="mt-2 text-sm font-semibold text-gray-800">{title}</p>
                  <p className="text-xs text-gray-400">{sub}</p>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="mt-8 flex items-center justify-end gap-3">
              <button
                onClick={() => setForm(initial)}
                disabled={!dirty || saveMutation.isPending}
                className="rounded-xl border border-brand-purple-500 px-6 py-2.5 text-sm font-semibold text-brand-purple-700 hover:bg-brand-purple-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Discard Changes
              </button>
              <button
                onClick={handleSave}
                disabled={!dirty || saveMutation.isPending}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-purple-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-purple-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saveMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Changes
              </button>
            </div>
          </section>
        </div>
      </div>

      <style jsx>{`
        .input {
          width: 100%;
          border-radius: 0.75rem;
          border: 1px solid rgb(229 231 235);
          padding: 0.625rem 1rem;
          font-size: 0.875rem;
          outline: none;
          background: white;
        }
        .input:focus {
          border-color: #B8536B;
          box-shadow: 0 0 0 2px rgba(183, 110, 121, 0.15);
        }
      `}</style>
    </div>
  );
}

function Field({
  label, action, children,
}: {
  label: string; action?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label className="text-sm font-semibold text-gray-700">{label}</label>
        {action && <span className="text-xs font-medium">{action}</span>}
      </div>
      {children}
    </div>
  );
}
