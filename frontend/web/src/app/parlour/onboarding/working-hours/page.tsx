"use client";
import { useState } from "react";
import { Clock, Zap, ArrowLeft, Rocket, ShieldCheck } from "lucide-react";
import { useOnboardingStep4 } from "@/hooks/useOnboardingWizard";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { useRouter } from "next/navigation";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const TIMES = Array.from({ length: 25 }, (_, i) => {
  const h = Math.floor(i / 2) + 8;
  const m = i % 2 === 0 ? "00" : "30";
  if (h > 22) return null;
  const period = h < 12 ? "AM" : "PM";
  const h12 = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return { value: `${String(h).padStart(2, "0")}:${m}`, label: `${h12}:${m} ${period}` };
}).filter(Boolean) as { value: string; label: string }[];

const AMENITIES = [
  { key: "AC", label: "Air Conditioning" },
  { key: "VALET", label: "Valet Parking Available" },
  { key: "FEMALE_SECURITY", label: "Dedicated Female Security Guard" },
  { key: "WIFI", label: "Free Guest High-Speed WiFi" },
];

const GENERATOR_TYPES = [
  { value: "ELECTRIC", label: "Electric Generator (Runs full Air Conditioning during outages)" },
  { value: "UPS", label: "Industrial UPS (2-hour backup)" },
  { value: "SOLAR", label: "Solar + Battery Hybrid" },
];

interface HoursState { openTime: string; closeTime: string; isOffDay: boolean }

const DEFAULT_HOURS: HoursState = { openTime: "10:00", closeTime: "20:00", isOffDay: false };

export default function WorkingHoursPage() {
  const router = useRouter();
  const step4 = useOnboardingStep4();

  const [hours, setHours] = useState<HoursState[]>(
    DAYS.map((d, i) => ({ ...DEFAULT_HOURS, isOffDay: i === 0 }))
  );
  const [amenities, setAmenities] = useState<string[]>([]);
  const [hasGenerator, setHasGenerator] = useState(false);
  const [generatorType, setGeneratorType] = useState("");

  function toggleAmenity(key: string) {
    setAmenities((prev) => prev.includes(key) ? prev.filter((a) => a !== key) : [...prev, key]);
  }

  function updateHours(idx: number, field: keyof HoursState, value: string | boolean) {
    setHours((prev) => prev.map((h, i) => i === idx ? { ...h, [field]: value } : h));
  }

  function onSubmit() {
    step4.mutate({
      workingHours: hours.map((h, dayOfWeek) => ({ dayOfWeek, ...h })),
      amenities,
      hasBackupGenerator: hasGenerator,
      generatorType: hasGenerator ? generatorType : undefined,
    });
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Finalize Your Operational Setup</h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Working Hours */}
        <div className="rounded-2xl border bg-white p-6">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b">
            <Clock className="h-5 w-5 text-brand-purple-600" />
            <h2 className="font-bold text-gray-900">Working Hours</h2>
          </div>

          <div className="space-y-3">
            {DAYS.map((day, idx) => (
              <div key={day} className="flex items-center gap-3">
                <span className={`w-24 text-sm font-medium ${idx === 0 ? "text-brand-magenta-500" : "text-gray-700"}`}>
                  {day}
                </span>

                {hours[idx].isOffDay ? (
                  <div className="flex flex-1 items-center justify-between">
                    <span className="text-sm text-gray-400">Mark as Off-day</span>
                    <Switch
                      checked={hours[idx].isOffDay}
                      onCheckedChange={(v) => updateHours(idx, "isOffDay", v)}
                    />
                  </div>
                ) : (
                  <div className="flex flex-1 items-center gap-2">
                    <select
                      value={hours[idx].openTime}
                      onChange={(e) => updateHours(idx, "openTime", e.target.value)}
                      className="flex-1 rounded-lg border px-3 py-2 text-sm"
                    >
                      {TIMES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                    <span className="text-xs text-gray-400">to</span>
                    <select
                      value={hours[idx].closeTime}
                      onChange={(e) => updateHours(idx, "closeTime", e.target.value)}
                      className="flex-1 rounded-lg border px-3 py-2 text-sm"
                    >
                      {TIMES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                    {idx === 0 && (
                      <Switch
                        checked={hours[idx].isOffDay}
                        onCheckedChange={(v) => updateHours(idx, "isOffDay", v)}
                      />
                    )}
                  </div>
                )}
                {idx !== 0 && (
                  <Switch
                    checked={hours[idx].isOffDay}
                    onCheckedChange={(v) => updateHours(idx, "isOffDay", v)}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Customer Experience */}
        <div className="rounded-2xl border bg-white p-6">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b">
            <ShieldCheck className="h-5 w-5 text-brand-purple-600" />
            <h2 className="font-bold text-gray-900">Customer Experience</h2>
          </div>

          <div className="space-y-4 mb-6">
            {AMENITIES.map(({ key, label }) => (
              <div key={key} className="flex items-center gap-3">
                <Checkbox
                  checked={amenities.includes(key)}
                  onCheckedChange={() => toggleAmenity(key)}
                />
                <span className="text-sm text-gray-700">{label}</span>
              </div>
            ))}
          </div>

          {/* Power Backup Shield */}
          <div className="rounded-xl border border-brand-magenta-200 bg-brand-magenta-50 p-4">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="h-4 w-4 text-brand-magenta-600" />
              <span className="text-sm font-bold uppercase tracking-wide text-brand-magenta-600">Power Backup Shield</span>
            </div>
            <p className="text-xs text-gray-500 mb-3">Electric Power Backup system</p>

            <select
              value={generatorType}
              onChange={(e) => { setGeneratorType(e.target.value); setHasGenerator(!!e.target.value); }}
              className="w-full rounded-xl border px-3 py-2.5 text-sm"
            >
              <option value="">Select generator type…</option>
              {GENERATOR_TYPES.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
            </select>
            <p className="mt-2 text-xs text-brand-magenta-600">
              Required for &ldquo;Premium Partner&rdquo; badge in Karachi central zones.
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="mt-6 flex items-center justify-between border-t pt-6">
        <Button variant="outline" onClick={() => router.push("/parlour/onboarding/portfolio")}>
          <ArrowLeft className="h-4 w-4" /> Back to Step 3
        </Button>
        <div className="text-right">
          <Button variant="magenta" size="lg" onClick={onSubmit} disabled={step4.isPending} className="gap-2">
            {step4.isPending ? "Submitting…" : "Submit Application & Launch Portal"}
            <Rocket className="h-4 w-4" />
          </Button>
          <p className="mt-2 text-xs text-gray-400 flex items-center gap-1 justify-end">
            <ShieldCheck className="h-3 w-3" /> Your account is subject to visual vetting within 24 operational hours.
          </p>
        </div>
      </div>
    </div>
  );
}
