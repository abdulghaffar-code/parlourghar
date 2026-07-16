"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Shield, Upload, Info, ArrowLeft, ArrowRight } from "lucide-react";
import { verificationSchema, type VerificationForm } from "@/lib/validators/onboarding";
import { useOnboardingStep2 } from "@/hooks/useOnboardingWizard";
import { uploadsApi } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation";

function DropZone({ label, onUploaded }: { label: string; onUploaded: (url: string) => void }) {
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);

  async function handleFile(file: File) {
    setUploading(true);
    try {
      const res = await uploadsApi.uploadFile(file);
      onUploaded(res.data.url);
      setUploaded(true);
    } catch {
      alert("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <label className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 cursor-pointer transition-colors ${uploaded ? "border-green-400 bg-green-50" : "border-gray-300 bg-gray-50 hover:border-brand-purple-400 hover:bg-brand-purple-50"}`}>
      <input type="file" accept=".jpg,.jpeg,.png,.pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
      <Upload className={`h-8 w-8 mb-2 ${uploaded ? "text-green-500" : "text-gray-400"}`} />
      <span className="text-sm font-medium text-gray-600">{uploading ? "Uploading…" : uploaded ? "✓ Uploaded" : label}</span>
      <span className="text-xs text-gray-400 mt-1">JPG, PNG, PDF (Max 5MB)</span>
    </label>
  );
}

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

  function onFrontUploaded(url: string) { setCnicFrontUrl(url); setValue("cnicFrontUrl", url); }
  function onBackUploaded(url: string) { setCnicBackUrl(url); setValue("cnicBackUrl", url); }
  function onNtnUploaded(url: string) { setNtnCertUrl(url); setValue("ntnCertUrl", url); }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-1">Government Verification</h1>
      <p className="text-gray-500 text-sm mb-8">To ensure the safety of our marketplace, we require all professionals to undergo a manual identity verification process.</p>

      <form onSubmit={handleSubmit((d) => step2.mutate({ ...d, ntnCertUrl }))} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left column */}
        <div className="space-y-4">
          <div className="rounded-2xl border bg-white p-6">
            <Label className="text-base font-semibold">CNIC Number (National ID)</Label>
            <div className="mt-3 relative">
              <Input {...register("cnicNumber")} placeholder="XXXXX-XXXXXXX-X" className="pl-10" />
            </div>
            <p className="mt-1.5 text-xs text-gray-400">Example: 42101-1234567-1</p>
            {errors.cnicNumber && <p className="mt-1 text-xs text-red-500">{errors.cnicNumber.message}</p>}
          </div>

          <div className="rounded-2xl border border-brand-purple-200 bg-brand-purple-50 p-5">
            <div className="flex items-center gap-2 text-brand-purple-700 font-semibold mb-2">
              <Shield className="h-4 w-4" /> Security Notice
            </div>
            <p className="text-sm text-brand-purple-600">
              All uploads are secured and vetted manually by ParlourGhar safety teams under national privacy frameworks. Your data is encrypted and never shared with third parties.
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-6">
            <p className="text-sm font-semibold text-gray-700 mb-3">Tax Registration (Optional)</p>
            <DropZone label="Upload NTN / Sales Tax Certificate" onUploaded={onNtnUploaded} />
          </div>
        </div>

        {/* Right column */}
        <div className="rounded-2xl border bg-white p-6">
          <div className="flex items-center gap-2 mb-4">
            <Upload className="h-5 w-5 text-brand-purple-600" />
            <h2 className="font-bold text-gray-900">Identification Media</h2>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Upload Front of CNIC</p>
              <DropZone label="Drag & Drop Front" onUploaded={onFrontUploaded} />
              {errors.cnicFrontUrl && <p className="mt-1 text-xs text-red-500">{errors.cnicFrontUrl.message}</p>}
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Upload Back of CNIC</p>
              <DropZone label="Drag & Drop Back" onUploaded={onBackUploaded} />
              {errors.cnicBackUrl && <p className="mt-1 text-xs text-red-500">{errors.cnicBackUrl.message}</p>}
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-gray-50 px-4 py-3 text-xs text-gray-500">
            <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
            Please ensure that all text and photos on the document are clearly visible and not cut off. Blurry or low-resolution images may result in application rejection.
          </div>
        </div>

        {/* Navigation */}
        <div className="lg:col-span-2 flex items-center justify-between border-t pt-6">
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
