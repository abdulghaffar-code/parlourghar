"use client";

import { useState, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageSquare,
  Ticket,
  MapPin,
  ChevronDown,
  Mail,
  Phone,
  Search,
  Clock,
  Headphones,
  CheckCircle,
  ArrowRight,
  Send,
  Shield,
  Loader2,
  Heart,
  HelpCircle,
  Calendar,
  CreditCard,
  User,
  BookOpen,
  X,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { supportApi } from "@/lib/api-client";
import { useGuestGuard } from "@/hooks/useGuestGuard";
import { LoginPromptModal } from "@/components/shared/LoginPromptModal";
import { useToastStore } from "@/store/toastStore";
import { cn } from "@/lib/utils";

/* ─────────────────────────────────────────────────────────────────────────────
   Data
   ───────────────────────────────────────────────────────────────────────────── */

const FAQ_CATEGORIES = [
  { id: "all", label: "All", icon: HelpCircle },
  { id: "bookings", label: "Bookings", icon: Calendar },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "account", label: "Account", icon: User },
  { id: "general", label: "General", icon: BookOpen },
] as const;

type FaqCategory = (typeof FAQ_CATEGORIES)[number]["id"];

interface FaqItem {
  id: number;
  q: string;
  a: string;
  category: FaqCategory;
}

const FAQS: FaqItem[] = [
  {
    id: 1,
    q: "What is your cancellation policy?",
    a: "You can cancel a booking up to 2 hours before the scheduled appointment at no charge. Cancellations made within 2 hours may incur a PKR 150 service fee. Simply go to 'My Appointments' and tap 'Cancel'.",
    category: "bookings",
  },
  {
    id: 2,
    q: "Do your partner salons have power backup for load-shedding?",
    a: "Yes! Reliability is our core promise. All 'ParlourGhar Verified' partner salons in Karachi are required to have industrial-grade UPS or generator backups to ensure your treatments are never interrupted by power outages.",
    category: "general",
  },
  {
    id: 3,
    q: "What payment methods are accepted?",
    a: "We support cash on service, JazzCash, Easypaisa, and major debit/credit cards at partner salons. No advance payment is required. You only pay after your service is complete.",
    category: "payments",
  },
  {
    id: 4,
    q: "How do I create a salon owner account?",
    a: "Tap 'Register Your Parlour' on the homepage, fill in your name, email, phone, and password. Once registered, you'll be guided through the onboarding process to set up your salon profile.",
    category: "account",
  },
  {
    id: 5,
    q: "Can I reschedule my appointment?",
    a: "Absolutely! You can reschedule up to 4 hours before your appointment from the 'My Appointments' page. Simply select the booking and choose 'Reschedule' to pick a new time slot.",
    category: "bookings",
  },
  {
    id: 6,
    q: "How long does verification take for salon owners?",
    a: "Our team typically reviews applications within 24-48 hours. You'll receive a notification the moment your salon is verified and goes live on the platform.",
    category: "account",
  },
  {
    id: 7,
    q: "Is there a refund if my stylist doesn't show up?",
    a: "We take reliability seriously. If your stylist doesn't show up, we'll refund any amount paid and give you PKR 200 credit for your next booking. This rarely happens as we monitor all appointments closely.",
    category: "payments",
  },
  {
    id: 8,
    q: "How do I leave a review?",
    a: "After completing a booking, head to the Reviews page from the navigation, pick the parlour you visited, rate it with stars, and write a short description. Your review appears instantly.",
    category: "general",
  },
];

const CONTACT_CHANNELS = [
  {
    icon: MessageSquare,
    label: "WhatsApp",
    detail: "+92 337 3096516",
    description: "Fastest way to reach us — usually within 15 minutes.",
    action: "Chat on WhatsApp",
    href: "https://wa.me/923373096516",
    variant: "whatsapp",
  },
  {
    icon: Mail,
    label: "Email",
    detail: "abdulghaffar15a@gmail.com",
    description: "Best for detailed questions — we reply within 24 hours.",
    action: "Send an Email",
    href: "mailto:abdulghaffar15a@gmail.com",
    variant: "email",
  },
  {
    icon: Ticket,
    label: "Support Ticket",
    detail: "Tracked from start to resolved",
    description: "Sign in and log a request below — we'll follow it through.",
    action: "Open a Ticket",
    href: "#",
    variant: "ticket",
  },
  {
    icon: Phone,
    label: "Phone",
    detail: "+92 337 3096516",
    description: "9 AM – 9 PM, every day of the week.",
    action: "Call Now",
    href: "tel:+923373096516",
    variant: "phone",
  },
];

