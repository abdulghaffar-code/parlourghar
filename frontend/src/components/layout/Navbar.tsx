"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Menu, X, User } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import { useNotificationStore } from "@/store/notificationStore";
import { useLogout } from "@/hooks/useAuth";
import { useHydration } from "@/hooks/useHydration";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/find-parlour", label: "Parlours" },
  { href: "/map", label: "Map View" },
  { href: "/favorites", label: "Favorites" },
  { href: "/about", label: "How to Use" },
  { href: "/support", label: "Support" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const unread = useNotificationStore((s) => s.unread);
  const logout = useLogout();
  const hydrated = useHydration();
  const [menuOpen, setMenuOpen] = useState(false);

  // Before client hydration, treat as logged-out to avoid SSR mismatch
  const loggedIn = hydrated && isAuthenticated;

  const isHeroPage =
    pathname === "/" ||
    pathname === "/find-parlour" ||
    pathname === "/map";

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b transition-colors",
        isHeroPage
          ? "border-brand-purple-700 bg-brand-purple-600"
          : "border-border bg-white shadow-sm"
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link
          href="/"
          className={cn(
            "text-2xl font-extrabold capitalize tracking-tight",
            isHeroPage ? "text-white" : "text-brand-magenta-500"
          )}
        >
          ParlourGhar
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "text-sm font-medium capitalize transition-colors",
                isHeroPage
                  ? "text-white/90 hover:text-white"
                  : "text-gray-600 hover:text-brand-purple-600",
                pathname === link.href &&
                  (isHeroPage
                    ? "text-white underline underline-offset-4"
                    : "text-brand-magenta-500 underline underline-offset-4")
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-3">
          {loggedIn ? (
            <>
              <Link
                href="/notifications"
                aria-label="Notifications"
                className={cn(
                  "relative hidden rounded-full p-2 transition-colors lg:flex",
                  isHeroPage
                    ? "text-white/80 hover:bg-white/10 hover:text-white"
                    : "text-gray-500 hover:bg-gray-100"
                )}
              >
                <Bell className="h-5 w-5" />
                {hydrated && unread > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-magenta-500 px-1 text-[10px] font-bold text-white">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </Link>

              <Link
                href="/appointments"
                className={cn(
                  "hidden items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors lg:flex",
                  isHeroPage
                    ? "border-white/40 text-white hover:bg-white/10"
                    : "border-brand-magenta-500 text-brand-magenta-500 hover:bg-brand-magenta-50"
                )}
              >
                My Bookings
              </Link>

              <Link
                href="/profile"
                aria-label="My profile"
                className="hidden h-9 w-9 overflow-hidden rounded-full ring-2 ring-white/30 hover:ring-white/60 lg:block"
              >
                {user?.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-brand-purple-200 text-brand-purple-700">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </Link>
            </>
          ) : (
            <button
              onClick={() => router.push(`/login?redirect_to=${encodeURIComponent(pathname)}`)}
              className="hidden rounded-full bg-brand-magenta-500 px-5 py-1.5 text-sm font-semibold text-white shadow-md hover:bg-brand-magenta-600 lg:inline-flex"
            >
              Login / Register
            </button>
          )}

          {/* Mobile hamburger */}
          <button
            className={cn(
              "rounded-md p-2 lg:hidden",
              isHeroPage ? "text-white" : "text-gray-700"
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
        <div className="border-t border-white/20 bg-brand-purple-700 px-4 pb-4 pt-2 lg:hidden">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="block py-2 text-sm font-medium capitalize text-white/90 hover:text-white"
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <div className="mt-3 flex flex-col gap-2">
            {loggedIn ? (
              <button
                onClick={() => { setMenuOpen(false); logout(); }}
                className="rounded-full bg-brand-magenta-500 py-2 text-sm font-semibold text-white"
              >
                Sign Out
              </button>
            ) : (
              <>
                <Link
                  href={`/login?redirect_to=${encodeURIComponent(pathname)}`}
                  className="rounded-full bg-brand-magenta-500 py-2 text-center text-sm font-semibold text-white"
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
