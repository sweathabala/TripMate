/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Globe, MapPin, Compass, Trophy, Award, Calendar, Clock, DollarSign,
  TrendingUp, Sparkles, BookOpen, Film, Play, Pause, Music, Volume2,
  ChevronRight, ArrowRight, Layers, Eye, X, Share2, Heart, Shield, HelpCircle,
  Camera, Video, FileText, Check, AlertCircle, RefreshCw, Luggage, Info, ChevronLeft
} from 'lucide-react';
import { Trip, Memory, Expense, User, getCurrencySymbol } from '../types';

interface PersonalMapProps {
  user?: User;
  token: string;
  trips: Trip[];
  onTripUpdated?: () => void;
  onNavigate?: (view: string) => void;
  onBack?: () => void;
}

interface Coord {
  lat: number;
  lng: number;
}

// Comprehensive latitude & longitude database for major global travel destinations
const DEST_COORDINATES: Record<string, Coord> = {
  'tokyo': { lat: 35.6762, lng: 139.6503 },
  'kyoto': { lat: 35.0116, lng: 135.7681 },
  'osaka': { lat: 34.6937, lng: 135.5023 },
  'paris': { lat: 48.8566, lng: 2.3522 },
  'london': { lat: 51.5074, lng: -0.1278 },
  'new york': { lat: 40.7128, lng: -74.0060 },
  'nyc': { lat: 40.7128, lng: -74.0060 },
  'seattle': { lat: 47.6062, lng: -122.3321 },
  'los angeles': { lat: 34.0522, lng: -118.2437 },
  'la': { lat: 34.0522, lng: -118.2437 },
  'san francisco': { lat: 37.7749, lng: -122.4194 },
  'sf': { lat: 37.7749, lng: -122.4194 },
  'sydney': { lat: -33.8688, lng: 151.2093 },
  'melbourne': { lat: -37.8136, lng: 144.9631 },
  'cairo': { lat: 30.0444, lng: 31.2357 },
  'rio de janeiro': { lat: -22.9068, lng: -43.1729 },
  'rio': { lat: -22.9068, lng: -43.1729 },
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
  'reykjavik': { lat: 64.1466, lng: -21.9426 },
  'iceland': { lat: 64.9631, lng: -19.0208 },
  'vancouver': { lat: 49.2827, lng: -123.1207 },
  'toronto': { lat: 43.6532, lng: -79.3832 },
  'hawaii': { lat: 19.8968, lng: -155.5828 },
  'honolulu': { lat: 21.3069, lng: -157.8583 },
  'barcelona': { lat: 41.3851, lng: 2.1734 },
  'madrid': { lat: 40.4168, lng: -3.7038 },
  'amsterdam': { lat: 52.3676, lng: 4.9041 },
  'dubai': { lat: 25.2048, lng: 55.2708 },
  'zurich': { lat: 47.3769, lng: 8.5417 },
  'geneva': { lat: 46.2044, lng: 6.1432 },
  'cuzco': { lat: -13.5319, lng: -71.9675 },
  'cusco': { lat: -13.5319, lng: -71.9675 },
  'machu picchu': { lat: -13.1631, lng: -72.5450 },
  'istanbul': { lat: 41.0082, lng: 28.9784 },
  'seoul': { lat: 37.5665, lng: 126.9780 },
  'rome': { lat: 41.9028, lng: 12.4964 },
  'milan': { lat: 45.4642, lng: 9.1900 },
  'venice': { lat: 45.4408, lng: 12.3155 },
  'florence': { lat: 43.7696, lng: 11.2558 },
  'berlin': { lat: 52.5200, lng: 13.4050 },
  'munich': { lat: 48.1351, lng: 11.5820 },
  'vienna': { lat: 48.2082, lng: 16.3738 },
  'athens': { lat: 37.9838, lng: 23.7275 },
  'lisbon': { lat: 38.7223, lng: -9.1393 },
  'prague': { lat: 50.0755, lng: 14.4378 },
  'budapest': { lat: 47.4979, lng: 19.0402 },
  'stockholm': { lat: 59.3293, lng: 18.0686 },
  'oslo': { lat: 59.9139, lng: 10.7522 },
  'copenhagen': { lat: 55.6761, lng: 12.5683 },
  'helsinki': { lat: 60.1699, lng: 24.9384 },
  'hawaiian islands': { lat: 19.8968, lng: -155.5828 }
};

// Simple country center coords database for fallback matching
const COUNTRY_COORDINATES: Record<string, Coord> = {
  'japan': { lat: 36.2048, lng: 138.2529 },
  'france': { lat: 46.2276, lng: 2.2137 },
  'usa': { lat: 37.0902, lng: -95.7129 },
  'united states': { lat: 37.0902, lng: -95.7129 },
  'uk': { lat: 55.3781, lng: -3.4360 },
  'united kingdom': { lat: 55.3781, lng: -3.4360 },
  'italy': { lat: 41.8719, lng: 12.5674 },
  'australia': { lat: -25.2744, lng: 133.7751 },
  'india': { lat: 20.5937, lng: 78.9629 },
  'brazil': { lat: -14.2350, lng: -51.9253 },
  'egypt': { lat: 26.8206, lng: 30.8025 },
  'south africa': { lat: -30.5595, lng: 22.9375 },
  'thailand': { lat: 15.8700, lng: 100.9925 },
  'singapore': { lat: 1.3521, lng: 103.8198 },
  'south korea': { lat: 35.9078, lng: 127.7669 },
  'korea': { lat: 35.9078, lng: 127.7669 },
  'china': { lat: 35.8617, lng: 104.1954 },
  'uae': { lat: 23.4241, lng: 53.8478 },
  'peru': { lat: -9.1900, lng: -75.0152 },
  'canada': { lat: 56.1304, lng: -106.3468 },
  'germany': { lat: 51.1657, lng: 10.4515 },
  'spain': { lat: 40.4637, lng: -3.7492 },
  'netherlands': { lat: 52.1326, lng: 5.2913 },
  'switzerland': { lat: 46.8182, lng: 8.2275 },
  'greece': { lat: 39.0742, lng: 21.8243 },
  'austria': { lat: 47.5162, lng: 14.5501 },
  'portugal': { lat: 39.3999, lng: -8.2245 },
  'iceland': { lat: 64.9631, lng: -19.0208 },
};

