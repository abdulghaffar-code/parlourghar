import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  // Required now — the verification OTP is delivered via WhatsApp, not
  // email, so a real, reachable number is needed to complete signup. Must
  // have at least 10 digits (rejects letters/junk that would otherwise all
  // normalize down to the same bare "+92" and falsely collide with each
  // other under the phone-uniqueness check).
  phone: z.string().trim().regex(/^\+?\d[\d\s-]{8,}\d$/, "Enter a valid WhatsApp number"),
  area: z.string().optional(),
  password: z.string().min(8),
  role: z.enum(["CLIENT", "SALON_OWNER"]).optional(),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const verifyOtpSchema = z.object({
  email: z.string().email(),
  otp: z.string().regex(/^\d{6}$/, "OTP must be 6 digits"),
});
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;

export const resendOtpSchema = z.object({
  email: z.string().email(),
});
export type ResendOtpInput = z.infer<typeof resendOtpSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({
  email: z.string().email(),
  otp: z.string().regex(/^\d{6}$/, "OTP must be 6 digits"),
  newPassword: z.string().min(8),
});
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const updateProfileSchema = z.object({
  name: z.string().min(2).optional(),
  // Empty string is allowed here (unlike registerSchema) — profile settings
  // lets an owner clear their phone number, not just change it.
  phone: z
    .string()
    .trim()
    .regex(/^(\+?\d[\d\s-]{8,}\d)?$/, "Enter a valid WhatsApp number")
    .optional(),
  area: z.string().optional(),
  avatarUrl: z.string().url().optional().nullable(),
  // Empty string clears the field back to "Prefer not to say" / unset.
  gender: z.enum(["Female", "Male", "Other", ""]).optional(),
  dateOfBirth: z.string().optional().nullable(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).optional(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const registerPushTokenSchema = z.object({
  token: z.string().min(1).startsWith("ExponentPushToken", "Not a valid Expo push token"),
});
export type RegisterPushTokenInput = z.infer<typeof registerPushTokenSchema>;
