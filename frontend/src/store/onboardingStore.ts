import { create } from "zustand";
import { persist } from "zustand/middleware";

interface PortfolioImage {
  imageUrl: string;
  category: string;
}

interface BrandAssets {
  coverBannerUrl: string;
  logoUrl: string;
  videoTourUrl: string;
  /** Owner-written blurb — shown as "About the Salon" on the public page. */
  about: string;
}

interface WorkingHoursRow {
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isOffDay: boolean;
}

interface OnboardingStore {
  currentStep: number;
  salonId: string | null;
  basicInfo: {
    name: string;
    area: string;
    ownerName: string;
    address: string;
    whatsapp: string;
    contactEmail: string;
    /** Coordinates picked via the Step 1 location map — what actually drives
     * the "Location" pin on the public salon page, distinct from the free-text
     * `address`. */
    lat?: number;
    lng?: number;
  };
  portfolioImages: PortfolioImage[];
  brandAssets: BrandAssets;
  workingHours: WorkingHoursRow[];
  amenities: string[];
  hasBackupGenerator: boolean;
  generatorType: string;
  setCurrentStep: (step: number) => void;
  setSalonId: (id: string) => void;
  setBasicInfo: (data: Partial<OnboardingStore["basicInfo"]>) => void;
  setPortfolioImages: (images: PortfolioImage[]) => void;
  setBrandAssets: (data: Partial<BrandAssets>) => void;
  setWorkingDetails: (data: Partial<Pick<OnboardingStore, "workingHours" | "amenities" | "hasBackupGenerator" | "generatorType">>) => void;
  reset: () => void;
}

const INITIAL_BASIC_INFO = {
  name: "",
  area: "",
  ownerName: "",
  address: "",
  whatsapp: "+92",
  contactEmail: "",
};

const INITIAL_BRAND_ASSETS: BrandAssets = {
  coverBannerUrl: "",
  logoUrl: "",
  videoTourUrl: "",
  about: "",
};

const INITIAL_WORKING_HOURS: WorkingHoursRow[] = [
  { dayOfWeek: 0, openTime: "10:00", closeTime: "20:00", isOffDay: true },
  { dayOfWeek: 1, openTime: "10:00", closeTime: "20:00", isOffDay: false },
  { dayOfWeek: 2, openTime: "10:00", closeTime: "20:00", isOffDay: false },
  { dayOfWeek: 3, openTime: "10:00", closeTime: "20:00", isOffDay: false },
  { dayOfWeek: 4, openTime: "10:00", closeTime: "20:00", isOffDay: false },
  { dayOfWeek: 5, openTime: "10:00", closeTime: "20:00", isOffDay: false },
  { dayOfWeek: 6, openTime: "10:00", closeTime: "20:00", isOffDay: false },
];

export const useOnboardingStore = create<OnboardingStore>()(
  persist(
    (set) => ({
      currentStep: 1,
      salonId: null,
      basicInfo: INITIAL_BASIC_INFO,
      portfolioImages: [],
      brandAssets: INITIAL_BRAND_ASSETS,
      workingHours: INITIAL_WORKING_HOURS,
      amenities: [],
      hasBackupGenerator: false,
      generatorType: "",
      setCurrentStep: (step) => set({ currentStep: step }),
      setSalonId: (id) => set({ salonId: id }),
      setBasicInfo: (data) =>
        set((s) => ({ basicInfo: { ...s.basicInfo, ...data } })),
      setPortfolioImages: (images) => set({ portfolioImages: images }),
      setBrandAssets: (data) =>
        set((s) => ({ brandAssets: { ...s.brandAssets, ...data } })),
      setWorkingDetails: (data) =>
        set((s) => ({
          workingHours: data.workingHours ?? s.workingHours,
          amenities: data.amenities ?? s.amenities,
          hasBackupGenerator: data.hasBackupGenerator ?? s.hasBackupGenerator,
          generatorType: data.generatorType ?? s.generatorType,
        })),
      reset: () =>
        set({
          currentStep: 1,
          salonId: null,
          basicInfo: INITIAL_BASIC_INFO,
          portfolioImages: [],
          brandAssets: INITIAL_BRAND_ASSETS,
          workingHours: INITIAL_WORKING_HOURS,
          amenities: [],
          hasBackupGenerator: false,
          generatorType: "",
        }),
    }),
    // Rehydrate on load so a saved draft survives refreshes (the onboarding
    // pages gate on useHydration() to avoid SSR mismatches).
    { name: "pg-onboarding" }
  )
);