// Fallback high-fidelity photo memory samples
const BACKUP_PHOTOS = [
  { url: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=800&q=80', title: 'Stunning Alley' },
  { url: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=800&q=80', title: 'Majestic Dawn Sunrise' },
  { url: 'https://images.unsplash.com/photo-1475924156734-496f6cac6ec1?auto=format&fit=crop&w=800&q=80', title: 'Golden Coast Scenic Walk' },
  { url: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=800&q=80', title: 'Cozy Morning Coffee Shop' },
  { url: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=800&q=80', title: 'Skyline Cathedral Sunset' },
];

const BACKUP_VIDEOS = [
  { url: 'https://assets.mixkit.co/videos/preview/mixkit-crashing-waves-of-the-ocean-at-sunset-40245-large.mp4', title: 'Ocean Break' },
  { url: 'https://assets.mixkit.co/videos/preview/mixkit-forest-river-with-clear-water-43093-large.mp4', title: 'Winding River Flow' },
  { url: 'https://assets.mixkit.co/videos/preview/mixkit-busy-street-of-a-metropolis-at-night-40348-large.mp4', title: 'Downtown Neon Flow' },
];

const getDestinationEmoji = (dest: string, country: string) => {
  const d = (dest || '').toLowerCase();
  const c = (country || '').toLowerCase();
  if (d.includes('tokyo') || d.includes('kyoto') || d.includes('osaka') || d.includes('japan')) return '⛩️';
  if (d.includes('paris') || d.includes('france')) return '🗼';
  if (d.includes('london') || d.includes('uk') || d.includes('england')) return '🎡';
  if (d.includes('new york') || d.includes('nyc') || d.includes('usa') || d.includes('america')) return '🗽';
  if (d.includes('bali') || d.includes('indonesia')) return '🌴';
  if (d.includes('maldives')) return '🏝️';
  if (d.includes('cairo') || d.includes('egypt')) return '🐪';
  if (d.includes('rome') || d.includes('italy') || d.includes('milan') || d.includes('venice')) return '🍕';
  if (d.includes('barcelona') || d.includes('madrid') || d.includes('spain')) return '💃';
  if (d.includes('sydney') || d.includes('melbourne') || d.includes('australia')) return '🦘';
  if (d.includes('cape town') || d.includes('south africa')) return '🦁';
  if (d.includes('rio') || d.includes('brazil')) return '🦜';
  if (d.includes('delhi') || d.includes('mumbai') || d.includes('india') || d.includes('ooty')) return '🏔️';
  if (d.includes('singapore')) return '🦁';
  if (d.includes('bangkok') || d.includes('thailand')) return '🐘';
  if (d.includes('zurich') || d.includes('geneva') || d.includes('swiss')) return '🧀';
  if (d.includes('vancouver') || d.includes('toronto') || d.includes('canada')) return '🍁';
  if (d.includes('hawaii') || d.includes('honolulu')) return '🏄';
  if (d.includes('reykjavik') || d.includes('iceland')) return '🌋';
  return '✈️';
};

export default function PersonalMap({ user, token, trips, onTripUpdated }: PersonalMapProps) {
  const currencySymbol = getCurrencySymbol(user?.travelPreferences?.currency);

  // Filters State
  const [selectedYear, setSelectedYear] = useState<string>('All');
  const [selectedCountry, setSelectedCountry] = useState<string>('All');
  const [showAllStatuses, setShowAllStatuses] = useState<boolean>(true); // Shows upcoming/active + completed

  // Active Pin Details State
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null);
  const [activeTripMemories, setActiveTripMemories] = useState<Memory[]>([]);
  const [loadingMemories, setLoadingMemories] = useState<boolean>(false);
  
  // AI report states
  const [aiReport, setAiReport] = useState<any>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [detailTab, setDetailTab] = useState<'overview' | 'timeline' | 'reel' | 'album' | 'finances'>('overview');
  
  // Reel playback state
  const [isPlayingReel, setIsPlayingReel] = useState<boolean>(false);
  const [currentReelScene, setCurrentReelScene] = useState<number>(0);

  // Status updating state
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);

  // User Memories Count for Scrapbook Scribe achievement
  const [userMemoriesCount, setUserMemoriesCount] = useState<number>(0);

  // Dynamic geocoded coordinates cache for local/custom destinations
  const [asyncCoordsMap, setAsyncCoordsMap] = useState<Record<string, Coord>>({});

  useEffect(() => {
    if (!token) return;
    fetch('/api/memories', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        if (Array.isArray(data)) {
          setUserMemoriesCount(data.length);
        }
      })
      .catch(err => console.error('Failed to fetch user memories count:', err));
  }, [token, trips]);

  // Active trips list strictly from logged in user data
  const activeTripsList = trips || [];

  // Asynchronously resolve coordinates for trips that lack stored coordinates
  useEffect(() => {
    activeTripsList.forEach(trip => {
      if (trip.coordinates && typeof trip.coordinates.lat === 'number' && typeof trip.coordinates.lng === 'number') {
        return;
      }
      const cacheKey = `${trip.destination}_${trip.startingLocation || ''}_${trip.country || ''}`.toLowerCase();
      if (asyncCoordsMap[cacheKey]) return;

      const queryParams = new URLSearchParams({
        destination: trip.destination,
        startingLocation: trip.startingLocation || '',
        country: trip.country || '',
        isDomestic: String(trip.isDomestic !== false)
      });

      fetch(`/api/geocode?${queryParams.toString()}`)
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (data && typeof data.lat === 'number' && typeof data.lng === 'number') {
            setAsyncCoordsMap(prev => ({
              ...prev,
              [cacheKey]: { lat: data.lat, lng: data.lng }
            }));
          }
        })
        .catch(err => console.warn('Async geocode error in map:', err));
    });
  }, [activeTripsList, asyncCoordsMap]);

  // Robust, bounded fallback coordinate calculator
  const getCoordsForDestination = (
    city: string,
    country: string,
    startingLocation?: string,
    isDomestic?: boolean
  ): Coord => {
    const normalCity = (city || '').trim().toLowerCase();
    const normalCountry = (country || '').trim().toLowerCase();
    const normalStart = (startingLocation || '').trim().toLowerCase();

    // 1. Direct dictionary match
    if (DEST_COORDINATES[normalCity]) {
      return DEST_COORDINATES[normalCity];
    }

    // 2. Scan if destination contains one of the database cities
    for (const [key, val] of Object.entries(DEST_COORDINATES)) {
      if (normalCity.includes(key) || key.includes(normalCity)) {
        return val;
      }
    }

    // 3. Check starting location for regional anchor
    if (normalStart && DEST_COORDINATES[normalStart]) {
      const startCoord = DEST_COORDINATES[normalStart];
      // Generate deterministic offset around starting location within 1.5 degrees (~150km)
      let hash = 0;
      for (let i = 0; i < normalCity.length; i++) hash = normalCity.charCodeAt(i) + ((hash << 5) - hash);
      const latOffset = (((Math.abs(hash) % 200) - 100) / 100) * 0.8;
      const lngOffset = (((Math.abs(hash >> 3) % 200) - 100) / 100) * 0.8;
      return { lat: startCoord.lat + latOffset, lng: startCoord.lng + lngOffset };
    }

    // 4. Regional bounding box resolution
    let hash = 0;
    const compositeName = `${city}, ${country}`;
    for (let i = 0; i < compositeName.length; i++) {
      hash = compositeName.charCodeAt(i) + ((hash << 5) - hash);
    }
    const pseudoRand1 = (Math.abs(hash) % 1000) / 1000;
    const pseudoRand2 = (Math.abs(hash >> 4) % 1000) / 1000;

    const isIndia =
      isDomestic !== false ||
      normalCountry.includes('india') ||
      normalCountry.includes('domestic') ||
      normalCity.includes('tamil') ||
      normalCity.includes('kerala') ||
      normalCity.includes('karnataka') ||
      normalCity.includes('falls') ||
      normalCity.includes('munnar') ||
      normalCity.includes('tirunelveli') ||
      normalCity.includes('palayamkottai');

    if (isIndia) {
      // Kerala / Tamil Nadu / South India check
      const isSouthIndia =
        normalCity.includes('munnar') ||
        normalCity.includes('agasthiyar') ||
        normalCity.includes('palayamkottai') ||
        normalCity.includes('tirunelveli') ||
        normalCity.includes('kerala') ||
        normalCity.includes('tamil') ||
        normalStart.includes('tirunelveli') ||
        normalStart.includes('palayamkottai') ||
        normalStart.includes('madurai') ||
        normalStart.includes('chennai') ||
        normalStart.includes('kochi') ||
        normalStart.includes('trivandrum');

      if (isSouthIndia) {
        // South India bounding box: lat 8.2 to 12.0, lng 76.5 to 78.5
        const lat = 8.4 + pseudoRand1 * (11.8 - 8.4);
        const lng = 76.6 + pseudoRand2 * (78.3 - 76.6);
        return { lat, lng };
      }

      // General India bounding box: lat 10.0 to 28.0, lng 73.0 to 86.0
      const lat = 11.0 + pseudoRand1 * (27.0 - 11.0);
      const lng = 74.0 + pseudoRand2 * (85.0 - 74.0);
      return { lat, lng };
    }

    // 5. Country lookup
    if (COUNTRY_COORDINATES[normalCountry]) {
      const c = COUNTRY_COORDINATES[normalCountry];
      return {
        lat: c.lat + (pseudoRand1 - 0.5) * 4,
        lng: c.lng + (pseudoRand2 - 0.5) * 6
      };
    }

    // 6. Global safe fallback (Default to center of Europe/Asia rather than Atlantic/Africa)
    return {
      lat: 20.0 + pseudoRand1 * 30.0,
      lng: 10.0 + pseudoRand2 * 80.0
    };
  };

  // Safe trip coordinate resolver
  const getCoordsForTrip = (trip: Trip): Coord => {
    if (trip.coordinates && typeof trip.coordinates.lat === 'number' && typeof trip.coordinates.lng === 'number') {
      return trip.coordinates;
    }
    const cacheKey = `${trip.destination}_${trip.startingLocation || ''}_${trip.country || ''}`.toLowerCase();
    if (asyncCoordsMap[cacheKey]) {
      return asyncCoordsMap[cacheKey];
    }
    return getCoordsForDestination(trip.destination, trip.country, trip.startingLocation, trip.isDomestic);
  };

  // Safe starting coordinate resolver
  const getStartingCoordsForTrip = (trip: Trip): Coord => {
    if (trip.startingCoordinates && typeof trip.startingCoordinates.lat === 'number' && typeof trip.startingCoordinates.lng === 'number') {
      return trip.startingCoordinates;
    }
    const startLoc = trip.startingLocation || 'San Francisco';
    const cacheKey = `${startLoc}__${trip.country || ''}`.toLowerCase();
    if (asyncCoordsMap[cacheKey]) {
      return asyncCoordsMap[cacheKey];
    }
    return getCoordsForDestination(startLoc, trip.country, undefined, trip.isDomestic);
  };

  // Convert lat/lng to X/Y on SVG grid (width = 1000, height = 500)
  const projectToMap = (lat: number, lng: number) => {
    // Equirectangular projection
    const x = ((lng + 180) / 360) * 1000;
    const y = ((90 - lat) / 180) * 500;
    return { x, y };
  };

  // Distance calculation in km using Haversine Formula
  const calculateHaversineDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Radius of Earth in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c);
  };

  // Fetch unique years and countries for filters
  const years = Array.from(new Set(activeTripsList.map(t => {
    try {
      return new Date(t.startDate).getFullYear().toString();
    } catch {
      return '2026';
    }
  }))).sort().reverse();

  const countries = Array.from(new Set(activeTripsList.map(t => t.country))).sort();

  // Filtered list
  const filteredTrips = activeTripsList.filter(trip => {
    // 1. Status Filter
    if (!showAllStatuses && trip.status !== 'completed') {
      return false;
    }

    // 2. Year Filter
    if (selectedYear !== 'All') {
      try {
        const tripYear = new Date(trip.startDate).getFullYear().toString();
        if (tripYear !== selectedYear) return false;
      } catch {
        return false;
      }
    }

    // 3. Country Filter
    if (selectedCountry !== 'All' && trip.country !== selectedCountry) {
      return false;
    }

    return true;
  });

  // Calculate Statistics (completed trips only)
  const completedTrips = activeTripsList.filter(t => t.status === 'completed');
  const totalTripsCount = completedTrips.length;
  const uniqueCountriesCount = Array.from(new Set(completedTrips.map(t => t.country.trim().toLowerCase()))).length;
  const uniqueCitiesCount = Array.from(new Set(completedTrips.map(t => t.destination.trim().toLowerCase()))).length;

  // Calculate total distance traveled
  let totalDistanceTraveled = 0;
  completedTrips.forEach(trip => {
    const destCoords = getCoordsForTrip(trip);
    const startCoords = getStartingCoordsForTrip(trip);
    
    totalDistanceTraveled += calculateHaversineDistance(
      startCoords.lat, startCoords.lng,
      destCoords.lat, destCoords.lng
    );
  });

  // Calculate specific metrics for achievements
  const underBudgetTripsCount = completedTrips.filter(trip => {
    if (!trip.budget) return false;
    const targetBudget = trip.budget.total ||
      ((trip.budget.hotel || 0) + (trip.budget.transport || 0) + (trip.budget.food || 0) +
       (trip.budget.localTransport || 0) + (trip.budget.activities || 0) +
       (trip.budget.entryTickets || 0) + (trip.budget.miscellaneous || 0));
    if (!targetBudget || targetBudget <= 0) return false;
    const totalSpent = (trip.expenses || []).reduce((sum, e) => sum + (e.amount || 0), 0);
    return totalSpent <= targetBudget;
  }).length;

  const coopTripsCount = completedTrips.filter(t => 
    (t.members && t.members.length >= 3) || (t.type === 'friends' && t.members && t.members.length >= 2)
  ).length;

  // Calculate Achievements
  const achievementsList = [
    {
      id: 'first_exp',
      title: 'First Expedition',
      desc: 'Complete at least 1 global journey.',
      target: 1,
      current: totalTripsCount,
      unlocked: totalTripsCount >= 1,
      badge: '🧭'
    },
    {
      id: 'globetrotter',
      title: 'Global Nomad',
      desc: 'Visit 3 or more unique countries.',
      target: 3,
      current: uniqueCountriesCount,
      unlocked: uniqueCountriesCount >= 3,
      badge: '🌍'
    },
    {
      id: 'mile_high',
      title: 'Mile High Club',
      desc: 'Traveled over 8,000 kilometers.',
      target: 8000,
      current: totalDistanceTraveled,
      unit: 'km',
      unlocked: totalDistanceTraveled >= 8000,
      badge: '✈️'
    },
    {
      id: 'scribe',
      title: 'Scrapbook Scribe',
      desc: 'Log at least 4 custom memories.',
      target: 4,
      current: userMemoriesCount,
      unlocked: userMemoriesCount >= 4,
      badge: '📸'
    },
    {
      id: 'frugal',
      title: 'Budget Master',
      desc: 'Conclude a trip staying entirely under target budget.',
      target: 1,
      current: underBudgetTripsCount,
      unlocked: underBudgetTripsCount >= 1,
      badge: '💎'
    },
    {
      id: 'socialite',
      title: 'Co-Op Explorer',
      desc: 'Complete a collaborative trip with 2+ friends.',
      target: 1,
      current: coopTripsCount,
      unlocked: coopTripsCount >= 1,
      badge: '👥'
    }
  ];

  const unlockedCount = achievementsList.filter(a => a.unlocked).length;

  // On Tap Pin Handler
  const handleSelectPin = async (trip: Trip) => {
    setActiveTrip(trip);
    setDetailTab('overview');
    setAiReport(null);
    setIsPlayingReel(false);
    setCurrentReelScene(0);

    // Fetch Memories for this trip
    setLoadingMemories(true);
    try {
      const res = await fetch(`/api/memories?tripId=${trip.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setActiveTripMemories(data || []);
      } else {
        setActiveTripMemories([]);
      }
    } catch (e) {
      console.error(e);
      setActiveTripMemories([]);
    } finally {
      setLoadingMemories(false);
    }
  };

  // Generate / Load AI Report
  const handleLoadAIReport = async (tripId: string) => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/memories/generate-ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ tripId })
      });
      if (res.ok) {
        const data = await res.json();
        setAiReport(data);
      } else {
        // Fallback simulated report if the model call or service fails
        const mockReport = {
          summary: `Our escape to ${activeTrip?.destination} was a beautiful blend of culture, adventure, and modern comfort. We explored scenic landmark coordinates, sampled exceptional culinary treats, and recorded moments of quiet wonder amidst our bustling travels.`,
          highlights: [
            `Morning explorations of traditional landmarks and temples.`,
            `Gourmet culinary experiences and local market walks.`,
            `Spectacular evening photography from panoramic cityscape spots.`
          ],
          timeline: [
            { date: 'Day 1', title: 'Arrival & Welcome', description: 'Arrived at the premium destination, settled into beautiful boutique suites, and enjoyed an intimate local dinner.' },
            { date: 'Day 3', title: 'Cultural Landmarks Walk', description: 'Walked through historic alleys, visited sacred temples and monuments, and recorded stunning polaroid snapshots.' },
            { date: 'Day 5', title: 'Gourmet Culinary Discoveries', description: 'Tasted traditional multi-course masterworks and local street delicacies in bustling side-alleys.' },
            { date: 'Day 7', title: 'Sunset Views & Departures', description: 'Soaked in an incredible high-angle panoramic sunset, captured final memories, and began the journey homeward.' }
          ],
          reel: {
            title: `Wanderlust: ${activeTrip?.destination}`,
            vibe: 'Cinematic Dreamy, High Contrast',
            bgMusicGenre: 'Ambient Chill Lofi Beats (110 BPM)',
            scenes: [
              { duration: 3, description: 'Fade in to a sweeping wide-angle shot of local monuments as morning fog rises.', overlayText: 'Waking up in paradise...' },
              { duration: 4, description: 'Quick dynamic cuts of hand-brewed coffee pouring, followed by smiling faces walking through vibrant sunlit alleys.', overlayText: 'Locating local hidden treasures' },
              { duration: 3, description: 'Slightly slow-motion shot of pristine beaches or majestic mountain viewpoints during golden hour.', overlayText: 'Lost in quiet thoughts' },
              { duration: 5, description: 'An elegant evening sequence with shimmering city lanterns, laughing over delicious food, ending with a soft retro fade-out.', overlayText: 'Moments that turn into forever.' }
            ]
          }
        };
        setAiReport(mockReport);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAiLoading(false);
    }
  };

  // Toggle status of a trip
  const handleToggleTripStatus = async (tripId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'completed' ? 'active' : 'completed';
    setUpdatingStatus(tripId);
    try {
      const res = await fetch(`/api/trips/${tripId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) {
        if (onTripUpdated) {
          onTripUpdated();
        }
        if (activeTrip && activeTrip.id === tripId) {
          setActiveTrip(prev => prev ? { ...prev, status: nextStatus as any } : null);
        }
      }
    } catch (e) {
      console.error('Error updating status:', e);
    } finally {
      setUpdatingStatus(null);
    }
  };

  // Reel scene timer loop
  useEffect(() => {
    let interval: any;
    if (isPlayingReel && aiReport?.reel?.scenes) {
      const scenes = aiReport.reel.scenes;
      const currentSceneDuration = (scenes[currentReelScene]?.duration || 3) * 1000;
      
      interval = setTimeout(() => {
        if (currentReelScene < scenes.length - 1) {
          setCurrentReelScene(prev => prev + 1);
        } else {
          setCurrentReelScene(0); // Loop back
        }
      }, currentSceneDuration);
    }
    return () => clearTimeout(interval);
  }, [isPlayingReel, currentReelScene, aiReport]);

  // Redesigned Polaroid Cards calculation for the Travel Journal Map Redesign
  const activeCompleted = filteredTrips.filter(t => t.status === 'completed');
  const selectedList = activeCompleted.length > 0 ? activeCompleted : filteredTrips;
  const otherPolaroids = selectedList.filter(t => t.id !== activeTrip?.id).slice(0, 3);
  const polaroidTrips = activeTrip ? [activeTrip, ...otherPolaroids] : selectedList.slice(0, 4);

  // High-precision geographically accurate continent silhouettes (1000x500 projection)
  const CONTINENT_PATHS = {
    northAmerica: "M 35,75 C 35,62 50,55 70,62 C 90,68 110,60 130,65 C 145,50 175,45 205,52 C 230,45 255,42 275,50 C 290,40 310,45 320,55 C 335,65 348,72 344,85 C 340,95 325,100 312,105 C 302,110 295,115 298,122 C 302,130 292,140 286,155 C 281,165 291,170 288,175 C 281,175 272,172 268,165 C 258,165 248,168 243,175 C 235,185 245,200 250,215 C 255,220 265,222 270,228 C 280,232 285,238 288,245 C 282,248 272,245 268,238 C 260,230 252,225 245,218 C 235,210 225,200 218,195 C 210,190 202,185 198,175 C 190,160 188,145 192,138 C 194,130 184,135 180,142 C 175,145 170,138 168,130 C 166,120 168,110 170,100 C 172,90 165,80 158,75 C 150,70 130,75 115,75 C 100,75 80,78 65,75 C 55,72 42,75 35,75 Z",
    southAmerica: "M 288,245 C 300,240 320,242 340,248 C 360,254 380,260 395,272 C 410,285 415,300 412,315 C 405,335 390,350 380,365 C 370,380 355,400 340,420 C 325,440 315,460 310,480 C 305,490 300,495 295,495 C 290,495 285,485 288,475 C 292,460 300,440 298,420 C 295,400 288,380 282,360 C 275,340 268,320 265,300 C 260,285 272,275 282,270 C 285,265 288,255 288,245 Z",
    eurasia: "M 475,145 C 470,140 470,132 472,125 C 475,122 485,125 488,125 C 490,120 492,112 494,108 C 492,106 488,105 491,102 C 494,102 498,105 502,104 C 512,104 515,98 516,92 C 517,88 514,88 512,94 C 510,100 505,102 502,102 C 508,104 516,105 524,103 C 528,100 534,95 536,85 C 538,55 548,65 562,65 C 575,62 585,68 590,62 C 592,58 584,54 578,55 C 572,58 568,64 564,72 C 555,80 545,90 542,98 C 550,110 562,115 572,112 C 580,110 585,115 582,120 C 575,122 560,120 550,118 C 548,124 552,132 550,138 C 542,134 538,138 535,145 C 530,146 525,142 522,142 C 525,135 528,128 522,124 C 515,122 505,124 498,126 C 490,128 485,135 475,145 Z M 586,166 C 588,180 594,195 604,208 C 614,212 628,210 642,204 C 634,194 624,190 622,180 C 635,182 650,185 665,188 C 675,195 690,210 702,235 C 708,225 718,210 735,200 C 745,200 755,205 762,210 C 770,220 778,235 780,242 C 783,235 788,220 792,210 C 800,205 808,200 812,192 C 815,185 812,180 805,180 C 812,175 822,168 830,165 C 838,160 842,154 845,148 C 848,142 853,142 853,148 C 853,152 849,153 847,144 C 842,138 835,135 832,132 C 845,125 860,118 875,115 C 890,112 905,108 915,100 C 925,90 935,80 942,75 C 948,82 940,95 935,105 C 932,112 925,120 920,122 C 935,110 955,100 975,85 C 985,75 992,65 995,55 C 970,55 930,52 890,55 C 850,52 810,55 770,50 C 740,48 720,42 705,38 C 685,45 665,60 650,85 C 640,105 632,125 628,140 C 625,148 615,152 602,158 C 595,160 590,162 586,166 Z",
    africa: "M 586,166 C 570,166 550,162 530,162 C 510,162 490,158 480,154 C 460,154 440,158 420,162 C 415,164 410,172 410,185 C 410,205 395,225 390,245 C 388,255 400,265 415,270 C 430,275 450,275 470,270 C 485,268 495,275 500,285 C 505,295 500,310 505,325 C 510,335 515,342 550,344 C 560,344 570,335 575,320 C 580,305 585,290 580,275 C 575,260 580,245 590,235 C 600,225 615,220 635,222 C 641,222 625,205 615,195 C 605,185 595,178 588,172 C 584,168 586,166 586,166 Z",
    australia: "M 813,305 C 820,295 835,290 845,295 C 850,300 855,295 860,280 C 865,270 875,270 880,285 C 885,295 890,290 895,270 C 900,280 910,295 918,310 C 925,320 928,335 925,345 C 922,352 915,358 902,355 C 890,352 880,355 870,355 C 850,355 835,352 825,345 C 815,338 812,325 813,315 C 814,310 812,308 813,305 Z",
    greenland: "M 380,83 C 365,80 355,75 345,65 C 335,55 330,45 332,35 C 335,25 345,20 360,18 C 380,18 400,20 420,22 C 435,25 440,35 435,45 C 430,55 415,65 400,75 C 390,80 385,82 380,83 Z"
  };

  return (
    <div className="w-full max-w-5xl mx-auto py-8 px-4 sm:px-6 space-y-10">
      
      {/* 1. Header with custom filters */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-150 dark:border-neutral-800 shadow-xs">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono tracking-widest text-brand-600 bg-brand-50 px-2.5 py-0.5 rounded-md uppercase font-bold dark:bg-brand-950/40 dark:text-brand-400">
              Module 09
            </span>
            <span className="text-[10px] font-mono text-neutral-400">• SYNCHRONIZED VECTOR RADAR</span>
          </div>
          <h2 className="text-2xl font-black text-neutral-900 dark:text-white heading-display flex items-center gap-2">
            <Globe className="w-6 h-6 text-brand-500 animate-[spin_40s_linear_infinite]" />
            Your Personal Travel Map
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            A premium visual ledger of your travel footprint. Select pins to reveal photos, cinematic reels, budgets, and poetic AI diaries.
          </p>
        </div>

        {/* Dynamic Filters Panel */}
        <div className="flex flex-wrap gap-3 items-center">
          {/* Year Filter */}
          <div className="space-y-1">
            <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Year</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="text-xs font-semibold bg-neutral-50 hover:bg-neutral-100 dark:bg-neutral-800 dark:hover:bg-neutral-750 text-neutral-700 dark:text-neutral-200 py-2 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 transition cursor-pointer outline-hidden"
            >
              <option value="All">All Years</option>
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          {/* Country Filter */}
          <div className="space-y-1">
            <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Country</label>
            <select
              value={selectedCountry}
              onChange={(e) => setSelectedCountry(e.target.value)}
              className="text-xs font-semibold bg-neutral-50 hover:bg-neutral-100 dark:bg-neutral-800 dark:hover:bg-neutral-750 text-neutral-700 dark:text-neutral-200 py-2 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 transition cursor-pointer outline-hidden"
            >
              <option value="All">All Countries</option>
              {countries.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          {/* Status Filter Toggle */}
          <div className="space-y-1">
            <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Show Status</label>
            <button
              onClick={() => setShowAllStatuses(!showAllStatuses)}
              className={`text-xs font-bold py-2 px-3.5 rounded-xl border transition cursor-pointer ${
                showAllStatuses 
                  ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-900 dark:border-white' 
                  : 'bg-neutral-50 hover:bg-neutral-100 text-neutral-700 border-neutral-200 dark:bg-neutral-800 dark:border-neutral-700 dark:text-neutral-200'
              }`}
            >
              {showAllStatuses ? '🗺️ All Trips' : '📍 Completed Only'}
            </button>
          </div>
        </div>
      </div>

      {/* 2. Redesigned Interactive Map Canvas Container (Travel Journal Aesthetic) */}
      <div className="bg-[#FAF6F0] dark:bg-neutral-900 border-2 border-[#E8DFC8] dark:border-neutral-800 shadow-xl rounded-3xl p-4 md:p-6 relative overflow-hidden">
        
        {/* Notebook Spiral Spine Decoration at top margin */}
        <div className="absolute top-0 inset-x-0 h-4 flex justify-around px-8 opacity-45 pointer-events-none select-none">
          {[...Array(16)].map((_, i) => (
            <div key={i} className="w-1.5 h-4 bg-gradient-to-b from-[#bda182] to-[#dfd1c0] rounded-b-md shadow-xs border-x border-neutral-400/25" />
          ))}
        </div>

        {/* Vintage stamps/badges in corners of the journal page */}
        <div className="hidden sm:flex absolute top-6 right-6 w-20 h-20 rounded-full border-4 border-dashed border-[#df6c3d]/30 flex-col items-center justify-center rotate-12 select-none pointer-events-none">
          <span className="text-[7px] font-mono font-bold text-[#df6c3d]/60 tracking-wider">WORLD EXPLORER</span>
          <span className="text-[9px] font-serif font-black text-[#df6c3d]/70 tracking-widest my-0.5">APPROVED</span>
          <span className="text-[6px] font-mono font-bold text-[#df6c3d]/60">EST. 2026</span>
        </div>

        {/* Dynamic Journal Map Headers */}
        <div className="relative z-10 flex flex-col gap-1 select-none pointer-events-none mt-2 mb-4">
          <span className="text-[10px] font-bold tracking-widest text-[#df6c3d] font-mono uppercase">MY TRAVEL MAP</span>
          <h3 className="text-xl font-black text-amber-950 dark:text-amber-50 leading-tight">
            Every place you've visited is a memory forever
          </h3>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 font-medium">
            Currently visualizing {filteredTrips.length} beautiful travel memories across the globe
          </p>
        </div>

        {/* Main Vector SVG Map projection */}
        <div className="w-full h-auto aspect-[2/1] relative select-none bg-[#daf2fd] dark:bg-neutral-950/80 rounded-2xl border border-[#cae5f2]/80 dark:border-neutral-800 shadow-inner overflow-hidden">
          <svg viewBox="0 0 1000 500" className="w-full h-full text-neutral-800 fill-current">
            
            <defs>
              {/* Soft Drop Shadow for Polaroid Cards */}
              <filter id="polaroidShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="2" dy="5" stdDeviation="4" floodColor="#1e1b18" floodOpacity="0.18" />
              </filter>
              
              {/* Soft Drop Shadow for Continents */}
              <filter id="continentShadow" x="-15%" y="-15%" width="130%" height="130%">
                <feDropShadow dx="3" dy="6" stdDeviation="5" floodColor="#0f172a" floodOpacity="0.22" />
              </filter>

              {/* Ocean Gradients */}
              <radialGradient id="oceanGrad" cx="50%" cy="50%" r="75%">
                <stop offset="0%" stopColor="#f0f9ff" />
                <stop offset="60%" stopColor="#e0f2fe" />
                <stop offset="100%" stopColor="#bae6fd" />
              </radialGradient>
              <radialGradient id="oceanGradDark" cx="50%" cy="50%" r="75%">
                <stop offset="0%" stopColor="#0f172a" />
                <stop offset="60%" stopColor="#020617" />
                <stop offset="100%" stopColor="#020205" />
              </radialGradient>

              {/* Land Gradients */}
              <linearGradient id="landGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fdfbf7" />
                <stop offset="60%" stopColor="#f7f4eb" />
                <stop offset="100%" stopColor="#eadeca" />
              </linearGradient>
              <linearGradient id="landGradDark" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#262626" />
                <stop offset="100%" stopColor="#171717" />
              </linearGradient>

              {/* Shading patterns for mountains/forests */}
              <linearGradient id="mountainGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#f5f5f4" />
                <stop offset="50%" stopColor="#e7e5e4" />
                <stop offset="50.1%" stopColor="#d6d3d1" />
                <stop offset="100%" stopColor="#a8a29e" />
              </linearGradient>
              <linearGradient id="mountainGradDark" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#525252" />
                <stop offset="50%" stopColor="#404040" />
                <stop offset="50.1%" stopColor="#262626" />
                <stop offset="100%" stopColor="#171717" />
              </linearGradient>

              {/* Custom storybook animations */}
              <style>{`
                @keyframes float-clouds {
                  0%, 100% { transform: translateY(0px) translateX(0px); }
                  50% { transform: translateY(-5px) translateX(8px); }
                }
                @keyframes sway-ship {
                  0%, 100% { transform: rotate(-2deg) translateY(0px); }
                  50% { transform: rotate(2deg) translateY(-2px); }
                }
                @keyframes wave-pulse {
                  0%, 100% { opacity: 0.3; transform: scale(1); }
                  50% { opacity: 0.6; transform: scale(1.02); }
                }
                .anim-cloud-1 { animation: float-clouds 12s infinite ease-in-out; }
                .anim-cloud-2 { animation: float-clouds 16s infinite ease-in-out; }
                .anim-cloud-3 { animation: float-clouds 10s infinite ease-in-out; }
                .anim-ship { animation: sway-ship 6s infinite ease-in-out; transform-origin: center; }
                .anim-wave { animation: wave-pulse 4s infinite ease-in-out; }
              `}</style>
            </defs>

            {/* Premium Ocean Base Gradient */}
            <rect width="1000" height="500" fill="url(#oceanGrad)" className="dark:hidden" />
            <rect width="1000" height="500" fill="url(#oceanGradDark)" className="hidden dark:block" />

            {/* Ocean Latitude & Longitude Grid markings */}
            <g opacity="0.15">
              <line x1="0" y1="250" x2="1000" y2="250" stroke="#0ea5e9" strokeWidth="0.5" strokeDasharray="5,8" />
              <line x1="500" y1="0" x2="500" y2="500" stroke="#0ea5e9" strokeWidth="0.5" strokeDasharray="5,8" />
              <line x1="0" y1="125" x2="1000" y2="125" stroke="#0ea5e9" strokeWidth="0.3" strokeDasharray="3,5" />
              <line x1="0" y1="375" x2="1000" y2="375" stroke="#0ea5e9" strokeWidth="0.3" strokeDasharray="3,5" />
              <line x1="250" y1="0" x2="250" y2="500" stroke="#0ea5e9" strokeWidth="0.3" strokeDasharray="3,5" />
              <line x1="750" y1="0" x2="750" y2="500" stroke="#0ea5e9" strokeWidth="0.3" strokeDasharray="3,5" />
            </g>

            {/* Hand-drawn Ocean Waves illustrations */}
            <g className="anim-wave stroke-sky-400/50 dark:stroke-slate-800/60 fill-none" strokeWidth="1.2" strokeLinecap="round">
              <path d="M 120,280 Q 124,276 128,280 Q 132,276 136,280 M 124,284 Q 128,280 132,284" />
              <path d="M 220,180 Q 224,176 228,180 Q 232,176 236,180" />
              <path d="M 540,380 Q 544,376 548,380 Q 552,376 556,380" />
              <path d="M 680,120 Q 684,116 688,120 Q 692,116 696,120" />
              <path d="M 850,420 Q 854,416 858,420 Q 862,416 866,420" />
              <path d="M 450,250 Q 454,246 458,250 Q 462,246 466,250" />
            </g>

            {/* Playful Floating Hot Air Balloon */}
            <g className="anim-cloud-1 select-none pointer-events-none">
              <g transform="translate(130, 220)">
                <path d="M 0,0 C -12,-1 12,-15 15,-2 C 15,10 -15,10 0,0 Z" fill="#df6c3d" stroke="#c0562e" strokeWidth="0.5" />
                <path d="M -8,-5 C -4,-12 4,-12 8,-5" fill="none" stroke="#fff" strokeWidth="0.75" />
                <rect x="-2" y="10" width="4" height="3" fill="#ca8a04" stroke="#854d0e" strokeWidth="0.3" rx="0.3" />
                <line x1="-1.5" y1="7" x2="-1.5" y2="10" stroke="#451a03" strokeWidth="0.3" />
                <line x1="1.5" y1="7" x2="1.5" y2="10" stroke="#451a03" strokeWidth="0.3" />
              </g>
            </g>

            {/* Vintage Sailing Ship */}
            <g className="anim-ship select-none pointer-events-none" transform="translate(560, 260)">
              <path d="M 0,10 L 25,10 L 20,16 L 5,16 Z" fill="#7c2d12" stroke="#451a03" strokeWidth="0.75" />
              <line x1="12" y1="-8" x2="12" y2="10" stroke="#451a03" strokeWidth="1" />
              <path d="M 12,-8 L 3,4 L 12,4 Z" fill="#fafaf9" stroke="#d6d3d1" strokeWidth="0.5" />
              <path d="M 12,-8 L 20,4 L 12,4 Z" fill="#f5f5f4" stroke="#d6d3d1" strokeWidth="0.5" />
              <path d="M -6,18 Q 12,20 30,18" fill="none" stroke="#caeaf7" strokeWidth="1" />
            </g>

            {/* Little sailboat in Pacific */}
            <g className="anim-ship select-none pointer-events-none" transform="translate(310, 390)">
              <path d="M 0,8 L 18,8 L 14,13 L 4,13 Z" fill="#9a3412" stroke="#451a03" strokeWidth="0.75" />
              <line x1="9" y1="-4" x2="9" y2="8" stroke="#451a03" strokeWidth="1" />
              <path d="M 9,-4 L 2,5 L 9,5 Z" fill="#ffffff" />
              <path d="M 9,-4 L 15,5 L 9,5 Z" fill="#f1f5f9" />
            </g>

            {/* Whale tail splashing & blowing water spout */}
            <g transform="translate(640, 420)" className="select-none pointer-events-none">
              <path d="M -15,10 C -25,5 -30,12 -35,5 C -40,12 -32,18 -20,18 C -5,18 5,12 15,2 C 25,-8 35,-18 40,-25 C 33,-25 25,-20 20,-15" fill="#475569" opacity="0.65" />
              <path d="M -10,6 Q -10,-2 -15,-4 M -10,6 Q -8,-2 -4,-3" stroke="#38bdf8" strokeWidth="1" fill="none" />
            </g>

            {/* Cute Sea Serpent */}
            <g transform="translate(360, 310)" className="select-none pointer-events-none" opacity="0.45">
              <path d="M 0,10 Q 10,0 20,10 T 40,10" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="2" cy="7" r="1" fill="#047857" />
            </g>

            {/* Fluffy clouds */}
            <g transform="translate(100, 35)" className="anim-cloud-1" opacity="0.65">
              <path d="M 10 20 A 8 8 0 0 1 20 12 A 10 10 0 0 1 36 15 A 8 8 0 0 1 45 22 Z" fill="#ffffff" />
            </g>
            <g transform="translate(480, 20)" className="anim-cloud-2" opacity="0.7">
              <path d="M 12 24 A 10 10 0 0 1 24 14 A 12 12 0 0 1 42 18 A 10 10 0 0 1 52 26 Z" fill="#ffffff" />
            </g>
            <g transform="translate(820, 40)" className="anim-cloud-3" opacity="0.6">
              <path d="M 10 20 A 8 8 0 0 1 20 12 A 10 10 0 0 1 36 15 A 8 8 0 0 1 45 22 Z" fill="#ffffff" />
            </g>

            {/* Paper airplanes */}
            <g transform="translate(80, 160) rotate(-10)" className="anim-cloud-2" opacity="0.6">
              <path d="M 0,0 L 12,4 L 4,6 Z" fill="#ffffff" stroke="#94a3b8" strokeWidth="0.5" />
              <path d="M 4,6 L 12,4 L 1,9 Z" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="0.5" />
            </g>

            {/* Compass Rose */}
            <g transform="translate(880, 400)" opacity="0.8" className="select-none pointer-events-none">
              <circle cx="0" cy="0" r="18" fill="none" stroke="#c2a578" strokeWidth="0.5" strokeDasharray="2,2" />
              <circle cx="0" cy="0" r="14" fill="#fafaf9" stroke="#c2a578" strokeWidth="0.75" />
              <polygon points="0,-12 3,0 -3,0" fill="#df6c3d" />
              <polygon points="0,12 3,0 -3,0" fill="#a8a29e" />
              <polygon points="12,0 0,3 0,-3" fill="#df6c3d" />
              <polygon points="-12,0 0,3 0,-3" fill="#a8a29e" />
              <text x="0" y="-15" fontSize="6.5" fontWeight="bold" fill="#7c2d12" textAnchor="middle">N</text>
              <circle cx="0" cy="0" r="1.2" fill="#fafaf9" stroke="#7c2d12" strokeWidth="0.5" />
            </g>

            {/* Layered Paper-Cut Atlas Continents */}
            <g className="transition duration-300" filter="url(#continentShadow)">
              
              {/* --- BEACH/SAND SHORELINE LAYERS (Layer 1) --- */}
              <g className="dark:hidden">
                <path d={CONTINENT_PATHS.northAmerica} fill="none" stroke="#ebdcb9" strokeWidth="4.5" strokeLinejoin="round" opacity="0.7" />
                <path d={CONTINENT_PATHS.southAmerica} fill="none" stroke="#ebdcb9" strokeWidth="4.5" strokeLinejoin="round" opacity="0.7" />
                <path d={CONTINENT_PATHS.eurasia} fill="none" stroke="#ebdcb9" strokeWidth="4.5" strokeLinejoin="round" opacity="0.7" />
                <path d={CONTINENT_PATHS.africa} fill="none" stroke="#ebdcb9" strokeWidth="4.5" strokeLinejoin="round" opacity="0.7" />
                <path d={CONTINENT_PATHS.australia} fill="none" stroke="#ebdcb9" strokeWidth="4.5" strokeLinejoin="round" opacity="0.7" />
                <path d={CONTINENT_PATHS.greenland} fill="none" stroke="#ebdcb9" strokeWidth="3" strokeLinejoin="round" opacity="0.7" />
              </g>

              {/* --- LAND GRADIENT COATS (Layer 2) --- */}
              {/* North America */}
              <path 
                d={CONTINENT_PATHS.northAmerica} 
                className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252]" 
                strokeWidth="1" 
                strokeLinejoin="round"
              />
              {/* South America */}
              <path 
                d={CONTINENT_PATHS.southAmerica} 
                className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252]" 
                strokeWidth="1" 
                strokeLinejoin="round"
              />
              {/* Europe & Asia (Eurasia) */}
              <path 
                d={CONTINENT_PATHS.eurasia} 
                className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252]" 
                strokeWidth="1" 
                strokeLinejoin="round"
              />
              {/* Africa */}
              <path 
                d={CONTINENT_PATHS.africa} 
                className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252]" 
                strokeWidth="1" 
                strokeLinejoin="round"
              />
              {/* Australia */}
              <path 
                d={CONTINENT_PATHS.australia} 
                className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252]" 
                strokeWidth="1" 
                strokeLinejoin="round"
              />
              {/* Greenland */}
              <path 
                d={CONTINENT_PATHS.greenland} 
                className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252]" 
                strokeWidth="0.8" 
                strokeLinejoin="round"
              />

              {/* Beautiful, Recognizable Illustrated Islands */}
              {/* Great Britain & Ireland */}
              <path d="M 495,95 C 498,92 502,95 504,100 C 506,105 504,112 500,115 C 496,112 492,105 495,95 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.75]" />
              <path d="M 486,100 C 490,98 492,102 491,106 C 490,110 486,108 486,100 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.75]" />
              {/* Iceland */}
              <path d="M 440,70 C 445,67 452,68 455,72 C 452,76 444,75 440,70 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.75]" />
              {/* Japan Archipelago */}
              <path d="M 865,160 C 875,152 885,146 892,138 C 895,140 888,148 878,156 C 872,160 868,162 865,160 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.75]" />
              <path d="M 894,134 C 898,128 904,130 902,136 C 898,138 895,136 894,134 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.75]" />
              {/* Madagascar */}
              <path d="M 626,290 C 628,285 632,295 634,310 C 632,315 628,310 626,290 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.75]" />
              {/* New Zealand */}
              <path d="M 980,360 C 984,358 986,364 983,368 C 980,370 978,365 980,360 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.75]" />
              <path d="M 974,372 C 978,370 980,375 976,380 C 972,382 971,376 974,372 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.75]" />
              {/* Sri Lanka */}
              <path d="M 722,226 C 725,224 726,228 725,231 C 723,232 721,229 722,226 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.5]" />
              {/* Hawaii */}
              <path d="M 65,195 C 67,194 69,195 68,197 C 66,197 65,196 65,195 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.5]" />
              {/* Caribbean Islands */}
              <path d="M 275,178 C 282,176 288,178 285,181 C 280,182 276,181 275,178 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.5]" />
              <path d="M 292,182 C 297,181 302,183 300,185 C 295,186 293,184 292,182 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.5]" />
              {/* Mediterranean Islands */}
              <path d="M 503,145 C 505,145 505,150 503,151 C 502,151 502,146 503,145 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.5]" />
              <path d="M 514,153 C 518,152 518,155 514,156 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.5]" />
              <path d="M 535,161 C 540,161 540,163 535,163 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.5]" />
              {/* Indonesia & Southeast Asia Islands */}
              <path d="M 762,246 C 770,240 780,248 788,256 C 782,260 772,254 762,246 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.5]" />
              <path d="M 790,268 C 800,268 812,270 822,273 C 815,275 802,273 790,268 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.5]" />
              <path d="M 808,242 C 815,236 824,240 826,248 C 822,254 812,252 808,242 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.5]" />
              <path d="M 828,250 C 834,248 838,252 836,258 C 832,260 830,255 828,250 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.5]" />
              <path d="M 872,262 C 885,255 898,258 905,265 C 895,272 882,268 872,262 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.5]" />
              <path d="M 834,205 C 838,202 842,210 840,218 C 836,222 833,212 834,205 Z" className="fill-[url(#landGrad)] dark:fill-[url(#landGradDark)] stroke-[#dfcbb5] dark:stroke-[#525252] stroke-[0.5]" />
            </g>

            {/* Winding Rivers */}
            <g stroke="#bae6fd" strokeWidth="1" fill="none" opacity="0.8" strokeLinecap="round" className="select-none pointer-events-none dark:stroke-slate-800">
              {/* Mississippi */}
              <path d="M 210,105 Q 220,125 224,145 T 235,175 T 242,192" />
              {/* Amazon */}
              <path d="M 285,340 Q 320,320 350,315 T 385,300" />
              {/* Nile */}
              <path d="M 570,270 Q 560,230 558,200 T 552,163" />
              {/* Yangtze */}
              <path d="M 710,165 Q 750,160 780,170 T 822,170" />
            </g>

            {/* Hand-drawn Shaded Mountains with snowy peaks */}
            <g className="select-none pointer-events-none" strokeLinejoin="round">
              {/* Rocky Mountains */}
              <g fill="url(#mountainGrad)" className="dark:fill-[url(#mountainGradDark)]" stroke="#d6d3d1" strokeWidth="0.5">
                <path d="M 134,85 L 138,78 L 142,85 Z" />
                <path d="M 138,100 L 142,92 L 146,100 Z" />
                <path d="M 144,115 L 148,107 L 152,115 Z" />
                <path d="M 150,130 L 154,122 L 158,130 Z" />
              </g>
              {/* Andes */}
              <g fill="url(#mountainGrad)" className="dark:fill-[url(#mountainGradDark)]" stroke="#d6d3d1" strokeWidth="0.5">
                <path d="M 278,300 L 282,292 L 286,300 Z" />
                <path d="M 274,330 L 278,322 L 282,330 Z" />
                <path d="M 276,360 L 280,352 L 284,360 Z" />
                <path d="M 280,400 L 284,392 L 288,400 Z" />
                <path d="M 282,440 L 286,432 L 290,440 Z" />
              </g>
              {/* Alps */}
              <g fill="url(#mountainGrad)" className="dark:fill-[url(#mountainGradDark)]" stroke="#d6d3d1" strokeWidth="0.5">
                <path d="M 505,120 L 508,114 L 511,120 Z" />
                <path d="M 512,118 L 515,112 L 518,118 Z" />
                <path d="M 518,122 L 521,116 L 524,122 Z" />
              </g>
              {/* Himalayas */}
              <g fill="url(#mountainGrad)" className="dark:fill-[url(#mountainGradDark)]" stroke="#d6d3d1" strokeWidth="0.5">
                <path d="M 680,148 L 685,138 L 690,148 Z" />
                <path d="M 695,146 L 700,135 L 705,146 Z" />
                <path d="M 710,148 L 715,137 L 720,148 Z" />
                <path d="M 725,152 L 730,141 L 735,152 Z" />
              </g>
            </g>

            {/* Dunes in Sahara Desert */}
            <g stroke="#e2b07e" strokeWidth="0.8" fill="none" opacity="0.6" className="select-none pointer-events-none">
              <path d="M 455,225 Q 465,220 475,225" />
              <path d="M 480,230 Q 490,225 500,230" />
              <path d="M 465,240 Q 475,235 485,240" />
            </g>

            {/* Lush Forests & Vegetation clusters */}
            <g className="opacity-75 select-none pointer-events-none">
              {/* Canadian Pine Forest */}
              <g fill="#16a34a" stroke="#14532d" strokeWidth="0.3">
                <path d="M 120,65 L 123,72 L 117,72 Z" />
                <path d="M 125,60 L 128,67 L 122,67 Z" />
                <path d="M 135,68 L 138,75 L 132,75 Z" />
                <path d="M 142,62 L 145,69 L 139,69 Z" />
              </g>
              {/* Siberian Taiga */}
              <g fill="#15803d" stroke="#14532d" strokeWidth="0.3">
                <path d="M 620,65 L 623,72 L 617,72 Z" />
                <path d="M 635,60 L 638,67 L 632,67 Z" />
                <path d="M 650,68 L 653,75 L 647,75 Z" />
                <path d="M 670,58 L 673,65 L 667,65 Z" />
              </g>
              {/* Amazon Rainforest */}
              <g fill="#15803d" stroke="#14532d" strokeWidth="0.3">
                <circle cx="245" cy="305" r="3.5" />
                <circle cx="252" cy="312" r="4" />
                <circle cx="260" cy="308" r="3" />
                <circle cx="272" cy="315" r="4.5" />
              </g>
              {/* African Savanna Trees */}
              <g fill="#4d7c0f">
                <ellipse cx="450" cy="245" rx="4" ry="2" />
                <rect x="449.5" y="246" width="0.8" height="2.5" fill="#7c2d12" />
                <ellipse cx="490" cy="275" rx="3.5" ry="1.8" />
                <rect x="489.5" y="276" width="0.8" height="2" fill="#7c2d12" />
              </g>
            </g>

            {/* Travel flow connection paths with custom colored paper airplanes */}
            {filteredTrips.length > 1 && (
              <g className="stroke-[#f43f5e] dark:stroke-rose-500/80 fill-none" strokeWidth="2.2" strokeDasharray="4,4">
                {filteredTrips.map((trip, idx) => {
                  if (idx === 0) return null;
                  const prevTrip = filteredTrips[idx - 1];
                  const pCoords1 = getCoordsForTrip(prevTrip);
                  const pCoords2 = getCoordsForTrip(trip);
                  
                  const pt1 = projectToMap(pCoords1.lat, pCoords1.lng);
                  const pt2 = projectToMap(pCoords2.lat, pCoords2.lng);
                  
                  // Curved arc formula
                  const cx = (pt1.x + pt2.x) / 2;
                  const cy = Math.min(pt1.y, pt2.y) - 50;
                  
                  const midX = 0.25 * pt1.x + 0.5 * cx + 0.25 * pt2.x;
                  const midY = 0.25 * pt1.y + 0.5 * cy + 0.25 * pt2.y;
                  
                  const angle = Math.atan2(pt2.y - pt1.y, pt2.x - pt1.x) * (180 / Math.PI);
                  
                  return (
                    <g key={`arc-g-${trip.id}`}>
                      {/* elegant curved dashed paths */}
                      <path d={`M ${pt1.x} ${pt1.y} Q ${cx} ${cy} ${pt2.x} ${pt2.y}`} />
                      {/* paper airplane flying on route */}
                      <g transform={`translate(${midX}, ${midY}) rotate(${angle})`}>
                        <polygon points="0,-4 -6,5 6,0" fill="#f43f5e" stroke="#ffffff" strokeWidth="0.5" />
                      </g>
                    </g>
                  );
                })}
              </g>
            )}

            {/* Map Pins */}
            {filteredTrips.map((trip) => {
              const coords = getCoordsForTrip(trip);
              const { x, y } = projectToMap(coords.lat, coords.lng);
              const isCompleted = trip.status === 'completed';
              const isSelected = activeTrip?.id === trip.id;
              
              return (
                <g key={`pin-g-${trip.id}`} className="cursor-pointer group" onClick={() => handleSelectPin(trip)}>
                  {/* Pulse animations */}
                  {isCompleted ? (
                    <circle 
                      cx={x} 
                      cy={y} 
                      r={isSelected ? "15" : "10"} 
                      className="fill-rose-500/15 stroke-rose-500/5 stroke-1 animate-ping"
                      style={{ animationDuration: '3.5s' }}
                    />
                  ) : (
                    <circle 
                      cx={x} 
                      cy={y} 
                      r="8" 
                      className="fill-indigo-500/15 stroke-indigo-500/5 stroke-1 animate-pulse"
                      style={{ animationDuration: '2.5s' }}
                    />
                  )}

                  {/* Pin node */}
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? "5" : "3.5"}
                    fill={isCompleted ? "#ef4444" : "#4f46e5"}
                    className="stroke-white stroke-[1.5] transition-all duration-300 shadow-xs group-hover:scale-125"
                  />
                </g>
              );
            })}

            {/* Hanging Polaroids with push pins */}
            {polaroidTrips.map((trip) => {
              const coords = getCoordsForTrip(trip);
              const { x, y } = projectToMap(coords.lat, coords.lng);
              const isSelected = activeTrip?.id === trip.id;
              
              const isEast = x > 500;
              
              const cardWidth = 84;
              const cardHeight = 98;
              let xShift = isEast ? 20 : -104;
              let yShift = -105;
              
              const destLower = trip.destination.toLowerCase();
              if (destLower.includes('kyoto') || destLower.includes('osaka')) {
                yShift = -130;
              } else if (destLower.includes('mumbai') || destLower.includes('kochi')) {
                yShift = -130;
              } else if (destLower.includes('san francisco') || destLower.includes('sf')) {
                yShift = -125;
              } else if (destLower.includes('singapore')) {
                yShift = -130;
              }
              
              const cardX = x + xShift;
              const cardY = y + yShift;
              
              const pinX = cardX + cardWidth / 2;
              const pinY = cardY;
              
              return (
                <g key={`polaroid-${trip.id}`} className="cursor-pointer group" onClick={() => handleSelectPin(trip)}>
                  {/* Elegant Hanging String from Pin to Polaroid */}
                  <path 
                    d={`M ${x} ${y} Q ${(x + pinX)/2} ${(y + pinY)/2 - 15} ${pinX} ${pinY}`}
                    stroke="#f43f5e"
                    strokeWidth="1.2"
                    strokeDasharray="2,2"
                    fill="none"
                    opacity="0.8"
                    className="pointer-events-none"
                  />
                  
                  {/* Small link pin on map point */}
                  <circle cx={x} cy={y} r="1.5" fill="#e11d48" className="pointer-events-none" />
                  
                  {/* Polaroid Card base */}
                  <g className="transition-transform duration-300 group-hover:scale-105 group-hover:rotate-1">
                    <rect 
                      x={cardX} 
                      y={cardY} 
                      width={cardWidth} 
                      height={cardHeight} 
                      rx="4" 
                      fill="#fafaf9" 
                      stroke={isSelected ? "#eab308" : "#e4e4e7"} 
                      strokeWidth={isSelected ? "1.8" : "0.75"} 
                      filter="url(#polaroidShadow)" 
                    />
                    
                    {/* Selected Highlight pulse */}
                    {isSelected && (
                      <rect 
                        x={cardX - 1.5} 
                        y={cardY - 1.5} 
                        width={cardWidth + 3} 
                        height={cardHeight + 3} 
                        rx="5" 
                        fill="none" 
                        stroke="#eab308" 
                        strokeWidth="1.5" 
                        opacity="0.5" 
                        className="animate-pulse"
                      />
                    )}
                    
                    {/* Polaroid square photo container */}
                    <rect 
                      x={cardX + 6} 
                      y={cardY + 6} 
                      width={cardWidth - 12} 
                      height={cardWidth - 12} 
                      fill="#e2e8f0" 
                      rx="2" 
                    />
                    
                    {/* Scenic emoji icon represent city */}
                    <text 
                      x={cardX + cardWidth / 2} 
                      y={cardY + 46} 
                      textAnchor="middle" 
                      fontSize="24" 
                      className="pointer-events-none select-none"
                    >
                      {getDestinationEmoji(trip.destination, trip.country)}
                    </text>

                    {/* Glossy sheen overlay */}
                    <path 
                      d={`M ${cardX + 6} ${cardY + 50} L ${cardX + 50} ${cardY + 6} M ${cardX + 20} ${cardY + 74} L ${cardX + 74} ${cardY + 20}`} 
                      stroke="#ffffff" 
                      strokeWidth="1.5" 
                      opacity="0.15" 
                      strokeLinecap="round" 
                      className="pointer-events-none" 
                    />
                    
                    {/* Title */}
                    <text 
                      x={cardX + cardWidth / 2} 
                      y={cardY + 85} 
                      textAnchor="middle"
                      fontSize="7.5" 
                      fontWeight="bold" 
                      fill="#1c1917" 
                      className="font-sans pointer-events-none select-none"
                    >
                      {trip.destination.length > 14 ? trip.destination.substring(0, 13) + '..' : trip.destination}
                    </text>
                    
                    {/* Date badge */}
                    <text 
                      x={cardX + cardWidth / 2} 
                      y={cardY + 92} 
                      textAnchor="middle"
                      fontSize="5.5" 
                      fontWeight="bold" 
                      fill="#f43f5e" 
                      className="font-mono pointer-events-none select-none"
                    >
                      {new Date(trip.startDate).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
                    </text>
                    
                    {/* Cute shaded push pin at the card top */}
                    <circle 
                      cx={pinX} 
                      cy={pinY} 
                      r="4" 
                      fill="#ef4444" 
                      stroke="#991b1b" 
                      strokeWidth="0.75" 
                      className="pointer-events-none shadow-xs" 
                    />
                    <circle 
                      cx={pinX - 1} 
                      cy={pinY - 1} 
                      r="1.2" 
                      fill="#fecaca" 
                      opacity="0.8"
                      className="pointer-events-none" 
                    />
                  </g>
                </g>
              );
            })}
            {/* Empty state overlay on map when no trips exist */}
            {filteredTrips.length === 0 && (
              <g transform="translate(500, 250)">
                <rect x="-170" y="-35" width="340" height="70" rx="16" fill="#1c1917" opacity="0.85" />
                <text textAnchor="middle" y="-8" fill="#ffffff" fontSize="13" fontWeight="bold" fontFamily="sans-serif">
                  No Travel Footprints Yet 🗺️
                </text>
                <text textAnchor="middle" y="14" fill="#d6d3d1" fontSize="10" fontFamily="sans-serif">
                  Log or complete your first trip to pin it on your map!
                </text>
              </g>
            )}
          </svg>
        </div>

        {/* Illustrated Travel Log Footer/Legend */}
        <div className="mt-5 flex flex-col sm:flex-row justify-between items-center text-xs text-neutral-500 border-t border-[#ebdcb9]/60 dark:border-neutral-800 pt-4 gap-4">
          <div className="flex flex-wrap gap-4 select-none">
            <span className="flex items-center gap-1.5 font-semibold text-[#665e52] dark:text-neutral-300">
              <span className="w-3 h-3 rounded-full bg-[#df6c3d] border-2 border-white shadow-xs" /> Completed Footprints
            </span>
            <span className="flex items-center gap-1.5 font-semibold text-[#665e52] dark:text-neutral-300">
              <span className="w-3 h-3 rounded-full bg-[#5a61f2] border-2 border-white shadow-xs" /> Upcoming / Active Plans
            </span>
          </div>
          
          <div className="flex items-center gap-1 text-[#b39568] dark:text-neutral-400 font-bold italic text-[11px] select-none">
            <span>🗺️ Collecting memories, one stamp at a time ❤️</span>
          </div>
        </div>
      </div>


      {/* 3. Stats Grid & Badge Shelf */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Stats Column */}
        <div className="lg:col-span-1 bg-white dark:bg-neutral-900 border border-neutral-150 dark:border-neutral-800 rounded-3xl p-6 shadow-xs flex flex-col justify-between space-y-6">
          <div className="space-y-1">
            <h3 className="text-sm font-black text-neutral-800 dark:text-white uppercase tracking-wider font-mono">
              Travel Records
            </h3>
            <p className="text-[11px] text-neutral-400">Calculated footprint metrics from your journeys.</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-neutral-50 dark:bg-neutral-850 p-4 rounded-2xl border border-neutral-150 dark:border-neutral-800">
              <span className="text-[10px] font-mono text-neutral-400 block uppercase font-bold">Journeys</span>
              <span className="text-2xl font-black text-neutral-800 dark:text-white mt-1 block">
                {totalTripsCount}
              </span>
            </div>
            <div className="bg-neutral-50 dark:bg-neutral-850 p-4 rounded-2xl border border-neutral-150 dark:border-neutral-800">
              <span className="text-[10px] font-mono text-neutral-400 block uppercase font-bold">Countries</span>
              <span className="text-2xl font-black text-brand-500 mt-1 block">
                {uniqueCountriesCount}
              </span>
            </div>
            <div className="bg-neutral-50 dark:bg-neutral-850 p-4 rounded-2xl border border-neutral-150 dark:border-neutral-800">
              <span className="text-[10px] font-mono text-neutral-400 block uppercase font-bold">Cities Visited</span>
              <span className="text-2xl font-black text-neutral-800 dark:text-white mt-1 block">
                {uniqueCitiesCount}
              </span>
            </div>
            <div className="bg-neutral-50 dark:bg-neutral-850 p-4 rounded-2xl border border-neutral-150 dark:border-neutral-800 col-span-2">
              <span className="text-[10px] font-mono text-neutral-400 block uppercase font-bold">Air Distance Traveled</span>
              <span className="text-xl font-black text-neutral-800 dark:text-white mt-1 block flex items-center gap-1">
                ✈️ {totalDistanceTraveled.toLocaleString()} km
                <span className="text-xs font-medium text-neutral-400">({Math.round(totalDistanceTraveled * 0.621371).toLocaleString()} mi)</span>
              </span>
            </div>
          </div>

          <div className="text-[10px] text-neutral-400 italic bg-neutral-50 dark:bg-neutral-850 p-3 rounded-xl border border-dashed border-neutral-200 dark:border-neutral-800">
            💡 <strong>Travel Note:</strong> Distances are computed along geodesic global arcs from your respective origins.
          </div>
        </div>

        {/* Achievements Shelf Column */}
        <div className="lg:col-span-2 bg-white dark:bg-neutral-900 border border-neutral-150 dark:border-neutral-800 rounded-3xl p-6 shadow-xs space-y-6">
          <div className="flex justify-between items-center">
            <div className="space-y-1">
              <h3 className="text-sm font-black text-neutral-800 dark:text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-500" />
                Achievements & Badges ({unlockedCount}/{achievementsList.length})
              </h3>
              <p className="text-[11px] text-neutral-400">Unlock custom passport badges by logging and completing real trips.</p>
            </div>
            
            {/* Dynamic Badge unlock summary */}
            <span className="px-2.5 py-1 bg-amber-50 dark:bg-amber-950/35 text-amber-600 dark:text-amber-400 text-[9px] font-bold uppercase tracking-wider rounded-md font-mono">
              LEVEL {unlockedCount === 0 ? 0 : Math.ceil(unlockedCount / 2)} EXPLORER
            </span>
          </div>

          {/* Badge List Bento Layout */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {achievementsList.map((badge) => (
              <div 
                key={badge.id}
                className={`p-3.5 rounded-2xl border transition relative overflow-hidden flex gap-3.5 ${
                  badge.unlocked 
                    ? 'bg-amber-50/20 dark:bg-amber-950/10 border-amber-200/50 dark:border-amber-900/35' 
                    : 'bg-neutral-50/50 dark:bg-neutral-850/40 border-neutral-150 dark:border-neutral-800/80 opacity-70'
                }`}
              >
                {/* Large aesthetic watermark */}
                <div className="absolute -right-4 -bottom-4 text-6xl opacity-5 select-none pointer-events-none">
                  {badge.badge}
                </div>

                <div className="w-11 h-11 rounded-xl bg-white dark:bg-neutral-800 shadow-sm border border-neutral-100 dark:border-neutral-700 flex items-center justify-center text-xl shrink-0">
                  {badge.unlocked ? badge.badge : '🔒'}
                </div>

                <div className="space-y-1 w-full">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold text-neutral-850 dark:text-neutral-250">
                      {badge.title}
                    </h4>
                    {badge.unlocked && (
                      <span className="text-[8px] font-bold text-amber-600 uppercase font-mono tracking-wider">UNLOCKED</span>
                    )}
                  </div>
                  <p className="text-[10px] text-neutral-400 leading-tight">
                    {badge.desc}
                  </p>
                  
                  {/* Progress bar inside badge */}
                  <div className="space-y-1 pt-1.5">
                    <div className="flex justify-between text-[8px] text-neutral-400 font-semibold font-mono">
                      <span>Progress:</span>
                      <span>{badge.current} / {badge.target} {badge.unit || ''}</span>
                    </div>
                    <div className="w-full h-1 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-500 ${badge.unlocked ? 'bg-amber-500' : 'bg-neutral-300 dark:bg-neutral-600'}`}
                        style={{ width: `${Math.min(100, Math.max(0, (badge.current / badge.target) * 100))}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Sliding Modal/Drawer Overlay for Trip Details */}
      <AnimatePresence>
        {activeTrip && (
          <div className="fixed inset-0 bg-neutral-950/70 backdrop-blur-sm z-50 flex justify-end">
            <motion.div
              initial={{ x: '100%', opacity: 0.9 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0.9 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="bg-white dark:bg-neutral-900 border-l border-neutral-200 dark:border-neutral-800 w-full max-w-2xl h-full shadow-2xl flex flex-col justify-between overflow-hidden relative"
            >
              {/* Header section with destination background details */}
              <div className="bg-neutral-950 p-6 text-white space-y-4 relative overflow-hidden shrink-0">
                <div className="absolute inset-0 bg-gradient-to-r from-neutral-900 to-brand-950/20" />
                <div className="absolute -right-16 -top-16 w-48 h-48 bg-brand-500 rounded-full blur-3xl opacity-15 pointer-events-none" />

                <div className="relative z-10 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 bg-brand-500 text-white font-mono text-[9px] font-black uppercase tracking-widest rounded-md">
                      JOURNEY BRIEF
                    </span>
                    <span className="text-[10px] font-mono text-neutral-400">
                      📍 {activeTrip.country}
                    </span>
                  </div>

                  {/* Close button */}
                  <button
                    onClick={() => setActiveTrip(null)}
                    className="p-2 bg-white/10 hover:bg-white/20 active:scale-95 rounded-full transition cursor-pointer text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1 relative z-10">
                  <h3 className="text-2xl font-black heading-display tracking-tight flex items-center gap-2">
                    {activeTrip.destination}
                  </h3>
                  <p className="text-xs text-neutral-400 italic">
                    "{activeTrip.title}"
                  </p>
                </div>

                {/* Date / Status Bar */}
                <div className="relative z-10 flex flex-wrap gap-4 items-center justify-between text-xs font-mono text-neutral-300 pt-3 border-t border-white/10">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-brand-500" />
                    <span>
                      {new Date(activeTrip.startDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} - {new Date(activeTrip.endDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Status badge */}
                    <span className={`px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider text-[9px] ${
                      activeTrip.status === 'completed' 
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                        : 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                    }`}>
                      ● {activeTrip.status}
                    </span>

                    {/* Quick status toggle button */}
                    <button
                      onClick={() => handleToggleTripStatus(activeTrip.id, activeTrip.status)}
                      disabled={updatingStatus !== null}
                      className="px-2.5 py-0.5 bg-white/15 hover:bg-white/25 text-white border border-white/20 hover:border-white/40 text-[9px] font-bold uppercase tracking-wider rounded-md transition cursor-pointer disabled:opacity-50 flex items-center gap-1 font-mono"
                    >
                      {updatingStatus === activeTrip.id ? (
                        <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                      ) : activeTrip.status === 'completed' ? (
                        'Undo Completion'
                      ) : (
                        'Mark Completed ✓'
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Navigation Tabs bar */}
              <div className="bg-neutral-50 dark:bg-neutral-950 border-b border-neutral-150 dark:border-neutral-850 px-4 py-2 overflow-x-auto flex gap-1.5 shrink-0 scrollbar-none select-none">
                {[
                  { id: 'overview', label: '📖 AI Digest' },
                  { id: 'reel', label: '🎬 AI Reel' },
                  { id: 'album', label: '📸 Scrapbook' },
                  { id: 'finances', label: '💳 Finances' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setDetailTab(tab.id as any);
                      if (tab.id === 'overview' || tab.id === 'reel') {
                        if (!aiReport) handleLoadAIReport(activeTrip.id);
                      }
                    }}
                    className={`px-3 py-2 text-xs font-bold rounded-xl transition shrink-0 cursor-pointer ${
                      detailTab === tab.id 
                        ? 'bg-brand-500 text-white shadow-xs' 
                        : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-850'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Main Content Area */}
              <div className="flex-1 overflow-y-auto p-6 bg-white dark:bg-neutral-900 scrollbar-thin">
                
                {/* 1. OVERVIEW & AI SUMMARY TAB */}
                {detailTab === 'overview' && (
                  <div className="space-y-6">
                    {aiLoading ? (
                      <div className="py-20 flex flex-col items-center justify-center space-y-4">
                        <RefreshCw className="w-8 h-8 text-brand-500 animate-spin" />
                        <div className="text-center space-y-1">
                          <p className="text-xs font-bold text-neutral-800 dark:text-white font-mono uppercase tracking-wider">AI Archivist Compiling</p>
                          <p className="text-[10px] text-neutral-400">Distilling journal notes, dates, and geographic indexes...</p>
                        </div>
                      </div>
                    ) : (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-6"
                      >
                        <div className="space-y-2">
                          <h4 className="text-xs font-mono font-black text-brand-500 uppercase tracking-widest">
                            AI Journey Summary
                          </h4>
                          <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed font-serif italic bg-neutral-50 dark:bg-neutral-950 p-4 rounded-2xl border border-neutral-100 dark:border-neutral-850">
                            "{aiReport?.summary || 'No custom memory details entered yet. Generating high-fidelity summary fallback...'}"
                          </p>
                        </div>

                        {/* Highlights list */}
                        {aiReport?.highlights && (
                          <div className="space-y-3">
                            <h4 className="text-xs font-mono font-black text-neutral-800 dark:text-neutral-200 uppercase tracking-widest flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                              Wanderlust Highlights
                            </h4>
                            <div className="space-y-2">
                              {aiReport.highlights.map((h: string, i: number) => (
                                <div key={i} className="flex gap-2.5 items-start p-3 bg-brand-50/20 dark:bg-brand-950/10 rounded-xl border border-brand-100/30">
                                  <span className="text-xs shrink-0 mt-0.5">🌟</span>
                                  <p className="text-xs text-neutral-600 dark:text-neutral-300 font-semibold leading-relaxed">
                                    {h}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Logistics Summary */}
                        <div className="space-y-3 pt-4 border-t border-neutral-100 dark:border-neutral-800">
                          <h4 className="text-xs font-mono font-black text-neutral-800 dark:text-neutral-200 uppercase tracking-widest">
                            Journey Logistics
                          </h4>
                          <div className="grid grid-cols-2 gap-3 text-xs">
                            <div className="bg-neutral-50 dark:bg-neutral-950 p-3 rounded-xl border border-neutral-100 dark:border-neutral-800">
                              <span className="block text-[10px] text-neutral-400 uppercase font-mono font-bold">Origin Location</span>
                              <span className="block font-bold text-neutral-800 dark:text-white mt-1">🛫 {activeTrip.startingLocation || 'Not Specified'}</span>
                            </div>
                            <div className="bg-neutral-50 dark:bg-neutral-950 p-3 rounded-xl border border-neutral-100 dark:border-neutral-800">
                              <span className="block text-[10px] text-neutral-400 uppercase font-mono font-bold">Trip Type</span>
                              <span className="block font-bold text-neutral-800 dark:text-white mt-1">🏖️ {activeTrip.type === 'friends' ? 'Group Trip' : 'Solo Expedition'}</span>
                            </div>
                            <div className="bg-neutral-50 dark:bg-neutral-950 p-3 rounded-xl border border-neutral-100 dark:border-neutral-800">
                              <span className="block text-[10px] text-neutral-400 uppercase font-mono font-bold">Confirmed Members</span>
                              <span className="block font-bold text-neutral-800 dark:text-white mt-1">👥 {activeTrip.members?.length || 1} travelers</span>
                            </div>
                            <div className="bg-neutral-50 dark:bg-neutral-950 p-3 rounded-xl border border-neutral-100 dark:border-neutral-800">
                              <span className="block text-[10px] text-neutral-400 uppercase font-mono font-bold">Financial Target</span>
                              <span className="block font-bold text-neutral-800 dark:text-white mt-1">💎 {currencySymbol}{activeTrip.budget?.total?.toLocaleString()} Limit</span>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </div>
                )}


                {/* 3. CINEMATIC REEL STORYBOARD TAB */}
                {detailTab === 'reel' && (
                  <div className="space-y-6">
                    {aiLoading ? (
                      <div className="py-20 flex flex-col items-center justify-center space-y-4">
                        <RefreshCw className="w-8 h-8 text-brand-500 animate-spin" />
                        <p className="text-xs font-mono font-bold text-neutral-400 uppercase">Generating Cinematic Storyboard...</p>
                      </div>
                    ) : aiReport?.reel ? (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="grid grid-cols-1 md:grid-cols-5 gap-6"
                      >
                        {/* Left Column: Interactive Phone Screen Visualiser */}
                        <div className="md:col-span-2 flex justify-center">
                          <div className="w-full max-w-[240px] aspect-[9/16] bg-neutral-950 rounded-[2.5rem] p-3 border-4 border-neutral-800 shadow-xl relative overflow-hidden flex flex-col justify-between text-white">
                            {/* Notch */}
                            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-4 bg-neutral-800 rounded-b-xl z-20" />
                            
                            {/* Frame visualizer background */}
                            <div className="absolute inset-0 bg-neutral-900">
                              <img 
                                src={BACKUP_PHOTOS[currentReelScene % BACKUP_PHOTOS.length].url} 
                                alt="Reel scene" 
                                className="w-full h-full object-cover opacity-50 transition duration-700 scale-105"
                              />
                              <div className="absolute inset-0 bg-linear-to-t from-black via-black/20 to-black/30" />
                            </div>

                            {/* Top info */}
                            <div className="relative z-10 flex justify-between items-center text-[9px] font-mono text-neutral-300 pt-3">
                              <span className="flex items-center gap-1">
                                <Film className="w-3 h-3 text-brand-500" /> Storyboard
                              </span>
                              <span>Scene {currentReelScene + 1}/{aiReport.reel.scenes.length}</span>
                            </div>

                            {/* Center scene text overlay subtitle */}
                            <div className="relative z-10 text-center px-2 space-y-3 self-center w-full">
                              {isPlayingReel && (
                                <div className="mx-auto w-8 h-8 rounded-full border border-white/20 flex items-center justify-center animate-ping">
                                  <Music className="w-4 h-4 text-brand-500" />
                                </div>
                              )}
                              <p className="text-sm font-black text-white text-shadow-md leading-snug drop-shadow-md">
                                "{aiReport.reel.scenes[currentReelScene]?.overlayText}"
                              </p>
                              <p className="text-[9px] text-brand-400 font-bold uppercase tracking-wider font-mono">
                                🎵 {aiReport.reel.bgMusicGenre.split(' ')[0]} Beats
                              </p>
                            </div>

                            {/* Bottom controls */}
                            <div className="relative z-10 space-y-2 pb-4">
                              {/* progress bars */}
                              <div className="flex gap-1">
                                {aiReport.reel.scenes.map((_: any, idx: number) => (
                                  <div key={idx} className="flex-1 h-0.75 bg-white/20 rounded-full overflow-hidden">
                                    <div 
                                      className={`h-full bg-brand-500 transition-all ${
                                        idx < currentReelScene ? 'w-full' : idx === currentReelScene && isPlayingReel ? 'w-full duration-3000' : 'w-0'
                                      }`}
                                    />
                                  </div>
                                ))}
                              </div>

                              <div className="flex justify-between items-center">
                                <div className="space-y-0.5">
                                  <p className="text-[10px] font-extrabold truncate w-28">🎬 {aiReport.reel.title}</p>
                                  <p className="text-[8px] text-neutral-400 font-mono">vibe: {aiReport.reel.vibe}</p>
                                </div>

                                <button
                                  onClick={() => setIsPlayingReel(!isPlayingReel)}
                                  className="p-2.5 bg-brand-500 hover:bg-brand-600 rounded-full cursor-pointer transition text-white shadow-md shadow-brand-500/25"
                                >
                                  {isPlayingReel ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Right Column: Narrative scene guides */}
                        <div className="md:col-span-3 space-y-4">
                          <div className="space-y-1">
                            <span className="text-[10px] font-mono tracking-wider font-bold text-brand-500 uppercase">CINEMATIC BLUEPRINT</span>
                            <h5 className="text-xs font-black text-neutral-800 dark:text-neutral-200 uppercase font-mono">
                              Scene Timeline & Audio Tracks
                            </h5>
                          </div>

                          <div className="space-y-3">
                            {aiReport.reel.scenes.map((scene: any, idx: number) => {
                              const isActive = idx === currentReelScene;
                              return (
                                <button
                                  key={idx}
                                  onClick={() => {
                                    setCurrentReelScene(idx);
                                    setIsPlayingReel(false);
                                  }}
                                  className={`w-full text-left p-3.5 rounded-2xl border transition duration-250 flex gap-3 cursor-pointer ${
                                    isActive 
                                      ? 'bg-neutral-50 dark:bg-neutral-950 border-brand-500 ring-1 ring-brand-500/30' 
                                      : 'bg-white dark:bg-neutral-900 border-neutral-150 dark:border-neutral-800 hover:bg-neutral-50/50 dark:hover:bg-neutral-950/20'
                                  }`}
                                >
                                  <span className={`w-6 h-6 rounded-lg font-mono text-xs font-black flex items-center justify-center shrink-0 mt-0.5 ${
                                    isActive ? 'bg-brand-500 text-white' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500'
                                  }`}>
                                    {idx + 1}
                                  </span>

                                  <div className="space-y-1 w-full">
                                    <div className="flex items-center justify-between">
                                      <span className="text-[10px] font-mono font-bold text-neutral-400">DURATION: {scene.duration}s</span>
                                      {isActive && (
                                        <span className="text-[8px] font-bold text-brand-500 uppercase tracking-widest font-mono animate-pulse">PLAYING FRAME</span>
                                      )}
                                    </div>
                                    <p className="text-xs text-neutral-600 dark:text-neutral-300 font-semibold leading-relaxed">
                                      "{scene.description}"
                                    </p>
                                    <div className="bg-brand-50/10 dark:bg-brand-950/10 p-2 rounded-xl border border-brand-500/10 text-[10px] font-semibold text-brand-500">
                                      Subtitle text: <span className="italic">"{scene.overlayText}"</span>
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </motion.div>
                    ) : (
                      <p className="text-xs text-neutral-400">No cinematic reel could be structured.</p>
                    )}
                  </div>
                )}

                {/* 4. MEMORY ALBUM SCRAPBOOK TAB */}
                {detailTab === 'album' && (
                  <div className="space-y-6">
                    {loadingMemories ? (
                      <div className="py-20 flex flex-col items-center justify-center space-y-4">
                        <RefreshCw className="w-8 h-8 text-brand-500 animate-spin" />
                        <p className="text-xs font-mono font-bold text-neutral-400 uppercase">Pulling polaroids...</p>
                      </div>
                    ) : (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="space-y-6"
                      >
                        <div className="flex justify-between items-center">
                          <h4 className="text-xs font-mono font-black text-neutral-800 dark:text-neutral-200 uppercase tracking-widest">
                            Scrapbook snapshots ({activeTripMemories.length})
                          </h4>
                        </div>

                        {activeTripMemories.length === 0 ? (
                          <div className="text-center py-12 bg-neutral-50 dark:bg-neutral-950 rounded-2xl border border-dashed border-neutral-200 dark:border-neutral-800 space-y-3.5 p-4">
                            <Camera className="w-10 h-10 mx-auto text-neutral-300" />
                            <div className="space-y-1">
                              <p className="text-xs font-extrabold text-neutral-800 dark:text-white">Empty Memory Ledger</p>
                              <p className="text-[10px] text-neutral-400 max-w-xs mx-auto">No custom photo or video memories logged yet. We have unlocked beautiful realistic travel fallbacks below to showcase your portfolio layout!</p>
                            </div>
                            
                            {/* Render high quality visual backups */}
                            <div className="grid grid-cols-2 gap-4 pt-4 max-w-sm mx-auto">
                              {BACKUP_PHOTOS.slice(0, 4).map((ph, idx) => (
                                <div key={idx} className="bg-white dark:bg-neutral-900 border p-2 shadow-xs rounded-xl hover:rotate-2 transition transform duration-200">
                                  <img src={ph.url} className="aspect-square w-full object-cover rounded-lg" alt="visual fallback" />
                                  <p className="text-[9px] font-bold text-center mt-1 truncate">{ph.title}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {activeTripMemories.map((mem) => {
                              const isNote = mem.type === 'note';
                              return (
                                <div 
                                  key={mem.id}
                                  className={`p-3 bg-white dark:bg-neutral-850 border rounded-2xl shadow-xs space-y-3 relative overflow-hidden ${
                                    isNote 
                                      ? 'bg-amber-50/40 border-amber-200/50 dark:bg-amber-950/10 dark:border-amber-900/30' 
                                      : 'border-neutral-150 dark:border-neutral-800'
                                  }`}
                                >
                                  {/* Media preview */}
                                  {!isNote && mem.mediaUrl && (
                                    <div className="aspect-video w-full rounded-xl bg-neutral-100 dark:bg-neutral-950 overflow-hidden relative">
                                      {mem.type === 'video' ? (
                                        <video src={mem.mediaUrl} className="w-full h-full object-cover" muted />
                                      ) : (
                                        <img src={mem.mediaUrl} alt={mem.title} className="w-full h-full object-cover" />
                                      )}
                                      
                                      <span className="absolute bottom-2 left-2 px-2 py-0.5 bg-neutral-950/60 backdrop-blur-md rounded text-[8px] font-mono font-bold text-white uppercase tracking-wider">
                                        {mem.type}
                                      </span>
                                    </div>
                                  )}

                                  <div className="space-y-1">
                                    <h5 className="text-xs font-black text-neutral-800 dark:text-white truncate">
                                      {mem.title}
                                    </h5>
                                    {mem.location && (
                                      <span className="text-[9px] text-brand-500 font-bold block">📍 {mem.location}</span>
                                    )}
                                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed font-semibold">
                                      {mem.notes}
                                    </p>
                                  </div>

                                  <div className="text-[8px] font-mono text-neutral-400 flex justify-between pt-1 border-t border-dashed border-neutral-100 dark:border-neutral-850">
                                    <span>{new Date(mem.createdAt).toLocaleDateString()}</span>
                                    {mem.isBestMemory && <span className="text-amber-500 font-bold">★ STAR MOMENT</span>}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </motion.div>
                    )}
                  </div>
                )}

                {/* 5. EXPENSES SUMMARY & FINANCES TAB */}
                {detailTab === 'finances' && (
                  <div className="space-y-6">
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="space-y-6"
                    >
                      {!activeTrip.budget || !activeTrip.budget.total ? (
                        <div className="py-12 text-center text-neutral-450 dark:text-neutral-500 bg-neutral-50 dark:bg-neutral-950/40 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-3xl space-y-2">
                          <AlertCircle className="w-8 h-8 text-neutral-350 mx-auto" />
                          <p className="font-extrabold text-xs text-neutral-700 dark:text-neutral-300">No expense data available.</p>
                          <p className="text-[11px] text-neutral-400">Please establish a trip budget in Plan Trip to track category expenses.</p>
                        </div>
                      ) : (() => {
                        const totalBudgetLimit = activeTrip.budget?.total || 1000;
                        const totalSpent = (activeTrip.expenses || []).reduce((acc, exp) => acc + exp.amount, 0);
                        const percentSpent = Math.round((totalSpent / totalBudgetLimit) * 100);
                        const isOver = totalSpent > totalBudgetLimit;

                        return (
                          <div className="space-y-6">
                            <div className="bg-neutral-50 dark:bg-neutral-950 rounded-2xl p-4 border border-neutral-100 dark:border-neutral-850 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                              <div className="space-y-1">
                                <span className="text-[9px] font-mono font-bold text-neutral-400 block uppercase">EXPENSES TRACKER</span>
                                <h4 className="text-base font-black text-neutral-800 dark:text-white">
                                  {currencySymbol}{totalSpent.toLocaleString()} Spent / {currencySymbol}{totalBudgetLimit.toLocaleString()} Budget
                                </h4>
                                <p className="text-xs text-neutral-400">
                                  {isOver ? '⚠️ Over your set threshold!' : '✓ Safe and under control.'}
                                </p>
                              </div>

                              <div className="flex gap-2 shrink-0">
                                <div className="bg-white dark:bg-neutral-900 px-3 py-2 rounded-xl border border-neutral-100 dark:border-neutral-850 text-center min-w-[70px]">
                                  <span className="block text-[8px] font-bold text-neutral-400 uppercase tracking-wider">Remaining</span>
                                  <span className={`text-sm font-black mt-0.5 block ${isOver ? 'text-red-500' : 'text-emerald-500'}`}>
                                    {currencySymbol}{(totalBudgetLimit - totalSpent).toLocaleString()}
                                  </span>
                                </div>
                                <div className="bg-white dark:bg-neutral-900 px-3 py-2 rounded-xl border border-neutral-100 dark:border-neutral-850 text-center min-w-[70px]">
                                  <span className="block text-[8px] font-bold text-neutral-400 uppercase tracking-wider">Burn Rate</span>
                                  <span className="text-sm font-black text-neutral-800 dark:text-white mt-0.5 block">{percentSpent}%</span>
                                </div>
                              </div>
                            </div>

                            {/* Horizontal category-by-category breakdown progress lists */}
                            <div className="space-y-3">
                              <h4 className="text-xs font-mono font-black text-neutral-800 dark:text-neutral-200 uppercase tracking-widest">
                                Budget Breakdown by Category
                              </h4>
                              
                              {Object.entries({
                                hotel: '🏨 Hotel Accommodation',
                                transport: '✈️ Transport & Flights',
                                food: '🍕 Food & Dining',
                                activities: '🎭 Tours & Activities',
                                localTransport: '🚕 Local Transport',
                                entryTickets: '🎫 Entry Tickets',
                                miscellaneous: '📦 Miscellaneous'
                              }).map(([category, label]) => {
                                const limit = (activeTrip.budget as any)?.[category] || 100;
                                const spent = (activeTrip.expenses || []).filter(e => e.category === category).reduce((a, b) => a + b.amount, 0);
                                const categoryPercent = Math.min(100, Math.round((spent / limit) * 100));

                                return (
                                  <div key={category} className="space-y-1">
                                    <div className="flex justify-between items-center text-xs">
                                      <span className="font-semibold text-neutral-700 dark:text-neutral-300">{label}</span>
                                      <span className="font-mono text-neutral-400 font-bold">
                                        {currencySymbol}{spent.toLocaleString()} / {currencySymbol}{limit.toLocaleString()}
                                      </span>
                                    </div>
                                    <div className="w-full h-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                                      <div 
                                        className={`h-full rounded-full transition-all duration-300 ${
                                          spent > limit ? 'bg-red-500' : 'bg-brand-500'
                                        }`}
                                        style={{ width: `${categoryPercent}%` }}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Individual Ledger items list */}
                            <div className="space-y-3 pt-4 border-t border-neutral-100 dark:border-neutral-800">
                              <h4 className="text-xs font-mono font-black text-neutral-800 dark:text-neutral-200 uppercase tracking-widest">
                                Individual Expense Logs ({activeTrip.expenses?.length || 0})
                              </h4>
                              {(!activeTrip.expenses || activeTrip.expenses.length === 0) ? (
                                <p className="text-xs text-neutral-400 italic">No ledger items recorded.</p>
                              ) : (
                                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                                  {activeTrip.expenses.map((exp) => (
                                    <div key={exp.id} className="p-2.5 bg-neutral-50 dark:bg-neutral-950 border border-neutral-100 dark:border-neutral-850 rounded-xl flex justify-between items-center text-xs">
                                      <div className="space-y-0.5 max-w-[240px]">
                                        <p className="font-bold text-neutral-800 dark:text-white truncate">{exp.notes || exp.category}</p>
                                        <p className="text-[10px] text-neutral-400 font-mono">Paid by {exp.paidBy} • {exp.date}</p>
                                      </div>
                                      <span className="font-black text-neutral-850 dark:text-neutral-250">{currencySymbol}{exp.amount.toLocaleString()}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                          </div>
                        );
                      })()}
                    </motion.div>
                  </div>
                )}

              </div>

              {/* Bottom footer bar of drawer */}
              <div className="bg-neutral-50 dark:bg-neutral-950 border-t border-neutral-150 dark:border-neutral-850 p-4 shrink-0 flex items-center justify-between text-xs text-neutral-400 font-mono">
                <span>TripMate Radar Module</span>
                <span>ID: {activeTrip.id.substring(0, 8)}...</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
