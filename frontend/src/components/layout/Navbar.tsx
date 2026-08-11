"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { Bell, Menu, X, User, Sparkles, MapPin } from "lucide-react";
import { useState } from "react";
import { cn, getInitials } from "@/lib/utils";
import { authApi } from "@/lib/api-client";
import { useAuthStore } from "@/store/authStore";
import { useNotificationStore } from "@/store/notificationStore";
import { useLogout } from "@/hooks/useAuth";
import { useHydration } from "@/hooks/useHydration";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/find-parlour", label: "Parlours" },
  { href: "/map", label: "Map View" },
  { href: "/reviews", label: "Reviews" },
  { href: "/favorites", label: "Favorites" },
  { href: "/about", label: "How to Use" },
  { href: "/support", label: "Contact Us" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, updateUser } = useAuthStore();
  const unread = useNotificationStore((s) => s.unread);
  const logout = useLogout();
  const hydrated = useHydration();
  const [menuOpen, setMenuOpen] = useState(false);

  const loggedIn = hydrated && isAuthenticated;

  // Admins always go to their portal. A salon owner can only reach the real
  // dashboard once their salon is APPROVED; everyone else gets the pending
  // "under review" page instead of being bounced back into the registration
  // wizard every time.
  const dashboardHref =
    user?.role === "ADMIN" || user?.role === "SUPER_ADMIN"
      ? "/admin/dashboard"
      : user?.onboardingStatus === "APPROVED"
        ? "/parlour/dashboard"
        : "/parlour/onboarding/submitted";

  // Re-fetch the profile before navigating so an approval made on the admin
  // side shows up immediately — otherwise the stale cached onboardingStatus
  // would keep sending us to the "under review" page.
  const handleGoToDashboard = async (e?: React.MouseEvent) => {
    e?.preventDefault();
    if (user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") {
      router.push("/admin/dashboard");
      return;
    }
    try {
      const { data } = await authApi.me();
      if (!data) {
        router.push(`/login?redirect_to=${encodeURIComponent(pathname)}`);
        return;
      }
      updateUser(data);
      router.push(data.onboardingStatus === "APPROVED" ? "/parlour/dashboard" : "/parlour/onboarding/submitted");
    } catch {
      // Network hiccup — fall back to the cached-status routing.
      router.push(dashboardHref);
    }
  };

  const isMapPage = pathname === "/map";

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full transition-all duration-300",
        isMapPage
          ? "border-b border-white/20 bg-white/70 backdrop-blur-lg shadow-sm"
          : "bg-white/80 backdrop-blur-md border-b border-[#F6D6DB]/30 shadow-sm shadow-[#B8536B]/5"
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link
          href="/"
          className={cn(
            "text-2xl font-extrabold capitalize tracking-tight flex items-center gap-2 text-[#B8536B]"
          )}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#B8536B] to-[#E8A5AE] text-white text-sm">
            PG
          </span>
          ParlourGhar
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "text-sm font-medium capitalize transition-colors relative group text-gray-600 hover:text-[#B8536B]",
                pathname === link.href && "font-semibold"
              )}
            >
              {link.label}
              {pathname === link.href && (
                <span
                  className="absolute -bottom-1 left-0 h-0.5 w-full rounded-full bg-[#B8536B]"
                />
              )}
            </Link>
          ))}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-3">
          {loggedIn ? (
            user?.role === "CLIENT" ? (
              <>
                <Link
                  href="/notifications"
                  aria-label="Notifications"
                  className={cn(
                    "relative hidden rounded-full p-2 transition-colors lg:flex",
                    "text-gray-500 hover:bg-[#B8536B]/5 hover:text-[#B8536B]"
                  )}
                >
                  <Bell className="h-5 w-5" />
                  {hydrated && unread > 0 && (
                    <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B8536B] px-1 text-[10px] font-bold text-white">
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                </Link>

                <Link
                  href="/appointments"
                  className={cn(
                    "hidden items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors lg:flex",
                    "border-[#B8536B] text-[#B8536B] hover:bg-[#B8536B]/5"
                  )}
                >
                  My Bookings
                </Link>

                <Link
                  href="/profile"
                  aria-label="My profile"
                  className="relative hidden h-9 w-9 overflow-hidden rounded-full ring-2 ring-white/20 hover:ring-[#B8536B] transition-all lg:block"
                >
                  {user?.avatarUrl ? (
                    <Image
                      src={user.avatarUrl}
                      alt={user.name}
                      fill
                      sizes="36px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#B8536B]/10 text-xs font-bold text-[#B8536B]">
                      {getInitials(user?.name ?? "") || <User className="h-4 w-4" />}
                    </div>
                  )}
                </Link>
              </>
            ) : (
              <Link
                href={dashboardHref}
                onClick={handleGoToDashboard}
                className="hidden rounded-full bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] px-5 py-1.5 text-sm font-semibold text-white shadow-md shadow-[#B8536B]/20 hover:from-[#A05A65] hover:to-[#B8536B] lg:inline-flex"
              >
                Go to Dashboard
              </Link>
            )
          ) : (
            <button
              onClick={() => router.push(`/login?redirect_to=${encodeURIComponent(pathname)}`)}
              className="hidden rounded-full bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] px-5 py-1.5 text-sm font-semibold text-white shadow-md shadow-[#B8536B]/20 hover:from-[#A05A65] hover:to-[#B8536B] lg:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5 mr-1.5" />
              Login / Register
            </button>
          )}

          {/* Mobile hamburger */}
          <button
            className={cn(
              "rounded-md p-2 lg:hidden",
              "text-gray-700"
            )}
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="border-t border-white/10 bg-[#2B1E20] px-4 pb-4 pt-2 lg:hidden">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="block py-2 text-sm font-medium capitalize text-white/80 hover:text-white"
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <div className="mt-3 flex flex-col gap-2">
            {loggedIn ? (
              user?.role === "CLIENT" ? (
                <button
                  onClick={() => { setMenuOpen(false); logout(); }}
                  className="rounded-full bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] py-2 text-sm font-semibold text-white"
                >
                  Sign Out
                </button>
              ) : (
                <>
                  <Link
                    href={dashboardHref}
                    className="rounded-full bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] py-2 text-center text-sm font-semibold text-white"
                    onClick={(e) => {
                      setMenuOpen(false);
                      handleGoToDashboard(e);
                    }}
                  >
                    Go to Dashboard
                  </Link>
                  <button
                    onClick={() => { setMenuOpen(false); logout(); }}
                    className="rounded-full bg-transparent border border-white/20 py-2 text-sm font-semibold text-white"
                  >
                    Sign Out
                  </button>
                </>
              )
            ) : (
              <>
                <Link
                  href={`/login?redirect_to=${encodeURIComponent(pathname)}`}
                  className="rounded-full bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] py-2 text-center text-sm font-semibold text-white"
                  onClick={() => setMenuOpen(false)}
                >
                  Login / Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
