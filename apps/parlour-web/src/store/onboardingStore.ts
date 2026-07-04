import { create } from "zustand";
import { persist } from "zustand/middleware";

interface PortfolioImage {
  imageUrl: string;
  category: string;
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
  };
  portfolioImages: PortfolioImage[];
  setCurrentStep: (step: number) => void;
  setSalonId: (id: string) => void;
  setBasicInfo: (data: Partial<OnboardingStore["basicInfo"]>) => void;
  setPortfolioImages: (images: PortfolioImage[]) => void;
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

export const useOnboardingStore = create<OnboardingStore>()(
  persist(
    (set) => ({
      currentStep: 1,
      salonId: null,
      basicInfo: INITIAL_BASIC_INFO,
      portfolioImages: [],
      setCurrentStep: (step) => set({ currentStep: step }),
      setSalonId: (id) => set({ salonId: id }),
      setBasicInfo: (data) =>
        set((s) => ({ basicInfo: { ...s.basicInfo, ...data } })),
      setPortfolioImages: (images) => set({ portfolioImages: images }),
      reset: () =>
        set({ currentStep: 1, salonId: null, basicInfo: INITIAL_BASIC_INFO, portfolioImages: [] }),
    }),
    { name: "pg-onboarding" }
  )
);
