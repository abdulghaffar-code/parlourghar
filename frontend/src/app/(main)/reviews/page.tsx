"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Star, MessageSquareQuote, Send, Loader2, CheckCircle2, MapPin,
  Quote, ShieldCheck, CalendarCheck2,
} from "lucide-react";
import { reviewsApi, bookingsApi } from "@/lib/api-client";
import { useAuthStore } from "@/store/authStore";
import { useHydration } from "@/hooks/useHydration";
import { useGuestGuard } from "@/hooks/useGuestGuard";
import { LoginPromptModal } from "@/components/shared/LoginPromptModal";
import { RatingStars } from "@/components/shared/RatingStars";
import { cn, timeAgo } from "@/lib/utils";
import type { Booking } from "@/types";

interface MyReview {
  id: string;
  salonId: string;
  bookingId: string | null;
  salonName: string;
  salonSlug: string;
  salonArea: string;
  rating: number;
  comment: string;
  merchantReply?: string | null;
  createdAt: string;
}

/** A completed booking still eligible for a review — reviews are scoped per
 * booking, so the same salon can appear more than once here if it hasn't
 * been reviewed for every visit yet. */
interface ReviewableBooking {
  bookingId: string;
  salonId: string;
  salonName: string;
  salonArea: string;
  slotTime: string;
}

/* ── My review card ────────────────────────────────────────────────────────── */
function MyReviewCard({ review }: { review: MyReview }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <Link
            href={`/salon/${review.salonSlug}`}
            className="font-semibold text-brand-purple-700 hover:underline"
          >
            {review.salonName}
          </Link>
          <p className="flex items-center gap-1 text-xs text-gray-400">
            <MapPin className="h-3 w-3" />
            {review.salonArea}, Karachi
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <RatingStars rating={review.rating} size="sm" />
          <span className="text-xs text-gray-400">{timeAgo(review.createdAt)}</span>
        </div>
      </div>

      <p className="mt-3 flex gap-2 text-sm text-gray-700">
        <Quote className="h-3.5 w-3.5 shrink-0 text-brand-purple-300" />
        {review.comment}
      </p>

      {review.merchantReply && (
        <div className="mt-3 rounded-lg bg-brand-purple-50 px-4 py-3">
          <p className="text-xs font-semibold text-brand-purple-700">Salon reply:</p>
          <p className="mt-1 text-xs text-gray-600">{review.merchantReply}</p>
        </div>
      )}
    </div>
  );
}

/* ── Write-review form ─────────────────────────────────────────────────────── */
function WriteReviewForm({ reviewableBookings }: { reviewableBookings: ReviewableBooking[] }) {
  const qc = useQueryClient();
  const [bookingId, setBookingId] = useState("");
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");

  const selected = reviewableBookings.find((b) => b.bookingId === bookingId);

  const submit = useMutation({
    mutationFn: () => {
      if (!selected) throw new Error("No booking selected");
      return reviewsApi
        .submit({ salonId: selected.salonId, bookingId: selected.bookingId, rating, comment })
        .then((r) => r.data);
    },
    onSuccess: () => {
      setBookingId("");
      setRating(0);
      setComment("");
      setError("");
      qc.invalidateQueries({ queryKey: ["my-reviews"] });
    },
  });

  const canSubmit = Boolean(selected) && rating > 0 && comment.trim().length >= 10 && !submit.isPending;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!selected) return setError("Please pick the visit you'd like to review.");
    if (rating === 0) return setError("Please select a star rating.");
    if (comment.trim().length < 10) return setError("Please write at least 10 characters of feedback.");
    submit.mutate();
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-3 mb-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-purple-500/15 to-brand-magenta-500/15">
          <MessageSquareQuote className="h-5 w-5 text-brand-purple-600" />
        </div>
        <div>
          <h3 className="font-bold text-gray-900">Write a Review</h3>
          <p className="text-xs text-gray-500">
            Share your experience after a completed booking
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>
      )}

      {submit.isSuccess && (
        <div className="mb-4 flex items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          Review submitted. Thank you for your feedback!
        </div>
      )}

      <div className="space-y-5">
        {/* Visit selector — one entry per unreviewed completed booking, so a
            salon you've visited (and reviewed) before still shows up again
            for a later, not-yet-reviewed visit. */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-600">
            Which Visit?
          </label>
          <select
            value={bookingId}
            onChange={(e) => setBookingId(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-700 transition-all focus:border-brand-purple-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
          >
            <option value="">Select a visit…</option>
            {reviewableBookings.map((b) => (
              <option key={b.bookingId} value={b.bookingId}>
                {b.salonName} · {b.salonArea} — {new Date(b.slotTime).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}
              </option>
            ))}
          </select>
          <p className="mt-1 text-[11px] text-gray-400">
            You can review any parlour visit once it's marked completed.
          </p>
        </div>

        {/* Star rating */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-600">
            Your Rating
          </label>
          <div className="flex items-center gap-1.5 rounded-xl bg-gray-50 px-3.5 py-3">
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
                    "h-7 w-7 transition-colors",
                    star <= (hovered || rating)
                      ? "fill-[#E8A5AE] text-[#E8A5AE]"
                      : "text-gray-300"
                  )}
                />
              </button>
            ))}
            {rating > 0 && (
              <span className="ml-2 text-xs font-medium text-gray-500">
                {["", "Poor", "Fair", "Good", "Great", "Excellent!"][rating]}
              </span>
            )}
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-600">
            Description
          </label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={5}
            placeholder="Tell others about the service quality, cleanliness, stylist behaviour, and value for money..."
            className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm transition-all focus:border-brand-purple-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-purple-100 placeholder:text-gray-400"
          />
          <p className="mt-1 text-right text-[11px] text-gray-400">{comment.length}/1000</p>
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] px-6 py-3 text-sm font-semibold text-white transition-all hover:from-[#A05A65] hover:to-[#B8536B] hover:shadow-lg hover:shadow-[#B8536B]/20 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submit.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Submitting…
            </>
          ) : (
            <>
              <Send className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              Post Review
            </>
          )}
        </button>
      </div>
    </form>
  );
}

