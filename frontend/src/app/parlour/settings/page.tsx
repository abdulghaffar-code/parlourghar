"use client";
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Clock, Phone, MapPin, Save } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { dashboardApi } from "@/lib/api-client";
import { useEmergencyShutdown } from "@/hooks/usePayouts";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LocationPicker, type LocationValue } from "@/components/shared/LocationPicker";
import { cn } from "@/lib/utils";
import { useToastStore } from "@/store/toastStore";
import { WorkingHoursEditor, DAYS, type HoursRow } from "@/components/parlour/WorkingHoursEditor";

const DEFAULT_HOURS: HoursRow[] = DAYS.map((_, dayOfWeek) => ({
  dayOfWeek,
  openTime: "10:00",
  closeTime: "20:00",
  isOffDay: dayOfWeek === 0,
}));

/** Per-container save button — all sections share the one settings form, so
 * this just gives a convenient trigger at the bottom of whichever section
 * was edited instead of making the merchant scroll back up. */
function SectionSaveButton({ onSave, saving }: { onSave: () => void; saving: boolean }) {
  return (
    <div className="mt-5 flex justify-end border-t border-gray-100 pt-4">
      <Button variant="magenta" size="sm" onClick={onSave} disabled={saving} className="gap-1.5">
        <Save className="h-3.5 w-3.5" />
        {saving ? "Saving…" : "Save Changes"}
      </Button>
    </div>
  );
}

