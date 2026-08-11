"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { Upload, X, Loader2, CheckCircle2, Image as ImageIcon, RefreshCw } from "lucide-react";
import { uploadsApi } from "@/lib/api-client";
import { useToastStore } from "@/store/toastStore";
import { cn } from "@/lib/utils";

interface ImageUploadTileProps {
  label: string;
  helperText?: string;
  value?: string;
  onChange: (url: string) => void;
  onRemove?: () => void;
  accept?: string;
  maxSizeMB?: number;
  /** Controls the preview shape. */
  aspect?: "square" | "video" | "banner" | "circle";
  /** "document" shows a generic uploaded-file state for non-image files (e.g. PDFs). */
  variant?: "photo" | "document";
  className?: string;
}

const ASPECT_CLASS: Record<NonNullable<ImageUploadTileProps["aspect"]>, string> = {
  square: "aspect-square",
  video: "aspect-video",
  banner: "aspect-[21/9]",
  circle: "aspect-square rounded-full",
};

/**
 * High-level drag & drop file uploader with live preview, upload progress,
 * client-side size validation, and error toasts (replaces silent `alert()`s).
 */
export function ImageUploadTile({
  label,
  helperText,
  value,
  onChange,
  onRemove,
  accept = "image/*",
  maxSizeMB = 5,
  aspect = "square",
  variant = "photo",
  className,
}: ImageUploadTileProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const pushToast = useToastStore((s) => s.push);

  async function handleFiles(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;

    if (file.size > maxSizeMB * 1024 * 1024) {
      pushToast({
        variant: "error",
        title: "File too large",
        description: `"${file.name}" is over ${maxSizeMB}MB. Please choose a smaller file.`,
      });
      return;
    }

    setUploading(true);
    try {
      const res = await uploadsApi.uploadFile(file);
      onChange(res.data.url);
    } catch (err: any) {
      // Surface the *actual* reason instead of a blanket "try again" — a
      // 401 (session expired mid-onboarding), a server-side error, and the
      // backend being unreachable all need different next steps from the
      // user, and were previously indistinguishable from this toast alone.
      let description = "Please try again.";
      if (err?.code === "ECONNABORTED") {
        description = "The upload took too long — try a smaller image or a faster connection.";
      } else if (!err?.response) {
        description = "Can't reach the server — check your connection and try again.";
      } else if (err.response.status === 401) {
        description = "Your session expired — please log in again and retry.";
      } else if (err.response.data?.message) {
        description = err.response.data.message;
      }
      pushToast({ variant: "error", title: "Upload failed", description });
      // eslint-disable-next-line no-console
      console.error("Image upload failed:", err?.response?.status, err?.response?.data ?? err);
    } finally {
      setUploading(false);
    }
  }

  const isImage = value && /\.(jpe?g|png|webp|gif|avif)(\?.*)?$/i.test(value);
  const isCircle = aspect === "circle";

  return (
    <div className={className}>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") inputRef.current?.click(); }}
        className={cn(
          "group relative flex cursor-pointer flex-col items-center justify-center overflow-hidden border-2 border-dashed transition-all",
          ASPECT_CLASS[aspect],
          isCircle ? "rounded-full" : "rounded-2xl",
          value
            ? "border-transparent shadow-sm"
            : dragOver
              ? "scale-[1.01] border-brand-purple-500 bg-brand-purple-50"
              : "border-gray-200 bg-gray-50 hover:border-brand-purple-300 hover:bg-brand-purple-50/60"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />

        {uploading ? (
          <div className="flex flex-col items-center gap-2 text-brand-purple-600">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="text-xs font-medium">Uploading…</span>
          </div>
        ) : value ? (
          <>
            {isImage ? (
              <Image src={value} alt={label} fill sizes="300px" className="object-cover" />
            ) : (
              <div className="flex flex-col items-center gap-2 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
                <span className="text-xs font-semibold">Document uploaded</span>
              </div>
            )}
            {/* Hover overlay: replace */}
            <div className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all group-hover:bg-black/45 group-hover:opacity-100">
              <span className="flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-xs font-semibold text-gray-800">
                <RefreshCw className="h-3 w-3" /> Replace
              </span>
            </div>
            {onRemove && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onRemove(); }}
                aria-label="Remove"
                className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-gray-600 shadow transition-colors hover:bg-red-50 hover:text-red-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center gap-1.5 px-4 text-center">
            {variant === "document" ? (
              <Upload className="h-7 w-7 text-gray-400" />
            ) : (
              <ImageIcon className="h-7 w-7 text-gray-400" />
            )}
            <span className="text-sm font-medium text-gray-600">{label}</span>
            {helperText && <span className="text-xs text-gray-400">{helperText}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
