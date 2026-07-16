export type UserRole = "CLIENT" | "SALON_OWNER";
export type OnboardingStatus = "DRAFT" | "PENDING_REVIEW" | "APPROVED" | "REJECTED";
export type BookingStatus = "PENDING" | "CONFIRMED" | "AWAITING_SLOT" | "COMPLETED" | "CANCELLED";
export type StaffStatus = "OCCUPIED" | "AVAILABLE" | "ON_BREAK";

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  avatarUrl?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface Salon {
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

export interface Service {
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
  createdAt: string;
}

export interface Review {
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
  monthlyEarnings: number;
  earningsChange: number;
  sittingsCompleted: number;
  upcomingToday: number;
  nextSlotTime?: string;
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

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}
