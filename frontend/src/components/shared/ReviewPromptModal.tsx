"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Star, Send, Loader2, PartyPopper } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useReviewPromptStore } from "@/store/reviewPromptStore";
import { reviewsApi } from "@/lib/api-client";
import { cn } from "@/lib/utils";

/**
 * "How was your visit?" popup — opened globally by the socket bridge the
 * moment a parlour marks a booking as completed (see useSocket.ts). Submits
 * straight to POST /reviews, which also feeds the homepage's live reviews
 * section (GET /reviews/latest) — no extra wiring needed for it to show up.
 */
export function ReviewPromptModal() {
  const target = useReviewPromptStore((s) => s.target);
  const close = useReviewPromptStore((s) => s.close);
  const qc = useQueryClient();

  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");

  const submit = useMutation({
    meta: { silent: true }, // this form shows its own inline error
    mutationFn: () => {
      if (!target) throw new Error("No booking to review");
      return reviewsApi
        .submit({ salonId: target.salonId, bookingId: target.bookingId, rating, comment })
        .then((r) => r.data);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-reviews"] });
    },
    onError: (err: unknown) => {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        "Couldn't submit your review. Please try again.";
      setError(String(message));
    },
  });

  function reset() {
    setRating(0);
    setHovered(0);
    setComment("");
    setError("");
    submit.reset();
  }

  function handleClose() {
    reset();
    close();
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (rating === 0) return setError("Please select a star rating.");
    if (comment.trim().length < 10) return setError("Please write at least 10 characters of feedback.");
    submit.mutate();
  }

  if (!target) return null;

  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-md">
        {submit.isSuccess ? (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
              <PartyPopper className="h-7 w-7 text-emerald-600" />
            </span>
            <h3 className="text-lg font-bold text-gray-900">Thanks for your feedback!</h3>
            <p className="text-sm text-gray-500">
              Your review for {target.salonName} has been posted.
            </p>
            <button
              onClick={handleClose}
              className="mt-2 rounded-xl bg-brand-purple-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-purple-800"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>How was your visit?</DialogTitle>
              <p className="text-sm text-gray-500">
                Your appointment at{" "}
                <span className="font-semibold text-gray-700">{target.salonName}</span> is
                complete — share how it went.
              </p>
            </DialogHeader>

            {error && (
              <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>
            )}

            <div className="flex items-center justify-center gap-1.5 rounded-xl bg-gray-50 px-3.5 py-4">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHovered(star)}
                  onMouseLeave={() => setHovered(0)}
                  aria-label={`Rate ${star} star${star !== 1 ? "s" : ""}`}
                  className="transition-transform hover:scale-110"
                >
                  <Star
                    className={cn(
                      "h-8 w-8 transition-colors",
                      star <= (hovered || rating) ? "fill-[#E8A5AE] text-[#E8A5AE]" : "text-gray-300"
                    )}
                  />
                </button>
              ))}
            </div>

            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={4}
              placeholder="Tell others about the service quality, cleanliness, stylist behaviour…"
              className="mt-4 w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm transition-all placeholder:text-gray-400 focus:border-brand-purple-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
            />
            <p className="mt-1 text-right text-[11px] text-gray-400">{comment.length}/1000</p>

            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Maybe Later
              </button>
              <button
                type="submit"
                disabled={submit.isPending}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] py-2.5 text-sm font-semibold text-white transition-all hover:from-[#A05A65] hover:to-[#B8536B] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submit.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Post Review
              </button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
