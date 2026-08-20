import type { Metadata } from "next";
import Link from "next/link";
import {
  Search, CalendarCheck, Star, ShieldCheck, Wallet, Zap, Bell,
  Store, FileCheck, Rocket, PlayCircle, MapPin, Clock, Wand2, ArrowRight,
} from "lucide-react";

export const metadata: Metadata = {
  title: "How to Use",
  description:
    "A step-by-step guide to booking a salon appointment on Findparlour, and to listing your own parlour and managing bookings as a salon owner.",
  alternates: { canonical: "/how-to-use" },
};

const CLIENT_STEPS = [
  {
    icon: Search,
    title: "1. Find a Parlour",
    text: "Browse verified salons near you by area, or use the live Map View to see who's open and available around your location.",
  },
  {
    icon: CalendarCheck,
    title: "2. Choose & Book",
    text: "Pick your services, select a date and time slot, add extra people if needed, and send your booking request in a few taps.",
  },
  {
    icon: Bell,
    title: "3. Get Confirmed",
    text: "The salon reviews your request and accepts it. You get an instant notification the moment your appointment is confirmed.",
  },
  {
    icon: Wand2,
    title: "4. Get Glam-Ready",
    text: "Visit the salon at your slot, enjoy your treatment, and pay right there. Then leave a review to help others choose.",
  },
];

const BENEFITS = [
  { icon: ShieldCheck, title: "Verified Salons Only", text: "Every partner parlour is checked for quality and hygiene before it goes live." },
  { icon: Wallet, title: "Pay at the Salon", text: "No upfront payment, ever. Book for free and pay only after your service." },
  { icon: Zap, title: "Backup-Generator Filter", text: "Filter for salons with power backup so load-shedding never ruins your appointment." },
  { icon: Clock, title: "Real-Time Availability", text: "See who's open right now and grab instant slots. No phone calls or waiting." },
  { icon: Bell, title: "Live Updates", text: "Get notified the instant a salon accepts, updates, or is running behind on your booking." },
  { icon: Star, title: "Honest Reviews", text: "Read verified reviews from real customers and share your own after every visit." },
];

const PARTNER_STEPS = [
  {
    icon: Store,
    title: "1. Create a Salon Owner Account",
    text: "Register as a Salon Owner in seconds, with just your name, email, phone, and a password.",
  },
  {
    icon: FileCheck,
    title: "2. Complete Onboarding",
    text: "Add your salon details, portfolio photos, working hours, and service menu with prices.",
  },
  {
    icon: ShieldCheck,
    title: "3. Get Verified",
    text: "Our team reviews your application. Once approved, your salon goes live and starts appearing in customer searches.",
  },
  {
    icon: Rocket,
    title: "4. Start Accepting Bookings",
    text: "Manage bookings, services, staff, offers, and reviews from your dashboard, and get paid at the salon.",
  },
];

// HowTo JSON-LD — this page's client steps are genuinely a numbered
// how-to guide, so it's a real fit for Google's HowTo rich result (unlike
// forcing FAQPage markup onto content that isn't actually Q&A).
const howToJsonLd = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  name: "How to Book a Beauty Parlour on Findparlour",
  description: "Step-by-step guide to finding and booking a verified beauty parlour or salon in Karachi.",
  step: CLIENT_STEPS.map((s) => ({
    "@type": "HowToStep",
    name: s.title.replace(/^\d+\.\s*/, ""),
    text: s.text,
  })),
};

