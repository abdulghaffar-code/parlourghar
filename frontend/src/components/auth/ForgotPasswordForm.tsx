"use client";

import { useEffect, useMemo, useState } from "react";
import { Mail, Lock, Eye, EyeOff, ShieldCheck, CheckCircle2 } from "lucide-react";
import { authApi } from "@/lib/api-client";
import { cn } from "@/lib/utils";

const OTP_TTL_SECONDS = 120; // 2 minutes — matches the backend's actual OTP expiry

/**
 * "Forgot Password" — a real two-step flow (this used to just fake a
 * success message without sending anything): enter the account email, we
 * send a 6-digit code to that SAME EMAIL (deliberately the one OTP flow that
 * goes over email rather than WhatsApp — registration/resend OTP still use
 * WhatsApp; see auth.service.ts's forgotPassword), then the code + a new
 * password reset it for real.
 */
export function ForgotPasswordForm() {
  const [step, setStep] = useState<"email" | "reset" | "done">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendDisabled, setResendDisabled] = useState(false);
  const [error, setError] = useState("");

  // 2-minute countdown so it's obvious how long the code is still good for —
  // starts the moment a code is (re)sent, same idea as VerifyEmailForm's.
  const [secondsLeft, setSecondsLeft] = useState(OTP_TTL_SECONDS);
  const expired = step === "reset" && secondsLeft <= 0;

  useEffect(() => {
    if (step !== "reset" || secondsLeft <= 0) return;
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [step, secondsLeft]);

  const timerLabel = useMemo(() => {
    const m = Math.floor(secondsLeft / 60);
    const s = secondsLeft % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }, [secondsLeft]);

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await authApi.forgotPassword(email);
      setSecondsLeft(OTP_TTL_SECONDS);
      setStep("reset");
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Couldn't send the reset code. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setError("");
    setResending(true);
    try {
      await authApi.forgotPassword(email);
      setSecondsLeft(OTP_TTL_SECONDS);
      setResendDisabled(true);
      setTimeout(() => setResendDisabled(false), 5000);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Couldn't resend the code. Please try again.");
    } finally {
      setResending(false);
    }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await authApi.resetPassword(email, otp, newPassword);
      setStep("done");
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Invalid or expired code. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (step === "done") {
    return (
      <div className="mt-6 flex flex-col items-center gap-2 rounded-xl bg-emerald-50 px-4 py-6 text-center">
        <CheckCircle2 className="h-8 w-8 text-emerald-600" />
        <p className="text-sm font-semibold text-emerald-700">Password reset successful!</p>
        <p className="text-sm text-emerald-600">You can now sign in with your new password.</p>
      </div>
    );
  }

  if (step === "reset") {
    return (
      <form onSubmit={handleReset} className="mt-6 space-y-4">
        <div className="flex items-start gap-2 rounded-xl bg-[#FBF1F3] px-4 py-3 text-sm text-[#B8536B]">
          <Mail className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            A 6-digit code was sent to{" "}
            <span className="font-semibold">{email}</span>.
          </span>
        </div>

        <div className="flex justify-center">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
              expired ? "bg-red-50 text-red-500" : "bg-[#FBF1F3] text-[#B8536B]"
            )}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {expired ? "Code expired" : `Code expires in ${timerLabel}`}
          </span>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Verification Code</label>
          <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-[#B8536B] focus-within:ring-2 focus-within:ring-[#B8536B]/10">
            <ShieldCheck className="h-4 w-4 shrink-0 text-gray-400" />
            <input
              required
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              disabled={expired}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="6-digit code"
              className="flex-1 bg-transparent text-sm tracking-widest outline-none disabled:opacity-50"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">New Password</label>
          <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-[#B8536B] focus-within:ring-2 focus-within:ring-[#B8536B]/10">
            <Lock className="h-4 w-4 shrink-0 text-gray-400" />
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="shrink-0 text-gray-400 hover:text-gray-600"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Confirm New Password</label>
          <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-[#B8536B] focus-within:ring-2 focus-within:ring-[#B8536B]/10">
            <Lock className="h-4 w-4 shrink-0 text-gray-400" />
            <input
              type={showPassword ? "text" : "password"}
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || expired}
          className="w-full rounded-xl bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] py-3 text-sm font-semibold text-white transition-all hover:from-[#A05A65] hover:to-[#B8536B] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Resetting…" : expired ? "Code expired: resend a new one" : "Reset Password"}
        </button>

        <button
          type="button"
          onClick={handleResend}
          disabled={resending || resendDisabled}
          className="w-full text-center text-xs font-semibold text-[#B8536B] hover:underline disabled:opacity-50"
        >
          {resending ? "Sending…" : resendDisabled ? "Resend in 5s" : "Didn't get the code? Resend"}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSendCode} className="mt-6 space-y-4">
      {error && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-gray-700">Email Address</label>
        <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:border-[#B8536B] focus-within:ring-2 focus-within:ring-[#B8536B]/10">
          <Mail className="h-4 w-4 shrink-0 text-gray-400" />
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="flex-1 bg-transparent text-sm outline-none"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] py-3 text-sm font-semibold text-white transition-all hover:from-[#A05A65] hover:to-[#B8536B] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Sending…" : "Send Reset Code"}
      </button>
    </form>
  );
}