/* ── Page ──────────────────────────────────────────────────────────────────── */
export default function ReviewsPage() {
  const hydrated = useHydration();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { requireAuth, showLoginModal, closeLoginModal } = useGuestGuard();
  const [tab, setTab] = useState<"mine" | "write">("mine");

  // My submitted reviews
  const { data: myReviews } = useQuery<MyReview[]>({
    queryKey: ["my-reviews"],
    queryFn: () => reviewsApi.my().then((r) => r.data),
    enabled: hydrated && isAuthenticated,
  });

  // Completed bookings → the only salons the client may review
  const { data: bookings } = useQuery<Booking[]>({
    queryKey: ["bookings", "my"],
    queryFn: () => bookingsApi.myBookings().then((r) => r.data),
    enabled: hydrated && isAuthenticated,
  });

  // Completed bookings not yet reviewed — a salon can appear more than once
  // if it hasn't been reviewed for every visit.
  const reviewableBookings = useMemo<ReviewableBooking[]>(() => {
    const reviewedBookingIds = new Set((myReviews ?? []).map((r) => r.bookingId).filter(Boolean));
    return (bookings ?? [])
      .filter((b) => b.status === "COMPLETED" && b.salon && !reviewedBookingIds.has(b.id))
      .map((b) => ({
        bookingId: b.id,
        salonId: b.salon!.id,
        salonName: b.salon!.name,
        salonArea: b.salon!.area,
        slotTime: b.slotTime,
      }))
      .sort((a, b) => new Date(b.slotTime).getTime() - new Date(a.slotTime).getTime());
  }, [bookings, myReviews]);
  const hasAnyCompletedBooking = (bookings ?? []).some((b) => b.status === "COMPLETED");

  if (!hydrated) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-purple-600 border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center px-4">
        <MessageSquareQuote className="h-12 w-12 text-brand-purple-300" />
        <h2 className="text-xl font-bold text-gray-900">Sign in to view &amp; submit reviews</h2>
        <p className="max-w-md text-sm text-gray-500">
          Track the reviews you've left and share your experience with the Findparlour community.
        </p>
        <Link
          href="/login?redirect_to=%2Freviews"
          className="rounded-xl bg-brand-magenta-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-magenta-600"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const list = myReviews ?? [];

  return (
    <div className="min-h-screen bg-[#FBF4F1] py-8">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight text-gray-900">
              Reviews
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              View your submitted reviews and rate the parlours you've visited.
            </p>
          </div>
          <button
            onClick={() => requireAuth(() => setTab("write"))}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-purple-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-purple-800"
          >
            <Star className="h-4 w-4" />
            Write a Review
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-6 flex gap-2">
          {(
            [
              { key: "mine", label: `My Reviews (${list.length})` },
              { key: "write", label: "Write a Review" },
            ] as const
          ).map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                tab === key
                  ? "bg-brand-purple-700 text-white"
                  : "bg-brand-purple-50 text-gray-600 hover:bg-brand-purple-100"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-6 pb-10">
          {tab === "mine" ? (
            list.length > 0 ? (
              <div className="space-y-4">
                {list.map((r) => (
                  <MyReviewCard key={r.id} review={r} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
                <MessageSquareQuote className="mx-auto h-10 w-10 text-gray-300" />
                <p className="mt-3 font-semibold text-gray-600">No reviews yet</p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-gray-400">
                  After you complete a booking at a parlour, you can come back here and share your experience.
                </p>
                <button
                  onClick={() => setTab("write")}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-magenta-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-magenta-600"
                >
                  <Star className="h-4 w-4" />
                  Write your first review
                </button>
              </div>
            )
          ) : reviewableBookings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
              <CalendarCheck2 className="mx-auto h-10 w-10 text-gray-300" />
              <p className="mt-3 font-semibold text-gray-600">
                {hasAnyCompletedBooking ? "You've reviewed every visit" : "No completed bookings yet"}
              </p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-gray-400">
                {hasAnyCompletedBooking
                  ? "Come back here after your next completed visit to leave another review."
                  : "You can only review parlours after a completed booking. Book a visit to unlock reviews."}
              </p>
              <Link
                href="/find-parlour"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-magenta-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-magenta-600"
              >
                Browse Parlours
              </Link>
            </div>
          ) : (
            <WriteReviewForm reviewableBookings={reviewableBookings} />
          )}
        </div>
      </div>

      {/* Login prompt for guests */}
      <LoginPromptModal
        open={showLoginModal}
        onClose={closeLoginModal}
        redirectTo="/reviews"
      />
    </div>
  );
}
