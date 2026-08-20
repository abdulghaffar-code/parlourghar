import type { Metadata } from "next";
import Link from "next/link";
import { FileCheck, Mail } from "lucide-react";

export const metadata: Metadata = { title: "Terms of Service", alternates: { canonical: "/terms-of-service" } };

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-[#FBF4F1]">
      <div className="bg-gradient-to-br from-brand-purple-700 via-brand-purple-600 to-brand-purple-500 py-20 text-center">
        <span className="mx-auto mb-4 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold text-white">
          <FileCheck className="h-3.5 w-3.5" /> Terms
        </span>
        <h1 className="text-4xl font-extrabold text-white sm:text-5xl">Terms of Service</h1>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm">
          <p className="text-sm leading-relaxed text-gray-600">
            We&apos;re finalizing the full, detailed version of these terms. In short: Findparlour
            connects clients with independent salons. Bookings are requests a salon can accept or
            decline; payment happens directly at the salon, not through us. Salon owners are
            responsible for the accuracy of their listings, and clients are expected to honour the
            appointments they book.
          </p>
          <p className="mt-4 text-sm leading-relaxed text-gray-600">
            Questions about a specific booking or account? Reach out any time.
          </p>
          <Link
            href="mailto:findparlours@gmail.com"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-magenta-500 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-magenta-600"
          >
            <Mail className="h-4 w-4" />
            findparlours@gmail.com
          </Link>
        </div>
      </div>
    </div>
  );
}
