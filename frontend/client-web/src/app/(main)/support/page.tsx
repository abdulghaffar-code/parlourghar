"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MessageSquare, Ticket, MapPin, ChevronDown, ChevronUp, Star } from "lucide-react";
import { reviewSchema, type ReviewFormValues } from "@/lib/validators/booking";
import { supportApi } from "@/lib/api-client";
import { RatingStars } from "@/components/shared/RatingStars";

const FAQS = [
  {
    q: "What is your cancellation policy?",
    a: "You can cancel a booking up to 2 hours before the scheduled appointment at no charge. Cancellations made within 2 hours may incur a PKR 150 service fee.",
  },
  {
    q: "Do your partner salons have load-shedding power backup?",
    a: "Yes! Reliability is our core promise. All 'ParlourGhar Verified' partner salons in Karachi are required to have industrial-grade UPS or generator backups to ensure your treatments are never interrupted by power outages.",
  },
  {
    q: "What payment methods are accepted in Karachi?",
    a: "We support cash on service, JazzCash, Easypaisa, and major debit/credit cards at partner salons. No advance payment is required.",
  },
];

export default function SupportPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [rating, setRating] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
  });

  async function onSubmit(values: ReviewFormValues) {
    await supportApi.submitFeedback({ rating, comment: values.comment });
    setSubmitted(true);
    reset();
    setRating(0);
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-brand-purple-600">
            Support &amp; Feedback
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            How can we help you today? Rate your recent services or get in touch with our
            Karachi-based support team.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Left — forms */}
          <div className="lg:col-span-2 space-y-6">
            {/* Rate your experience */}
            <div className="rounded-2xl border bg-white p-6">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-brand-purple-600">
                <Star className="h-5 w-5 fill-brand-magenta-500 text-brand-magenta-500" />
                Rate Your Experience
              </h2>

              {submitted ? (
                <div className="rounded-xl bg-green-50 px-4 py-6 text-center text-green-700">
                  <p className="font-semibold">Thank you for your review!</p>
                  <p className="mt-1 text-sm">Your feedback helps improve Karachi's beauty standards.</p>
                  <button
                    onClick={() => setSubmitted(false)}
                    className="mt-4 text-sm font-medium underline"
                  >
                    Submit another review
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    {/* Service selector */}
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Select Service
                      </label>
                      <select
                        {...register("serviceId")}
                        className="w-full rounded-xl border px-3 py-2.5 text-sm focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
                      >
                        <option value="">Select a service</option>
                        <option value="s1">Keratin Treatment (12 Oct)</option>
                        <option value="s2">HydraFacial (05 Nov)</option>
                        <option value="s3">Bridal Mehendi (20 Nov)</option>
                      </select>
                    </div>

                    {/* Star rating */}
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Your Rating
                      </label>
                      <div className="flex h-10 items-center">
                        <RatingStars
                          rating={rating}
                          size="lg"
                          interactive
                          onRate={setRating}
                        />
                      </div>
                      {rating === 0 && errors.rating && (
                        <p className="mt-1 text-xs text-red-500">Please rate your experience</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Tell us about your experience with the stylist
                    </label>
                    <textarea
                      {...register("comment")}
                      rows={4}
                      placeholder="Share details about the service quality, cleanliness, and stylist behavior…"
                      className="w-full resize-none rounded-xl border px-4 py-3 text-sm focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
                    />
                    {errors.comment && (
                      <p className="mt-1 text-xs text-red-500">{errors.comment.message}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || rating === 0}
                    className="flex items-center gap-2 rounded-xl bg-brand-magenta-500 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-magenta-600 disabled:opacity-60"
                  >
                    Post Review to Profile
                    <span>▶</span>
                  </button>
                </form>
              )}
            </div>

            {/* FAQ */}
            <div>
              <h2 className="mb-4 text-lg font-bold text-brand-purple-600">
                Frequently Asked Questions
              </h2>
              <div className="space-y-2">
                {FAQS.map((faq, i) => (
                  <div key={i} className="overflow-hidden rounded-xl border bg-white">
                    <button
                      onClick={() => setOpenFaq(openFaq === i ? null : i)}
                      className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-medium text-gray-800"
                    >
                      {faq.q}
                      {openFaq === i ? (
                        <ChevronUp className="h-4 w-4 shrink-0 text-gray-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 text-gray-400" />
                      )}
                    </button>
                    {openFaq === i && (
                      <div className="border-t px-5 pb-4 pt-3 text-sm text-gray-600">
                        {faq.a}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* HQ location */}
            <div className="rounded-2xl border bg-gray-100 px-6 py-12 text-center">
              <div className="inline-flex items-center gap-2 rounded-full border bg-white px-5 py-2 text-sm font-semibold text-brand-magenta-500">
                <MapPin className="h-4 w-4" />
                HQ: Clifton Block 4, Karachi
              </div>
            </div>
          </div>

          {/* Right — urgent help */}
          <div>
            <div className="sticky top-24 rounded-2xl bg-brand-purple-600 p-6 text-white">
              <h3 className="mb-2 font-bold text-lg">Need urgent help?</h3>
              <p className="mb-5 text-sm text-white/75">
                Our support heroes are available from 9 AM to 9 PM, Monday through
                Sunday.
              </p>

              <div className="space-y-3">
                <a
                  href="https://wa.me/922134567890"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded-xl bg-green-500 px-4 py-3 text-sm font-semibold text-white hover:bg-green-600"
                >
                  <MessageSquare className="h-4 w-4" />
                  Contact Help Desk via WhatsApp
                </a>
                <button className="flex items-center gap-2 rounded-xl bg-white/20 px-4 py-3 text-sm font-semibold text-white hover:bg-white/30">
                  <Ticket className="h-4 w-4" />
                  Generate Support Ticket
                </button>
              </div>

              <div className="mt-5 flex items-center gap-3 border-t border-white/20 pt-5">
                <div className="h-9 w-9 overflow-hidden rounded-full bg-white/20">
                  {/* Placeholder avatar */}
                </div>
                <div>
                  <p className="text-xs font-semibold">Average Response Time</p>
                  <p className="text-xs text-white/70">Less than 5 minutes</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
