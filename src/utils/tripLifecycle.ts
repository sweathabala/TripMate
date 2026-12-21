/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Trip, PackingItem } from '../types';

/**
 * Calculates trip status automatically based on startDate and endDate using the current date.
 * Rules:
 * - If current date is BEFORE startDate: status = "upcoming"
 * - If current date is ON OR AFTER startDate AND ON OR BEFORE endDate: status = "active"
 * - If current date is AFTER endDate: status = "completed"
 */
export function getComputedTripStatus(
  startDateStr?: string | null,
  endDateStr?: string | null
): 'upcoming' | 'active' | 'completed' {
  if (!startDateStr) return 'upcoming';

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const currentDate = now.getDate();
  const todayMidnight = new Date(currentYear, currentMonth, currentDate, 0, 0, 0, 0).getTime();

  const parseToMidnight = (dateStr: string) => {
    if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
      const parts = dateStr.slice(0, 10).split('-');
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      const d = parseInt(parts[2], 10);
      return new Date(y, m, d, 0, 0, 0, 0).getTime();
    }
    const parsed = new Date(dateStr);
    if (isNaN(parsed.getTime())) return todayMidnight;
    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 0, 0, 0, 0).getTime();
  };

  const startMidnight = parseToMidnight(startDateStr);
  const endMidnight = endDateStr ? parseToMidnight(endDateStr) : startMidnight;

  if (todayMidnight < startMidnight) {
    return 'upcoming';
  } else if (todayMidnight <= endMidnight) {
    return 'active';
  } else {
    return 'completed';
  }
}

/**
 * Decorates trips with their computed status based on current date.
 */
export function enrichTripsWithComputedStatus(trips: Trip[]): Trip[] {
  if (!Array.isArray(trips)) return [];
  return trips.map(trip => ({
    ...trip,
    status: getComputedTripStatus(trip.startDate, trip.endDate)
  }));
}

/**
 * Checks if a specific trip has been fully packed by the user.
 */
export function isTripPacked(
  tripId: string,
  userEmailOrId?: string,
  packingItems?: PackingItem[]
): boolean {
  if (!tripId) return false;

  // 1. Check from live packing items if available
  if (packingItems && packingItems.length > 0) {
    const tripItems = packingItems.filter(item => item.tripId === tripId);
    if (tripItems.length > 0) {
      return tripItems.every(item => item.packed);
    }
  }

  // 2. Check from persisted localStorage flag
  if (typeof window !== 'undefined' && window.localStorage) {
    const key = `tripmate_packed_${userEmailOrId || 'user'}_${tripId}`;
    return localStorage.getItem(key) === 'true';
  }

  return false;
}

/**
 * Persists the user's packing status for a trip.
 */
export function persistTripPackingStatus(
  tripId: string,
  userEmailOrId: string | undefined,
  packed: boolean
): void {
  if (!tripId || typeof window === 'undefined' || !window.localStorage) return;
  const key = `tripmate_packed_${userEmailOrId || 'user'}_${tripId}`;
  if (packed) {
    localStorage.setItem(key, 'true');
  } else {
    localStorage.removeItem(key);
  }
}
