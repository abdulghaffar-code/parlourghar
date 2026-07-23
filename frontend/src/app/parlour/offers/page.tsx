"use client";
import { useState } from "react";
import { Plus, Pencil, Trash2, BadgePercent, Clock } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { merchantOffersApi } from "@/lib/api-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatPrice } from "@/lib/utils";
import type { ParlourOffer } from "@/types/parlour";

function toDateInputValue(iso?: string) {
  if (!iso) return "";
  return new Date(iso).toISOString().slice(0, 10);
}

interface OfferFormModalProps {
  open: boolean;
  onClose: () => void;
  offer?: ParlourOffer;
}

function OfferFormModal({ open, onClose, offer }: OfferFormModalProps) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    title: offer?.title ?? "",
    description: offer?.description ?? "",
    couponCode: offer?.couponCode ?? "",
    discountPercent: offer?.discountPercent ?? 10,
    originalPrice: offer?.originalPrice ?? 0,
    discountedPrice: offer?.discountedPrice ?? 0,
    durationMins: offer?.durationMins ?? 60,
    expiresAt: toDateInputValue(offer?.expiresAt) || toDateInputValue(new Date().toISOString()),
    imageUrl: offer?.imageUrl ?? "",
    badge: offer?.badge ?? "",
  });

  const save = useMutation({
    mutationFn: () =>
      offer
        ? merchantOffersApi.update(offer.id, form).then((r) => r.data)
        : merchantOffersApi.create(form).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["parlour-offers"] });
      onClose();
    },
  });

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{offer ? "Edit Offer" : "Create New Offer"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
          <div>
            <Label>Offer Title</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Bridal Glow Combo" />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Coupon Code</Label>
              <Input value={form.couponCode} onChange={(e) => setForm({ ...form, couponCode: e.target.value.toUpperCase() })} placeholder="e.g. GLOW20" />
            </div>
            <div>
              <Label>Discount %</Label>
              <Input type="number" value={form.discountPercent} onChange={(e) => setForm({ ...form, discountPercent: +e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Original Price (PKR)</Label>
              <Input type="number" value={form.originalPrice} onChange={(e) => setForm({ ...form, originalPrice: +e.target.value })} />
            </div>
            <div>
              <Label>Discounted Price (PKR)</Label>
              <Input type="number" value={form.discountedPrice} onChange={(e) => setForm({ ...form, discountedPrice: +e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Duration (mins)</Label>
              <Input type="number" value={form.durationMins} onChange={(e) => setForm({ ...form, durationMins: +e.target.value })} />
            </div>
            <div>
              <Label>Expires On</Label>
              <Input type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
            </div>
          </div>
          <div>
            <Label>Image URL</Label>
            <Input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://…" />
          </div>
          <div>
            <Label>Badge (optional)</Label>
            <Input value={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.value })} placeholder="e.g. Trending" />
          </div>
          <div className="flex gap-3 pt-1">
            <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button variant="magenta" className="flex-1" onClick={() => save.mutate()} disabled={save.isPending}>
              {save.isPending ? "Saving…" : "Save Offer"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function ParlourOffersPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editOffer, setEditOffer] = useState<ParlourOffer | undefined>();
  const qc = useQueryClient();

  const { data: offers } = useQuery<ParlourOffer[]>({
    queryKey: ["parlour-offers"],
    queryFn: () => merchantOffersApi.list().then((r) => r.data),
  });

  const deleteOffer = useMutation({
    mutationFn: (id: string) => merchantOffersApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["parlour-offers"] }),
  });

  const list = offers ?? [];

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-purple-700">Offers &amp; Promotions</h1>
          <p className="text-sm text-gray-500">Create limited-time deals to attract more bookings.</p>
        </div>
        <Button variant="magenta" onClick={() => { setEditOffer(undefined); setModalOpen(true); }}>
          <Plus className="h-4 w-4" /> Create New Offer
        </Button>
      </div>

      {list.length === 0 ? (
        <div className="rounded-2xl border bg-white py-16 text-center">
          <BadgePercent className="mx-auto h-8 w-8 text-gray-300" />
          <p className="mt-3 text-sm text-gray-500">No offers yet. Create your first promotion to attract clients.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((offer) => (
            <div key={offer.id} className="overflow-hidden rounded-2xl border bg-white shadow-sm transition-shadow hover:shadow-md">
              <div className="relative h-40 bg-brand-purple-50">
                {offer.imageUrl ? (
                  <Image src={offer.imageUrl} alt={offer.title} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <BadgePercent className="h-8 w-8 text-brand-purple-300" />
                  </div>
                )}
                {offer.badge && (
                  <span className="absolute left-3 top-3 rounded-full bg-brand-magenta-500 px-2.5 py-0.5 text-xs font-bold text-white">
                    {offer.badge}
                  </span>
                )}
                <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-0.5 text-xs text-white">
                  <Clock className="h-3 w-3" />
                  {offer.durationMins} Mins
                </span>
              </div>
              <div className="p-4">
                <h3 className="font-bold text-gray-900">{offer.title}</h3>
                <p className="mt-1 text-xs text-gray-500 line-clamp-2">{offer.description}</p>
                <div className="mt-3 flex items-center gap-3">
                  <span className="text-lg font-extrabold text-brand-magenta-500">{formatPrice(offer.discountedPrice)}</span>
                  <span className="text-sm text-gray-400 line-through">{formatPrice(offer.originalPrice)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <Badge variant="default" className="text-[10px]">{offer.couponCode}</Badge>
                  <span className="text-xs text-gray-400">Expires {new Date(offer.expiresAt).toLocaleDateString()}</span>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    onClick={() => { setEditOffer(offer); setModalOpen(true); }}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg border py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => deleteOffer.mutate(offer.id)}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg border py-1.5 text-xs font-semibold text-red-500 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <OfferFormModal open={modalOpen} onClose={() => setModalOpen(false)} offer={editOffer} />
    </div>
  );
}
