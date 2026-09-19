import Link from "next/link";
import Image from "next/image";

const EXPLORE_LINKS = [
  { label: "Find a Parlour", href: "/find-parlour" },
  { label: "Map View", href: "/map" },
  { label: "Reviews", href: "/reviews" },
  { label: "Blog", href: "/blog" },
  { label: "My Favorites", href: "/favorites" },
];

const COMPANY_LINKS = [
  { label: "How to Use", href: "/how-to-use" },
  { label: "Contact Us", href: "/contact-us" },
  { label: "Register Your Parlour", href: "/parlour/onboarding/basic-info" },
  { label: "Partner Login", href: "/login" },
];

export function Footer() {
  return (
    <footer className="border-t border-[#F6D6DB]/20 bg-[#2B1E20] text-gray-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            {/* Dark footer background would swallow the logo's dark "FIND"
                text, so it sits on its own light card here for contrast. */}
            <div className="inline-flex items-center rounded-lg bg-white px-3 py-2">
              <Image
                src="/logo/New_icon.png"
                alt="Findparlour"
                width={180}
                height={49}
                // A fixed width instead of w-auto — Lighthouse flagged this
                // image as a real CLS contributor ("lacking an explicit
                // size") since h-9 + w-auto still leaves the browser to
                // compute the actual rendered width once the image loads,
                // instead of reserving it up front. 132px matches h-9 (36px)
                // at this logo's real 957×261 aspect ratio.
                className="h-9 w-[132px] object-contain"
              />
            </div>
            <p className="mt-3 text-sm leading-relaxed text-gray-400">
              Pakistan&apos;s most trusted digital marketplace for beauty and
              wellness services. We connect millions of users with elite salon
              professionals across Karachi.
            </p>
          </div>

          {/* Explore */}
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-[#B8536B]">
              Explore
            </p>
            <ul className="mt-4 space-y-2">
              {EXPLORE_LINKS.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="text-sm text-gray-400 hover:text-white transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-[#B8536B]">
              Company
            </p>
            <ul className="mt-4 space-y-2">
              {COMPANY_LINKS.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="text-sm text-gray-400 hover:text-white transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Connect */}
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-[#B8536B]">
              Connect
            </p>
            <ul className="mt-4 space-y-2 text-sm text-gray-400">
              <li>
                <a href="tel:+923013366948" className="hover:text-white transition-colors">
                  +92 301 3366948
                </a>
              </li>
              <li>
                <a
                  href="mailto:findparlours@gmail.com"
                  className="hover:text-white transition-colors"
                >
                  findparlours@gmail.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-gray-800 pt-6 sm:flex-row">
          <p className="text-xs text-gray-500">
            &copy; {new Date().getFullYear()} Findparlour. All rights reserved.
            Professional Beauty Marketplace.
          </p>
          <div className="flex gap-4 text-xs text-gray-500">
            <Link href="/privacy-policy" className="hover:text-[#B8536B] transition-colors">Privacy Policy</Link>
            <Link href="/terms-of-service" className="hover:text-[#B8536B] transition-colors">Terms of Service</Link>
            <Link href="/cookie-policy" className="hover:text-[#E8A5AE] transition-colors">Cookie Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
