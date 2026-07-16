import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t bg-gray-900 text-gray-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <p className="text-xl font-extrabold text-white">ParlourGhar</p>
            <p className="mt-3 text-sm leading-relaxed text-gray-400">
              Pakistan&apos;s most trusted digital marketplace for beauty and
              wellness services. We connect millions of users with elite salon
              professionals across Karachi.
            </p>
            <div className="mt-4 flex gap-3 text-gray-400">
              {/* Social icon placeholders */}
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-600 text-xs hover:border-gray-400 hover:text-white cursor-pointer">f</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-600 text-xs hover:border-gray-400 hover:text-white cursor-pointer">in</span>
            </div>
          </div>

          {/* For Users */}
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-magenta-400">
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
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-magenta-400">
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
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-magenta-400">
              Connect
            </p>
            <ul className="mt-4 space-y-2 text-sm text-gray-400">
              <li>Suite 402, Business Arcade,</li>
              <li>Shahrah-e-Faisal, Karachi</li>
              <li className="mt-2">
                <a href="tel:+922134567890" className="hover:text-white transition-colors">
                  +92 21 3456 7890
                </a>
              </li>
              <li>
                <a
                  href="mailto:support@parlourghar.com"
                  className="hover:text-white transition-colors"
                >
                  support@parlourghar.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-gray-700 pt-6 sm:flex-row">
          <p className="text-xs text-gray-500">
            © {new Date().getFullYear()} ParlourGhar. All rights reserved.
            Professional Beauty Marketplace.
          </p>
          <div className="flex gap-4 text-xs text-gray-500">
            <Link href="#" className="hover:text-white">Privacy Policy</Link>
            <Link href="#" className="hover:text-white">Terms of Service</Link>
            <Link href="#" className="hover:text-white">Cookie Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
