"use client";
import { useEffect, useRef, useState } from "react";
import { Plus, Pencil, Trash2, Tag, AlertCircle, Clock, ChevronDown, Check } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { servicesApi } from "@/lib/api-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn, formatPrice } from "@/lib/utils";
import { useToastStore } from "@/store/toastStore";
import type { ParlourService as Service } from "@/types/parlour";

/** Comprehensive pre-populated service categories with common services. */
const SERVICE_PRESETS: Record<string, string[]> = {
  "Hair Care": [
    "Hair Cut (Ladies)", "Hair Wash & Blow Dry", "Hair Color",
    "Hair Highlights", "Hair Straightening", "Hair Rebonding", "Keratin Treatment",
    "Deep Conditioning", "Scalp Treatment", "Hair Extensions", "Hair Spa",
  ],
  "Facial & Skincare": [
    "Classic Facial", "Gold Facial", "Whitening Facial", "Anti-Aging Facial",
    "Acne Treatment", "Chemical Peel", "Microdermabrasion", "Skin Polish",
    "De-Tan Treatment", "Face Clean Up",
  ],
  "Bridal Makeup": [
    "Bridal Makeup (Full)", "Engagement Makeup", "Walima Makeup", "Party Makeup",
    "Bridal Package (Complete)", "Nikkah Look", "Mehndi Makeup",
  ],
  "Nails": [
    "Manicure (Classic)", "Manicure (Gel)", "Pedicure (Classic)", "Pedicure (Gel)",
    "Nail Art", "Nail Extensions (Acrylic)", "Nail Extensions (Gel)",
    "French Manicure", "Paraffin Wax Treatment",
  ],
  "Waxing": [
    "Full Body Wax", "Half Arm Wax", "Full Arm Wax", "Half Leg Wax", "Full Leg Wax",
    "Underarm Wax", "Upper Lip Wax", "Eyebrow Wax", "Bikini Wax", "Brazilian Wax",
  ],
  "Spa & Massage": [
    "Full Body Massage", "Head & Shoulder Massage", "Back Massage",
    "Hot Stone Therapy", "Aromatherapy", "Body Scrub", "Body Wrap",
    "Steam Bath", "Sauna Session",
  ],
  "Mehndi & Henna": [
    "Simple Mehndi (One Hand)", "Full Hand Mehndi", "Bridal Mehndi", "Arabic Mehndi",
  ],
  "Threading & Bleach": [
    "Eyebrow Threading", "Upper Lip Threading", "Full Face Threading",
    "Face Bleach", "Arms Bleach", "Full Body Bleach",
  ],
};

const ALL_CATEGORIES = Object.keys(SERVICE_PRESETS);
const FILTER_TABS = ["All Services", ...ALL_CATEGORIES];

interface ServiceFormModalProps {
  open: boolean;
  onClose: () => void;
  service?: Service;
}

