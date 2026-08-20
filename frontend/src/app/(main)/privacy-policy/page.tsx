import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Mail } from "lucide-react";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy-policy" } };

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#FBF4F1]">
      <div className="bg-gradient-to-br from-brand-purple-700 via-brand-purple-600 to-brand-purple-500 py-20 text-center">
        <span className="mx-auto mb-4 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold text-white">
          <ShieldCheck className="h-3.5 w-3.5" /> Your Privacy
        </span>
        <h1 className="text-4xl font-extrabold text-white sm:text-5xl">Privacy Policy</h1>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm">
          <p className="text-sm leading-relaxed text-gray-600">
            We&apos;re finalizing the full, detailed version of this policy. In short: we collect
            the information you give us at signup (name, email, WhatsApp number, area) and the
            bookings you make, and we use it only to run Findparlour — matching you with salons,
            sending booking updates over WhatsApp, and keeping your account secure. We don&apos;t
            sell your data to third parties.
          </p>
          <p className="mt-4 text-sm leading-relaxed text-gray-600">
            Have a specific question about your data before then? Reach out and we&apos;ll answer
            directly.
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
