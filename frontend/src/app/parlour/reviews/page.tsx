"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, Star } from "lucide-react";
import { merchantReviewsApi } from "@/lib/api-client";
import { getInitials, timeAgo } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { MerchantReview } from "@/types/parlour";

const MOCK_REVIEWS: MerchantReview[] = [
  { id: "1", clientId: "c1", clientName: "Nisha Malik", salonId: "s1", rating: 5, comment: "The traditional bridal mehendi work done by Sana was absolute perfection. The henna dye developed a rich dark mahogany shade within 24 hours. Highly recommended salon!", merchantReply: "Thank you Nisha! We loved styling you for your big day.", createdAt: new Date(Date.now() - 2*24*60*60*1000).toISOString() },
  { id: "2", clientId: "c2", clientName: "Zara Ahmed", salonId: "s1", rating: 4, comment: "Very good experience with the facial scrub. Deducting one star only because the parking outside was slightly tight on a Saturday afternoon.", merchantReply: undefined, createdAt: new Date(Date.now() - 5*24*60*60*1000).toISOString() },
];

const STAR_DIST = [
  { star: 5, pct: 92 }, { star: 4, pct: 6 }, { star: 3, pct: 1 }, { star: 2, pct: 1 }, { star: 1, pct: 0 },
];

function StarRow({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-1">
      {[1,2,3,4,5].map((i) => (
        <Star key={i} className={`h-4 w-4 ${i <= rating ? "fill-yellow-400 text-yellow-400" : "text-gray-200"}`} />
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
    onSuccess: () => { setReplying(false); qc.invalidateQueries({ queryKey: ["reviews"] }); },
  });

  return (
    <div className="rounded-2xl border bg-white p-5">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-purple-100 text-sm font-bold text-brand-purple-700">
            {getInitials(review.clientName ?? "U")}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-gray-900">{review.clientName}</span>
              <span className="rounded-full border border-brand-purple-300 px-2 py-0.5 text-[10px] font-semibold text-brand-purple-600">
                ✓ VERIFIED BOOKING
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <StarRow rating={review.rating} />
              <span className="text-xs text-gray-400">· {timeAgo(review.createdAt)}</span>
            </div>
          </div>
        </div>
        <button className="text-gray-400">···</button>
      </div>

      <p className="text-sm text-gray-700 mb-3">&ldquo;{review.comment}&rdquo;</p>

      {review.merchantReply ? (
        <div className="ml-4 border-l-4 border-brand-purple-200 pl-4 py-2 rounded-r-xl bg-gray-50">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wide text-brand-purple-500">↩ MERCHANT REPLY</span>
            <button onClick={() => setReplying(true)} className="text-xs text-brand-purple-600 hover:underline flex items-center gap-1">
              ✏ Edit Reply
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
            <Button variant="secondary" size="sm" onClick={() => setReplying(false)}>Discard</Button>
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
    placeholderData: MOCK_REVIEWS,
  });

  const list = (reviews as MerchantReview[] | undefined) ?? MOCK_REVIEWS;

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-purple-700">Client Reviews</h1>
          <p className="text-sm text-gray-500">Manage your salon&apos;s reputation and engage with your community.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">≡ Filter</Button>
          <Button variant="outline" size="sm">↓ Export Data</Button>
        </div>
      </div>

      {/* Rating overview */}
      <div className="mb-6 rounded-2xl border bg-white p-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Score */}
          <div className="flex flex-col items-center justify-center">
            <div className="flex items-center gap-2">
              <Star className="h-8 w-8 fill-yellow-400 text-yellow-400" />
              <span className="text-4xl font-bold text-gray-900">4.9</span>
            </div>
            <div className="flex mt-1"><StarRow rating={5} /></div>
            <p className="mt-1 text-xs text-gray-400">Overall Rating Score</p>
            <p className="text-xs text-gray-400">Based on 240 ratings</p>
          </div>

          {/* Distribution */}
          <div className="col-span-1 space-y-2">
            {STAR_DIST.map(({ star, pct }) => (
              <div key={star} className="flex items-center gap-2 text-sm">
                <span className="w-10 text-gray-500">{star} Star</span>
                <div className="flex-1 rounded-full bg-gray-100 h-2">
                  <div className="rounded-full bg-brand-magenta-500 h-2" style={{ width: `${pct}%` }} />
                </div>
                <span className="w-10 text-right text-gray-500">{pct}%</span>
              </div>
            ))}
          </div>

          {/* Elite status */}
          <div className="rounded-2xl border border-brand-purple-200 bg-brand-purple-50 p-4">
            <div className="flex items-center gap-2 mb-2 text-brand-purple-700">
              <ShieldCheck className="h-5 w-5" />
              <span className="font-bold">Elite Merchant</span>
            </div>
            <p className="font-semibold text-gray-900 text-sm mb-1">240 Verified Booked Client Reviews.</p>
            <p className="text-xs text-gray-600">
              Maintaining <span className="font-semibold text-brand-magenta-500">top 5% status</span> in Clifton/DHA district. Your response rate is 98%—keep it up!
            </p>
          </div>
        </div>
      </div>

      {/* Recent reviews */}
      <div className="flex items-center gap-3 mb-4">
        <h2 className="font-bold text-gray-900">Recent Activity</h2>
        <span className="rounded-full bg-gray-100 px-3 py-0.5 text-xs text-gray-500">Sorted by Newest</span>
      </div>

      <div className="space-y-4">
        {list.map((r) => <ReviewCard key={r.id} review={r} />)}
      </div>

      {/* Pagination */}
      <div className="mt-6 flex items-center justify-center gap-1">
        {["‹", "1", "2", "3", "…", "12", "›"].map((p, i) => (
          <button key={i} className={`h-8 min-w-[2rem] rounded-lg text-sm font-medium transition-colors ${p === "1" ? "bg-brand-purple-600 text-white" : "border text-gray-600 hover:bg-gray-50"}`}>
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}
