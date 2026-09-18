"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { useApproveApplicant, useRejectApplicant } from "@/hooks/useApprovalQueue";
import { timeAgo, getInitials, cn } from "@/lib/utils";
import { ArrowUpRight, CheckCircle2, Clock, Mail, MapPin, Store, User, XCircle } from "lucide-react";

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
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
      {applicants.map((a) => (
        <ApplicantCard key={a.id} applicant={a} />
      ))}
    </div>
  );
}

/** Hours-waiting → a calm/amber/red urgency tier, so a long-idle application
 *  visually stands out in the queue instead of every card reading identically
 *  regardless of how overdue it is. Pure display logic — no new API field. */
function waitingTier(createdAt: string): { label: string; dot: string; text: string } {
  const hours = (Date.now() - new Date(createdAt).getTime()) / 3_600_000;
  if (hours >= 72) return { label: "Overdue", dot: "bg-red-500", text: "text-red-600" };
  if (hours >= 24) return { label: "Getting old", dot: "bg-amber-500", text: "text-amber-600" };
  return { label: "Fresh", dot: "bg-emerald-500", text: "text-emerald-600" };
}

function ApplicantCard({ applicant: a }: { applicant: Applicant }) {
  const approve = useApproveApplicant();
  const reject = useRejectApplicant();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");

  const busy = approve.isPending || reject.isPending;
  const tier = waitingTier(a.createdAt);

  function handleReject() {
    if (!note.trim()) return;
    reject.mutate({ id: a.id, note }, { onSuccess: () => { setRejecting(false); setNote(""); } });
  }

  const detailHref = `/admin/parlour-approval/${a.slug}`;

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-[28px] bg-white ring-1 ring-gray-100 shadow-[0_1px_3px_rgba(16,24,40,0.06)] transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_24px_48px_-16px_rgba(184,83,107,0.28)] hover:ring-brand-purple-200/70">
      {/* Cover — an actual editorial photo (or a tasteful brand-gradient
          fallback when no banner's been uploaded yet), not a thin strip.
          The avatar floats over the seam so it reads as one composed header
          rather than "image + separate badge". */}
      <div className="relative h-40 w-full shrink-0 overflow-hidden bg-gradient-to-br from-brand-purple-600 via-brand-purple-500 to-brand-magenta-500">
        {a.coverBannerUrl ? (
          <div className="absolute inset-0 overflow-hidden transition-transform duration-500 ease-out group-hover:scale-[1.06]">
            <Image src={a.coverBannerUrl} alt="" fill sizes="(max-width: 768px) 100vw, 380px" className="object-cover" />
          </div>
        ) : (
          <Store className="absolute -right-4 -bottom-6 h-32 w-32 text-white/10" strokeWidth={1} />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

        {/* Status pill — glass, stable, never animates on hover */}
        <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold tracking-wide text-white shadow-sm ring-1 ring-white/20 backdrop-blur-md">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300" />
          PENDING REVIEW
        </span>

        {/* Waiting-time urgency — only calls attention to itself once it's
            actually overdue; a fresh application doesn't need a badge. */}
        {tier.label !== "Fresh" && (
          <span
            className={cn(
              "absolute right-3.5 top-3.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold shadow-sm ring-1 backdrop-blur-md",
              tier.label === "Overdue"
                ? "bg-red-500/20 text-white ring-red-200/40"
                : "bg-amber-500/20 text-white ring-amber-200/40"
            )}
          >
            <Clock className="h-2.5 w-2.5" />
            {tier.label}
          </span>
        )}

      </div>

      {/* Body — the avatar lives here, not inside the cover's overflow-hidden
          box above, and floats over the seam via negative margin instead of
          absolute positioning. Nesting it in the cover box clipped its lower
          half (the box's overflow-hidden cuts anything sticking out past its
          own bottom edge), which made it look tucked behind the card instead
          of floating on top of it. */}
      <div className="flex flex-1 flex-col px-5 pb-5 pt-3.5">
        <div className="relative z-10 -mt-7 mb-3.5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-purple-600 to-brand-magenta-500 text-base font-extrabold text-white shadow-lg ring-4 ring-white">
          {getInitials(a.name)}
        </div>
        <Link href={detailHref} className="group/name block min-w-0">
          <h3 className="truncate text-base font-bold text-gray-900 transition-colors group-hover/name:text-brand-purple-700">
            {a.name}
          </h3>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-400">
            <MapPin className="h-3 w-3 shrink-0" /> {a.area || "Location not set"}
          </p>
        </Link>

        {/* Owner + email as compact chips instead of plain stacked lines —
            scans faster and matches the pill language used in the header. */}
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-gray-600 ring-1 ring-gray-100">
            <User className="h-3 w-3 shrink-0 text-gray-400" />
            <span className="truncate">{a.ownerName || ""}</span>
          </span>
          <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-gray-600 ring-1 ring-gray-100">
            <Mail className="h-3 w-3 shrink-0 text-gray-400" />
            <span className="truncate">{a.contactEmail || ""}</span>
          </span>
        </div>

        <div className="mt-3.5 flex items-center justify-between">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-300">
            Applied {timeAgo(a.createdAt)}
          </p>
          <span className={cn("flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide", tier.text)}>
            <span className={cn("h-1.5 w-1.5 rounded-full", tier.dot)} />
            {tier.label}
          </span>
        </div>

        {/* Actions — Approve leads as the one full-width, unmistakably
            primary move; Review/Reject sit underneath as quieter, equally-
            weighted secondary options so Reject never looks accidental to
            click but also never competes visually with Approve. */}
        <div className="mt-4 space-y-2 border-t border-gray-50 pt-4">
          <Button
            variant="success"
            size="sm"
            className="w-full shadow-sm shadow-emerald-600/20"
            onClick={() => approve.mutate(a.id)}
            disabled={busy}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {approve.isPending ? "Approving…" : "Approve & Whitelist"}
          </Button>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm" className="flex-1 px-2">
              <Link href={detailHref}>
                Review <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="flex-1 px-2 text-red-500 hover:bg-red-50 hover:text-red-700"
              onClick={() => setRejecting((v) => !v)}
              disabled={busy}
            >
              <XCircle className="h-3.5 w-3.5" />
              {rejecting ? "Close" : "Reject"}
            </Button>
          </div>
        </div>

        {rejecting && (
          <div className="mt-3 space-y-2 rounded-2xl border border-red-100 bg-red-50/70 p-3.5">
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

      {/* Subtle top accent — the one purely decorative touch, a 2px brand
          gradient hairline that only shows once the card is hovered. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] scale-x-0 bg-gradient-to-r from-brand-purple-500 via-brand-magenta-500 to-brand-purple-500 opacity-0 transition-all duration-300 group-hover:scale-x-100 group-hover:opacity-100" />
    </div>
  );
}
