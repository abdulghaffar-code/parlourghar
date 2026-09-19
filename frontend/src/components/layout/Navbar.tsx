"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { Bell, Menu, X, User, ExternalLink, Calendar } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn, getInitials, timeAgo } from "@/lib/utils";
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
  { href: "/blog", label: "Blog" },
  { href: "/favorites", label: "Favorites" },
  { href: "/how-to-use", label: "How to Use" },
  { href: "/contact-us", label: "Contact Us" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, updateUser } = useAuthStore();
  const unread = useNotificationStore((s) => s.unread);
  const notifications = useNotificationStore((s) => s.items);
  const logout = useLogout();
  const hydrated = useHydration();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  const loggedIn = hydrated && isAuthenticated;

  // Tapping anywhere outside the open mobile menu (the page overlay behind
  // it, in effect) closes it — same click-outside pattern as the
  // notifications dropdown below.
  useEffect(() => {
    if (!menuOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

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
      ref={headerRef}
      className={cn(
        "sticky top-0 z-40 w-full transition-all duration-300",
        isMapPage
          ? "border-b border-white/20 bg-white/70 backdrop-blur-lg shadow-sm"
          : "bg-white/80 backdrop-blur-md border-b border-[#F6D6DB]/30 shadow-sm shadow-[#B8536B]/5"
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center">
          <Image
            src="/logo/New_icon.png"
            alt="Findparlour"
            width={180}
            height={49}
            // Fixed width instead of w-auto — see Footer.tsx's copy of this
            // logo for why. 147px matches h-10 (40px) at the real 957×261
            // aspect ratio.
            className="h-10 w-[147px] object-contain"
            priority
          />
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
                {/* Hover reveals a preview of the latest notifications;
                    clicking the bell (or anything in the preview) still just
                    follows this same Link to the full notifications page. */}
                <div className="group relative hidden lg:block">
                  <Link
                    href="/notifications"
                    aria-label="Notifications"
                    className={cn(
                      "relative flex rounded-full p-2 transition-colors",
                      "text-gray-500 group-hover:bg-[#B8536B]/5 group-hover:text-[#B8536B]"
                    )}
                  >
                    <Bell className="h-5 w-5" />
                    {hydrated && unread > 0 && (
                      <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B8536B] px-1 text-[10px] font-bold text-white">
                        {unread > 9 ? "9+" : unread}
                      </span>
                    )}
                  </Link>

                  <div className="invisible absolute right-0 top-full z-50 w-72 -translate-y-1 pt-2 opacity-0 transition-all duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                    <div className="overflow-hidden rounded-xl border border-[#F6D6DB]/30 bg-white shadow-xl">
                      <div className="border-b border-[#F6D6DB]/20 px-4 py-2.5">
                        <p className="text-sm font-semibold text-[#2B1E20]">Notifications</p>
                      </div>
                      <div className="max-h-80 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="px-4 py-6 text-center text-xs text-gray-400">No notifications yet.</p>
                        ) : (
                          notifications.slice(0, 5).map((n) => (
                            <div key={n.id} className="border-b border-[#F6D6DB]/10 px-4 py-2.5 last:border-b-0 hover:bg-[#B8536B]/5">
                              <p className={cn("text-sm font-medium text-[#2B1E20]", !n.read && "font-semibold")}>{n.title}</p>
                              {n.description && <p className="mt-0.5 truncate text-xs text-gray-500">{n.description}</p>}
                              <p className="mt-0.5 text-[10px] text-gray-400">{timeAgo(new Date(n.createdAt))}</p>
                            </div>
                          ))
                        )}
                      </div>
                      <Link
                        href="/notifications"
                        className="flex items-center justify-center gap-1.5 border-t border-[#F6D6DB]/20 px-4 py-2.5 text-xs font-semibold text-[#B8536B] hover:bg-[#B8536B]/5 transition-colors"
                      >
                        View All Notifications <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </div>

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

          {/* Account links — only ever showed up on desktop (bell/My
              Bookings/avatar in the right-actions area, all `lg:` only), so
              a client on a phone had no way to reach them at all. */}
          {loggedIn && user?.role === "CLIENT" && (
            <div className="mt-1 space-y-1 border-t border-white/10 pt-3">
              <Link
                href="/notifications"
                className="flex items-center justify-between py-2 text-sm font-medium text-white/80 hover:text-white"
                onClick={() => setMenuOpen(false)}
              >
                <span className="flex items-center gap-2">
                  <Bell className="h-4 w-4" />
                  Notifications
                </span>
                {hydrated && unread > 0 && (
                  <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B8536B] px-1 text-[10px] font-bold text-white">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </Link>
              <Link
                href="/appointments"
                className="flex items-center gap-2 py-2 text-sm font-medium text-white/80 hover:text-white"
                onClick={() => setMenuOpen(false)}
              >
                <Calendar className="h-4 w-4" />
                My Bookings
              </Link>
              <Link
                href="/profile"
                className="flex items-center gap-2 py-2 text-sm font-medium text-white/80 hover:text-white"
                onClick={() => setMenuOpen(false)}
              >
                <User className="h-4 w-4" />
                My Profile
              </Link>
            </div>
          )}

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
