"use client";
import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { useApproveApplicant, useRejectApplicant } from "@/hooks/useApprovalQueue";
import { formatDate, getInitials, to12Hour } from "@/lib/utils";
import {
  Building2, CalendarDays, CheckCircle2, Clock, Mail, MapPin, Phone,
  ShieldCheck, Store, User, XCircle, Zap,
} from "lucide-react";

interface SalonDetail {
  id: string;
  slug: string;
  name: string;
  area: string;
  address: string;
  ownerName: string | null;
  contactEmail: string | null;
  whatsapp: string | null;
  coverBannerUrl: string | null;
  logoUrl: string | null;
  amenities: string[];
  hasBackupGenerator: boolean;
  generatorType: string | null;
  onboardingStatus: string;
  createdAt: string;
  services: Array<{ name: string; price: number; category: string }>;
  portfolioImages: Array<{ imageUrl: string; category: string }>;
  workingHours: Array<{ dayOfWeek: number; openTime: string; closeTime: string; isOffDay: boolean }>;
}

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function Field({ icon: Icon, label, value }: { icon: any; label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-3.5">
      <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-gray-400">
        <Icon className="h-3 w-3" /> {label}
      </p>
      <p className="mt-1 break-words text-sm font-semibold text-gray-800">{value || ""}</p>
    </div>
  );
}

function SectionCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
      <h4 className="text-sm font-bold text-gray-900">{title}</h4>
      {subtitle && <p className="mt-0.5 text-xs text-gray-400">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </div>
  );
}

