import Link from "next/link";
import { Sparkles } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-[#F6D6DB]/20 bg-[#2B1E20] text-gray-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <p className="flex items-center gap-2 text-xl font-extrabold text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#B8536B] to-[#E8A5AE] text-white text-sm">
                PG
              </span>
              ParlourGhar
            </p>
            <p className="mt-3 text-sm leading-relaxed text-gray-400">
              Pakistan&apos;s most trusted digital marketplace for beauty and
              wellness services. We connect millions of users with elite salon
              professionals across Karachi.
            </p>
            <div className="mt-4 flex gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-600 text-xs hover:border-[#B8536B] hover:text-[#B8536B] cursor-pointer transition-colors">f</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-600 text-xs hover:border-[#B8536B] hover:text-[#B8536B] cursor-pointer transition-colors">in</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-600 text-xs hover:border-[#E8A5AE] hover:text-[#E8A5AE] cursor-pointer transition-colors">ig</span>
            </div>
          </div>

          {/* For Users */}
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-[#B8536B]">
              <Sparkles className="h-3.5 w-3.5" />
              For Users
            </p>
            <ul className="mt-4 space-y-2">
              {["Search Near Me", "Browse Bridal Experts", "Deals & Gift Cards", "Help Center"].map(
                (item) => (
                  <li key={item}>
                    <Link
                      href="#"
                      className="text-sm text-gray-400 hover:text-white transition-colors"
                    >
                      {item}
                    </Link>
                  </li>
                )
              )}
            </ul>
          </div>

          {/* For Partners */}
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-[#B8536B]">
              <Sparkles className="h-3.5 w-3.5" />
              For Partners
            </p>
            <ul className="mt-4 space-y-2">
              {["Register a Salon", "Merchant Dashboard", "Business API", "Merchant Terms"].map(
                (item) => (
                  <li key={item}>
                    <Link
                      href="#"
                      className="text-sm text-gray-400 hover:text-white transition-colors"
                    >
                      {item}
                    </Link>
                  </li>
                )
              )}
            </ul>
          </div>

          {/* Connect */}
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-[#B8536B]">
              <Sparkles className="h-3.5 w-3.5" />
              Connect
            </p>
            <ul className="mt-4 space-y-2 text-sm text-gray-400">
              <li>Suite 402, Business Arcade,</li>
              <li>Shahrah-e-Faisal, Karachi</li>
              <li className="mt-2">
                <a href="tel:+923373096516" className="hover:text-white transition-colors">
                  +92 337 3096516
                </a>
              </li>
              <li>
                <a
                  href="mailto:abdulghaffar15a@gmail.com"
                  className="hover:text-white transition-colors"
                >
                  abdulghaffar15a@gmail.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-gray-800 pt-6 sm:flex-row">
          <p className="text-xs text-gray-500">
            &copy; {new Date().getFullYear()} ParlourGhar. All rights reserved.
            Professional Beauty Marketplace.
          </p>
          <div className="flex gap-4 text-xs text-gray-500">
            <Link href="#" className="hover:text-[#B8536B] transition-colors">Privacy Policy</Link>
            <Link href="#" className="hover:text-[#B8536B] transition-colors">Terms of Service</Link>
            <Link href="#" className="hover:text-[#E8A5AE] transition-colors">Cookie Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
