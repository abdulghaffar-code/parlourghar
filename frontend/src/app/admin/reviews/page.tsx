"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminReviewsApi } from "@/lib/api-client";
import { PageSpinner } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { RatingStars } from "@/components/shared/RatingStars";
import { useToastStore } from "@/store/toastStore";
import { formatDateTime, cn } from "@/lib/utils";
import { Star, Store, ChevronDown, MessageSquareQuote, Search, EyeOff, Eye, Trash2 } from "lucide-react";

interface ReviewItem {
  id: string;
  rating: number;
  comment: string;
  merchantReply: string | null;
  hidden: boolean;
  createdAt: string;
  client: { id: string; name: string; email: string; avatarUrl: string | null };
}

interface SalonReviews {
  salonId: string;
  salonName: string;
  salonSlug: string;
  area: string;
  status: string;
  totalReviews: number;
  averageRating: number;
  reviews: ReviewItem[];
}

function ReviewCard({
  review,
  onToggleHidden,
  onDelete,
  busy,
}: {
  review: ReviewItem;
  onToggleHidden: (review: ReviewItem) => void;
  onDelete: (review: ReviewItem) => void;
  busy: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-4 transition-shadow hover:shadow-sm",
        review.hidden ? "border-gray-200 bg-gray-50" : "border-gray-100 bg-[#FBF4F1]"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-white shadow-sm",
              review.hidden ? "bg-gray-400" : "bg-gradient-to-br from-brand-purple-600 to-brand-magenta-500"
            )}
          >
            {(review.client.name?.charAt(0) ?? "C").toUpperCase()}
          </span>
          <div>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-gray-800">
              {review.client.name}
              {review.hidden && (
                <span className="rounded-full bg-gray-200 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-gray-500">
                  Hidden
                </span>
              )}
            </p>
            <p className="text-xs text-gray-400">{review.client.email}</p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <RatingStars rating={review.rating} />
          <span className="text-[10px] text-gray-400">{formatDateTime(review.createdAt)}</span>
        </div>
      </div>
      <p className={cn("mt-3 text-sm leading-relaxed", review.hidden ? "text-gray-400" : "text-gray-700")}>
        “{review.comment}”
      </p>
      {review.merchantReply && (
        <div className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50/60 px-3.5 py-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-600">Parlour reply</p>
          <p className="mt-0.5 text-sm text-emerald-800">{review.merchantReply}</p>
        </div>
      )}

      <div className="mt-3 flex items-center gap-2 border-t border-black/5 pt-3">
        <button
          type="button"
          onClick={() => onToggleHidden(review)}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-gray-600 transition-colors hover:bg-white disabled:opacity-50"
        >
          {review.hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          {review.hidden ? "Unhide" : "Hide"}
        </button>
        <button
          type="button"
          onClick={() => onDelete(review)}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-500 transition-colors hover:bg-red-50 disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete
        </button>
      </div>
    </div>
  );
}