export function ApplicantDetailPanel({ salon }: { salon: SalonDetail }) {
  const approve = useApproveApplicant();
  const reject = useRejectApplicant();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");

  const isResolved = salon.onboardingStatus !== "PENDING_REVIEW";
  const isApproved = salon.onboardingStatus === "APPROVED";

  function handleReject() {
    if (!note.trim()) return;
    reject.mutate({ id: salon.id, note }, { onSuccess: () => setRejecting(false) });
  }

  return (
    <div className="space-y-5">
      {/* ── Hero ── */}
      <div className="relative overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
        <div className="relative h-40 w-full bg-gradient-to-br from-brand-purple-600 via-brand-purple-500 to-brand-magenta-500">
          {salon.coverBannerUrl ? (
            <Image src={salon.coverBannerUrl} alt="" fill sizes="(max-width: 1024px) 100vw, 900px" className="object-cover" />
          ) : (
            <Store className="absolute -right-4 -bottom-6 h-32 w-32 text-white/10" strokeWidth={1} />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
          <div className="absolute right-4 top-4">
            <StatusBadge status={salon.onboardingStatus as any} />
          </div>
        </div>
        <div className="px-5 pb-5">
          {/* Only the avatar floats over the image seam — it carries its own
              opaque gradient + white ring so it stays legible regardless of
              what the banner looks like. The name sits in its own row below
              with real clearance, so a two-line name+address block (taller
              than the avatar's overlap) can never get pulled up into the
              image the way it did when both shared one `items-end` row. */}
          <div className="relative z-10 -mt-10 flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-purple-600 to-brand-magenta-500 text-2xl font-extrabold text-white shadow-lg ring-4 ring-white">
            {getInitials(salon.name)}
          </div>
          <div className="mt-3 min-w-0">
            <h2 className="truncate text-xl font-extrabold text-gray-900">{salon.name}</h2>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-400">
              <MapPin className="h-3 w-3 shrink-0" /> {salon.area} · {salon.address || "No address"}
            </p>
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-gray-400">
            <CalendarDays className="h-3.5 w-3.5" /> Applied {formatDate(salon.createdAt)} · ID {salon.id.slice(-8).toUpperCase()}
          </p>
        </div>
      </div>

      {/* ── Business identity & contact ── */}
      <SectionCard title="Business & Contact Details" subtitle="Information provided during registration">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field icon={Store} label="Salon Name" value={salon.name} />
          <Field icon={User} label="Owner Name" value={salon.ownerName} />
          <Field icon={Mail} label="Contact Email" value={salon.contactEmail} />
          <Field icon={Phone} label="WhatsApp" value={salon.whatsapp} />
          <Field icon={MapPin} label="Area" value={salon.area} />
          <Field icon={Building2} label="Street Address" value={salon.address} />
          <Field icon={Zap} label="Backup Generator" value={salon.hasBackupGenerator ? `${salon.generatorType ?? "Yes"}` : "No"} />
          <Field icon={ShieldCheck} label="Amenities" value={salon.amenities?.length ? salon.amenities.join(", ") : ""} />
        </div>
      </SectionCard>

      {/* ── Working hours ── */}
      <SectionCard title="Working Hours" subtitle="Weekly opening schedule">
        {salon.workingHours?.length ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {salon.workingHours.map((h) => (
              <div
                key={h.dayOfWeek}
                className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/50 px-4 py-2.5 text-sm"
              >
                <span className="font-medium text-gray-700">{DAY_NAMES[h.dayOfWeek]}</span>
                {h.isOffDay ? (
                  <span className="rounded-full bg-gray-200 px-2.5 py-0.5 text-[11px] font-semibold text-gray-500">Closed</span>
                ) : (
                  <span className="flex items-center gap-1 text-xs font-semibold text-brand-purple-700">
                    <Clock className="h-3 w-3" /> {to12Hour(h.openTime)} – {to12Hour(h.closeTime)}
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-400">No working hours provided.</p>
        )}
      </SectionCard>

      {/* ── Services ── */}
      <SectionCard title="Service Menu" subtitle={`${salon.services?.length ?? 0} services on file`}>
        {salon.services?.length ? (
          <div className="divide-y divide-gray-50">
            {salon.services.map((svc, i) => (
              <div key={i} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-gray-800">{svc.name}</p>
                  <p className="text-xs text-gray-400">{svc.category}</p>
                </div>
                <span className="shrink-0 text-sm font-bold text-brand-purple-700">
                  PKR {svc.price.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-400">No services added yet.</p>
        )}
      </SectionCard>

      {/* ── Portfolio ── */}
      {salon.portfolioImages?.length > 0 && (
        <SectionCard title="Portfolio / Interior Preview" subtitle={`${salon.portfolioImages.length} photo${salon.portfolioImages.length === 1 ? "" : "s"}`}>
          <div className="grid grid-cols-3 gap-2">
            {salon.portfolioImages.slice(0, 9).map((img, i) => (
              <div key={i} className="relative aspect-square w-full overflow-hidden rounded-xl">
                <Image src={img.imageUrl} alt="" fill sizes="200px" className="object-cover transition-transform duration-300 hover:scale-105" />
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* ── Resolution / Actions ── */}
      {isResolved ? (
        <div className={`flex items-center gap-3 rounded-3xl border p-5 ${isApproved ? "border-emerald-100 bg-emerald-50/70" : "border-red-100 bg-red-50/70"}`}>
          {isApproved ? (
            <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
          ) : (
            <XCircle className="h-6 w-6 shrink-0 text-red-500" />
          )}
          <div>
            <p className={`text-sm font-bold ${isApproved ? "text-emerald-700" : "text-red-700"}`}>
              {isApproved ? "Parlour approved & whitelisted" : "Application rejected"}
            </p>
            <p className="text-xs text-gray-500">
              {isApproved
                ? "The owner was notified by email and can now log in to their dashboard."
                : "This parlour can resubmit their application after fixing the flagged issues."}
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
          {rejecting ? (
            <div className="space-y-3">
              <p className="text-sm font-bold text-red-700">Reject application</p>
              <p className="text-xs text-gray-500">
                Provide a reason. It will be shown to the parlour owner so they can fix and resubmit.
              </p>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                autoFocus
                placeholder="e.g. The salon address could not be verified. Please re-check and resubmit."
                className="w-full resize-none rounded-xl border border-red-200 bg-red-50/40 px-3 py-2 text-sm focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-100"
              />
              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => { setRejecting(false); setNote(""); }} disabled={reject.isPending}>
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={handleReject}
                  disabled={reject.isPending || !note.trim()}
                >
                  {reject.isPending ? "Rejecting…" : "Confirm Reject"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                variant="outline"
                className="flex-1 gap-2 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                onClick={() => setRejecting(true)}
                disabled={approve.isPending}
              >
                <XCircle className="h-4 w-4" /> Reject &amp; Request Re-upload
              </Button>
              <Button
                variant="success"
                className="flex-1 gap-2"
                onClick={() => approve.mutate(salon.id)}
                disabled={approve.isPending}
              >
                <CheckCircle2 className="h-4 w-4" />
                {approve.isPending ? "Approving…" : "Approve & Whitelist Salon"}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