const SUPPORT_STATS = [
  { icon: Headphones, value: "15 min", label: "Avg. Response Time" },
  { icon: Heart, value: "98%", label: "Client Satisfaction" },
  { icon: CheckCircle, value: "12K+", label: "Issues Resolved" },
];

/* ─────────────────────────────────────────────────────────────────────────────
   Variant styles
   ───────────────────────────────────────────────────────────────────────────── */

const CHANNEL_STYLES: Record<string, { gradient: string; iconBg: string; btnClass: string }> = {
  whatsapp: {
    gradient: "from-emerald-500 to-emerald-400",
    iconBg: "bg-emerald-100 text-emerald-600",
    btnClass: "bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/25",
  },
  email: {
    gradient: "from-[#B8536B] to-[#E8A5AE]",
    iconBg: "bg-[#B8536B]/10 text-[#B8536B]",
    btnClass: "bg-[#B8536B] hover:bg-[#A05A65] text-white shadow-[#B8536B]/25",
  },
  ticket: {
    gradient: "from-[#F6D6DB] to-[#E8C9B2]",
    iconBg: "bg-[#F6D6DB]/40 text-[#C08A68]",
    btnClass: "bg-[#2B1E20] hover:bg-[#1A1A1A] text-white shadow-[#2B1E20]/25",
  },
  phone: {
    gradient: "from-[#6B7280] to-[#9CA3AF]",
    iconBg: "bg-gray-100 text-gray-600",
    btnClass: "bg-gray-700 hover:bg-gray-800 text-white shadow-gray-700/25",
  },
};

/* ─────────────────────────────────────────────────────────────────────────────
   Component
   ───────────────────────────────────────────────────────────────────────────── */

const contactSchema = z.object({
  subject: z.string().min(3, "Please add a short subject"),
  message: z.string().min(10, "Please write at least 10 characters"),
});
type ContactFormValues = z.infer<typeof contactSchema>;

