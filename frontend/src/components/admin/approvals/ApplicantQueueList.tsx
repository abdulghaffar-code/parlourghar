"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { useApproveApplicant, useRejectApplicant } from "@/hooks/useApprovalQueue";
import { timeAgo, getInitials, cn } from "@/lib/utils";
import { ArrowUpRight, CheckCircle2, Mail, MapPin, User, XCircle } from "lucide-react";

export interface Applicant {
  id: string;
  slug: string;
  name: string;
  area: string;
  ownerName: string | null;
  contactEmail: string | null;
  coverBannerUrl: string | null;
  onboardingStatus: string;
  createdAt: string;
}

/**
 * Pending parlour requests rendered as professional cards/containers, each with
 * inline Accept / Reject actions. Clicking a card opens the full review page at
 * /admin/parlour-approval/[slug].
 */
export function ApplicantQueueList({ applicants }: { applicants: Applicant[] }) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {applicants.map((a) => (
        <ApplicantCard key={a.id} applicant={a} />
      ))}
    </div>
  );
}

function ApplicantCard({ applicant: a }: { applicant: Applicant }) {
  const approve = useApproveApplicant();
  const reject = useRejectApplicant();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");

  const busy = approve.isPending || reject.isPending;

  function handleReject() {
    if (!note.trim()) return;
    reject.mutate({ id: a.id, note }, { onSuccess: () => { setRejecting(false); setNote(""); } });
  }

  const detailHref = `/admin/parlour-approval/${a.slug}`;

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-purple-200 hover:shadow-lg hover:shadow-brand-purple-500/5">
      {/* Cover */}
      <div className="relative h-16 shrink-0 bg-gradient-to-r from-brand-purple-700 via-brand-purple-600 to-brand-magenta-500">
        {a.coverBannerUrl && (
          <Image src={a.coverBannerUrl} alt="" fill sizes="320px" className="object-cover" />
        )}
        <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_20%_120%,white,transparent_45%),radial-gradient(circle_at_80%_-30%,white,transparent_40%)]" />
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold tracking-wide text-white backdrop-blur">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300" />
          PENDING REVIEW
        </span>
        <div className="absolute -bottom-6 left-4 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-base font-extrabold text-brand-purple-700 shadow-md ring-1 ring-gray-100">
          {getInitials(a.name)}
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col px-4 pb-4 pt-8">
        <Link href={detailHref} className="group/name block">
          <h3 className="text-sm font-bold text-gray-900 transition-colors group-hover/name:text-brand-purple-700">
            {a.name}
          </h3>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-400">
            <MapPin className="h-3 w-3" /> {a.area || "Location not set"}
          </p>
        </Link>

        <div className="mt-3 space-y-1.5 text-xs text-gray-500">
          <p className="flex items-center gap-1.5">
            <User className="h-3 w-3 text-gray-300" />
            <span className="font-medium text-gray-600">{a.ownerName || "—"}</span>
          </p>
          <p className="flex items-center gap-1.5">
            <Mail className="h-3 w-3 text-gray-300" />
            <span className="truncate">{a.contactEmail || "—"}</span>
          </p>
        </div>

        <p className="mt-2 text-[10px] font-medium uppercase tracking-wide text-gray-300">
          Applied {timeAgo(a.createdAt)}
        </p>

        {/* Inline actions */}
        <div className="mt-4 flex items-center gap-2 border-t border-gray-50 pt-3">
          <Button asChild variant="outline" size="sm" className="flex-1 px-2">
            <Link href={detailHref}>
              Review <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
          <Button
            variant="success"
            size="sm"
            className="flex-1 px-2"
            onClick={() => approve.mutate(a.id)}
            disabled={busy}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {approve.isPending ? "Approving…" : "Approve"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="flex-1 border-red-200 px-2 text-red-600 hover:bg-red-50 hover:text-red-700"
            onClick={() => setRejecting((v) => !v)}
            disabled={busy}
          >
            <XCircle className="h-3.5 w-3.5" />
            {rejecting ? "Close" : "Reject"}
          </Button>
        </div>

        {rejecting && (
          <div className="mt-3 space-y-2 rounded-xl border border-red-100 bg-red-50/70 p-3">
            <textarea
              autoFocus
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Reason for rejection (shared with the parlour)…"
              className="w-full resize-none rounded-lg border border-red-200 bg-white px-3 py-2 text-xs text-gray-700 placeholder:text-gray-400 focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-100"
            />
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" className="flex-1" onClick={() => setRejecting(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                variant="destructive"
                className={cn("flex-1", !note.trim() && "opacity-50")}
                onClick={handleReject}
                disabled={reject.isPending || !note.trim()}
              >
                {reject.isPending ? "Rejecting…" : "Confirm Reject"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