export default function HowToUsePage() {
  return (
    <div className="min-h-screen bg-[#FBF4F1]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd).replace(/</g, "\\u003c") }}
      />
      {/* ── Hero ── */}
      <div className="relative overflow-hidden bg-gradient-to-br from-brand-purple-700 via-brand-purple-600 to-brand-purple-500 py-20 text-center">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-white/5 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-brand-magenta-300/10 blur-[100px]" />
        <div className="relative">
          <span className="mx-auto mb-4 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold text-white">
            Your Guide to Findparlour
          </span>
          <h1 className="text-4xl font-extrabold text-white sm:text-5xl">How to Use Findparlour</h1>
          <p className="mx-auto mt-4 max-w-2xl px-4 text-base text-white/80">
            Findparlour connects you with Karachi&apos;s finest verified salons. Book premium
            beauty services in minutes, or grow your parlour by joining our platform. Here&apos;s
            everything you need to know.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        {/* ── For customers ── */}
        <section>
          <div className="text-center">
            <h2 className="text-2xl font-bold text-brand-purple-700 sm:text-3xl">
              Booking a Service: Step by Step
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-gray-600">
              Getting an appointment at a top salon takes less than two minutes.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {CLIENT_STEPS.map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="flex h-full flex-col rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-brand-purple-900/5"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-purple-50">
                  <Icon className="h-6 w-6 text-brand-purple-600" />
                </span>
                <h3 className="mt-4 font-bold text-gray-900">{title}</h3>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-gray-600">{text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Video tutorial (placeholder to embed later) ── */}
        <section className="mt-20">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-brand-purple-700 sm:text-3xl">
              Watch the Quick Tutorial
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-gray-600">
              A short walkthrough of how to find a parlour and book your first appointment.
            </p>
          </div>

          <div className="mx-auto mt-8 max-w-3xl">
            <div className="group relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl border border-brand-purple-100 bg-gradient-to-br from-brand-purple-100 to-brand-magenta-50">
              {/* Replace this block with an <iframe> / <video> once the tutorial is ready */}
              <div className="flex flex-col items-center text-center">
                <PlayCircle className="h-16 w-16 text-brand-purple-500 transition-transform group-hover:scale-110" />
                <p className="mt-3 font-semibold text-brand-purple-700">Video coming soon</p>
                <p className="mt-1 text-sm text-gray-500">The tutorial will be added here shortly.</p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Benefits ── */}
        <section className="mt-20">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-brand-purple-700 sm:text-3xl">
              Why Use Findparlour?
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-gray-600">
              Built to make beauty bookings effortless, reliable, and stress-free.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex h-full gap-4 rounded-2xl bg-brand-purple-50/60 p-6 transition-colors duration-300 hover:bg-brand-purple-50">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-magenta-500 shadow-sm">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-bold text-gray-900">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-gray-600">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── For parlour owners ── */}
        <section className="mt-20 rounded-3xl bg-gray-900 px-6 py-14 sm:px-12">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold text-white">
              <Store className="h-3.5 w-3.5" /> For Salon Owners
            </span>
            <h2 className="mt-4 text-2xl font-bold text-white sm:text-3xl">
              Register Your Parlour
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-gray-300">
              List your salon on Findparlour and start receiving bookings from customers across
              Karachi, with no setup fees and no commission upfront.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PARTNER_STEPS.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex h-full flex-col rounded-2xl bg-white/5 p-6 ring-1 ring-white/10 transition-colors duration-300 hover:bg-white/[0.08]">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-magenta-500/20 text-brand-magenta-300">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-bold text-white">{title}</h3>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-gray-400">{text}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link
              href="/parlour/onboarding/basic-info"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-magenta-500 px-8 py-3 font-semibold text-white transition-colors hover:bg-brand-magenta-600"
            >
              <Store className="h-4 w-4" />
              Register Your Parlour
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* ── Final CTA ── */}
        <section className="mt-16 rounded-2xl bg-brand-purple-50 p-8 text-center">
          <h3 className="text-xl font-bold text-brand-purple-700">
            Ready to experience Karachi&apos;s best beauty services?
          </h3>
          <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/find-parlour"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-magenta-500 px-8 py-3 font-semibold text-white hover:bg-brand-magenta-600"
            >
              <MapPin className="h-4 w-4" />
              Find a Parlour
            </Link>
            <Link
              href="/register"
              className="rounded-xl border border-brand-purple-500 px-8 py-3 font-semibold text-brand-purple-600 hover:bg-brand-purple-100"
            >
              Create Free Account
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
