"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Shield, IdCard, FileCheck2, Info, ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import { verificationSchema, type VerificationForm } from "@/lib/validators/onboarding";
import { useOnboardingStep2 } from "@/hooks/useOnboardingWizard";
import { ImageUploadTile } from "@/components/parlour/onboarding/ImageUploadTile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation";

export default function VerificationPage() {
  const router = useRouter();
  const step2 = useOnboardingStep2();
  const [cnicFrontUrl, setCnicFrontUrl] = useState("");
  const [cnicBackUrl, setCnicBackUrl] = useState("");
  const [ntnCertUrl, setNtnCertUrl] = useState("");

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<VerificationForm>({
    resolver: zodResolver(verificationSchema),
    defaultValues: { cnicFrontUrl: "", cnicBackUrl: "" },
  });

  function onFrontUploaded(url: string) { setCnicFrontUrl(url); setValue("cnicFrontUrl", url, { shouldValidate: true }); }
  function onBackUploaded(url: string) { setCnicBackUrl(url); setValue("cnicBackUrl", url, { shouldValidate: true }); }

  return (
    <div className="mx-auto max-w-5xl">
      {/* Intro banner */}
      <div className="mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-brand-purple-700 via-brand-purple-600 to-brand-purple-500 px-8 py-7">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white">
          <Sparkles className="h-3 w-3" /> Step 2 of 4
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-white">Government Verification</h1>
        <p className="mt-1 max-w-xl text-sm text-white/75">
          To keep the ParlourGhar marketplace safe, every professional undergoes a manual identity
          verification. Your documents are encrypted and reviewed by our safety team only.
        </p>
      </div>

      <form onSubmit={handleSubmit((d) => step2.mutate({ ...d, ntnCertUrl }))} className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Left column */}
        <div className="space-y-5 lg:col-span-2">
          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-purple-100 text-brand-purple-600">
                <IdCard className="h-[18px] w-[18px]" />
              </span>
              <Label className="text-sm font-bold text-gray-900">CNIC Number (National ID)</Label>
            </div>
            <Input {...register("cnicNumber")} placeholder="XXXXX-XXXXXXX-X" />
            <p className="mt-1.5 text-xs text-gray-400">Example: 42101-1234567-1</p>
            {errors.cnicNumber && <p className="mt-1 text-xs text-red-500">{errors.cnicNumber.message}</p>}
          </div>

          <div className="rounded-2xl border border-brand-purple-200 bg-brand-purple-50 p-5">
            <div className="mb-2 flex items-center gap-2 font-semibold text-brand-purple-700">
              <Shield className="h-4 w-4" /> Security Notice
            </div>
            <p className="text-sm leading-relaxed text-brand-purple-600">
              All uploads are secured and vetted manually by ParlourGhar safety teams under national
              privacy frameworks. Your data is encrypted and never shared with third parties.
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-purple-100 text-brand-purple-600">
                <FileCheck2 className="h-[18px] w-[18px]" />
              </span>
              <p className="text-sm font-bold text-gray-900">Tax Registration <span className="font-normal text-gray-400">(Optional)</span></p>
            </div>
            <ImageUploadTile
              label="Upload NTN / Sales Tax Certificate"
              helperText="JPG, PNG or PDF · Max 5MB"
              accept=".jpg,.jpeg,.png,.pdf"
              aspect="video"
              variant="document"
              value={ntnCertUrl}
              onChange={setNtnCertUrl}
              onRemove={() => setNtnCertUrl("")}
            />
          </div>
        </div>

        {/* Right column */}
        <div className="rounded-2xl border bg-white p-6 shadow-sm lg:col-span-3">
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-purple-100 text-brand-purple-600">
              <IdCard className="h-[18px] w-[18px]" />
            </span>
            <h2 className="font-bold text-gray-900">Identification Media</h2>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-medium text-gray-700">Front of CNIC</p>
              <ImageUploadTile
                label="Drag & drop or click to upload"
                helperText="JPG or PNG · Max 5MB"
                accept=".jpg,.jpeg,.png"
                aspect="video"
                value={cnicFrontUrl}
                onChange={onFrontUploaded}
                onRemove={() => { setCnicFrontUrl(""); setValue("cnicFrontUrl", "", { shouldValidate: true }); }}
              />
              {errors.cnicFrontUrl && <p className="mt-1 text-xs text-red-500">{errors.cnicFrontUrl.message}</p>}
            </div>
            <div>
              <p className="mb-2 text-sm font-medium text-gray-700">Back of CNIC</p>
              <ImageUploadTile
                label="Drag & drop or click to upload"
                helperText="JPG or PNG · Max 5MB"
                accept=".jpg,.jpeg,.png"
                aspect="video"
                value={cnicBackUrl}
                onChange={onBackUploaded}
                onRemove={() => { setCnicBackUrl(""); setValue("cnicBackUrl", "", { shouldValidate: true }); }}
              />
              {errors.cnicBackUrl && <p className="mt-1 text-xs text-red-500">{errors.cnicBackUrl.message}</p>}
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-gray-50 px-4 py-3 text-xs text-gray-500">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Please ensure all text and photos on the document are clearly visible and not cut off.
            Blurry or low-resolution images may result in application rejection.
          </div>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between border-t pt-6 lg:col-span-5">
          <Button type="button" variant="outline" onClick={() => router.push("/parlour/onboarding/basic-info")}>
            <ArrowLeft className="h-4 w-4" /> Back to Step 1
          </Button>
          <Button type="submit" variant="magenta" size="lg" disabled={step2.isPending}>
            {step2.isPending ? "Saving…" : "Save & Continue to Media Upload"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}
