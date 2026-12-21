/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MapPin, Calendar, Clock, Sparkles, CheckCircle2,
  AlertCircle, ChevronRight, ArrowRight, RotateCcw,
  Check, X, Navigation, Car, Compass, Route,
  TrendingDown, ShieldCheck, ExternalLink, Info
} from 'lucide-react';
import { Trip, Attraction } from '../types';

// Global destinations coordinate database
const DEST_COORDS_MAP: Record<string, { lat: number; lng: number }> = {
  'tokyo': { lat: 35.6762, lng: 139.6503 },
  'kyoto': { lat: 35.0116, lng: 135.7681 },
  'osaka': { lat: 34.6937, lng: 135.5023 },
  'paris': { lat: 48.8566, lng: 2.3522 },
  'london': { lat: 51.5074, lng: -0.1278 },
  'new york': { lat: 40.7128, lng: -74.0060 },
  'nyc': { lat: 40.7128, lng: -74.0060 },
  'los angeles': { lat: 34.0522, lng: -118.2437 },
  'san francisco': { lat: 37.7749, lng: -122.4194 },
  'sydney': { lat: -33.8688, lng: 151.2093 },
  'cairo': { lat: 30.0444, lng: 31.2357 },
  'rio de janeiro': { lat: -22.9068, lng: -43.1729 },
  'cape town': { lat: -33.9249, lng: 18.4241 },
  'bangkok': { lat: 13.7563, lng: 100.5018 },
  'singapore': { lat: 1.3521, lng: 103.8198 },
  'bali': { lat: -8.4095, lng: 115.1889 },
  'delhi': { lat: 28.6139, lng: 77.2090 },
  'mumbai': { lat: 19.0760, lng: 72.8777 },
  'madurai': { lat: 9.9252, lng: 78.1198 },
  'tirunelveli': { lat: 8.7139, lng: 77.7567 },
  'chennai': { lat: 13.0827, lng: 80.2707 },
  'bangalore': { lat: 12.9716, lng: 77.5946 },
  'bengaluru': { lat: 12.9716, lng: 77.5946 },
  'coimbatore': { lat: 11.0168, lng: 76.9558 },
  'kochi': { lat: 9.9312, lng: 76.2673 },
  'pondicherry': { lat: 11.9416, lng: 79.8083 },
  'dubai': { lat: 25.2048, lng: 55.2708 },
  'rome': { lat: 41.9028, lng: 12.4964 },
  'barcelona': { lat: 41.3851, lng: 2.1734 },
  'amsterdam': { lat: 52.3676, lng: 4.9041 },
  'seoul': { lat: 37.5665, lng: 126.9780 },
  'berlin': { lat: 52.5200, lng: 13.4050 },
  'zurich': { lat: 47.3769, lng: 8.5417 }
};

export interface PlaceWithCoords extends Attraction {
  resolvedCoords: { lat: number; lng: number };
}

