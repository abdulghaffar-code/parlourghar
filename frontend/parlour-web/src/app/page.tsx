"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useHydration } from "@/hooks/useHydration";
import { authWebUrl } from "@/lib/auth-redirect";

export default function RootPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const hydrated = useHydration();

  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated || user?.role !== "SALON_OWNER") {
      window.location.href = authWebUrl("/login");
      return;
    }
    router.replace("/dashboard");
  }, [hydrated, isAuthenticated, user, router]);

  return (
    <div className="flex h-screen items-center justify-center bg-gray-50">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-purple-600 border-t-transparent" />
    </div>
  );
}
