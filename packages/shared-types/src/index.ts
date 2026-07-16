// Shared TypeScript types used across client-web, api, and future apps.
// Import from "@parlourghar/shared-types"

export type UserRole = "CLIENT" | "SALON_OWNER" | "ADMIN" | "SUPER_ADMIN";
export type OnboardingStatus = "DRAFT" | "PENDING_REVIEW" | "APPROVED" | "REJECTED";
export type BookingStatus = "PENDING" | "CONFIRMED" | "AWAITING_SLOT" | "COMPLETED" | "CANCELLED";
export type TicketStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED";

export interface ApiUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  area?: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface ApiSalon {
  id: string;
  slug: string;
  name: string;
  area: string;
  address: string;
  lat: number;
  lng: number;
  rating: number;
  totalReviews: number;
  coverImage: string;
  images: string[];
  amenities: string[];
  hasBackupGenerator: boolean;
  isFemaleOnly: boolean;
  hasParking: boolean;
  isVerified: boolean;
  isOpenNow: boolean;
  operatingHours: string;
  startingPrice: number;
  tags: string[];
}

export interface ApiService {
  id: string;
  salonId: string;
  name: string;
  description: string;
  category: string;
  durationMins: number;
  price: number;
}

export interface ApiBooking {
  id: string;
  bookingRef: string;
  clientId: string;
  salonId: string;
  stylistId?: string;
  slotTime: string;
  status: BookingStatus;
  notes?: string;
  subtotal: number;
  serviceFee: number;
  discount: number;
  total: number;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
