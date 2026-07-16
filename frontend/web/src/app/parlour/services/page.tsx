"use client";
import { useState } from "react";
import { Plus, Pencil, Trash2, Tag, X } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { servicesApi } from "@/lib/api-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { ParlourService as Service } from "@/types/parlour";

const CATEGORIES = ["All Treatments", "Bridal Makeup", "Hair Care", "Nails", "Facial & Spa"];

const MOCK_SERVICES: Service[] = [
  { id: "1", salonId: "s1", name: "Rajasthani Bridal Mehendi",       category: "Bridal Makeup", durationMins: 120, price: 8500, description: "" },
  { id: "2", salonId: "s1", name: "Advanced Microdermabrasion Glow Facial", category: "Facial & Spa",  durationMins: 90,  price: 5000, promoPercent: 10, description: "" },
  { id: "3", salonId: "s1", name: "Keratin Deep Hair Therapy",        category: "Hair Care",     durationMins: 150, price: 6000, description: "" },
  { id: "4", salonId: "s1", name: "Acrylic Extension Overlays",       category: "Nails",         durationMins: 60,  price: 3500, description: "" },
];

interface ServiceFormModalProps {
  open: boolean;
  onClose: () => void;
  service?: Service;
}

function ServiceFormModal({ open, onClose, service }: ServiceFormModalProps) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: service?.name ?? "", category: service?.category ?? "", durationMins: service?.durationMins ?? 60, price: service?.price ?? 0, promoPercent: service?.promoPercent ?? 0 });

  const save = useMutation({
    mutationFn: () => service
      ? servicesApi.update(service.id, form).then((r) => r.data)
      : servicesApi.create(form).then((r) => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["services"] }); onClose(); },
  });

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{service ? "Edit Service" : "Add New Service Item"}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div><Label>Service Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Category</Label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-xl border px-4 py-2.5 text-sm focus:border-brand-purple-400 focus:outline-none">
              {CATEGORIES.slice(1).map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Duration (mins)</Label><Input type="number" value={form.durationMins} onChange={(e) => setForm({ ...form, durationMins: +e.target.value })} /></div>
            <div><Label>Price (PKR)</Label><Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: +e.target.value })} /></div>
          </div>
          <div><Label>Promo % (optional)</Label><Input type="number" value={form.promoPercent} onChange={(e) => setForm({ ...form, promoPercent: +e.target.value })} placeholder="0 = no promo" /></div>
          <div className="flex gap-3 pt-1">
            <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button variant="magenta" className="flex-1" onClick={() => save.mutate()} disabled={save.isPending}>
              {save.isPending ? "Saving…" : "Save Service"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function ServicesPage() {
  const [category, setCategory] = useState("All Treatments");
  const [modalOpen, setModalOpen] = useState(false);
  const [editSvc, setEditSvc] = useState<Service | undefined>();
  const [quickPriceOpen, setQuickPriceOpen] = useState(false);
  const qc = useQueryClient();

  const { data: services } = useQuery<Service[]>({
    queryKey: ["services"],
    queryFn: () => servicesApi.list().then((r) => r.data),
    placeholderData: MOCK_SERVICES,
  });

  const deleteSvc = useMutation({
    mutationFn: (id: string) => servicesApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["services"] }),
  });

  const list = (services ?? MOCK_SERVICES).filter(
    (s) => category === "All Treatments" || s.category === category
  );

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-purple-700">Service Inventory &amp; Pricing</h1>
          <p className="text-sm text-gray-500">Manage your salon&apos;s service menu, durations, and seasonal promotions.</p>
        </div>
        <Button variant="magenta" onClick={() => { setEditSvc(undefined); setModalOpen(true); }}>
          <Plus className="h-4 w-4" /> Add New Service Item
        </Button>
      </div>

      {/* Category tabs */}
      <div className="mb-4 flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button key={c} onClick={() => setCategory(c)}
            className={cn("rounded-full px-4 py-1.5 text-sm font-medium transition-colors border", category === c ? "bg-brand-purple-600 text-white border-brand-purple-600" : "bg-white text-gray-700 hover:bg-gray-50")}>
            {c}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-2xl border bg-white overflow-hidden mb-5">
        <table className="w-full">
          <thead>
            <tr className="border-b bg-gray-50">
              {["SERVICE NAME", "CATEGORY", "DURATION", "PRICE (PKR)", "PROMO STATE", "ACTIONS"].map((h) => (
                <th key={h} className="px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-gray-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {list.map((s) => (
              <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-purple-50">
                      <Tag className="h-4 w-4 text-brand-purple-500" />
                    </div>
                    <span className="font-semibold text-gray-900">{s.name}</span>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <Badge variant="default" className="text-[10px]">{s.category}</Badge>
                </td>
                <td className="px-5 py-4 text-sm text-gray-600">⏱ {s.durationMins} Mins</td>
                <td className="px-5 py-4 text-sm font-bold text-brand-magenta-500">{s.price.toLocaleString()}</td>
                <td className="px-5 py-4">
                  {s.promoPercent ? (
                    <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-bold text-green-700">{s.promoPercent}% Active Off</span>
                  ) : (
                    <span className="text-xs text-gray-400">No active promo</span>
                  )}
                </td>
                <td className="px-5 py-4">
                  <div className="flex items-center gap-2">
                    <button onClick={() => { setEditSvc(s); setModalOpen(true); }} className="rounded-lg p-1.5 text-gray-400 hover:bg-brand-purple-50 hover:text-brand-purple-600 transition-colors">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => deleteSvc.mutate(s.id)} className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="border-t px-5 py-3 text-sm text-gray-400">Showing {list.length} of {(services ?? MOCK_SERVICES).length} services</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-2xl border bg-white p-5 flex items-center gap-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-pink-100"><Tag className="h-4 w-4 text-pink-600" /></div>
          <div><p className="text-xs text-gray-400">Catalogue Value</p><p className="text-xl font-bold">PKR 145,000</p></div>
        </div>
        <div className="rounded-2xl border bg-white p-5 flex items-center gap-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-purple-100"><Tag className="h-4 w-4 text-brand-purple-600" /></div>
          <div><p className="text-xs text-gray-400">Active Promotions</p><p className="text-xl font-bold">5 Live Items</p></div>
        </div>
      </div>

      <ServiceFormModal open={modalOpen} onClose={() => setModalOpen(false)} service={editSvc} />

      {/* Quick Price widget */}
      {quickPriceOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-80 rounded-2xl bg-brand-purple-700 p-5 text-white shadow-2xl">
          <div className="flex items-center justify-between mb-4">
            <span className="font-bold flex items-center gap-2">⚡ Quick Price Update</span>
            <button onClick={() => setQuickPriceOpen(false)}><X className="h-4 w-4" /></button>
          </div>
          <div className="space-y-3">
            <div><p className="text-xs text-white/70 mb-1">Selected Service</p>
              <select className="w-full rounded-xl bg-white/20 px-3 py-2 text-sm text-white border-0">
                {list.map((s) => <option key={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div><p className="text-xs text-white/70 mb-1">New Pricing Value in PKR</p>
              <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2">
                <span className="text-sm font-medium text-gray-500">PKR</span>
                <input type="number" defaultValue={0} className="flex-1 text-sm text-gray-900 focus:outline-none" />
              </div>
            </div>
            <button className="w-full rounded-xl bg-white py-2.5 text-sm font-bold text-brand-purple-700">Apply Changes</button>
          </div>
        </div>
      )}
      <button onClick={() => setQuickPriceOpen(!quickPriceOpen)} className="fixed bottom-6 left-[230px] rounded-full bg-brand-magenta-500 px-5 py-3 text-sm font-bold text-white shadow-lg hover:bg-brand-magenta-600">
        + Add New Service
      </button>
    </div>
  );
}