export function ContactUsClient() {
  const [activeCategory, setActiveCategory] = useState<FaqCategory>("all");
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sent, setSent] = useState(false);
  // Tracked separately from RHF's own isSubmitting: the actual ticket POST
  // happens inside requireAuth's callback, which onSubmit fires but doesn't
  // await — so RHF would mark the form "done submitting" the instant that
  // callback is *handed off*, not when the request it kicks off actually
  // finishes (and any failure in it would go unhandled/silent).
  const [submitting, setSubmitting] = useState(false);
  const messageRef = useRef<HTMLDivElement>(null);
  const { requireAuth, showLoginModal, closeLoginModal } = useGuestGuard();
  const pushToast = useToastStore((s) => s.push);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
  });

  const filteredFaqs = useMemo(() => {
    return FAQS.filter((faq) => {
      const matchesCategory = activeCategory === "all" || faq.category === activeCategory;
      const matchesSearch =
        searchQuery === "" ||
        faq.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
        faq.a.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery]);

  function onSubmit(values: ContactFormValues) {
    requireAuth(async () => {
      setSubmitting(true);
      try {
        await supportApi.createTicket({ subject: values.subject, message: values.message });
        setSent(true);
        reset();
      } catch (err: unknown) {
        const message =
          (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          "Couldn't send your message. Please try again.";
        pushToast({ variant: "error", title: "Message not sent", description: String(message) });
      } finally {
        setSubmitting(false);
      }
    });
  }

  /* ── Scroll to message form ── */
  const scrollToMessage = () => {
    messageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-[#FBF4F1]">
      {/* ═══════════════════════════════════════════════════════════════════
          HERO SECTION
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#B8536B] via-[#A05A65] to-[#8A4751] pb-32 pt-20">
        {/* Decorative background elements */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 h-[500px] w-[500px] rounded-full bg-white/5 blur-[100px]" />
          <div className="absolute -bottom-40 -left-40 h-[400px] w-[400px] rounded-full bg-[#F6D6DB]/10 blur-[100px]" />
          <div className="absolute top-1/3 left-1/4 h-[200px] w-[200px] rounded-full bg-[#E8A5AE]/20 blur-[80px]" />
          <motion.div
            animate={{ y: [0, -15, 0], opacity: [0.3, 0.8, 0.3] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-20 right-[15%] h-4 w-4 rounded-full bg-white/30 blur-sm"
          />
          <motion.div
            animate={{ y: [0, -10, 0], opacity: [0.2, 0.6, 0.2] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            className="absolute top-40 left-[10%] h-3 w-3 rounded-full bg-[#F6D6DB]/40 blur-sm"
          />
          <motion.div
            animate={{ y: [0, -12, 0], opacity: [0.2, 0.7, 0.2] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 2 }}
            className="absolute bottom-32 right-[20%] h-5 w-5 rounded-full bg-white/20 blur-sm"
          />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-1.5 text-sm font-medium text-white backdrop-blur-sm"
            >
              <Headphones className="h-4 w-4" />
              <span>We're here 9 AM – 9 PM • 7 days a week</span>
            </motion.div>

            {/* Heading */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl"
            >
              Contact{" "}
              <span className="bg-gradient-to-r from-[#F6D6DB] via-white to-[#F6D6DB] bg-clip-text text-transparent">
                Us
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mx-auto mt-4 max-w-xl text-base text-white/70"
            >
              Questions, feedback, or partnerships: reach out through your preferred
              channel and our team will get back to you shortly.
            </motion.p>

            {/* Search bar */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="mx-auto mt-8 max-w-xl"
            >
              <div className="group relative">
                <Search className="pointer-events-none absolute left-4 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-white/80 transition-colors group-focus-within:text-white" />
                <input
                  type="text"
                  aria-label="Search frequently asked questions"
                  placeholder="Search for answers..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-2xl border border-white/20 bg-white/10 py-4 pl-12 pr-4 text-sm text-white placeholder-white/50 backdrop-blur-sm transition-all focus:border-white/40 focus:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/20"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition-colors"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </motion.div>

            {/* Support Stats */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="mt-10 flex flex-wrap items-center justify-center gap-8"
            >
              {SUPPORT_STATS.map((stat) => (
                <div key={stat.label} className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 backdrop-blur-sm">
                    <stat.icon className="h-5 w-5 text-[#F6D6DB]" />
                  </div>
                  <div className="text-left">
                    <p className="text-lg font-bold text-white">{stat.value}</p>
                    <p className="text-xs text-white/60">{stat.label}</p>
                  </div>
                </div>
              ))}
            </motion.div>
          </div>
        </div>

        {/* Bottom fade */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#FBF4F1] to-transparent" />
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          MAIN CONTENT (overlapping the hero slightly)
          ═══════════════════════════════════════════════════════════════════ */}
      <div className="relative z-20 -mt-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* ── CONTACT CHANNELS ── */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CONTACT_CHANNELS.map((channel, i) => {
            const styles = CHANNEL_STYLES[channel.variant];
            const ChannelTag = channel.href === "#" ? "button" : motion.a;
            const channelProps =
              channel.href === "#"
                ? { onClick: scrollToMessage }
                : {
                    href: channel.href,
                    target: "_blank",
                    rel: "noopener noreferrer",
                  };

            return (
              <motion.div
                key={channel.label}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 * i }}
                whileHover={{ y: -3 }}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition-shadow duration-300 hover:shadow-lg hover:shadow-black/5"
              >
                <div className="flex items-center gap-3.5">
                  <div className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl", styles.iconBg)}>
                    <channel.icon className="h-5.5 w-5.5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-[#2B1E20]">{channel.label}</h3>
                    <p className="truncate text-xs font-medium text-gray-400">{channel.detail}</p>
                  </div>
                </div>

                <p className="mt-4 flex-1 text-sm leading-relaxed text-gray-500">{channel.description}</p>

                <ChannelTag
                  {...(channelProps as Record<string, unknown>)}
                  className={cn(
                    "mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all group-hover:gap-2.5",
                    styles.btnClass
                  )}
                >
                  {channel.action}
                  <ArrowRight className="h-3.5 w-3.5" />
                </ChannelTag>
              </motion.div>
            );
          })}
        </section>

        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-5">
          {/* ── LEFT: FAQ ── */}
          <div className="lg:col-span-3">
            {/* ── FAQ Categories ── */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <h2 className="text-2xl font-bold text-[#2B1E20]">
                Frequently Asked Questions
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Everything you need to know about ParlourGhar
              </p>

              {/* Category pills */}
              <div className="mt-6 flex flex-wrap gap-2">
                {FAQ_CATEGORIES.map((cat) => {
                  const isActive = activeCategory === cat.id;
                  const Icon = cat.icon;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setActiveCategory(cat.id)}
                      aria-pressed={isActive}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200",
                        isActive
                          ? "bg-[#B8536B] text-white shadow-md shadow-[#B8536B]/20"
                          : "bg-white text-gray-600 hover:bg-[#F6D6DB]/30 hover:text-[#B8536B] border border-gray-200"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </motion.div>

            {/* ── FAQ Accordion ── */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mt-6 space-y-2"
            >
              {filteredFaqs.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 bg-white px-6 py-16 text-center">
                  <Search className="h-10 w-10 text-gray-300" />
                  <p className="mt-3 font-semibold text-gray-500">No matching questions</p>
                  <p className="mt-1 text-sm text-gray-400">
                    Try a different search or category
                  </p>
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setActiveCategory("all");
                    }}
                    className="mt-4 text-sm font-medium text-[#B8536B] underline underline-offset-2 hover:text-[#A05A65]"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                filteredFaqs.map((faq) => {
                  const isOpen = openFaq === faq.id;
                  return (
                    <div
                      key={faq.id}
                      className={cn(
                        "overflow-hidden rounded-xl border bg-white transition-all duration-300",
                        isOpen
                          ? "border-[#B8536B]/30 shadow-md shadow-[#B8536B]/5"
                          : "border-gray-100 hover:border-gray-200 hover:shadow-sm"
                      )}
                    >
                      <button
                        onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                        aria-expanded={isOpen}
                        aria-controls={`faq-answer-${faq.id}`}
                        className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={cn(
                              "mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white",
                              isOpen ? "bg-[#B8536B]" : "bg-gray-200 text-gray-500"
                            )}
                          >
                            ?
                          </span>
                          <span
                            className={cn(
                              "text-sm font-medium leading-relaxed transition-colors",
                              isOpen ? "text-[#B8536B]" : "text-gray-800"
                            )}
                          >
                            {faq.q}
                          </span>
                        </div>
                        <motion.div
                          animate={{ rotate: isOpen ? 180 : 0 }}
                          transition={{ duration: 0.3 }}
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors",
                            isOpen
                              ? "bg-[#B8536B]/10 text-[#B8536B]"
                              : "bg-gray-100 text-gray-400"
                          )}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </motion.div>
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            key={`answer-${faq.id}`}
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                            className="overflow-hidden"
                          >
                            <div
                              id={`faq-answer-${faq.id}`}
                              className="border-t border-gray-100 px-6 pb-5 pt-4"
                            >
                              <div className="flex gap-3">
                                <div className="mt-0.5 h-1.5 w-1.5 rounded-full bg-[#B8536B]/40 shrink-0" />
                                <p className="text-sm leading-relaxed text-gray-600">{faq.a}</p>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })
              )}
            </motion.div>

            {/* Still need help CTA */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="mt-8 rounded-2xl border border-[#F6D6DB]/40 bg-gradient-to-br from-[#F6D6DB]/20 to-white p-6 text-center"
            >
              <HelpCircle className="mx-auto h-8 w-8 text-[#B8536B]/40" />
              <p className="mt-2 font-semibold text-gray-800">Still need help?</p>
              <p className="mt-1 text-sm text-gray-500">
                Our support team is just a message away
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <a
                  href="https://wa.me/923373096516"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-emerald-600 hover:shadow-lg hover:shadow-emerald-500/20"
                >
                  <MessageSquare className="h-4 w-4" />
                  WhatsApp Chat
                </a>
                <a
                  href="mailto:abdulghaffar15a@gmail.com"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#B8536B]/30 bg-white px-5 py-2.5 text-sm font-semibold text-[#B8536B] transition-all hover:bg-[#B8536B]/5 hover:border-[#B8536B]/50"
                >
                  <Mail className="h-4 w-4" />
                  Email Us
                </a>
              </div>
            </motion.div>
          </div>

          {/* ── RIGHT: Message form + Office ── */}
          <div className="lg:col-span-2 space-y-6" ref={messageRef}>
            {/* ── Message Form ── */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="rounded-2xl bg-white p-6 shadow-lg shadow-black/5 border border-gray-100"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#B8536B]/10 to-[#E8A5AE]/10">
                  <Send className="h-5 w-5 text-[#E8A5AE]" />
                </div>
                <div>
                  <h3 className="font-bold text-[#2B1E20]">Send Us a Message</h3>
                  <p className="text-xs text-gray-500">
                    We'll get back to you within 24 hours
                  </p>
                </div>
              </div>

              {sent ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="rounded-xl bg-gradient-to-br from-emerald-50 to-green-50 px-4 py-8 text-center"
                >
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
                    <CheckCircle className="h-7 w-7 text-emerald-600" />
                  </div>
                  <p className="mt-3 font-bold text-emerald-800">Message Sent!</p>
                  <p className="mt-1 text-sm text-emerald-600">
                    Our team will reach out to you shortly.
                  </p>
                  <button
                    onClick={() => setSent(false)}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
                  >
                    Send another message
                  </button>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-gray-700 uppercase tracking-wide">
                      Subject
                    </label>
                    <input
                      {...register("subject")}
                      placeholder="e.g. Help with my booking"
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-700 transition-all focus:border-[#B8536B]/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B8536B]/10"
                    />
                    {errors.subject && (
                      <p className="mt-1 text-xs text-red-500">{errors.subject.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-gray-700 uppercase tracking-wide">
                      Message
                    </label>
                    <textarea
                      {...register("message")}
                      rows={5}
                      placeholder="How can we help you? Tell us a little about your issue or question..."
                      className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm transition-all focus:border-[#B8536B]/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B8536B]/10 placeholder:text-gray-400"
                    />
                    {errors.message && (
                      <p className="mt-1 text-xs text-red-500">{errors.message.message}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="group relative inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] px-6 py-3 text-sm font-semibold text-white transition-all hover:from-[#A05A65] hover:to-[#B8536B] hover:shadow-lg hover:shadow-[#B8536B]/20 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        Send Message
                      </>
                    )}
                  </button>
                  <p className="text-center text-[11px] text-gray-400">
                    Sign in to create a tracked support ticket.
                  </p>
                </form>
              )}
            </motion.div>

            {/* ── Office Location ── */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="rounded-2xl bg-white p-6 shadow-lg shadow-black/5 border border-gray-100"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F6D6DB]/40">
                  <MapPin className="h-5 w-5 text-[#C08A68]" />
                </div>
                <div>
                  <h3 className="font-bold text-[#2B1E20]">Visit Our Office</h3>
                  <p className="text-xs text-gray-500">We'd love to hear from you</p>
                </div>
              </div>

              {/* Map placeholder */}
              <div className="relative mb-4 h-36 w-full overflow-hidden rounded-xl bg-gradient-to-br from-[#F6D6DB]/30 to-[#B8536B]/10">
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <MapPin className="mx-auto h-8 w-8 text-[#B8536B]/60" />
                    <p className="mt-1 text-xs font-medium text-gray-500">
                      Clifton Block 4, Karachi
                    </p>
                  </div>
                </div>
                {/* Decorative grid lines */}
                <div className="absolute inset-0 opacity-[0.04]">
                  <div className="h-full w-full" style={{
                    backgroundImage: `linear-gradient(#2B1E20 1px, transparent 1px), linear-gradient(90deg, #2B1E20 1px, transparent 1px)`,
                    backgroundSize: '30px 30px'
                  }} />
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center gap-3 text-sm">
                  <MapPin className="h-4 w-4 text-[#B8536B]" />
                  <span className="text-gray-600">
                    Suite 201, Business Bay, <br />
                    Clifton Block 4, Karachi
                  </span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Clock className="h-4 w-4 text-[#B8536B]" />
                  <span className="text-gray-600">
                    Mon – Sun: 9:00 AM – 9:00 PM
                  </span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Mail className="h-4 w-4 text-[#B8536B]" />
                  <a
                    href="mailto:abdulghaffar15a@gmail.com"
                    className="text-gray-600 hover:text-[#B8536B] transition-colors"
                  >
                    abdulghaffar15a@gmail.com
                  </a>
                </div>
              </div>

              {/* Trust badge */}
              <div className="mt-5 flex items-center gap-2 rounded-xl bg-[#FBF4F1] px-4 py-3">
                <Shield className="h-5 w-5 text-emerald-500" />
                <div>
                  <p className="text-xs font-semibold text-gray-700">Verified Support</p>
                  <p className="text-[11px] text-gray-500">
                    All inquiries responded within 24 hours
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Login prompt for guests sending a message */}
      <LoginPromptModal
        open={showLoginModal}
        onClose={closeLoginModal}
        redirectTo="/contact-us"
      />

      {/* ── Bottom spacing ── */}
      <div className="h-16" />
    </div>
  );
}
