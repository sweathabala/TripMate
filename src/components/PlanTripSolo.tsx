/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Compass, MapPin, Calendar, Users, DollarSign, Plus, CheckCircle2, 
  Trash2, Sparkles, ChevronRight, ChevronLeft, Plane, AlertCircle, 
  Info, Tag, Utensils, Car, Hotel as HotelIcon, 
  Ticket, ShoppingBag, Edit2, Search, ArrowLeft, Check, X, ShieldAlert,
  Wallet, TrendingUp, Clock, FileText, Camera
} from 'lucide-react';
import { Trip, Attraction, TripBudget, User, getCurrencySymbol } from '../types';
import { detectIsDomestic, calculateRealisticBudget, RealisticBudgetResult } from '../utils/budgetCalculator';
import { getComputedTripStatus } from '../utils/tripLifecycle';
import ActiveTripExpenseTracker from './ActiveTripExpenseTracker';

interface PlanTripProps {
  user: User;
  token?: string;
  trips?: Trip[];
  selectedTripId?: string;
  onSelectTripId?: (id: string) => void;
  onTripCreated: () => void;
  onCancel: () => void;
  initialDestination?: string;
  initialBudget?: number;
  initialStartDate?: string;
}

interface AISuggestedResponse {
  attractions: { name: string; description: string; category: string }[];
  budgetAdvice: string;
  suggestedBudget: {
    hotel: number;
    transport: number;
    food: number;
    localTransport: number;
    activities: number;
    entryTickets: number;
    miscellaneous: number;
  };
}