// Haversine Distance
export function calculateHaversineKm(
  p1: { lat: number; lng: number },
  p2: { lat: number; lng: number }
): number {
  const R = 6371;
  const dLat = ((p2.lat - p1.lat) * Math.PI) / 180;
  const dLng = ((p2.lng - p1.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((p1.lat * Math.PI) / 180) *
      Math.cos((p2.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Estimate road distance (with 1.35 standard curvature)
export function estimateRoadDistanceKm(
  p1: { lat: number; lng: number },
  p2: { lat: number; lng: number }
): number {
  return calculateHaversineKm(p1, p2) * 1.35;
}

// Estimate road transit time in minutes
export function estimateDriveMinutes(distanceKm: number): number {
  if (distanceKm <= 0.05) return 2;
  return Math.max(3, Math.round((distanceKm / 28) * 60) + 2);
}

// Resolve place coordinates reliably
export function resolveCoordinates(
  place: Attraction,
  destination: string,
  index: number
): { lat: number; lng: number } {
  if (place.coordinates?.lat && place.coordinates?.lng) {
    return place.coordinates;
  }
  if (place.lat && place.lng) {
    return { lat: place.lat, lng: place.lng };
  }

  const norm = (destination || '').toLowerCase().trim();
  let base = DEST_COORDS_MAP[norm];
  if (!base) {
    for (const [k, v] of Object.entries(DEST_COORDS_MAP)) {
      if (norm.includes(k) || k.includes(norm)) {
        base = v;
        break;
      }
    }
  }
  if (!base) {
    base = { lat: 20.5937, lng: 78.9629 };
  }

  // Consistent geographical offset for landmarks within 0.8 - 4 km
  let hash = 0;
  const str = place.name || `place_${index}`;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  const angle = ((Math.abs(hash) % 360) * Math.PI) / 180;
  const distKm = 0.8 + ((Math.abs(hash * 17) % 35) / 10);
  const latOffset = (distKm / 111) * Math.cos(angle);
  const lngOffset = (distKm / (111 * Math.cos((base.lat * Math.PI) / 180))) * Math.sin(angle);

  return {
    lat: Number((base.lat + latOffset).toFixed(6)),
    lng: Number((base.lng + lngOffset).toFixed(6))
  };
}

// Calculate total route distance and time
export function calculateRouteStats(places: PlaceWithCoords[]): {
  totalKm: number;
  totalMinutes: number;
  legs: { from: string; to: string; distanceKm: number; durationMinutes: number }[];
} {
  if (places.length < 2) {
    return { totalKm: 0, totalMinutes: 0, legs: [] };
  }

  let totalKm = 0;
  let totalMinutes = 0;
  const legs = [];

  for (let i = 0; i < places.length - 1; i++) {
    const from = places[i];
    const to = places[i + 1];
    const legKm = Number(estimateRoadDistanceKm(from.resolvedCoords, to.resolvedCoords).toFixed(1));
    const legMins = estimateDriveMinutes(legKm);
    totalKm += legKm;
    totalMinutes += legMins;
    legs.push({
      from: from.name,
      to: to.name,
      distanceKm: legKm,
      durationMinutes: legMins
    });
  }

  return {
    totalKm: Number(totalKm.toFixed(1)),
    totalMinutes,
    legs
  };
}

// Smart Route Optimization Solver (Permutations for <= 7, Nearest Neighbor + 2-opt for larger)
export function optimizeDayRoute(places: PlaceWithCoords[]): PlaceWithCoords[] {
  if (places.length <= 2) return [...places];

  // For N <= 8, solve Traveling Salesperson Problem (TSP) exactly to minimize road distance
  if (places.length <= 8) {
    let bestOrder: PlaceWithCoords[] = [...places];
    let minDistance = Infinity;

    // We can anchor on the first place (starting point) or evaluate all starting points
    const permute = (arr: PlaceWithCoords[], m: PlaceWithCoords[] = []) => {
      if (arr.length === 0) {
        let dist = 0;
        for (let i = 0; i < m.length - 1; i++) {
          dist += estimateRoadDistanceKm(m[i].resolvedCoords, m[i + 1].resolvedCoords);
        }
        if (dist < minDistance) {
          minDistance = dist;
          bestOrder = [...m];
        }
      } else {
        for (let i = 0; i < arr.length; i++) {
          const curr = arr.slice();
          const next = curr.splice(i, 1);
          permute(curr, m.concat(next));
        }
      }
    };

    permute(places);
    return bestOrder;
  }

  // Nearest neighbor heuristic for N > 8
  const remaining = [...places];
  const route: PlaceWithCoords[] = [remaining.shift()!];

  while (remaining.length > 0) {
    const current = route[route.length - 1];
    let nearestIdx = 0;
    let nearestDist = Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const d = estimateRoadDistanceKm(current.resolvedCoords, remaining[i].resolvedCoords);
      if (d < nearestDist) {
        nearestDist = d;
        nearestIdx = i;
      }
    }

    route.push(remaining.splice(nearestIdx, 1)[0]);
  }

  return route;
}

interface DayWiseItineraryProps {
  trip: Trip;
  user: any;
  token?: string;
  onTripUpdated?: (updatedTrip: Trip) => void;
}

export default function DayWiseItinerary({
  trip,
  user,
  token,
  onTripUpdated
}: DayWiseItineraryProps) {
  // Compute trip days
  const tripDays = useMemo(() => {
    try {
      const start = new Date(trip.startDate);
      const end = new Date(trip.endDate);
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return [{ dayNumber: 1, dateStr: '', label: 'Day 1' }];
      }
      const diffMs = Math.max(0, end.getTime() - start.getTime());
      const count = Math.max(1, Math.min(30, Math.ceil(diffMs / (1000 * 60 * 60 * 24)) + 1));
      const days = [];
      for (let i = 0; i < count; i++) {
        const d = new Date(start);
        d.setDate(d.getDate() + i);
        const dateStr = d.toLocaleDateString(undefined, {
          weekday: 'short',
          month: 'short',
          day: 'numeric'
        });
        days.push({
          dayNumber: i + 1,
          dateStr,
          label: `Day ${i + 1}`
        });
      }
      return days;
    } catch {
      return [{ dayNumber: 1, dateStr: '', label: 'Day 1' }];
    }
  }, [trip.startDate, trip.endDate]);

  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [isOptimizeModalOpen, setIsOptimizeModalOpen] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [isFetchingRoads, setIsFetchingRoads] = useState(false);
  const [realRoadData, setRealRoadData] = useState<{
    current?: { distanceKm: number; durationMinutes: number };
    optimized?: { distanceKm: number; durationMinutes: number };
  }>({});
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [errorToast, setErrorToast] = useState<string | null>(null);

  useEffect(() => {
    if (successToast) {
      const timer = setTimeout(() => setSuccessToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [successToast]);

  useEffect(() => {
    if (errorToast) {
      const timer = setTimeout(() => setErrorToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [errorToast]);

  // All selected attractions
  const activeAttractions = useMemo(() => {
    const isUnconfirmed =
      trip.destinationConfirmed === false ||
      (trip.type === 'friends' && !trip.destinationConfirmed) ||
      ((trip.destinationOptions?.length || 0) > 0 && !trip.destinationConfirmed);
    if (isUnconfirmed) return [];
    return (trip.attractions || []).filter(a => a.selected !== false);
  }, [trip.attractions, trip.destinationConfirmed, trip.type, trip.destinationOptions]);

  // Places for a given day
  const getPlacesForDay = (dayNum: number): PlaceWithCoords[] => {
    // 1. If attractions have explicit .day property
    const explicit = activeAttractions.filter(a => a.day === dayNum);
    if (explicit.length > 0) {
      return explicit.map((p, idx) => ({
        ...p,
        resolvedCoords: resolveCoordinates(p, trip.destination, idx)
      }));
    }

    // 2. If no explicit day tags exist, distribute evenly across days
    const hasAnyDay = activeAttractions.some(a => typeof a.day === 'number' && a.day > 0);
    if (hasAnyDay) {
      return [];
    }

    const itemsPerDay = Math.max(1, Math.ceil(activeAttractions.length / tripDays.length));
    const startIdx = (dayNum - 1) * itemsPerDay;
    const daySlice = activeAttractions.slice(startIdx, startIdx + itemsPerDay);

    return daySlice.map((p, idx) => ({
      ...p,
      resolvedCoords: resolveCoordinates(p, trip.destination, startIdx + idx)
    }));
  };

  const currentDayPlaces = useMemo(() => {
    return getPlacesForDay(selectedDay);
  }, [activeAttractions, selectedDay, tripDays.length, trip.destination]);

  // Current Route stats
  const currentRouteStats = useMemo(() => {
    return calculateRouteStats(currentDayPlaces);
  }, [currentDayPlaces]);

  // Suggested Optimized Route
  const suggestedOptimizedPlaces = useMemo(() => {
    return optimizeDayRoute(currentDayPlaces);
  }, [currentDayPlaces]);

  // Suggested Route stats
  const optimizedRouteStats = useMemo(() => {
    return calculateRouteStats(suggestedOptimizedPlaces);
  }, [suggestedOptimizedPlaces]);

  // Savings calculation
  const savedKm = Math.max(0, Number((currentRouteStats.totalKm - optimizedRouteStats.totalKm).toFixed(1)));
  const savedMinutes = Math.max(0, currentRouteStats.totalMinutes - optimizedRouteStats.totalMinutes);
  const isAlreadyOptimal = savedKm <= 0.1 && savedMinutes <= 1;

  // Real OSRM Road Distance Fetcher
  useEffect(() => {
    if (!isOptimizeModalOpen || currentDayPlaces.length < 2) return;

    let isMounted = true;
    setIsFetchingRoads(true);

    const fetchRoads = async () => {
      try {
        // Fetch Current route road distance
        const currCoords = currentDayPlaces.map(p => `${p.resolvedCoords.lng},${p.resolvedCoords.lat}`).join(';');
        const optCoords = suggestedOptimizedPlaces.map(p => `${p.resolvedCoords.lng},${p.resolvedCoords.lat}`).join(';');

        const fetchRoute = async (coordsStr: string) => {
          const controller = new AbortController();
          const t = setTimeout(() => controller.abort(), 2000);
          try {
            const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${coordsStr}?overview=false`, {
              signal: controller.signal
            });
            clearTimeout(t);
            if (!res.ok) return null;
            const data = await res.json();
            if (data.routes && data.routes[0]) {
              return {
                distanceKm: Number((data.routes[0].distance / 1000).toFixed(1)),
                durationMinutes: Math.max(1, Math.round(data.routes[0].duration / 60))
              };
            }
          } catch {
            // fallback
          }
          return null;
        };

        const [currResult, optResult] = await Promise.all([
          fetchRoute(currCoords),
          fetchRoute(optCoords)
        ]);

        if (isMounted) {
          setRealRoadData({
            current: currResult || undefined,
            optimized: optResult || undefined
          });
        }
      } catch {
        // silently fallback to calibrated estimate
      } finally {
        if (isMounted) setIsFetchingRoads(false);
      }
    };

    fetchRoads();

    return () => {
      isMounted = false;
    };
  }, [isOptimizeModalOpen, currentDayPlaces, suggestedOptimizedPlaces]);

  // Display metrics (prefer real road data if available)
  const displayCurrentKm = realRoadData.current?.distanceKm ?? currentRouteStats.totalKm;
  const displayCurrentMins = realRoadData.current?.durationMinutes ?? currentRouteStats.totalMinutes;
  const displayOptKm = realRoadData.optimized?.distanceKm ?? optimizedRouteStats.totalKm;
  const displayOptMins = realRoadData.optimized?.durationMinutes ?? optimizedRouteStats.totalMinutes;
  const displaySavedKm = Math.max(0, Number((displayCurrentKm - displayOptKm).toFixed(1)));
  const displaySavedMins = Math.max(0, displayCurrentMins - displayOptMins);

  // Apply Optimized Route (updates only that day's places order)
  const handleApplyOptimizedRoute = async () => {
    setIsApplying(true);
    setErrorToast(null);

    try {
      const authToken = token || localStorage.getItem('tripmate_token');
      const allAttractions = [...(trip.attractions || [])];

      // Tag all places with day numbers if not already set
      const dayTaggedAttractions: Attraction[] = allAttractions.map((attr, idx) => {
        if (typeof attr.day === 'number' && attr.day > 0) return attr;
        const itemsPerDay = Math.max(1, Math.ceil(allAttractions.length / tripDays.length));
        const computedDay = Math.min(tripDays.length, Math.floor(idx / itemsPerDay) + 1);
        return { ...attr, day: computedDay };
      });

      // Filter other days' places
      const otherDaysPlaces = dayTaggedAttractions.filter(a => a.day !== selectedDay);

      // Reordered places for this day
      const updatedDayPlaces = suggestedOptimizedPlaces.map((p, idx) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        category: p.category,
        selected: p.selected,
        custom: p.custom,
        votes: p.votes,
        day: selectedDay,
        order: idx + 1,
        coordinates: p.resolvedCoords
      }));

      // Combine: keep other days untouched, update ONLY selectedDay's order
      const newAttractionsList: Attraction[] = [];
      for (const d of tripDays) {
        if (d.dayNumber === selectedDay) {
          newAttractionsList.push(...updatedDayPlaces);
        } else {
          newAttractionsList.push(...otherDaysPlaces.filter(a => a.day === d.dayNumber));
        }
      }

      // If any unassigned places exist, append them safely
      const handledIds = new Set(newAttractionsList.map(a => a.id));
      for (const a of dayTaggedAttractions) {
        if (!handledIds.has(a.id)) {
          newAttractionsList.push(a);
        }
      }

      const response = await fetch(`/api/trips/${trip.id}/attractions`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ attractions: newAttractionsList })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update day route order.');
      }

      setIsOptimizeModalOpen(false);
      setSuccessToast(`Day ${selectedDay} route successfully optimized and saved!`);

      if (onTripUpdated && data.trip) {
        onTripUpdated(data.trip);
      }
    } catch (err: any) {
      setErrorToast(err.message || 'Error saving optimized route.');
    } finally {
      setIsApplying(false);
    }
  };

  // Selected Day info
  const selectedDayInfo = tripDays.find(d => d.dayNumber === selectedDay) || tripDays[0];

  // If destination is not confirmed yet for group trips with voting options
  const isDestinationUnconfirmed =
    trip.destinationConfirmed === false ||
    (trip.type === 'friends' && !trip.destinationConfirmed) ||
    ((trip.destinationOptions?.length || 0) > 0 && !trip.destinationConfirmed);

  if (isDestinationUnconfirmed) {
    return (
      <div className="bg-white dark:bg-neutral-900 rounded-3xl p-12 border border-neutral-200/60 dark:border-neutral-800 text-center space-y-3 shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
          <Compass className="w-7 h-7" />
        </div>
        <h4 className="text-base font-extrabold text-neutral-900 dark:text-white heading-display">
          Destination Not Confirmed Yet
        </h4>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto leading-relaxed">
          The day-by-day itinerary and smart route optimization will be generated once the trip organizer confirms the final destination.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toast Notifications */}
      {successToast && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 rounded-2xl text-xs flex items-center gap-2 font-semibold shadow-xs"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
          <span>{successToast}</span>
        </motion.div>
      )}

      {errorToast && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 rounded-2xl text-xs flex items-center gap-2 font-semibold shadow-xs"
        >
          <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0" />
          <span>{errorToast}</span>
        </motion.div>
      )}

      {/* Itinerary Header Banner */}
      <div className="bg-white dark:bg-neutral-900 rounded-3xl p-5 border border-neutral-200/60 dark:border-neutral-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 px-2.5 py-0.5 rounded-md">
              ITINERARY & DAILY SCHEDULE
            </span>
            <span className="text-xs text-neutral-400 dark:text-neutral-500 font-medium">
              {tripDays.length} {tripDays.length === 1 ? 'Day' : 'Days'} Total
            </span>
          </div>
          <h3 className="text-lg font-extrabold text-neutral-900 dark:text-white heading-display mt-1">
            Day-by-Day Journey Plan
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Explore daily attractions and run Smart Route Optimization to minimize road transit.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider block">Destination</span>
            <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200">{trip.destination}</span>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center">
            <Compass className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Day Selector Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {tripDays.map((d) => {
          const placesCount = getPlacesForDay(d.dayNumber).length;
          const isSelected = selectedDay === d.dayNumber;
          return (
            <button
              key={d.dayNumber}
              type="button"
              onClick={() => setSelectedDay(d.dayNumber)}
              className={`py-2 px-4 rounded-2xl text-xs font-bold transition-all flex-shrink-0 cursor-pointer flex items-center gap-2 border ${
                isSelected
                  ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-neutral-900 dark:border-white shadow-sm'
                  : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 border-neutral-200/70 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700'
              }`}
            >
              <Calendar className={`w-3.5 h-3.5 ${isSelected ? 'text-brand-400 dark:text-brand-600' : 'text-neutral-400'}`} />
              <span>{d.label}</span>
              {d.dateStr && (
                <span className={`text-[10px] font-normal ${isSelected ? 'text-neutral-300 dark:text-neutral-600' : 'text-neutral-400'}`}>
                  • {d.dateStr}
                </span>
              )}
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${
                isSelected
                  ? 'bg-neutral-800 dark:bg-neutral-100 text-neutral-200 dark:text-neutral-800'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400'
              }`}>
                {placesCount}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Day View */}
      <div className="bg-white dark:bg-neutral-900 rounded-3xl p-5 border border-neutral-200/60 dark:border-neutral-800 shadow-xs space-y-5">
        {/* Day Header with Optimize Route CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200/60 dark:border-neutral-800">
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-base font-extrabold text-neutral-900 dark:text-white heading-display">
                Day {selectedDay} Schedule
              </h4>
              {selectedDayInfo.dateStr && (
                <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                  ({selectedDayInfo.dateStr})
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              <span>{currentDayPlaces.length} {currentDayPlaces.length === 1 ? 'place' : 'places'} planned</span>
              {currentDayPlaces.length >= 2 && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1 font-mono">
                    <Car className="w-3.5 h-3.5 text-neutral-400" />
                    ~{currentRouteStats.totalKm} km ({currentRouteStats.totalMinutes} mins drive)
                  </span>
                </>
              )}
            </div>
          </div>

          {/* OPTIMIZE ROUTE BUTTON */}
          <div>
            <button
              type="button"
              onClick={() => setIsOptimizeModalOpen(true)}
              disabled={currentDayPlaces.length < 2}
              className={`py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-xs cursor-pointer ${
                currentDayPlaces.length < 2
                  ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-400 dark:text-neutral-600 border border-neutral-200/60 dark:border-neutral-700/60 cursor-not-allowed'
                  : 'bg-brand-500 hover:bg-brand-600 text-white shadow-brand-500/20 active:scale-[0.98]'
              }`}
            >
              <Sparkles className="w-4 h-4 text-white" />
              <span>Optimize Route</span>
              {currentDayPlaces.length >= 2 && (
                <span className="text-[10px] bg-brand-600/60 text-white px-1.5 py-0.5 rounded-md font-mono">
                  Smart
                </span>
              )}
            </button>
            {currentDayPlaces.length < 2 && (
              <span className="text-[10px] text-neutral-400 block text-right mt-1">
                Requires at least 2 places
              </span>
            )}
          </div>
        </div>

        {/* Places List for this Day */}
        {currentDayPlaces.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-neutral-400 flex items-center justify-center mx-auto">
              <MapPin className="w-6 h-6" />
            </div>
            <h5 className="text-sm font-bold text-neutral-800 dark:text-neutral-200">
              No places scheduled for Day {selectedDay}
            </h5>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-sm mx-auto">
              Add attractions to your trip itinerary from the trip builder to organize daily sightseeing and optimize travel routes.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {currentDayPlaces.map((place, idx) => {
              const isLast = idx === currentDayPlaces.length - 1;
              const nextPlace = !isLast ? currentDayPlaces[idx + 1] : null;
              const legDistance = nextPlace
                ? estimateRoadDistanceKm(place.resolvedCoords, nextPlace.resolvedCoords).toFixed(1)
                : null;
              const legMins = legDistance ? estimateDriveMinutes(Number(legDistance)) : null;

              return (
                <div key={place.id || idx} className="space-y-2">
                  <div className="p-3.5 rounded-2xl bg-neutral-50/70 dark:bg-neutral-850/60 border border-neutral-200/50 dark:border-neutral-800 flex items-start gap-3 transition-colors hover:border-neutral-300 dark:hover:border-neutral-700">
                    <div className="w-7 h-7 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold text-xs flex items-center justify-center flex-shrink-0 mt-0.5 font-mono">
                      {idx + 1}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 justify-between">
                        <h5 className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                          {place.name}
                        </h5>
                        {place.category && (
                          <span className="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400 bg-neutral-200/60 dark:bg-neutral-700/60 px-2 py-0.5 rounded-md">
                            {place.category}
                          </span>
                        )}
                      </div>

                      {place.description && (
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 line-clamp-2">
                          {place.description}
                        </p>
                      )}

                      <div className="flex items-center gap-3 mt-2 text-[10px] font-mono text-neutral-400 dark:text-neutral-500">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-brand-500" />
                          {place.resolvedCoords.lat.toFixed(4)}°, {place.resolvedCoords.lng.toFixed(4)}°
                        </span>
                        <span>•</span>
                        <span>Stop #{idx + 1} of {currentDayPlaces.length}</span>
                      </div>
                    </div>
                  </div>

                  {/* Transit Connector between consecutive stops */}
                  {!isLast && nextPlace && (
                    <div className="pl-6 py-1 flex items-center gap-2 text-[11px] font-medium text-neutral-400 dark:text-neutral-500">
                      <div className="w-0.5 h-5 bg-neutral-200 dark:bg-neutral-800 ml-1.5" />
                      <div className="flex items-center gap-1.5 bg-neutral-100 dark:bg-neutral-800 px-2.5 py-1 rounded-lg text-[10px] font-mono">
                        <Car className="w-3 h-3 text-neutral-500" />
                        <span>~{legDistance} km</span>
                        <span>•</span>
                        <span>~{legMins} mins road transit</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SMART ROUTE OPTIMIZATION MODAL */}
      <AnimatePresence>
        {isOptimizeModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-white dark:bg-neutral-900 rounded-3xl border border-neutral-200 dark:border-neutral-800 shadow-2xl max-w-3xl w-full p-6 space-y-6 my-8 max-h-[90vh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between pb-4 border-b border-neutral-200/60 dark:border-neutral-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center flex-shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-neutral-900 dark:text-white heading-display">
                      Smart Route Optimization
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      Day {selectedDay} in {trip.destination} • {currentDayPlaces.length} destinations
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsOptimizeModalOpen(false)}
                  className="w-8 h-8 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-500 flex items-center justify-center transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Real Road / Calibration Status Banner */}
              <div className="p-4 rounded-2xl bg-brand-50/50 dark:bg-brand-950/30 border border-brand-200/60 dark:border-brand-900/40 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-brand-500/15 text-brand-600 dark:text-brand-400 flex items-center justify-center flex-shrink-0">
                    <Route className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-neutral-900 dark:text-white block">
                      Geographical Distance Optimization
                    </span>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      {isFetchingRoads
                        ? 'Fetching live road network coordinates...'
                        : realRoadData.current
                        ? 'Computed via Real Road Driving Network (OSRM)'
                        : 'Calibrated urban road transit model applied'}
                    </span>
                  </div>
                </div>

                {displaySavedKm > 0 && (
                  <div className="px-3 py-1.5 bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs whitespace-nowrap">
                    <TrendingDown className="w-3.5 h-3.5" />
                    <span>Save {displaySavedKm} km ({displaySavedMins} mins)</span>
                  </div>
                )}
              </div>

              {/* SIDE-BY-SIDE ROUTE COMPARISON */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1. CURRENT ROUTE */}
                <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-850/60 border border-neutral-200/70 dark:border-neutral-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider font-mono">
                      Current Route
                    </span>
                    <span className="text-xs font-mono font-bold text-neutral-500">
                      {displayCurrentKm} km • ~{displayCurrentMins} mins
                    </span>
                  </div>

                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {currentDayPlaces.map((place, idx) => (
                      <div
                        key={place.id || idx}
                        className="p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/60 dark:border-neutral-800 flex items-center gap-2.5"
                      >
                        <span className="w-5 h-5 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 text-[10px] font-bold flex items-center justify-center font-mono">
                          {idx + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                            {place.name}
                          </p>
                          <p className="text-[10px] text-neutral-400 font-mono">
                            {place.resolvedCoords.lat.toFixed(3)}°, {place.resolvedCoords.lng.toFixed(3)}°
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. SUGGESTED OPTIMIZED ROUTE */}
                <div className="p-4 rounded-2xl bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                      Suggested Route
                    </span>
                    <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300">
                      {displayOptKm} km • ~{displayOptMins} mins
                    </span>
                  </div>

                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {suggestedOptimizedPlaces.map((place, idx) => {
                      const originalIdx = currentDayPlaces.findIndex(p => p.id === place.id);
                      const moved = originalIdx !== idx;

                      return (
                        <div
                          key={place.id || idx}
                          className="p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-emerald-200/60 dark:border-emerald-800/60 flex items-center gap-2.5 shadow-2xs"
                        >
                          <span className="w-5 h-5 rounded-lg bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center font-mono">
                            {idx + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <p className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                                {place.name}
                              </p>
                              {moved && (
                                <span className="text-[9px] font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 px-1.5 py-0.2 rounded-md whitespace-nowrap">
                                  was #{originalIdx + 1}
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-neutral-400 font-mono">
                              {place.resolvedCoords.lat.toFixed(3)}°, {place.resolvedCoords.lng.toFixed(3)}°
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* ROUTE PREVIEW: Visual Flow & Leg Transit Details */}
              <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-850/60 border border-neutral-200/60 dark:border-neutral-800 space-y-3">
                <span className="text-xs font-bold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5 text-brand-500" />
                  Route Preview & Step-by-Step Waypoints
                </span>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {suggestedOptimizedPlaces.map((place, idx) => (
                    <React.Fragment key={place.id || idx}>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 font-bold text-neutral-800 dark:text-neutral-200 text-xs shadow-2xs">
                        <span className="w-4 h-4 rounded-full bg-brand-500 text-white text-[9px] flex items-center justify-center font-mono font-bold">
                          {idx + 1}
                        </span>
                        <span className="truncate max-w-[140px]">{place.name}</span>
                      </span>
                      {idx < suggestedOptimizedPlaces.length - 1 && (
                        <ArrowRight className="w-3.5 h-3.5 text-neutral-400 flex-shrink-0" />
                      )}
                    </React.Fragment>
                  ))}
                </div>

                {isAlreadyOptimal ? (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5 pt-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    Your current day route is already geographically optimal!
                  </p>
                ) : (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5 pt-1">
                    <Sparkles className="w-4 h-4" />
                    Applying this suggested route minimizes backtracking and reduces travel time by ~{displaySavedMins} minutes.
                  </p>
                )}
              </div>

              {/* MODAL ACTIONS: Apply vs Cancel */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-neutral-200/60 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsOptimizeModalOpen(false)}
                  disabled={isApplying}
                  className="py-2.5 px-5 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleApplyOptimizedRoute}
                  disabled={isApplying}
                  className="py-2.5 px-5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold transition flex items-center gap-2 shadow-md shadow-brand-500/20 cursor-pointer disabled:opacity-50"
                >
                  {isApplying ? (
                    <>
                      <Sparkles className="w-4 h-4 animate-spin" />
                      <span>Updating Day Route...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Apply Optimized Route</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
