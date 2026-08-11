import { Clock, Check } from "lucide-react";
import Link from "next/link";
import { LogoutButton } from "@/components/shared/LogoutButton";
import { ApprovalRedirect } from "@/components/parlour/layout/ApprovalRedirect";

export default function SubmittedPage() {
  return (
    <>
      {/* Once approved, this page is obsolete — go straight to the dashboard. */}
      <ApprovalRedirect />
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-amber-100">
          <Clock className="h-10 w-10 text-amber-600" />
        </div>
        <h1 className="font-display text-2xl font-bold text-gray-900">Application Under Review</h1>
        <p className="mt-3 max-w-md text-gray-500">
          Your salon registration has been submitted to the ParlourGhar admin team. We&apos;ll
          manually verify your details within 24 operational hours. You&apos;ll be notified once
          your salon is approved.
        </p>
        <div className="mt-8 max-w-sm rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-6 text-left">
          <p className="text-sm font-semibold text-gray-700">What happens next?</p>
          <ul className="mt-3 space-y-2 text-sm text-gray-500">
            <li className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              Our team reviews your registration details
            </li>
            <li className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              Your salon profile is verified against marketplace standards
            </li>
            <li className="flex items-start gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              Once approved, log in again to unlock your Merchant Dashboard
            </li>
            <li className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              Your salon goes live on ParlourGhar
            </li>
          </ul>
        </div>
        <p className="mt-6 text-sm text-gray-400">
          The dashboard stays locked until an admin approves your salon.
        </p>
        <div className="mt-4 flex items-center gap-3">
          <Link
            href="/"
            className="rounded-xl border border-brand-purple-300 px-6 py-2.5 text-sm font-semibold text-brand-purple-600 hover:bg-brand-purple-50"
          >
            Back to Home
          </Link>
          <LogoutButton />
        </div>
      </div>
    </>
  );
}
