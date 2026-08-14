"use client";
import { useRouter } from "next/navigation";
import { CheckCircle2, Info, AlertTriangle, XCircle, Bell, X, Phone } from "lucide-react";
import { useToastStore, type ToastVariant } from "@/store/toastStore";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { cn, whatsAppLink } from "@/lib/utils";

const VARIANT_STYLES: Record<ToastVariant, { border: string; icon: React.ReactNode }> = {
  default: { border: "border-l-brand-purple-500", icon: <Bell className="h-5 w-5 text-brand-purple-500" /> },
  success: { border: "border-l-emerald-500", icon: <CheckCircle2 className="h-5 w-5 text-emerald-500" /> },
  info: { border: "border-l-pink-500", icon: <Info className="h-5 w-5 text-pink-500" /> },
  warning: { border: "border-l-amber-500", icon: <AlertTriangle className="h-5 w-5 text-amber-500" /> },
  error: { border: "border-l-red-500", icon: <XCircle className="h-5 w-5 text-red-500" /> },
};

export function Toaster() {
  const { toasts, dismiss } = useToastStore();
  const router = useRouter();

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2">
      {toasts.map((t) => {
        const style = VARIANT_STYLES[t.variant] ?? VARIANT_STYLES.default;
        return (
          <div
            key={t.id}
            role="status"
            onClick={
              t.href
                ? () => {
                    dismiss(t.id);
                    router.push(t.href!);
                  }
                : undefined
            }
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-xl border border-l-4 bg-white px-4 py-3 shadow-lg animate-in slide-in-from-right",
              style.border,
              t.href && "cursor-pointer hover:shadow-xl"
            )}
          >
            <div className="mt-0.5 shrink-0">{style.icon}</div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-gray-900">{t.title}</p>
              {t.description && <p className="mt-0.5 text-xs text-gray-500">{t.description}</p>}
              {(t.phone || t.whatsapp) && (
                <div onClick={(e) => e.stopPropagation()} className="mt-1.5 flex items-center gap-2">
                  {t.phone && (
                    <a
                      href={`tel:${t.phone}`}
                      className="flex items-center gap-1 text-xs font-medium text-gray-600 hover:text-brand-purple-700"
                    >
                      <Phone className="h-3 w-3" /> {t.phone}
                    </a>
                  )}
                  {t.whatsapp && (
                    <a
                      href={whatsAppLink(t.whatsapp)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Message on WhatsApp"
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-500 text-white shadow-sm transition-transform hover:scale-110 hover:bg-green-600"
                    >
                      <WhatsAppIcon className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              )}
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                dismiss(t.id);
              }}
              className="shrink-0 rounded-md p-1 text-gray-400 hover:bg-gray-100"
              aria-label="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
