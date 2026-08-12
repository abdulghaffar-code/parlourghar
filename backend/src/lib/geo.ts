import { BadRequestError } from "../common/app-error";

/** Valid range guards for WGS84 coordinates. */
export function isValidLat(lat: unknown): lat is number {
  return typeof lat === "number" && Number.isFinite(lat) && lat >= -90 && lat <= 90;
}

export function isValidLng(lng: unknown): lng is number {
  return typeof lng === "number" && Number.isFinite(lng) && lng >= -180 && lng <= 180;
}

/**
 * Validates an optional lat/lng pair coming from client input (onboarding,
 * settings edit). Both must be present together or both absent — a lone
 * coordinate is never valid. Throws BadRequestError on anything out of range
 * so invalid pins can never reach the database.
 */
export function assertValidLatLng(lat: unknown, lng: unknown): void {
  const hasLat = lat !== undefined && lat !== null;
  const hasLng = lng !== undefined && lng !== null;
  if (!hasLat && !hasLng) return; // neither provided — caller leaves the column untouched
  if (hasLat !== hasLng) {
    throw new BadRequestError("Latitude and longitude must be provided together.");
  }
  if (!isValidLat(lat)) {
    throw new BadRequestError("Latitude must be a number between -90 and 90.");
  }
  if (!isValidLng(lng)) {
    throw new BadRequestError("Longitude must be a number between -180 and 180.");
  }
}