export default function PlanTripSolo({ 
  user, 
  token, 
  trips = [], 
  selectedTripId, 
  onSelectTripId,
  onTripCreated, 
  onCancel, 
  initialDestination, 
  initialBudget, 
  initialStartDate 
}: PlanTripProps) {
  // Solo and Family trips list
  const soloAndFamilyTrips = useMemo(() => trips.filter(t => t.type === 'solo' || t.type === 'family'), [trips]);

  // Active / Selected Trip Resolution
  const [activeTripId, setActiveTripId] = useState<string>(() => {
    if (selectedTripId && soloAndFamilyTrips.some(t => t.id === selectedTripId)) {
      return selectedTripId;
    }
    // Default to the first active trip, or first upcoming trip, or first trip
    const activeOne = soloAndFamilyTrips.find(t => getComputedTripStatus(t.startDate, t.endDate) === 'active');
    if (activeOne) return activeOne.id;
    const upcomingOne = soloAndFamilyTrips.find(t => getComputedTripStatus(t.startDate, t.endDate) === 'upcoming');
    if (upcomingOne) return upcomingOne.id;
    return soloAndFamilyTrips[0]?.id || '';
  });

  // State: whether user is on the 3-step creation wizard or the active/existing trip dashboard
  const [isCreatingNew, setIsCreatingNew] = useState<boolean>(() => {
    if (initialDestination) return true;
    if (selectedTripId) return false;
    return soloAndFamilyTrips.length === 0;
  });

  // Keep activeTripId in sync if selectedTripId changes from props
  useEffect(() => {
    if (selectedTripId && soloAndFamilyTrips.some(t => t.id === selectedTripId)) {
      setActiveTripId(selectedTripId);
      setIsCreatingNew(false);
    }
  }, [selectedTripId, soloAndFamilyTrips]);

  // Selected active trip object
  const activeTrip = useMemo(() => {
    return soloAndFamilyTrips.find(t => t.id === activeTripId) || null;
  }, [soloAndFamilyTrips, activeTripId]);

  // --- 3-STEP TRIP BUILDER WIZARD STATES ---
  const [step, setStep] = useState(1);
  const [loadingAI, setLoadingAI] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dismissEmergency, setDismissEmergency] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [tripType, setTripType] = useState<'solo' | 'family'>('solo');
  const [isDomestic, setIsDomestic] = useState(true);
  const [startingLocation, setStartingLocation] = useState('');
  const [destination, setDestination] = useState(initialDestination || '');
  const [startDate, setStartDate] = useState(initialStartDate || '');
  const [endDate, setEndDate] = useState('');
  
  // Companion & Style states
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [travelStyle, setTravelStyle] = useState<'budget' | 'comfort' | 'luxury'>('comfort');

  // Auto detect Domestic / International route context
  useEffect(() => {
    if (startingLocation || destination) {
      const autoDom = detectIsDomestic(startingLocation, destination);
      setIsDomestic(autoDom);
    }
  }, [startingLocation, destination]);

  // Compute live realistic budget estimates based on trip parameters
  const budgetResult: RealisticBudgetResult = calculateRealisticBudget({
    startingLocation,
    destination,
    startDate,
    endDate,
    adults,
    children,
    userCurrency: user?.travelPreferences?.currency || 'INR'
  });

  // Budget breakdown state
  const [budget, setBudget] = useState<TripBudget>({
    hotel: 0,
    transport: 0,
    food: 0,
    localTransport: 0,
    activities: 0,
    entryTickets: 0,
    miscellaneous: 0,
    total: initialBudget || 0
  });

  // Automatically update total estimated trip cost & itemized breakdown
  useEffect(() => {
    const breakdown = budgetResult.breakdowns[travelStyle];
    setBudget({
      hotel: breakdown.hotel,
      transport: breakdown.transport,
      food: breakdown.food,
      localTransport: breakdown.localTransport,
      activities: breakdown.activities + breakdown.entryTickets,
      entryTickets: 0,
      miscellaneous: breakdown.miscellaneous + breakdown.contingencyBuffer,
      total: breakdown.total
    });
  }, [startingLocation, destination, startDate, endDate, adults, children, travelStyle]);

  const applyStyleBudget = (style: 'budget' | 'comfort' | 'luxury') => {
    setTravelStyle(style);
  };

  // Attractions states
  const [suggestedAttractions, setSuggestedAttractions] = useState<Attraction[]>([]);
  const [customAttraction, setCustomAttraction] = useState('');
  const [budgetAdvice, setBudgetAdvice] = useState<string>('');

  const getNights = () => {
    if (!startDate || !endDate) return 1;
    const s = new Date(startDate);
    const e = new Date(endDate);
    const diff = Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 1;
  };

  // Step 1: Fetch Gemini AI Recommendations & realistic base estimates
  const fetchAIRecommendations = async () => {
    if (!destination || !startDate || !endDate || !startingLocation) {
      setError('Please fill in starting location, destination, and trip dates.');
      return;
    }
    setError(null);
    setLoadingAI(true);

    try {
      const authToken = token || localStorage.getItem('tripmate_token');
      const nights = getNights();
      const numTravelers = tripType === 'solo' ? 1 : (adults + children);

      const response = await fetch('/api/ai/plan-trip-suggestions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          startingLocation,
          destination,
          tripType,
          durationDays: nights,
          numTravelers,
          userPreferences: {
            travelStyle: user?.travelPreferences?.travelStyle || 'comfort',
            interests: user?.travelPreferences?.interests || ['Culture', 'Nature', 'Food'],
            currency: user?.travelPreferences?.currency || 'INR'
          }
        })
      });

      if (!response.ok) {
        throw new Error('AI Engine is calibrating destination data. Using localized estimate.');
      }

      const data: AISuggestedResponse = await response.json();
      
      const formattedAttractions: Attraction[] = (data.attractions || []).map((attr, idx) => ({
        id: `attr_${Date.now()}_${idx}`,
        name: attr.name,
        description: attr.description,
        category: attr.category,
        selected: true
      }));

      setSuggestedAttractions(formattedAttractions);
      setBudgetAdvice(data.budgetAdvice || '');

      setStep(2);
    } catch (err: any) {
      const fallbackList: Attraction[] = [
        { id: '1', name: `Iconic Landmark of ${destination}`, description: 'Must-visit primary cultural and sightseeing center.', category: 'Sightseeing', selected: true },
        { id: '2', name: 'Historic District & Walking Tour', description: 'Scenic pedestrian streets and architectural highlights.', category: 'Culture', selected: true },
        { id: '3', name: 'Local Culinary Market & Food Tasting', description: 'Sample signature local dishes and regional delicacies.', category: 'Food', selected: true },
        { id: '4', name: 'Panoramic City Viewpoint', description: 'Stunning sunset views overlooking the cityscape.', category: 'Sightseeing', selected: true }
      ];
      setSuggestedAttractions(fallbackList);
      setStep(2);
    } finally {
      setLoadingAI(false);
    }
  };

  const handleToggleAttraction = (id: string) => {
    setSuggestedAttractions(prev => 
      prev.map(a => a.id === id ? { ...a, selected: !a.selected } : a)
    );
  };

  const handleAddCustomAttraction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customAttraction.trim()) return;
    const newAttr: Attraction = {
      id: `custom_${Date.now()}`,
      name: customAttraction.trim(),
      description: 'Custom added spot',
      category: 'Custom',
      selected: true,
      custom: true
    };
    setSuggestedAttractions(prev => [...prev, newAttr]);
    setCustomAttraction('');
  };

  const handleDeleteCustomAttraction = (id: string) => {
    setSuggestedAttractions(prev => prev.filter(a => a.id !== id));
  };

  const handleBudgetChange = (category: keyof TripBudget, value: number) => {
    setBudget(prev => {
      const updated = { ...prev, [category]: value };
      const newTotal = updated.hotel + updated.transport + updated.food + updated.localTransport + updated.activities + (updated.miscellaneous || 0);
      return { ...updated, total: newTotal };
    });
  };

  const getBudgetAnalysis = () => {
    const numTravelers = tripType === 'solo' ? 1 : (adults + children);
    const nights = getNights();
    return {
      hotel: {
        label: budget.hotel > (nights * 12000 * numTravelers) ? 'High Comfort' : 'Standard',
        color: budget.hotel > (nights * 12000 * numTravelers) ? 'text-brand-600 bg-brand-50 border-brand-200' : 'text-neutral-600 bg-neutral-50 border-neutral-200',
        advice: `Estimated average for ${nights} night(s) hotel allocation.`
      },
      transport: {
        label: isDomestic ? 'Domestic Flights / Trains' : 'International Airfare',
        color: 'text-blue-600 bg-blue-50 border-blue-200',
        advice: isDomestic ? 'Covers regional transfers and roundtrip connectivity.' : 'Includes overseas airfare routes.'
      },
      food: {
        label: 'Daily Dining',
        color: 'text-amber-600 bg-amber-50 border-amber-200',
        advice: `Covers breakfasts, lunches, signature dinners & snacks.`
      },
      activities: {
        label: 'Sightseeing & Excursions',
        color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
        advice: 'Permits, museum passes & guided attraction entries.'
      },
      emergencyRecommended: Math.round(budget.total * 0.12)
    };
  };

  const getLiveBudgetFeedback = () => {
    const expectedMin = budgetResult.ranges.budget.min;
    const expectedMax = budgetResult.ranges.luxury.max;
    if (budget.total < expectedMin) {
      return {
        type: 'low',
        message: 'Your total budget is below recommended comfort standards. You may encounter basic hostel lodgings or limited dining choices.',
        color: 'text-amber-700 bg-amber-50 border-amber-100'
      };
    }
    if (budget.total > expectedMax) {
      return {
        type: 'high',
        message: 'Your estimated budget matches a high-end luxury expedition. You have spacious allocations for fine dining, flight upgrades, and five-star accommodations.',
        color: 'text-brand-700 bg-brand-50 border-brand-100'
      };
    }
    return {
      type: 'optimal',
      message: 'Excellent planning! Your budget lies in the optimal, highly recommended sweet-spot for a pristine, comfortable travel experience.',
      color: 'text-emerald-700 bg-emerald-50 border-emerald-100'
    };
  };

  // Create the final Trip record
  const handleSaveTrip = async () => {
    setError(null);
    try {
      const authToken = token || localStorage.getItem('tripmate_token');
      const finalAttractions = suggestedAttractions.filter(a => a.selected);
      
      const payload = {
        title: title || `${tripType === 'solo' ? 'Solo' : 'Family'} escape to ${destination}`,
        type: 'solo',
        isDomestic,
        startingLocation,
        country: isDomestic ? 'Domestic' : 'International',
        destination,
        startDate,
        endDate,
        attractions: finalAttractions,
        budget,
        status: 'upcoming',
        members: [{
          id: user?.id || `usr_${Date.now()}`,
          name: user?.name || 'Solo Traveler',
          email: user?.email || 'traveler@tripmate.ai',
          role: 'organizer',
          approved: true
        }],
        expenses: []
      };

      const response = await fetch('/api/trips', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error('Could not persist trip in Cloud storage. Try again later.');
      }

      const createdData = await response.json();
      if (createdData?.trip?.id) {
        setActiveTripId(createdData.trip.id);
        if (onSelectTripId) onSelectTripId(createdData.trip.id);
      }

      setIsCreatingNew(false);
      onTripCreated();
    } catch (err: any) {
      setError(err?.message || 'Error occurred saving your travel itinerary.');
    }
  };

  // =========================================================================
  // VIEW 1: ACTIVE / EXISTING SOLO & FAMILY TRIP EXPENSE TRACKER & ITINERARY HUB
  // =========================================================================
  if (!isCreatingNew && activeTrip) {
    const isFamily = activeTrip.type === 'family';
    return (
      <ActiveTripExpenseTracker
        trip={activeTrip}
        user={user}
        token={token}
        onTripUpdated={onTripCreated}
        onBack={onCancel}
        tripTypeLabel={isFamily ? 'FAMILY EXPEDITION' : 'SOLO EXPEDITION'}
        headerControls={
          <>
            {soloAndFamilyTrips.length > 1 && (
              <select
                value={activeTrip.id}
                onChange={(e) => {
                  setActiveTripId(e.target.value);
                  if (onSelectTripId) onSelectTripId(e.target.value);
                }}
                className="text-xs font-bold py-2 px-3 bg-white dark:bg-neutral-850 border border-neutral-200 dark:border-neutral-800 rounded-xl text-neutral-700 dark:text-neutral-200 focus:outline-hidden focus:ring-2 focus:ring-brand-500/20"
              >
                {soloAndFamilyTrips.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.destination} ({getComputedTripStatus(st.startDate, st.endDate)})
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setIsCreatingNew(true)}
              className="py-2 px-3.5 bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {isFamily ? 'Plan New Family Trip' : 'Plan New Solo Trip'}
            </button>
          </>
        }
      />
    );
  }

  // =========================================================================
  // VIEW 2: 3-STEP SOLO / FAMILY AI TRIP BUILDER WIZARD
  // =========================================================================
  return (
    <div className="w-full max-w-2xl mx-auto py-8 px-4 sm:px-6">
      
      {/* Title & navigation progress */}
      <div className="flex items-center justify-between mb-8 pb-4 border-b border-neutral-200/50 dark:border-neutral-800">
        <div>
          <span className="text-[10px] font-mono tracking-widest text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 px-2 py-0.5 rounded-md uppercase font-bold">
            TRIP BUILDER • SOLO / FAMILY
          </span>
          <h2 className="text-2xl font-extrabold text-neutral-900 dark:text-white heading-display mt-1">
            Design Your Next Adventure
          </h2>
        </div>
        <div className="flex items-center gap-3">
          {soloAndFamilyTrips.length > 0 && (
            <button 
              onClick={() => setIsCreatingNew(false)}
              className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 transition-colors cursor-pointer flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              My Trips ({soloAndFamilyTrips.length})
            </button>
          )}
          <button 
            onClick={onCancel}
            className="text-xs font-bold text-neutral-400 dark:text-neutral-500 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>

      {/* Progress Circles */}
      <div className="flex items-center justify-between max-w-sm mx-auto mb-8">
        <div className="flex items-center gap-1.5">
          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${step >= 1 ? 'bg-brand-500 text-white' : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400'}`}>1</div>
          <span className="text-[11px] font-bold text-neutral-600 dark:text-neutral-300">Preferences</span>
        </div>
        <div className="h-px w-8 bg-neutral-200 dark:bg-neutral-800" />
        <div className="flex items-center gap-1.5">
          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${step >= 2 ? 'bg-brand-500 text-white' : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400'}`}>2</div>
          <span className="text-[11px] font-bold text-neutral-600 dark:text-neutral-300">Attractions</span>
        </div>
        <div className="h-px w-8 bg-neutral-200 dark:bg-neutral-800" />
        <div className="flex items-center gap-1.5">
          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${step >= 3 ? 'bg-brand-500 text-white' : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400'}`}>3</div>
          <span className="text-[11px] font-bold text-neutral-600 dark:text-neutral-300">Budget</span>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-950/40 border border-red-100 dark:border-red-900 text-red-700 dark:text-red-300 p-4 rounded-2xl text-xs flex items-start gap-2.5 mb-6">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-500 mt-0.5" />
          <div>
            <p className="font-bold">Error Processing Step</p>
            <p className="mt-0.5 leading-relaxed">{error}</p>
          </div>
        </div>
      )}

      {/* Step Components */}
      <AnimatePresence mode="wait">
        
        {/* STEP 1: PREFERENCES */}
        {step === 1 && (
          <motion.div
            key="step1"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            {/* Solo / Family selection */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider">Companion Plan Type</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setTripType('solo')}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between h-24 ${tripType === 'solo' ? 'border-brand-500 bg-brand-50/20 dark:bg-brand-950/30 text-neutral-900 dark:text-white ring-2 ring-brand-500/10' : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 text-neutral-500 dark:text-neutral-400 bg-white dark:bg-neutral-900'}`}
                >
                  <Users className="w-5 h-5 text-brand-500" />
                  <div>
                    <span className="block text-sm font-extrabold text-neutral-900 dark:text-white">Solo Expedition</span>
                    <span className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-0.5">Explore the globe at your own premium pace.</span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setTripType('family')}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between h-24 ${tripType === 'family' ? 'border-brand-500 bg-brand-50/20 dark:bg-brand-950/30 text-neutral-900 dark:text-white ring-2 ring-brand-500/10' : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 text-neutral-500 dark:text-neutral-400 bg-white dark:bg-neutral-900'}`}
                >
                  <Users className="w-5 h-5 text-brand-500" />
                  <div>
                    <span className="block text-sm font-extrabold text-neutral-900 dark:text-white">Family Expedition</span>
                    <span className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-0.5">Coordinate multiple family members & ages.</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Automatic Route Context Badge */}
            <div className="p-3.5 bg-neutral-100/70 dark:bg-neutral-850 rounded-2xl border border-neutral-200/60 dark:border-neutral-800 flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center flex-shrink-0 font-bold">
                <Plane className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider block">Flight Route Category</span>
                <span className="text-xs font-extrabold text-neutral-900 dark:text-white flex items-center gap-1.5">
                  {budgetResult.routeLabel}
                  <span className="text-[10px] font-normal text-neutral-500 dark:text-neutral-400 bg-white dark:bg-neutral-800 px-2 py-0.5 rounded-md border border-neutral-200 dark:border-neutral-700">
                    Auto-detected
                  </span>
                </span>
              </div>
            </div>

            {/* If family, display dynamic controls to specify Adults and Children */}
            {tripType === 'family' && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="grid grid-cols-2 gap-4 bg-neutral-50 dark:bg-neutral-850 p-4 rounded-2xl border border-neutral-200/50 dark:border-neutral-800"
              >
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-neutral-500 dark:text-neutral-400 uppercase">Adults (12+ Years)</label>
                  <div className="flex items-center gap-3">
                    <button 
                      type="button"
                      disabled={adults <= 1}
                      onClick={() => setAdults(adults - 1)}
                      className="w-8 h-8 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700 disabled:opacity-50 text-sm font-bold flex items-center justify-center cursor-pointer text-neutral-900 dark:text-white"
                    >
                      -
                    </button>
                    <span className="font-bold text-neutral-800 dark:text-white text-sm w-4 text-center">{adults}</span>
                    <button 
                      type="button"
                      onClick={() => setAdults(adults + 1)}
                      className="w-8 h-8 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-sm font-bold flex items-center justify-center cursor-pointer text-neutral-900 dark:text-white"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-neutral-500 dark:text-neutral-400 uppercase">Children (0-11 Years)</label>
                  <div className="flex items-center gap-3">
                    <button 
                      type="button"
                      disabled={children <= 0}
                      onClick={() => setChildren(children - 1)}
                      className="w-8 h-8 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700 disabled:opacity-50 text-sm font-bold flex items-center justify-center cursor-pointer text-neutral-900 dark:text-white"
                    >
                      -
                    </button>
                    <span className="font-bold text-neutral-800 dark:text-white text-sm w-4 text-center">{children}</span>
                    <button 
                      type="button"
                      onClick={() => setChildren(children + 1)}
                      className="w-8 h-8 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-sm font-bold flex items-center justify-center cursor-pointer text-neutral-900 dark:text-white"
                    >
                      +
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Starting & Destination */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider">Starting Location</label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-3.5 w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. San Francisco, USA"
                    value={startingLocation}
                    onChange={(e) => setStartingLocation(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider">Destination</label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-3.5 w-4 h-4 text-brand-500" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tokyo, Paris, London"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                  />
                </div>
                <p className="text-[10px] text-neutral-400 dark:text-neutral-500">
                  Tip: Enter any global city or country for real-time localized AI recommendations.
                </p>
              </div>
            </div>

            {/* Dates: From and To */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider">From Date</label>
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-3.5 w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 text-neutral-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider">To Date</label>
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-3.5 w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 text-neutral-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            {/* Next trigger with AI activation effect */}
            <button
              type="button"
              disabled={loadingAI || !startingLocation || !destination || !startDate || !endDate}
              onClick={fetchAIRecommendations}
              className="w-full bg-brand-500 hover:bg-brand-600 active:bg-brand-700 text-white font-bold py-3.5 px-6 rounded-2xl flex items-center justify-center gap-2.5 shadow-lg shadow-brand-500/15 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed mt-4 transition-all"
            >
              {loadingAI ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin" />
                  Analyzing Destination & Generating Estimates...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate AI Travel Itinerary & Budget
                </>
              )}
            </button>
          </motion.div>
        )}

        {/* STEP 2: ATTRACTIONS SELECTION */}
        {step === 2 && (
          <motion.div
            key="step2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-[10px] font-mono tracking-wider font-bold text-brand-500 bg-brand-50 dark:bg-brand-950/60 dark:text-brand-400 px-2 py-0.5 rounded-md uppercase">AI ASSISTED SUGGESTIONS</span>
                <span className="text-neutral-400 dark:text-neutral-500 text-xs">•</span>
                <span className="text-neutral-500 dark:text-neutral-400 text-xs">Based on location: {destination}</span>
              </div>
              <h3 className="text-base font-extrabold text-neutral-900 dark:text-white">Select Attractions</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Choose tourist attractions to include in your trip itinerary. Clear unchecked spots anytime.</p>
            </div>

            {/* Attractions List */}
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {suggestedAttractions.map((attr) => (
                <div 
                  key={attr.id}
                  onClick={() => handleToggleAttraction(attr.id)}
                  className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${attr.selected ? 'border-brand-500 bg-brand-50/10 dark:bg-brand-950/20' : 'border-neutral-200 dark:border-neutral-800 text-neutral-400 dark:text-neutral-500 bg-white dark:bg-neutral-900'}`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center ${attr.selected ? 'bg-brand-500 border-brand-500 text-white' : 'border-neutral-300 dark:border-neutral-700'}`}>
                      {attr.selected && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </div>
                    <span className={`text-xs font-bold ${attr.selected ? 'text-neutral-800 dark:text-neutral-200' : 'text-neutral-400 dark:text-neutral-500 line-through'}`}>{attr.name}</span>
                    {attr.custom && (
                      <span className="text-[8px] font-mono font-bold bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 px-1.5 py-0.5 rounded-sm">CUSTOM</span>
                    )}
                  </div>
                  {attr.custom && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteCustomAttraction(attr.id);
                      }}
                      className="text-neutral-400 dark:text-neutral-500 hover:text-red-600 dark:hover:text-red-400 p-1 rounded-sm"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Manual Attraction Addition Form */}
            <form onSubmit={handleAddCustomAttraction} className="flex gap-2">
              <input
                type="text"
                placeholder="Add manual customized spot..."
                value={customAttraction}
                onChange={(e) => setCustomAttraction(e.target.value)}
                className="flex-1 px-4 py-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-xs focus:outline-hidden focus:ring-1 focus:ring-brand-500/20 text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
              />
              <button
                type="submit"
                className="bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-100 dark:text-neutral-900 text-white font-bold px-4 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Spot
              </button>
            </form>

            {/* Navigation buttons */}
            <div className="flex justify-between items-center pt-4 border-t border-neutral-100 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="py-2.5 px-4 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" /> Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="py-2.5 px-5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1 shadow-md shadow-brand-500/10"
              >
                Proceed to Budget <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 3: BUDGET DETAIL & ESTIMATION */}
        {step === 3 && (
          <motion.div
            key="step3"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-[10px] font-mono tracking-wider font-bold text-brand-500 bg-brand-50 dark:bg-brand-950/60 dark:text-brand-400 px-2 py-0.5 rounded-md uppercase">AI BUDGET ESTIMATION</span>
                <span className="text-neutral-400 dark:text-neutral-500 text-xs">•</span>
                <span className="text-neutral-500 dark:text-neutral-400 text-xs">{getNights()} Nights, {adults + children} Traveler(s)</span>
              </div>
              <h3 className="text-base font-extrabold text-neutral-900 dark:text-white">Configure Trip Budget</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">We estimated a custom base budget. Fine-tune any of the sliders below to matches your style.</p>
            </div>

            {/* Budget Advice Container */}
            {budgetAdvice && (
              <div className="bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200 p-4 rounded-2xl text-xs flex items-start gap-2.5">
                <Info className="w-4.5 h-4.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                <div>
                  <p className="font-bold">Travel Expert Insight</p>
                  <p className="mt-0.5 leading-relaxed text-neutral-600 dark:text-neutral-300 font-medium">"{budgetAdvice}"</p>
                </div>
              </div>
            )}

            {/* AI Budget Advice & optimal range indicator */}
            <div className={`p-4 rounded-2xl border text-xs flex items-start gap-2.5 transition-all ${getLiveBudgetFeedback().color}`}>
              <AlertCircle className="w-4.5 h-4.5 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold uppercase tracking-wider text-[10px]">Real-time Financial Audit</p>
                <p className="mt-0.5 leading-relaxed font-medium">{getLiveBudgetFeedback().message}</p>
              </div>
            </div>

            {/* Realistic AI Budget Range Cards */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-brand-500" /> Total Estimated Trip Cost Categories
                </span>
                <span className="text-[10px] text-neutral-400 dark:text-neutral-500 font-medium">
                  {adults + children} {(adults + children) === 1 ? 'Traveler' : 'Travelers'} • All-Inclusive Estimate
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* Budget Card */}
                <button
                  type="button"
                  onClick={() => applyStyleBudget('budget')}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer relative ${
                    travelStyle === 'budget'
                      ? 'border-brand-500 bg-brand-50/30 dark:bg-brand-950/40 ring-2 ring-brand-500/20'
                      : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-neutral-300'
                  }`}
                >
                  <span className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider block">🎒 Budget</span>
                  <span className="block text-base font-extrabold text-neutral-900 dark:text-white mt-1">
                    {budgetResult.ranges.budget.formattedRange}
                  </span>
                  <span className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-1 block">
                    Budget Stays, Public Transit & Local Eats
                  </span>
                </button>

                {/* Comfort Card */}
                <button
                  type="button"
                  onClick={() => applyStyleBudget('comfort')}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer relative ${
                    travelStyle === 'comfort'
                      ? 'border-brand-500 bg-brand-50/30 dark:bg-brand-950/40 ring-2 ring-brand-500/20'
                      : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-neutral-300'
                  }`}
                >
                  <span className="text-[10px] font-bold text-brand-600 dark:text-brand-400 uppercase tracking-wider block flex items-center justify-between">
                    🧳 Comfort
                    <span className="bg-brand-500 text-white text-[9px] px-1.5 py-0.2 rounded font-mono font-bold">RECOMMENDED</span>
                  </span>
                  <span className="block text-base font-extrabold text-neutral-900 dark:text-white mt-1">
                    {budgetResult.ranges.comfort.formattedRange}
                  </span>
                  <span className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-1 block">
                    3-4★ Hotels, Direct Travel, Guided Sightseeing
                  </span>
                </button>

                {/* Premium Card */}
                <button
                  type="button"
                  onClick={() => applyStyleBudget('luxury')}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer relative ${
                    travelStyle === 'luxury'
                      ? 'border-brand-500 bg-brand-50/30 dark:bg-brand-950/40 ring-2 ring-brand-500/20'
                      : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-neutral-300'
                  }`}
                >
                  <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider block">👑 Premium</span>
                  <span className="block text-base font-extrabold text-neutral-900 dark:text-white mt-1">
                    {budgetResult.ranges.luxury.formattedRange}
                  </span>
                  <span className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-1 block">
                    5★ Resorts, Private Transfers & VIP Tours
                  </span>
                </button>
              </div>
            </div>

            {/* Individual Budget Breakdown Inputs */}
            <div className="space-y-4 bg-white dark:bg-neutral-900 p-5 rounded-3xl border border-neutral-200/50 dark:border-neutral-800">
              
              {/* Total display top */}
              <div className="flex justify-between items-end border-b border-neutral-100 dark:border-neutral-800 pb-3 mb-4">
                <div>
                  <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-widest font-bold block">
                    Total Estimated Trip Cost ({adults + children} {(adults + children) === 1 ? 'Traveler' : 'Travelers'}, {budgetResult.days} Days)
                  </span>
                  <span className="block text-3xl font-extrabold text-neutral-900 dark:text-white heading-display mt-0.5">
                    {getCurrencySymbol(user?.travelPreferences?.currency)}{budget.total.toLocaleString()}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800 px-2.5 py-1 rounded-lg">
                    {travelStyle === 'budget' ? 'Budget' : travelStyle === 'luxury' ? 'Premium' : 'Comfort'} Package
                  </span>
                </div>
              </div>

              {/* Itemized Cost Breakdown Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-neutral-700">
                
                {/* Transport */}
                <div className="space-y-1.5 p-3.5 bg-neutral-50/50 dark:bg-neutral-850/30 rounded-2xl border border-neutral-150/50 dark:border-neutral-800">
                  <div className="flex justify-between items-center font-semibold">
                    <span className="text-neutral-850 dark:text-neutral-200">Transport (Flights/Trains)</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono border ${getBudgetAnalysis().transport.color}`}>
                      {getBudgetAnalysis().transport.label}
                    </span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-neutral-400 text-xs font-bold">{getCurrencySymbol(user?.travelPreferences?.currency)}</span>
                    <input
                      type="number"
                      min="0"
                      value={budget.transport}
                      onChange={(e) => handleBudgetChange('transport', Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full pl-6 pr-3 py-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-750 rounded-xl focus:ring-1 focus:ring-brand-500 font-mono text-xs font-bold text-neutral-950 dark:text-neutral-50"
                    />
                  </div>
                  <p className="text-[10px] text-neutral-450 leading-normal">{getBudgetAnalysis().transport.advice}</p>
                </div>

                {/* Accommodation */}
                <div className="space-y-1.5 p-3.5 bg-neutral-50/50 dark:bg-neutral-850/30 rounded-2xl border border-neutral-150/50 dark:border-neutral-800">
                  <div className="flex justify-between items-center font-semibold">
                    <span className="text-neutral-850 dark:text-neutral-200">Accommodation (Hotel/Lodging)</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono border ${getBudgetAnalysis().hotel.color}`}>
                      {getBudgetAnalysis().hotel.label}
                    </span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-neutral-400 text-xs font-bold">{getCurrencySymbol(user?.travelPreferences?.currency)}</span>
                    <input
                      type="number"
                      min="0"
                      value={budget.hotel}
                      onChange={(e) => handleBudgetChange('hotel', Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full pl-6 pr-3 py-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-750 rounded-xl focus:ring-1 focus:ring-brand-500 font-mono text-xs font-bold text-neutral-950 dark:text-neutral-50"
                    />
                  </div>
                  <p className="text-[10px] text-neutral-450 leading-normal">{getBudgetAnalysis().hotel.advice}</p>
                </div>

                {/* Food */}
                <div className="space-y-1.5 p-3.5 bg-neutral-50/50 dark:bg-neutral-850/30 rounded-2xl border border-neutral-150/50 dark:border-neutral-800">
                  <div className="flex justify-between items-center font-semibold">
                    <span className="text-neutral-850 dark:text-neutral-200">Food & Dining</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono border ${getBudgetAnalysis().food.color}`}>
                      {getBudgetAnalysis().food.label}
                    </span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-neutral-400 text-xs font-bold">{getCurrencySymbol(user?.travelPreferences?.currency)}</span>
                    <input
                      type="number"
                      min="0"
                      value={budget.food}
                      onChange={(e) => handleBudgetChange('food', Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full pl-6 pr-3 py-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-750 rounded-xl focus:ring-1 focus:ring-brand-500 font-mono text-xs font-bold text-neutral-950 dark:text-neutral-50"
                    />
                  </div>
                  <p className="text-[10px] text-neutral-450 leading-normal">{getBudgetAnalysis().food.advice}</p>
                </div>

                {/* Local Travel */}
                <div className="space-y-1.5 p-3.5 bg-neutral-50/50 dark:bg-neutral-850/30 rounded-2xl border border-neutral-150/50 dark:border-neutral-800">
                  <div className="flex justify-between items-center font-semibold">
                    <span className="text-neutral-850 dark:text-neutral-200">Local Travel (Subway, Cabs)</span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-neutral-400 text-xs font-bold">{getCurrencySymbol(user?.travelPreferences?.currency)}</span>
                    <input
                      type="number"
                      min="0"
                      value={budget.localTransport}
                      onChange={(e) => handleBudgetChange('localTransport', Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full pl-6 pr-3 py-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-750 rounded-xl focus:ring-1 focus:ring-brand-500 font-mono text-xs font-bold text-neutral-950 dark:text-neutral-50"
                    />
                  </div>
                </div>

                {/* Activities */}
                <div className="space-y-1.5 p-3.5 bg-neutral-50/50 dark:bg-neutral-850/30 rounded-2xl border border-neutral-150/50 dark:border-neutral-800">
                  <div className="flex justify-between items-center font-semibold">
                    <span className="text-neutral-850 dark:text-neutral-200">Activities & Excursions</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono border ${getBudgetAnalysis().activities.color}`}>
                      {getBudgetAnalysis().activities.label}
                    </span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-neutral-400 text-xs font-bold">{getCurrencySymbol(user?.travelPreferences?.currency)}</span>
                    <input
                      type="number"
                      min="0"
                      value={budget.activities}
                      onChange={(e) => handleBudgetChange('activities', Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full pl-6 pr-3 py-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-750 rounded-xl focus:ring-1 focus:ring-brand-500 font-mono text-xs font-bold text-neutral-950 dark:text-neutral-50"
                    />
                  </div>
                  <p className="text-[10px] text-neutral-450 leading-normal">{getBudgetAnalysis().activities.advice}</p>
                </div>

                {/* Contingency */}
                <div className="space-y-1.5 p-3.5 bg-neutral-50/50 dark:bg-neutral-850/30 rounded-2xl border border-neutral-150/50 dark:border-neutral-800">
                  <div className="flex justify-between items-center font-semibold">
                    <span className="text-neutral-850 dark:text-neutral-200">Contingency Buffer & Emergencies</span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-neutral-400 text-xs font-bold">{getCurrencySymbol(user?.travelPreferences?.currency)}</span>
                    <input
                      type="number"
                      min="0"
                      value={budget.miscellaneous}
                      onChange={(e) => handleBudgetChange('miscellaneous', Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full pl-6 pr-3 py-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-750 rounded-xl focus:ring-1 focus:ring-brand-500 font-mono text-xs font-bold text-neutral-950 dark:text-neutral-50"
                    />
                  </div>
                </div>

              </div>

            </div>

            {/* AI Recommended Emergency Budget Box */}
            {!dismissEmergency && (
              <div className="bg-brand-50/30 dark:bg-brand-950/20 border border-brand-100 dark:border-brand-900/50 p-5 rounded-3xl text-xs space-y-3.5">
                <div className="flex items-start gap-2.5">
                  <Sparkles className="w-5 h-5 text-brand-500 flex-shrink-0 mt-0.5 animate-pulse" />
                  <div>
                    <h4 className="font-extrabold text-neutral-900 dark:text-white">AI Emergency Reserve Suggestion</h4>
                    <p className="mt-0.5 leading-relaxed text-neutral-600 dark:text-neutral-350">
                      Based on your trip parameters, we highly recommend setting aside an additional reserve of <strong className="text-brand-600 dark:text-brand-400 font-bold">{getCurrencySymbol(user?.travelPreferences?.currency)}{getBudgetAnalysis().emergencyRecommended}</strong> (12% buffer) to safeguard your journey against unexpected transit fluctuations, peak premium fees, or sudden medical needs.
                    </p>
                  </div>
                </div>
                <div className="flex justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setDismissEmergency(true)}
                    className="py-1.5 px-3 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 dark:text-neutral-450 text-xs font-semibold transition cursor-pointer"
                  >
                    Ignore recommendation
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleBudgetChange('miscellaneous', (budget.miscellaneous || 0) + getBudgetAnalysis().emergencyRecommended);
                      setDismissEmergency(true);
                    }}
                    className="py-1.5 px-4 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    Accept Suggestion
                  </button>
                </div>
              </div>
            )}

            {/* Save Trip triggers */}
            <div className="flex justify-between items-center pt-4 border-t border-neutral-100 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="py-2.5 px-4 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" /> Back
              </button>
              <button
                type="button"
                onClick={handleSaveTrip}
                className="py-2.5 px-6 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-md shadow-brand-500/10"
              >
                <CheckCircle2 className="w-4 h-4" /> Save Travel Itinerary
              </button>
            </div>
          </motion.div>
        )}

      </AnimatePresence>

    </div>
  );
}
