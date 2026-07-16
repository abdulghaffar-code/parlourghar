"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { useApproveApplicant, useRejectApplicant } from "@/hooks/useApprovalQueue";
import { CheckCircle, XCircle, ZoomIn } from "lucide-react";
import Image from "next/image";

interface SalonDetail {
  id: string;
  name: string;
  area: string;
  address: string;
  ownerName: string;
  contactEmail: string;
  whatsapp: string;
  cnicNumber: string;
  cnicFrontUrl: string | null;
  cnicBackUrl: string | null;
  ntnCertUrl: string | null;
  coverBannerUrl: string | null;
  onboardingStatus: string;
  services: Array<{ name: string; price: number; category: string }>;
  portfolioImages: Array<{ imageUrl: string; category: string }>;
}

function CnicViewer({ url, label }: { url: string | null; label: string }) {
  const [zoomed, setZoomed] = useState(false);
  if (!url) return (
    <div className="flex h-32 items-center justify-center rounded-xl border border-dashed bg-gray-50 text-xs text-gray-400">{label} — Not uploaded</div>
  );
  return (
    <>
      <div className="relative group h-32 cursor-pointer rounded-xl overflow-hidden border" onClick={() => setZoomed(true)}>
        <Image src={url} alt={label} fill sizes="(max-width: 768px) 50vw, 200px" className="object-cover" />
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
          <ZoomIn className="h-5 w-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
        <p className="absolute bottom-0 w-full bg-black/50 py-1 text-center text-[10px] text-white">{label}</p>
      </div>
      {zoomed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80" onClick={() => setZoomed(false)}>
          <img src={url} alt={label} className="max-h-[85vh] max-w-[85vw] rounded-xl object-contain" />
        </div>
      )}
    </>
  );
}

export function ApplicantDetailPanel({ salon }: { salon: SalonDetail }) {
  const [rejectNote, setRejectNote] = useState("");
  const [showRejectForm, setShowRejectForm] = useState(false);
  const approve = useApproveApplicant();
  const reject = useRejectApplicant();

  const isResolved = salon.onboardingStatus !== "PENDING_REVIEW";

  function handleApprove() {
    approve.mutate(salon.id);
  }

  function handleReject() {
    if (!rejectNote.trim()) return;
    reject.mutate({ id: salon.id, note: rejectNote }, { onSuccess: () => setShowRejectForm(false) });
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="rounded-2xl border bg-white p-5">
        <div className="flex items-start justify-between mb-3">
          <div>
            <h3 className="text-base font-bold text-gray-900">{salon.name}</h3>
            <p className="text-sm text-gray-500">{salon.area} — {salon.address}</p>
          </div>
          <StatusBadge status={salon.onboardingStatus as any} />
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
          <div><span className="text-gray-400">Owner</span><p className="font-medium text-gray-700">{salon.ownerName}</p></div>
          <div><span className="text-gray-400">CNIC</span><p className="font-mono font-medium text-gray-700">{salon.cnicNumber}</p></div>
          <div><span className="text-gray-400">Email</span><p className="font-medium text-gray-700">{salon.contactEmail}</p></div>
          <div><span className="text-gray-400">WhatsApp</span><p className="font-medium text-gray-700">{salon.whatsapp}</p></div>
        </div>
      </div>

      {/* CNIC scans */}
      <div className="rounded-2xl border bg-white p-5">
        <h4 className="text-sm font-semibold text-gray-800 mb-3">Identity Documents</h4>
        <div className="grid grid-cols-2 gap-3">
          <CnicViewer url={salon.cnicFrontUrl} label="CNIC Front" />
          <CnicViewer url={salon.cnicBackUrl} label="CNIC Back" />
        </div>
      </div>

      {/* Services inventory */}
      {salon.services.length > 0 && (
        <div className="rounded-2xl border bg-white p-5">
          <h4 className="text-sm font-semibold text-gray-800 mb-3">Service Inventory Preview</h4>
          <div className="divide-y">
            {salon.services.slice(0, 5).map((svc, i) => (
              <div key={i} className="flex items-center justify-between py-2 text-xs">
                <div>
                  <p className="font-medium text-gray-800">{svc.name}</p>
                  <p className="text-gray-400">{svc.category}</p>
                </div>
                <span className="font-semibold text-brand-purple-700">PKR {svc.price.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Portfolio */}
      {salon.portfolioImages.length > 0 && (
        <div className="rounded-2xl border bg-white p-5">
          <h4 className="text-sm font-semibold text-gray-800 mb-3">Interior / Portfolio Preview</h4>
          <div className="grid grid-cols-3 gap-2">
            {salon.portfolioImages.slice(0, 6).map((img, i) => (
              <div key={i} className="relative h-24 w-full overflow-hidden rounded-xl">
                <Image src={img.imageUrl} alt="" fill sizes="200px" className="object-cover" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      {!isResolved && (
        <div className="space-y-3">
          {showRejectForm ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 space-y-3">
              <p className="text-sm font-semibold text-red-700">Provide rejection reason &amp; re-upload instructions:</p>
              <textarea
                rows={3}
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="e.g. CNIC images are blurry — please re-upload clearer scans."
                className="w-full resize-none rounded-xl border px-3 py-2 text-sm focus:border-red-400 focus:outline-none"
              />
              <div className="flex gap-3">
                <Button variant="outline" size="sm" onClick={() => setShowRejectForm(false)} className="flex-1">Cancel</Button>
                <Button variant="destructive" size="sm" onClick={handleReject} disabled={reject.isPending} className="flex-1">
                  {reject.isPending ? "Rejecting…" : "Confirm Reject & Request Re-upload"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1 gap-2 text-red-600 border-red-200 hover:bg-red-50"
                onClick={() => setShowRejectForm(true)}
              >
                <XCircle className="h-4 w-4" /> Reject &amp; Request Re-upload
              </Button>
              <Button
                variant="success"
                className="flex-1 gap-2"
                onClick={handleApprove}
                disabled={approve.isPending}
              >
                <CheckCircle className="h-4 w-4" />
                {approve.isPending ? "Approving…" : "Approve & Whitelist Salon"}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
