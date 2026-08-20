"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  MessageCircle, ShieldCheck, Loader2, RefreshCw, XCircle, CheckCircle2, ArrowLeft,
} from "lucide-react";
import { authApi } from "@/lib/api-client";
import { useAuthStore } from "@/store/authStore";
import { useOnboardingStore } from "@/store/onboardingStore";
import { useToastStore } from "@/store/toastStore";
import { cn } from "@/lib/utils";

const OTP_TTL_SECONDS = 120; // 2 minutes

export function VerifyEmailForm({ email, next }: { email: string; next: string }) {
  const router = useRouter();
  // Only ever route to an internal path — never an external URL (also block
  // backslash protocol-relative tricks like /\\evil.com).
  const safeNext =
    next.startsWith("/") && !next.startsWith("//") && !next.startsWith("\\") ? next : "/";
  const { setAuth } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);

  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  const [secondsLeft, setSecondsLeft] = useState(OTP_TTL_SECONDS);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendDisabled, setResendDisabled] = useState(false);
  const [error, setError] = useState("");

  const code = otp.join("");
  const isComplete = code.length === 6;

  // 2-minute countdown — once it hits 0, the code is expired.
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [secondsLeft]);

  const expired = secondsLeft <= 0;

  const timerLabel = useMemo(() => {
    const m = Math.floor(secondsLeft / 60);
    const s = secondsLeft % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }, [secondsLeft]);

  function handleDigit(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);
    setOtp((prev) => {
      const copy = [...prev];
      copy[index] = digit;
      return copy;
    });
    if (digit && index < 5) inputsRef.current[index + 1]?.focus();
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
    if (e.key === "Enter" && isComplete && !expired) {
      e.preventDefault();
      handleVerify();
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (text) {
      e.preventDefault();
      setOtp(text.split("").concat(Array(6 - text.length).fill("")));
      inputsRef.current[Math.min(text.length, 5)]?.focus();
    }
  }

  async function handleVerify() {
    if (!isComplete || expired) return;
    setVerifying(true);
    setError("");
    try {
      const { data } = await authApi.verifyOtp(email, code);

      // `setAuth` wipes all account-scoped client state (including the
      // onboarding draft a salon owner saved right before the OTP round-trip).
      // Snapshot the wizard draft and restore it so Step 1 isn't lost.
      const store = useOnboardingStore.getState();
      const draft = {
        currentStep: store.currentStep,
        salonId: store.salonId,
        basicInfo: store.basicInfo,
        portfolioImages: store.portfolioImages,
      };
      const hadDraft = Boolean(draft.basicInfo.name || draft.basicInfo.ownerName || draft.basicInfo.area || draft.basicInfo.contactEmail);
      // Only restore the onboarding draft if it belongs to the email being
      // verified — otherwise another account's draft could leak across tabs.
      const draftBelongsToThisEmail =
        hadDraft && draft.basicInfo.contactEmail.trim().toLowerCase() === email.trim().toLowerCase();

      setAuth(data.user);

      if (draftBelongsToThisEmail) {
        useOnboardingStore.setState({
          currentStep: draft.currentStep,
          salonId: draft.salonId,
          basicInfo: draft.basicInfo,
          portfolioImages: draft.portfolioImages,
        });
      }

      pushToast({ variant: "success", title: "Email verified", description: "Welcome to Findparlour!" });
      // Requirement: redirect to the home page upon entering a valid OTP.
      router.push(safeNext !== "/login" && safeNext !== "/register" ? safeNext : "/");
    } catch (err: any) {
      const message = err?.response?.data?.message ?? "Invalid OTP";
      setError(message);
      // Required error popup for incorrect/expired codes.
      pushToast({ variant: "error", title: "Invalid OTP", description: message });
    } finally {
      setVerifying(false);
    }
  }

  async function handleResend() {
    if (!email) return;
    setResending(true);
    setError("");
    try {
      await authApi.resendOtp(email);
      setSecondsLeft(OTP_TTL_SECONDS);
      setResendDisabled(true);
      pushToast({ variant: "success", title: "Code sent", description: "A new OTP was sent to your WhatsApp number." });
      setTimeout(() => setResendDisabled(false), 5000);
    } catch (err: any) {
      pushToast({ variant: "error", title: "Couldn't resend", description: err?.response?.data?.message ?? "Please try again." });
    } finally {
      setResending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#FBF1F3] via-[#FBF4F1] to-[#F6D6DB]/40 px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="overflow-hidden rounded-2xl bg-white shadow-2xl">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] px-5 py-6 text-center sm:px-8 sm:py-7">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/20">
              <MessageCircle className="h-7 w-7 text-white" />
            </div>
            <h1 className="mt-3 text-xl font-bold text-white sm:text-2xl">Verify via WhatsApp</h1>
            <p className="mt-1 text-sm text-white/80">
              Enter the 6-digit code sent to your WhatsApp number for{" "}
              <span className="font-semibold text-white">{email || "your account"}</span>
            </p>
          </div>

          <div className="px-5 py-6 sm:px-8">
            {error && (
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mb-5 flex items-center gap-2.5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600"
              >
                <XCircle className="h-5 w-5 shrink-0" />
                {error}
              </motion.div>
            )}

            {/* OTP boxes — six 44px boxes at gap-2 needed 304px+, which
                overflowed the card on a 320-375px phone (the smallest
                screens, even after the padding above was slimmed down).
                Boxes and gaps shrink a step below sm, where they fit with
                room to spare; sm+ restores the original larger size. */}
            <div className="flex justify-center gap-1.5 sm:gap-2" onPaste={handlePaste}>
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => { inputsRef.current[i] = el; }}
                  value={digit}
                  onChange={(e) => handleDigit(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={2}
                  aria-label={`Digit ${i + 1}`}
                  disabled={verifying}
                  className={cn(
                    "h-12 w-10 rounded-xl border-2 bg-gray-50 text-center text-lg font-bold text-gray-900 outline-none transition-all sm:h-14 sm:w-11 sm:text-xl",
                    digit ? "border-[#B8536B] bg-white" : "border-gray-200",
                    "focus:border-[#B8536B] focus:ring-2 focus:ring-[#B8536B]/15",
                    expired && "opacity-50"
                  )}
                />
              ))}
            </div>

            {/* Countdown + resend */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                  expired ? "bg-red-50 text-red-500" : "bg-brand-purple-50 text-brand-purple-700"
                )}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {expired ? "Code expired" : `Code expires in ${timerLabel}`}
              </span>
              <button
                onClick={handleResend}
                disabled={resending || resendDisabled}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B8536B] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                {resending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                {resendDisabled ? "Resend in 5s" : "Resend OTP"}
              </button>
            </div>

            {/* Submit */}
            <button
              onClick={handleVerify}
              disabled={!isComplete || verifying || expired}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] py-3 text-sm font-semibold text-white transition-all hover:from-[#A05A65] hover:to-[#B8536B] disabled:cursor-not-allowed disabled:opacity-50 shadow-md shadow-[#B8536B]/20"
            >
              {verifying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying…
                </>
              ) : expired ? (
                "Code expired: resend a new one"
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Verify &amp; Continue
                </>
              )}
            </button>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-xs text-gray-400">
              <Link href="/register" className="inline-flex items-center gap-1 hover:text-[#B8536B]">
                <ArrowLeft className="h-3 w-3" />
                Back to sign up
              </Link>
              <Link href="/login" className="hover:text-[#B8536B]">Sign in instead</Link>
            </div>
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-gray-400">
          Codes are valid for 2 minutes and can only be used once.
        </p>
      </motion.div>
    </main>
  );
}
