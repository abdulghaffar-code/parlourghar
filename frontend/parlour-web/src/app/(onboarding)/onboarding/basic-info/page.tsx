"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldCheck, ArrowRight } from "lucide-react";
import { basicInfoSchema, type BasicInfoForm } from "@/lib/validators/onboarding";
import { useOnboardingStep1 } from "@/hooks/useOnboardingWizard";
import { useOnboardingStore } from "@/store/onboardingStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const KARACHI_AREAS = [
  "Clifton", "DHA Phase 1-4", "DHA Phase 5-6", "Gulshan-e-Iqbal", "Gulistan-e-Jauhar",
  "North Nazimabad", "Federal B Area", "Nazimabad", "Saddar", "PECHS", "Bahadurabad",
  "Malir", "Korangi", "Landhi", "North Karachi",
];

export default function BasicInfoPage() {
  const { basicInfo } = useOnboardingStore();
  const step1 = useOnboardingStep1();

  const { register, handleSubmit, formState: { errors } } = useForm<BasicInfoForm>({
    resolver: zodResolver(basicInfoSchema),
    defaultValues: basicInfo,
  });

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
      {/* Left panel */}
      <div className="lg:col-span-2 space-y-4">
        <div className="relative overflow-hidden rounded-2xl bg-gray-800 h-52">
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-black/10" />
          <div className="absolute bottom-0 p-5 text-white">
            <h2 className="text-xl font-bold">Build Your Legacy</h2>
            <p className="text-sm text-white/80">Join Karachi&apos;s premier beauty marketplace.</p>
          </div>
        </div>

        <div className="rounded-2xl border border-brand-purple-200 bg-brand-purple-50 p-5">
          <div className="flex items-center gap-2 text-brand-purple-700 font-semibold mb-2">
            <ShieldCheck className="h-4 w-4" />
            Partner Verification
          </div>
          <p className="text-sm text-brand-purple-600">
            Ensure your details match your government documents to speed up the approval process.
          </p>
        </div>
      </div>

      {/* Right form */}
      <div className="lg:col-span-3 rounded-2xl border bg-white p-8">
        <h1 className="text-2xl font-bold text-gray-900">Salon Profile</h1>
        <p className="mt-1 mb-6 text-sm text-gray-500">Let&apos;s start with the basics of your business identity.</p>

        {step1.isError && (
          <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
            Failed to save. Please try again.
          </div>
        )}

        <form onSubmit={handleSubmit((d) => step1.mutate(d))} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Registered Salon/Business Name</Label>
              <Input {...register("name")} placeholder="Zara Signature Salon" />
              {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name.message}</p>}
            </div>

            <div>
              <Label>Area Selector (Karachi Region)</Label>
              <select
                {...register("area")}
                className="flex h-10 w-full rounded-xl border border-input bg-white px-4 py-2 text-sm focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
              >
                <option value="">Select Area</option>
                {KARACHI_AREAS.map((a) => <option key={a}>{a}</option>)}
              </select>
              {errors.area && <p className="mt-1 text-xs text-red-500">{errors.area.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Business Owner Full Name</Label>
              <Input {...register("ownerName")} placeholder="Enter name as per CNIC" />
              <p className="mt-1 text-xs text-gray-400">Must match government-issued identification.</p>
              {errors.ownerName && <p className="mt-1 text-xs text-red-500">{errors.ownerName.message}</p>}
            </div>

            <div>
              <Label>Physical Street Address</Label>
              <textarea
                {...register("address")}
                rows={3}
                placeholder="e.g. Plot 12C, Lane 4, Zamzama Commercial Area..."
                className="w-full resize-none rounded-xl border border-input bg-white px-4 py-3 text-sm focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
              />
              {errors.address && <p className="mt-1 text-xs text-red-500">{errors.address.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Active Business WhatsApp Contact</Label>
              <Input {...register("whatsapp")} placeholder="+92 3xx-xxxxxxx" />
              {errors.whatsapp && <p className="mt-1 text-xs text-red-500">{errors.whatsapp.message}</p>}
            </div>

            <div>
              <Label>Primary Contact Email Address</Label>
              <Input {...register("contactEmail")} type="email" placeholder="salon.owner@example.com" />
              {errors.contactEmail && <p className="mt-1 text-xs text-red-500">{errors.contactEmail.message}</p>}
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <Button type="submit" variant="magenta" size="lg" disabled={step1.isPending} className="gap-2">
              {step1.isPending ? "Saving…" : "Continue to Verification / Agla Qadam"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
