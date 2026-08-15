// Merchant-dashboard-shaped types (flat fields, as returned by /merchant-dashboard/* and
// /staff, /payouts endpoints) -- distinct from the client-facing nested shapes in ./index.ts
// (same backend entities, different UI-facing projection).
import type { BookingStatus, OnboardingStatus } from "./index";

export type StaffStatus = "OCCUPIED" | "AVAILABLE" | "ON_BREAK";

export interface ParlourSalon {
  id: string;
  slug: string;
  name: string;
  area: string;
  address: string;
  ownerId: string;
  ownerName?: string;
  whatsapp?: string;
  contactEmail?: string;
  onboardingStep: number;
  onboardingStatus: OnboardingStatus;
  isAcceptingBookings: boolean;
  isEmergencyShutdown: boolean;
  rating: number;
  totalReviews: number;
  logoUrl?: string;
  coverBannerUrl?: string;
  isVerified: boolean;
}

export interface ParlourService {
  id: string;
  salonId: string;
  name: string;
  description: string;
  category: string;
  durationMins: number;
  price: number;
  promoPercent?: number;
}

export interface Staff {
  id: string;
  salonId: string;
  name: string;
  title: string;
  avatarUrl?: string;
  status: StaffStatus;
  currentBookingId?: string;
}

export interface StaffSchedule {
  id: string;
  staffId: string;
  date: string;
  startTime: string;
  endTime: string;
  taskType: string;
  bookingId?: string;
}

export interface Booking {
  id: string;
  bookingRef: string;
  clientId: string;
  clientName?: string;
  clientPhone?: string;
  salonId: string;
  stylistId?: string;
  stylistName?: string;
  slotTime: string;
  status: BookingStatus;
  notes?: string;
  subtotal: number;
  serviceFee: number;
  discount: number;
  total: number;
  serviceNames?: string[];
  // Shared across every person's Booking row created from one multi-person
  // wizard submission — lets the dashboard render them as one grouped card.
  groupId?: string;
  createdAt: string;
}

export interface ParlourOffer {
  id: string;
  salonId: string;
  title: string;
  description: string;
  couponCode: string;
  discountPercent: number;
  originalPrice: number;
  discountedPrice: number;
  durationMins: number;
  expiresAt: string;
  imageUrl: string;
  badge?: string;
  createdAt: string;
}

export interface MerchantReview {
  id: string;
  clientId: string;
  clientName?: string;
  salonId: string;
  rating: number;
  comment: string;
  merchantReply?: string;
  createdAt: string;
}

export interface PayoutSettings {
  id: string;
  salonId: string;
  codEnabled: boolean;
  bankName?: string;
  accountNumber?: string;
}

export interface PlatformAlert {
  id: string;
  salonId: string;
  type: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface DashboardStats {
  salonName?: string | null;
  ownerName?: string | null;
  isAcceptingBookings: boolean;
  monthlyEarnings: number;
  earningsChange: number;
  sittingsCompleted: number;
  upcomingToday: number;
  nextSlotTime?: string | null;
  overallRating: number;
  totalReviews: number;
}

export interface ClientRecord {
  id: string;
  name: string;
  email: string;
  phone?: string;
  area?: string;
  bookingCount: number;
  standing: "ACTIVE" | "SUSPENDED";
  lastBookingAt?: string;
}
