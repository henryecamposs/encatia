// Fecha y hora: 2026-12-19 09:30:00-04:00 (America/Caracas)

export const LAST_DEVICE_LOCATION_STORAGE_KEY = 'encatia_last_device_location_v1';
export const DEVICE_LOCATION_SAVE_INTERVAL_MS = 15 * 60 * 1000; // 15 minutos

export interface SavedDeviceLocation {
  lat: number;
  lng: number;
  savedAt: number;
}

export function loadLastSavedDeviceLocation(): SavedDeviceLocation | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(LAST_DEVICE_LOCATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedDeviceLocation>;
    if (
      typeof parsed?.lat === 'number' &&
      Number.isFinite(parsed.lat) &&
      typeof parsed?.lng === 'number' &&
      Number.isFinite(parsed.lng) &&
      typeof parsed?.savedAt === 'number'
    ) {
      return { lat: parsed.lat, lng: parsed.lng, savedAt: parsed.savedAt };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveDeviceLocationIfStale(
  lat: number,
  lng: number,
  force = false,
  now = Date.now(),
): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
  try {
    const existing = loadLastSavedDeviceLocation();
    if (!force && existing && now - existing.savedAt < DEVICE_LOCATION_SAVE_INTERVAL_MS) {
      return;
    }
    const payload: SavedDeviceLocation = { lat, lng, savedAt: now };
    window.localStorage.setItem(LAST_DEVICE_LOCATION_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota
  }
}