function ServiceFormModal({ open, onClose, service }: ServiceFormModalProps) {
  const qc = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [selectedCategory, setSelectedCategory] = useState(service?.category ?? ALL_CATEGORIES[0]);
  const [selectedService, setSelectedService] = useState(service?.name ?? "");
  const [customService, setCustomService] = useState("");
  const [useCustom, setUseCustom] = useState(false);
  const [durationMins, setDurationMins] = useState(service?.durationMins ?? 60);
  const [price, setPrice] = useState(service?.price ?? 0);

  // This modal never unmounts — the parent just toggles `open` — so its form
  // state has to be reset explicitly every time it opens, or a fresh "Add
  // New Service" would keep showing whatever was left over from the last
  // save/edit instead of starting blank.
  useEffect(() => {
    if (!open) return;
    setSelectedCategory(service?.category ?? ALL_CATEGORIES[0]);
    setSelectedService(service?.name ?? "");
    setCustomService("");
    setUseCustom(false);
    setDurationMins(service?.durationMins ?? 60);
    setPrice(service?.price ?? 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, service]);

  // When category changes, reset the service selection
  useEffect(() => {
    if (!service) {
      setSelectedService("");
      setUseCustom(false);
      setCustomService("");
    }
  }, [selectedCategory, service]);

  const presetServices = SERVICE_PRESETS[selectedCategory] ?? [];

  function handleSubmit() {
    const serviceName = useCustom ? customService.trim() : selectedService;

    if (!serviceName) {
      pushToast({ variant: "error", title: "Service required", description: "Please select or enter a service name." });
      return;
    }
    if (!price || price <= 0) {
      pushToast({ variant: "error", title: "Price is required", description: "Price is required to save this service. Please enter a valid price." });
      return;
    }

    const form = {
      name: serviceName,
      category: selectedCategory,
      durationMins,
      price,
      promoPercent: 0,
    };

    save.mutate(form);
  }

  const save = useMutation({
    mutationFn: (form: { name: string; category: string; durationMins: number; price: number; promoPercent: number }) =>
      service
        ? servicesApi.update(service.id, form).then((r) => r.data)
        : servicesApi.create(form).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["services"] });
      qc.invalidateQueries({ queryKey: ["salon-completeness"] });
      pushToast({ variant: "success", title: "Service saved", description: "Your service has been saved successfully." });
      onClose();
    },
    onError: () => {
      pushToast({ variant: "error", title: "Save failed", description: "Couldn't save the service. Please try again." });
    },
  });

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{service ? "Edit Service" : "Add New Service"}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Category</Label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full rounded-xl border px-4 py-2.5 text-sm focus:border-brand-purple-400 focus:outline-none mt-1.5"
            >
              {ALL_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>

          <div>
            <Label>Service</Label>
            {!useCustom ? (
              <div className="space-y-2 mt-1.5">
                <select
                  value={selectedService}
                  onChange={(e) => {
                    if (e.target.value === "__custom__") {
                      setUseCustom(true);
                      setSelectedService("");
                    } else {
                      setSelectedService(e.target.value);
                    }
                  }}
                  className="w-full rounded-xl border px-4 py-2.5 text-sm focus:border-brand-purple-400 focus:outline-none"
                >
                  <option value="">Select a service…</option>
                  {presetServices.map((s) => <option key={s} value={s}>{s}</option>)}
                  <option value="__custom__">Add custom service…</option>
                </select>
              </div>
            ) : (
              <div className="flex items-center gap-2 mt-1.5">
                <Input
                  value={customService}
                  onChange={(e) => setCustomService(e.target.value)}
                  placeholder="Enter custom service name…"
                  className="flex-1"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => { setUseCustom(false); setCustomService(""); }}
                  className="shrink-0 rounded-xl border px-3 py-2 text-xs font-semibold text-gray-500 hover:bg-gray-50"
                >
                  List
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label>Duration (mins)</Label>
              <Input type="number" value={durationMins} onChange={(e) => setDurationMins(+e.target.value)} className="mt-1.5" />
            </div>
            <div>
              <Label>Price (PKR) <span className="text-red-500">*</span></Label>
              <Input
                type="number"
                value={price || ""}
                onChange={(e) => setPrice(+e.target.value)}
                placeholder="Required"
                className={cn("mt-1.5", !price && "border-red-300 focus:border-red-400 focus:ring-red-100")}
              />
              {!price && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" /> Price is required
                </p>
              )}
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button variant="magenta" className="flex-1" onClick={handleSubmit} disabled={save.isPending}>
              {save.isPending ? "Saving…" : "Save Service"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Single dropdown trigger replacing a row of 9 separate category pill
 *  buttons ("All Services" + 8 categories), which used to wrap across
 *  several lines under the page header. */
function CategoryDropdown({
  value, onChange,
}: {
  value: string;
  onChange: (c: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  return (
    <div className="relative w-full sm:w-64" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-brand-magenta-100 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-soft"
      >
        <span className="flex items-center gap-1.5 truncate">
          <Tag className="h-3.5 w-3.5 shrink-0 text-brand-purple-500" />
          {value}
        </span>
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-gray-400 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-20 max-h-72 overflow-y-auto rounded-xl border border-brand-magenta-100 bg-white shadow-lg"
        >
          {FILTER_TABS.map((c) => {
            const active = c === value;
            return (
              <button
                key={c}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => { onChange(c); setOpen(false); }}
                className={cn(
                  "flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm",
                  active ? "bg-brand-purple-50 font-semibold text-brand-purple-700" : "text-gray-700 hover:bg-gray-50"
                )}
              >
                <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                  {active && <Check className="h-4 w-4" />}
                </span>
                {c}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ServicesPage() {
  const [category, setCategory] = useState("All Services");
  const [modalOpen, setModalOpen] = useState(false);
  const [editSvc, setEditSvc] = useState<Service | undefined>();
  const qc = useQueryClient();

  // Quick Access Console links here with ?new=1 to open the create modal.
  // Clear the param once consumed so browser-back doesn't reopen it.
  useEffect(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("new") === "1") {
      setModalOpen(true);
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  const { data: services } = useQuery<Service[]>({
    queryKey: ["services"],
    queryFn: () => servicesApi.list().then((r) => r.data),
  });

  const deleteSvc = useMutation({
    mutationFn: (id: string) => servicesApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["services"] });
      // Deleting the last remaining service can flip the salon back to
      // incomplete (hidden from clients) — recheck right away.
      qc.invalidateQueries({ queryKey: ["salon-completeness"] });
    },
  });

  const list = (services ?? []).filter(
    (s) => category === "All Services" || s.category === category
  );

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-brand-purple-700">Service Inventory &amp; Pricing</h1>
          <p className="text-sm text-gray-500">Manage your salon&apos;s service menu, durations, and pricing.</p>
        </div>
        <Button variant="magenta" className="self-start" onClick={() => { setEditSvc(undefined); setModalOpen(true); }}>
          <Plus className="h-4 w-4" /> Add New Service
        </Button>
      </div>

      {/* Category filter — one dropdown instead of a row of 9 separate
          buttons ("All Services" + 8 categories) that used to wrap across
          several lines. */}
      <div className="mb-4">
        <CategoryDropdown value={category} onChange={setCategory} />
      </div>

      {/* Table — horizontal scroll on narrow screens instead of squeezing/cutting off columns */}
      <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft overflow-x-auto mb-5">
        <table className="w-full min-w-[640px]">
          <thead>
            <tr className="border-b bg-gray-50">
              {["SERVICE", "CATEGORY", "DURATION", "PRICE (PKR)", "ACTIONS"].map((h) => (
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
                <td className="px-5 py-4 text-sm text-gray-600">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {s.durationMins} Mins
                  </span>
                </td>
                <td className="px-5 py-4 text-sm font-bold text-brand-magenta-500">{s.price.toLocaleString()}</td>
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
        <p className="border-t px-5 py-3 text-sm text-gray-400">Showing {list.length} of {(services ?? []).length} services</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-5 flex items-center gap-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-pink-100"><Tag className="h-4 w-4 text-pink-600" /></div>
          <div><p className="text-xs text-gray-400">Catalogue Value</p><p className="text-xl font-bold">{formatPrice((services ?? []).reduce((sum, s) => sum + s.price, 0))}</p></div>
        </div>
        <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-5 flex items-center gap-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-purple-100"><Tag className="h-4 w-4 text-brand-purple-600" /></div>
          <div><p className="text-xs text-gray-400">Total Services</p><p className="text-xl font-bold">{(services ?? []).length} Items</p></div>
        </div>
      </div>

      <ServiceFormModal open={modalOpen} onClose={() => { setModalOpen(false); setEditSvc(undefined); }} service={editSvc} />
    </div>
  );
}
