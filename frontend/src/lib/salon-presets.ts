/**
 * Ready-made banner/logo artwork a salon owner can pick from instead of
 * sourcing and uploading their own — most owners onboarding don't have a
 * professional cover photo or logo on hand, and skipping this step
 * entirely (as many did) leaves their public salon page looking bare. The
 * files themselves live in public/Parlours_banner and public/Parlours_Logo.
 */
export const PRESET_BANNERS: string[] = Array.from(
  { length: 7 },
  (_, i) => `/Parlours_banner/banner-${i + 1}.png`
);

export const PRESET_LOGOS: string[] = Array.from(
  { length: 7 },
  (_, i) => `/Parlours_Logo/logo-${i + 1}.png`
);
