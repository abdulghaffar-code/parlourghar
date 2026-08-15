"use client";
import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, Star, Quote, Check, CornerUpLeft } from "lucide-react";
import { merchantReviewsApi } from "@/lib/api-client";
import { cn, getInitials, timeAgo } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { MerchantReview } from "@/types/parlour";

function StarRow({ rating, size = "h-4 w-4" }: { rating: number; size?: string }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cn(size, i <= rating ? "fill-yellow-400 text-yellow-400" : "text-gray-200")} />
      ))}
    </div>
  );
}

function ReviewCard({ review }: { review: MerchantReview }) {
  const [replying, setReplying] = useState(false);
  const [reply, setReply] = useState("");
  const qc = useQueryClient();

  const submitReply = useMutation({
    mutationFn: () => merchantReviewsApi.submitReply(review.id, reply).then((r) => r.data),
    onSuccess: () => { setReplying(false); setReply(""); qc.invalidateQueries({ queryKey: ["reviews"] }); },
  });

  return (
    <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-5 transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-purple-500/15 to-brand-purple-400/15 text-sm font-bold text-brand-purple-700">
            {getInitials(review.clientName ?? "U")}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-gray-900">{review.clientName ?? "Verified Client"}</span>
              <span className="inline-flex items-center gap-1 rounded-full border border-brand-purple-300 px-2 py-0.5 text-[10px] font-semibold text-brand-purple-600">
                <Check className="h-3 w-3" />
                VERIFIED BOOKING
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <StarRow rating={review.rating} size="h-3.5 w-3.5" />
              <span className="text-xs text-gray-400">· {timeAgo(review.createdAt)}</span>
            </div>
          </div>
        </div>
      </div>

      <p className="text-sm text-gray-700 mb-3 flex gap-2">
        <Quote className="h-3.5 w-3.5 shrink-0 text-brand-purple-300" />
        <span>{review.comment}</span>
      </p>

      {review.merchantReply ? (
        <div className="ml-4 border-l-4 border-brand-purple-200 pl-4 py-2 rounded-r-xl bg-gray-50">
          <div className="flex items-center justify-between mb-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-brand-purple-500">
              <CornerUpLeft className="h-3 w-3" />
              Merchant Reply
            </span>
            <button onClick={() => { setReply(review.merchantReply ?? ""); setReplying(true); }} className="text-xs text-brand-purple-600 hover:underline">
              Edit Reply
            </button>
          </div>
          <p className="text-sm italic text-gray-600">&ldquo;{review.merchantReply}&rdquo;</p>
        </div>
      ) : (
        <button
          onClick={() => setReplying(true)}
          className="text-sm font-semibold text-brand-purple-600 hover:underline"
        >
          + Add merchant reply
        </button>
      )}

      {replying && (
        <div className="mt-3 space-y-2">
          <Textarea
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder="Type your official merchant reply here..."
            rows={3}
          />
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" size="sm" onClick={() => { setReplying(false); setReply(""); }}>Discard</Button>
            <Button variant="magenta" size="sm" onClick={() => submitReply.mutate()} disabled={submitReply.isPending || !reply.trim()}>
              {submitReply.isPending ? "Submitting…" : "Submit Reply"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ReviewsPage() {
  const { data: reviews } = useQuery<MerchantReview[]>({
    queryKey: ["reviews"],
    queryFn: () => merchantReviewsApi.list().then((r) => r.data),
    // Safety net alongside the socket-driven invalidation (useSocket →
    // review:moderated) so an admin hide/delete never needs a manual refresh here.
    staleTime: 0,
    refetchInterval: 20_000,
    refetchOnWindowFocus: true,
  });

  const list = (reviews as MerchantReview[] | undefined) ?? [];

  // Real aggregate stats computed from the fetched reviews.
  const stats = useMemo(() => {
    if (list.length === 0) {
      return { avg: 0, total: 0, distribution: [0, 0, 0, 0, 0] };
    }
    const sum = list.reduce((acc, r) => acc + r.rating, 0);
    const avg = sum / list.length;
    const distribution = [5, 4, 3, 2, 1].map(
      (star) => Math.round((list.filter((r) => r.rating === star).length / list.length) * 100)
    );
    return { avg, total: list.length, distribution };
  }, [list]);

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-brand-purple-700">Client Reviews</h1>
          <p className="text-sm text-gray-500">Manage your salon&apos;s reputation and engage with your community.</p>
        </div>
      </div>

      {/* Rating overview */}
      <div className="mb-6 rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Score */}
          <div className="flex flex-col items-center justify-center">
            <div className="flex items-center gap-2">
              <Star className="h-8 w-8 fill-yellow-400 text-yellow-400" />
              <span className="text-4xl font-bold text-gray-900">{stats.avg ? stats.avg.toFixed(1) : "0.0"}</span>
            </div>
            {stats.avg > 0 && <div className="flex mt-1"><StarRow rating={Math.round(stats.avg)} /></div>}
            <p className="mt-1 text-xs text-gray-400">Overall Rating Score</p>
            <p className="text-xs text-gray-400">Based on {stats.total} ratings</p>
          </div>

          {/* Distribution */}
          <div className="col-span-1 space-y-2">
            {[5, 4, 3, 2, 1].map((star, idx) => (
              <div key={star} className="flex items-center gap-2 text-sm">
                <span className="w-10 text-gray-500">{star} Star</span>
                <div className="flex-1 rounded-full bg-gray-100 h-2">
                  <div className="rounded-full bg-brand-magenta-500 h-2" style={{ width: `${stats.distribution[idx]}%` }} />
                </div>
                <span className="w-10 text-right text-gray-500">{stats.distribution[idx]}%</span>
              </div>
            ))}
          </div>

          {/* Elite status */}
          <div className="rounded-2xl border border-brand-purple-200 bg-brand-purple-50 p-4">
            <div className="flex items-center gap-2 mb-2 text-brand-purple-700">
              <ShieldCheck className="h-5 w-5" />
              <span className="font-bold">Verified Reputation</span>
            </div>
            <p className="text-xs text-gray-600">
              {stats.total > 0
                ? `${stats.total} verified booked-client review${stats.total === 1 ? "" : "s"} powering your marketplace rating.`
                : "No verified reviews yet. Every completed booking can earn one."}
            </p>
          </div>
        </div>
      </div>

      {/* Recent reviews */}
      <div className="flex items-center gap-3 mb-4">
        <h2 className="font-bold text-gray-900">Recent Activity</h2>
        <span className="rounded-full bg-gray-100 px-3 py-0.5 text-xs text-gray-500">Sorted by Newest</span>
      </div>

      {list.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center text-sm text-gray-400">
          No reviews yet. Reviews from completed bookings will appear here.
        </p>
      ) : (
        <div className="space-y-4">
          {list.map((r) => <ReviewCard key={r.id} review={r} />)}
        </div>
      )}
    </div>
  );
}
