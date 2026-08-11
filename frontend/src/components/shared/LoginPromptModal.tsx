"use client";

import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, LogIn, UserPlus } from "lucide-react";

interface LoginPromptModalProps {
  open: boolean;
  onClose: () => void;
  redirectTo?: string;
}

export function LoginPromptModal({ open, onClose, redirectTo = "/" }: LoginPromptModalProps) {
  const router = useRouter();

  const handleLogin = () => {
    onClose();
    router.push(`/login?redirect_to=${encodeURIComponent(redirectTo)}`);
  };

  const handleRegister = () => {
    onClose();
    router.push(`/register?redirect_to=${encodeURIComponent(redirectTo)}`);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            {/* Gradient header */}
            <div className="relative bg-gradient-to-br from-[#B8536B] via-[#A05A65] to-[#8A4751] px-8 pb-12 pt-10 text-center">
              {/* Decorative circles */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="absolute -top-10 -right-10 h-32 w-32 rounded-full bg-white/5 blur-[30px]" />
                <div className="absolute -bottom-6 -left-6 h-24 w-24 rounded-full bg-[#F6D6DB]/10 blur-[20px]" />
              </div>

              <button
                onClick={onClose}
                className="absolute right-4 top-4 rounded-full bg-white/10 p-1.5 text-white/70 transition-colors hover:bg-white/20 hover:text-white"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="relative z-10">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.15, type: "spring", stiffness: 200 }}
                  className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm"
                >
                  <Sparkles className="h-8 w-8 text-[#F6D6DB]" />
                </motion.div>

                <h2 className="mt-4 text-2xl font-extrabold text-white">
                  Welcome to ParlourGhar
                </h2>
                <p className="mt-2 text-sm text-white/70">
                  Sign in to book premium beauty services, save your favorite salons, and
                  manage your appointments.
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-3 px-8 pb-8 pt-6">
              <button
                onClick={handleLogin}
                className="group relative flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-xl bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#B8536B]/20 transition-all hover:shadow-xl hover:shadow-[#B8536B]/30"
              >
                <LogIn className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                Sign In to Your Account
              </button>

              <button
                onClick={handleRegister}
                className="group flex w-full items-center justify-center gap-2.5 rounded-xl border-2 border-[#B8536B]/20 bg-[#FBF4F1] px-6 py-3.5 text-sm font-bold text-[#B8536B] transition-all hover:border-[#B8536B]/40 hover:bg-[#B8536B]/5"
              >
                <UserPlus className="h-4 w-4" />
                Create New Account
              </button>

              <p className="pt-1 text-center text-xs text-gray-400">
                By continuing, you agree to our{" "}
                <span className="cursor-pointer font-medium text-gray-500 hover:text-[#B8536B] underline underline-offset-2">
                  Terms of Service
                </span>
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