export default function SettingsPage() {
  const qc = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [shutdownOn, setShutdownOn] = useState(false);

  const [contactNumber, setContactNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [hours, setHours] = useState<HoursRow[]>(DEFAULT_HOURS);
  const [address, setAddress] = useState("");
  const [location, setLocation] = useState<LocationValue>({ label: "" });
  const [loaded, setLoaded] = useState(false);

  // Load current business contact + weekly schedule from the dashboard API.
  const { data: settings } = useQuery({
    queryKey: ["merchant-settings"],
    queryFn: () => dashboardApi.getSettings().then((r) => r.data),
  });

  useEffect(() => {
    if (!settings || loaded) return;
    setContactNumber(settings.contactNumber ?? "");
    setPhone(settings.phone ?? "");
    setAddress(settings.address ?? "");
    setLocation({ label: settings.area ?? "", lat: settings.lat, lng: settings.lng });
    if (Array.isArray(settings.workingHours) && settings.workingHours.length) {
      setHours(
        DAYS.map((_, dayOfWeek) => {
          const row = settings.workingHours.find((h: HoursRow) => h.dayOfWeek === dayOfWeek);
          return {
            dayOfWeek,
            openTime: row?.openTime ?? DEFAULT_HOURS[dayOfWeek].openTime,
            closeTime: row?.closeTime ?? DEFAULT_HOURS[dayOfWeek].closeTime,
            isOffDay: row?.isOffDay ?? dayOfWeek === 0,
          };
        })
      );
    }
    setLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings]);

  const updateSettings = useMutation({
    mutationFn: () =>
      dashboardApi.updateSettings({
        contactNumber,
        phone,
        area: location.label,
        address,
        lat: location.lat,
        lng: location.lng,
        workingHours: hours,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["merchant-settings"] });
      // Location just changed — recheck immediately instead of waiting for
      // the completeness banner's own poll, so it clears (and the 10s
      // reminder stops) right after saving, not up to 15s later.
      qc.invalidateQueries({ queryKey: ["salon-completeness"] });
      pushToast({ variant: "success", title: "Settings saved", description: "Your contact & working hours have been updated." });
    },
    onError: () => {
      pushToast({ variant: "error", title: "Save failed", description: "Couldn't save your settings. Please try again." });
    },
  });

  const emergencyShutdown = useEmergencyShutdown();

  function updateHours(idx: number, field: keyof Omit<HoursRow, "dayOfWeek">, value: string | boolean) {
    setHours((prev) => prev.map((h, i) => (i === idx ? { ...h, [field]: value } : h)));
  }

  const openDays = useMemo(() => hours.filter((h) => !h.isOffDay).length, [hours]);

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-brand-purple-700">Portal Settings</h1>
          <p className="text-sm text-gray-500">Configure your working schedule and business contact details.</p>
        </div>
        <Button
          variant="magenta"
          onClick={() => updateSettings.mutate()}
          disabled={updateSettings.isPending}
          className="w-full gap-2 self-start sm:w-auto"
        >
          <Save className="h-4 w-4" />
          {updateSettings.isPending ? "Saving…" : "Save All Changes"}
        </Button>
      </div>

      <div className="mx-auto max-w-3xl space-y-5">
        {/* Working Hours — per day */}
        <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-6">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="h-5 w-5 text-brand-purple-600" />
            <h2 className="font-bold text-gray-900">Working Hours</h2>
          </div>
          <p className="text-sm text-gray-500 mb-4">
            Set your opening and closing time for each day of the week. {openDays} day{openDays === 1 ? "" : "s"} open.
          </p>

          <WorkingHoursEditor hours={hours} onChange={updateHours} />

          <SectionSaveButton onSave={() => updateSettings.mutate()} saving={updateSettings.isPending} />
        </div>

        {/* Contact Information — phone and WhatsApp kept as separate
            fields since salons often run them as different numbers. */}
        <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-6">
          <div className="flex items-center gap-2 mb-4">
            <Phone className="h-5 w-5 text-brand-purple-600" />
            <h2 className="font-bold text-gray-900">Business Contact</h2>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label className="text-[10px] uppercase tracking-wider text-gray-400">Phone Number</Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                type="tel"
                className="mt-1"
                placeholder="+92 21-xxxxxxx"
              />
              <p className="mt-1 text-xs text-gray-400">Your salon&apos;s call-in number.</p>
            </div>
            <div>
              <Label className="text-[10px] uppercase tracking-wider text-gray-400">WhatsApp Number</Label>
              <Input
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                type="tel"
                className="mt-1"
                placeholder="+92 3xx-xxxxxxx"
              />
              <p className="mt-1 text-xs text-gray-400">Shown to clients on your listing.</p>
            </div>
          </div>

          <SectionSaveButton onSave={() => updateSettings.mutate()} saving={updateSettings.isPending} />
        </div>

        {/* Location — feeds the "Location" map pin on your public salon
            page. Onboarding only asks for this once; edit it here any
            time your address or map pin changes. */}
        <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-6">
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="h-5 w-5 text-brand-purple-600" />
            <h2 className="font-bold text-gray-900">Location</h2>
          </div>
          <div className="space-y-4">
            <div>
              <Label className="text-[10px] uppercase tracking-wider text-gray-400">Area / Map Pin</Label>
              <div className="mt-1">
                <LocationPicker value={location} onChange={setLocation} placeholder="Select your area or add a custom location" />
              </div>
            </div>
            <div>
              <Label className="text-[10px] uppercase tracking-wider text-gray-400">Street Address</Label>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                rows={3}
                placeholder="e.g. Plot 12C, Lane 4, Zamzama Commercial Area..."
                className="mt-1 w-full resize-none rounded-xl border border-input bg-white px-4 py-2.5 text-sm focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
              />
              <p className="mt-1 text-xs text-gray-400">Shown on your public salon page, under "Location".</p>
            </div>
          </div>

          <SectionSaveButton onSave={() => updateSettings.mutate()} saving={updateSettings.isPending} />
        </div>

        {/* Emergency Shutdown */}
        <div className="rounded-2xl border-2 border-dashed border-red-300 bg-red-50 p-6">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            <h2 className="font-bold text-red-700">Operational Emergency Shutdown</h2>
          </div>
          <p className="text-sm text-gray-600 mb-4">
            Use during emergency situations or strikes in Karachi to protect your staff and premises.
          </p>

          <div className="flex items-center justify-between rounded-xl bg-red-100 px-4 py-3">
            <div>
              <p className="font-bold text-red-800 text-sm">Instantly block booking intake online</p>
            </div>
            <Switch
              checked={shutdownOn}
              disabled={emergencyShutdown.isPending}
              onCheckedChange={(v) => {
                setShutdownOn(v);
                emergencyShutdown.mutate(v, { onError: () => setShutdownOn(!v) });
              }}
              className="data-[state=checked]:bg-red-600"
            />
          </div>
          <p className="mt-2 text-xs italic text-red-500">
            Activating this will hide your parlour from the marketplace immediately.
          </p>
        </div>
      </div>
    </div>
  );
}
