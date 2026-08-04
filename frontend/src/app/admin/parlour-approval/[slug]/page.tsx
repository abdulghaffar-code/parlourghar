"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ApplicantDetailPanel } from "@/components/admin/approvals/ApplicantDetailPanel";
import { PageSpinner } from "@/components/shared/LoadingSpinner";
import { useApplicantDetailBySlug } from "@/hooks/useApprovalQueue";
import { ArrowLeft } from "lucide-react";

export default function ApprovalDetailPage() {
  const params = useParams<{ slug: string }>();
  const detail = useApplicantDetailBySlug(params.slug);

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {/* Back link */}
      <Link
        href="/admin/parlour-approval"
        className="inline-flex items-center gap-1.5 rounded-lg px-1 py-1 text-sm font-semibold text-gray-500 transition-colors hover:text-brand-purple-700"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Approval Queue
      </Link>

      {detail.isLoading ? (
        <PageSpinner />
      ) : detail.data ? (
        <ApplicantDetailPanel salon={detail.data} />
      ) : (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-12 text-center">
          <p className="text-sm font-semibold text-gray-700">Parlour not found</p>
          <p className="mt-1 text-xs text-gray-400">
            This request may have already been resolved or the link is incorrect.
          </p>
          <Link
            href="/admin/parlour-approval"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-brand-purple-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-purple-700"
          >
            <ArrowLeft className="h-4 w-4" /> Return to Queue
          </Link>
        </div>
      )}
    </div>
  );
}
