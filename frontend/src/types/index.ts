// ─── Auth ─────────────────────────────────────────────────────────────────────
export type UserRole = "CLIENT" | "SALON_OWNER" | "ADMIN" | "SUPER_ADMIN";
export type OnboardingStatus = "DRAFT" | "PENDING_REVIEW" | "APPROVED" | "REJECTED";

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  area?: string;
  avatarUrl?: string;
  gender?: string | null;
  dateOfBirth?: string | null;
  createdAt: string;
  /** Present for SALON_OWNER accounts only. */
  onboardingStatus?: OnboardingStatus;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  user: User;
  tokens: AuthTokens;
}

// ─── Salon ────────────────────────────────────────────────────────────────────
export interface Salon {
  id: string;
  slug: string;
  name: string;
  area: string;
  address: string;
  lat: number;
  lng: number;
  rating: number;
  totalReviews: number;
  /** Raw page-view counter — how many times the public profile has loaded. */
  viewCount?: number;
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
  distanceKm?: number;
  isExpandedRadius?: boolean;
  tags: string[];
  /** Uploaded brand assets / gallery (from onboarding step 2 or the media page). */
  coverBannerUrl?: string;
  logoUrl?: string;
  galleryImages?: string[];
  /** Owner-written blurb (Parlour Panel → Media page). Empty/undefined when
   * never set — the public page skips the "About the Salon" section entirely
   * rather than showing a generic placeholder. */
  about?: string;
  /** Per-day opening schedule (from onboarding step 3 / the settings page). */
  workingHours?: SalonWorkingHours[];
  /** Business contact — WhatsApp/call-in number, and email. */
  whatsapp?: string;
  phone?: string;
  contactEmail?: string;
}

export interface SalonWorkingHours {
  dayOfWeek: number; // 0 = Sunday … 6 = Saturday
  openTime: string;
  closeTime: string;
  isOffDay: boolean;
}

// ─── Service ─────────────────────────────────────────────────────────────────
export interface Service {
  id: string;
  salonId: string;
  name: string;
  description: string;
  category: string;
  durationMins: number;
  price: number;
  /** Optional — when false the service renders as "Fully Booked Today". */
  isAvailable?: boolean;
}

// ─── Stylist ─────────────────────────────────────────────────────────────────
export interface Stylist {
  id: string;
  salonId: string;
  name: string;
  title: string;
  avatarUrl?: string;
}

/** GET /salons/:id/staff — public "meet the team" listing (no salonId/schedule). */
export type PublicStaff = Pick<Stylist, "id" | "name" | "title" | "avatarUrl">;

// ─── Booking ─────────────────────────────────────────────────────────────────
export type BookingStatus =
  | "PENDING"
  | "CONFIRMED"
  | "AWAITING_SLOT"
  | "COMPLETED"
  | "CANCELLED";

export interface PriceBreakdown {
  subtotal: number;
  serviceFee: number;
  discount: number;
  total: number;
}

export interface Booking {
  id: string;
  bookingRef: string;
  clientId: string;
  salon: Pick<Salon, "id" | "slug" | "name" | "area" | "address" | "lat" | "lng" | "whatsapp" | "phone" | "contactEmail" | "logoUrl">;
  services: Service[];
  stylist?: Stylist;
  slotTime: string;
  status: BookingStatus;
  priceBreakdown: PriceBreakdown;
  notes?: string;
  // Shared across every person's Booking row created from one multi-person
  // wizard submission — lets "My Appointments" render them as one grouped card.
  groupId?: string;
  createdAt: string;
}

// ─── Favorite ────────────────────────────────────────────────────────────────
export interface Favorite {
  id: string;
  clientId: string;
  salon?: Salon;
  stylist?: Stylist;
  lastVisited?: string;
}

// ─── Review ──────────────────────────────────────────────────────────────────
export interface Review {
  id: string;
  clientId: string;
  clientName: string;
  clientAvatar?: string;
  salonId: string;
  rating: number;
  comment: string;
  merchantReply?: string;
  createdAt: string;
}

// ─── Offer ───────────────────────────────────────────────────────────────────
export interface Offer {
  id: string;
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
  salonId?: string;
}

// ─── API Pagination ───────────────────────────────────────────────────────────
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ─── Filter Options ──────────────────────────────────────────────────────────
export interface SalonFilters {
  area?: string;
  service?: string;
  openNow?: boolean;
  hasBackupGenerator?: boolean;
  femaleOnly?: boolean;
  hasParking?: boolean;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
}

// ─── Support ─────────────────────────────────────────────────────────────────
export interface SupportTicket {
  id: string;
  clientId: string;
  serviceId?: string;
  serviceName?: string;
  rating: number;
  comment: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  createdAt: string;
}

// ─── Booking Cart Item (Zustand) ─────────────────────────────────────────────
export interface CartItem {
  service: Service;
  quantity: 1;
}
