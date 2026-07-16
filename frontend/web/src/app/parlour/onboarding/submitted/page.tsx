"use client";
import { CheckCircle } from "lucide-react";
import Link from "next/link";

export default function SubmittedPage() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
        <CheckCircle className="h-10 w-10 text-green-600" />
      </div>
      <h1 className="text-2xl font-bold text-gray-900">Application Submitted!</h1>
      <p className="mt-3 max-w-md text-gray-500">
        Your salon onboarding application is under review. Our team will manually vet your details within 24 operational hours. You&apos;ll receive an email once approved.
      </p>
      <div className="mt-8 rounded-2xl border bg-white p-6 max-w-sm text-left">
        <p className="text-sm font-semibold text-gray-700">What happens next?</p>
        <ul className="mt-3 space-y-2 text-sm text-gray-500">
          <li>✓ Our team reviews your CNIC and documents</li>
          <li>✓ Salon profile is verified against marketplace standards</li>
          <li>✓ You get access to the full Merchant Dashboard</li>
          <li>✓ Your salon goes live on ParlourGhar</li>
        </ul>
      </div>
      <Link
        href="/parlour/dashboard"
        className="mt-6 rounded-xl bg-brand-purple-600 px-8 py-3 text-sm font-bold text-white hover:bg-brand-purple-700 transition-colors"
      >
        Go to Dashboard (Preview)
      </Link>
    </div>
  );
}
