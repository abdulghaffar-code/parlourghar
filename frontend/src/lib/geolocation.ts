/** navigator.geolocation.getCurrentPosition, promise-wrapped. */
export function getPosition(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, options));
}

/**
 * Gets the browser's current position, retrying once with lenient settings
 * if a strict high-accuracy request fails. Desktops/laptops without GPS
 * hardware often fail (or stall) on `enableHighAccuracy: true` but resolve
 * fine via wifi/IP positioning on a second, more lenient attempt — so a
 * hiccup on the first try isn't treated as "location access denied" when
 * the user has, in fact, granted permission.
 */
export async function getPositionWithFallback(): Promise<GeolocationPosition> {
  try {
    return await getPosition({ enableHighAccuracy: true, timeout: 8000, maximumAge: 0 });
  } catch {
    return getPosition({ enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
  }
}
