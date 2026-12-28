import type { AppState } from '../types';
import { INITIAL_STATE } from './seed';

const STORAGE_KEY = 'star_trans_state_v1';

export function loadAppState(): AppState {
  if (typeof window === 'undefined') return INITIAL_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (
      !Array.isArray(parsed.routes) ||
      !Array.isArray(parsed.buses) ||
      !Array.isArray(parsed.trips) ||
      !Array.isArray(parsed.bookings) ||
      !Array.isArray(parsed.expenses) ||
      !Array.isArray(parsed.parcels) ||
      !Array.isArray(parsed.clients)
    ) {
      return INITIAL_STATE;
    }
    const existingTripIds = new Set(parsed.trips.map((t) => t.id));
    const missingSeedTrips = INITIAL_STATE.trips.filter((t) => !existingTripIds.has(t.id));
    return {
      ...(parsed as AppState),
      trips: missingSeedTrips.length > 0 ? [...parsed.trips, ...missingSeedTrips] : parsed.trips,
    };
  } catch {
    return INITIAL_STATE;
  }
}

export function saveAppState(state: AppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetAppState(): AppState {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  return INITIAL_STATE;
}