export default function AdminReviewsPage() {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const qc = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const { data, isLoading } = useQuery({
    queryKey: ["admin-reviews"],
    queryFn: () => adminReviewsApi.list().then((r) => r.data),
  });

  const toggleHidden = useMutation({
    mutationFn: (review: ReviewItem) => adminReviewsApi.setHidden(review.id, !review.hidden),
    onSuccess: (_data, review) => {
      qc.invalidateQueries({ queryKey: ["admin-reviews"] });
      pushToast({
        variant: "success",
        title: review.hidden ? "Review unhidden" : "Review hidden",
        description: review.hidden
          ? "It's visible on the site again."
          : "It no longer shows anywhere on the site.",
      });
    },
  });

  const deleteReview = useMutation({
    mutationFn: (review: ReviewItem) => adminReviewsApi.remove(review.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-reviews"] });
      pushToast({ variant: "success", title: "Review deleted" });
    },
  });

  if (isLoading) return <PageSpinner />;

  const all: SalonReviews[] = data ?? [];
  const q = query.trim().toLowerCase();
  const salons = q
    ? all.filter((s) => s.salonName.toLowerCase().includes(q) || s.area.toLowerCase().includes(q))
    : all;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-gray-900">Reviews Management</h1>
        <p className="mt-1 text-sm text-gray-500">
          Client reviews by parlour: rating and feedback for every booking experience
        </p>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.06)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-12px_rgba(184,83,107,0.18)]">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50">
            <Star className="h-5 w-5 text-amber-500" />
          </span>
          <p className="mt-3.5 text-[26px] font-extrabold leading-none tracking-tight text-gray-900">{all.length}</p>
          <p className="mt-1.5 text-sm font-semibold text-gray-600">Parlours with reviews</p>
        </div>
        <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.06)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-12px_rgba(184,83,107,0.18)]">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-purple-50">
            <MessageSquareQuote className="h-5 w-5 text-brand-purple-600" />
          </span>
          <p className="mt-3.5 text-[26px] font-extrabold leading-none tracking-tight text-gray-900">
            {all.reduce((a, s) => a + s.totalReviews, 0)}
          </p>
          <p className="mt-1.5 text-sm font-semibold text-gray-600">Total reviews submitted</p>
        </div>
        <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.06)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-12px_rgba(184,83,107,0.18)]">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50">
            <Store className="h-5 w-5 text-emerald-600" />
          </span>
          <p className="mt-3.5 text-[26px] font-extrabold leading-none tracking-tight text-gray-900">
            {all.length
              ? (all.reduce((a, s) => a + s.averageRating * s.totalReviews, 0) / all.reduce((a, s) => a + s.totalReviews, 0)).toFixed(1)
              : "0.0"}
          </p>
          <p className="mt-1.5 text-sm font-semibold text-gray-600">Platform average rating</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search parlour or area…"
          className="h-10 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-4 text-sm shadow-sm placeholder:text-gray-400 focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
        />
      </div>

      {salons.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-gray-200 bg-white">
          <EmptyState
            icon={Star}
            title="No client reviews yet"
            description="Parlours that receive client reviews will appear here with their rating breakdown."
          />
        </div>
      ) : (
        <div className="space-y-3">
          {salons.map((s) => {
            const isOpen = expanded === s.salonId;
            return (
              <div
                key={s.salonId}
                className={cn(
                  "overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-[0_1px_3px_rgba(16,24,40,0.06)] transition-shadow",
                  isOpen && "shadow-[0_16px_32px_-12px_rgba(184,83,107,0.18)]"
                )}
              >
                <button
                  onClick={() => setExpanded(isOpen ? null : s.salonId)}
                  className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-brand-purple-50/40"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-purple-600 to-brand-magenta-500 text-white shadow-sm">
                      <Store className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-gray-900">{s.salonName}</p>
                      <p className="text-xs text-gray-400">{s.area}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="hidden text-right sm:block">
                      <p className="flex items-center justify-end gap-1 text-sm font-bold text-amber-500">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {s.averageRating.toFixed(1)}
                      </p>
                      <p className="text-[11px] text-gray-400">{s.totalReviews} review{s.totalReviews === 1 ? "" : "s"}</p>
                    </div>
                    <StatusBadge status={s.status as any} />
                    <ChevronDown className={cn("h-4 w-4 text-gray-400 transition-transform", isOpen && "rotate-180")} />
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-gray-100 bg-white px-5 py-4">
                    {s.reviews.length === 0 ? (
                      <p className="text-sm text-gray-400">No reviews for this parlour.</p>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                        {s.reviews.map((r) => (
                          <ReviewCard
                            key={r.id}
                            review={r}
                            onToggleHidden={(review) => toggleHidden.mutate(review)}
                            onDelete={(review) => {
                              if (window.confirm("Permanently delete this review? This can't be undone.")) {
                                deleteReview.mutate(review);
                              }
                            }}
                            busy={toggleHidden.isPending || deleteReview.isPending}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
