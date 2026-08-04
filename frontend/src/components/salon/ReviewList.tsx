import { RatingStars } from "@/components/shared/RatingStars";
import Image from "next/image";
import { formatDate } from "@/lib/utils";
import type { Review } from "@/types";

interface ReviewListProps {
  reviews: Review[];
  averageRating: number;
}

export function ReviewList({ reviews, averageRating }: ReviewListProps) {
  return (
    <div className="rounded-2xl border bg-white p-6">
      <h3 className="mb-1 text-lg font-bold text-gray-900">
        Client Reviews ({averageRating.toFixed(1)}/5)
      </h3>

      {reviews.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          No reviews yet. Be the first to book and review!
        </p>
      ) : (
        <div className="mt-4 space-y-5">
          {reviews.map((review) => (
            <div key={review.id} className="border-t pt-4 first:border-t-0 first:pt-0">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  {review.clientAvatar ? (
                    <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full">
                      <Image
                        src={review.clientAvatar}
                        alt={review.clientName}
                        fill
                        sizes="32px"
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-purple-100 text-xs font-bold text-brand-purple-700">
                      {review.clientName.charAt(0)}
                    </div>
                  )}
                  <p className="font-medium text-gray-900">{review.clientName}</p>
                </div>
                <RatingStars rating={review.rating} size="sm" />
              </div>

              <p className="mt-2 text-sm text-gray-700">{review.comment}</p>

              {review.merchantReply && (
                <div className="mt-3 rounded-lg bg-brand-purple-50 px-4 py-3">
                  <p className="text-xs font-semibold text-brand-purple-700">Salon reply:</p>
                  <p className="mt-1 text-xs text-gray-600">{review.merchantReply}</p>
                </div>
              )}

              <p className="mt-2 text-xs text-muted-foreground">
                {formatDate(review.createdAt)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
