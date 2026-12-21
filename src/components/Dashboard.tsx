/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Compass, Plus, Sparkles, PiggyBank, FolderHeart, 
  MapPin, Calendar, Clock, ArrowRight, CheckCircle2, 
  AlertCircle, ChevronRight, Activity, TrendingUp, Lightbulb, Wallet, Globe, Luggage, Camera, UserPlus, Check, HeartHandshake
} from 'lucide-react';
import { User, Trip, DreamSavings, TravelDocument, getCurrencySymbol } from '../types';
import { getComputedTripStatus, isTripPacked } from '../utils/tripLifecycle';

interface DashboardProps {
  user: User;
  token?: string;
  onNavigate: (view: 'dashboard' | 'plan-trip' | 'join-trip' | 'savings' | 'wallet' | 'memories' | 'map' | 'settings' | 'packing' | 'connect-guide' | 'ai-local-guide') => void;
  onSelectPackingTrip?: (tripId: string) => void;
  onSelectSoloTrip?: (tripId: string) => void;
  onSelectGroupTrip?: (tripId: string) => void;
  trips?: Trip[];
  savings?: DreamSavings[];
  documents?: TravelDocument[];
  packingItems?: any[];
  memories?: any[];
}

const SAMPLE_TIPS = [
  "Roll your clothes instead of folding. This saves up to 30% more suitcase space and keeps shirts wrinkle-free!",
  "Always keep digital scans of your Passport & Visa in your encrypted Travel Document Wallet for instant offline access.",
  "AI Tip: When traveling internationally, withdraw cash from local bank ATMs instead of airport exchange booths for the lowest fees.",
  "Create separate categories for group expenses early. Agreeing on an 'Expense Mode' ensures transparent settlements with friends.",
  "Planning a domestic flight? Tuesdays and Wednesdays are statistically the cheapest days to book your airfare."
];

const formatRelativeTime = (dateStr: string) => {
  try {
    const past = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - past.getTime();
    if (diffMs < 0) return 'Just now';
    
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    
    return past.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch (e) {
    return 'Recently';
  }
};

const EMPTY_ARRAY: any[] = [];

export default function Dashboard({ 
  user, 
  token,
  onNavigate, 
  onSelectPackingTrip, 
  onSelectSoloTrip,
  onSelectGroupTrip,
  trips = EMPTY_ARRAY, 
  savings: propSavings = EMPTY_ARRAY, 
  documents: propDocuments = EMPTY_ARRAY,
  packingItems: propPackingItems = EMPTY_ARRAY,
  memories: propMemories = EMPTY_ARRAY
}: DashboardProps) {
  const [activeTab, setActiveTab] = useState<'upcoming' | 'active' | 'completed'>('active');
  const [hasUserChangedTab, setHasUserChangedTab] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  
  // Real data state
  const [savings, setSavings] = useState<DreamSavings[]>(propSavings);
  const [documents, setDocuments] = useState<TravelDocument[]>(propDocuments);
  const [packingItems, setPackingItems] = useState<any[]>(propPackingItems);
  const [memories, setMemories] = useState<any[]>(propMemories);
  const [realActivities, setRealActivities] = useState<{ id: string; text: string; time: string; timestamp: number; type: string }[]>([]);

  // Computed trip counts according to dynamic date-based status
  const activeTripsCount = useMemo(() => trips.filter(t => getComputedTripStatus(t.startDate, t.endDate) === 'active').length, [trips]);
  const upcomingTripsCount = useMemo(() => trips.filter(t => getComputedTripStatus(t.startDate, t.endDate) === 'upcoming').length, [trips]);
  const completedTripsCount = useMemo(() => trips.filter(t => getComputedTripStatus(t.startDate, t.endDate) === 'completed').length, [trips]);

  // Keep active tab relevant to current trips if user hasn't manually clicked
  useEffect(() => {
    if (hasUserChangedTab) return;
    if (activeTripsCount > 0) {
      setActiveTab('active');
    } else if (upcomingTripsCount > 0) {
      setActiveTab('upcoming');
    } else if (completedTripsCount > 0) {
      setActiveTab('completed');
    }
  }, [activeTripsCount, upcomingTripsCount, completedTripsCount, hasUserChangedTab]);

  // Keep state updated if props change
  useEffect(() => {
    setSavings(propSavings);
  }, [propSavings]);

  useEffect(() => {
    setDocuments(propDocuments);
  }, [propDocuments]);

  useEffect(() => {
    setPackingItems(propPackingItems);
  }, [propPackingItems]);

  useEffect(() => {
    setMemories(propMemories);
  }, [propMemories]);

  // Fetch real data from MongoDB if token available
  useEffect(() => {
    if (!token) return;
    const headers = { 'Authorization': `Bearer ${token}` };

    // Fetch savings
    fetch('/api/savings', { headers })
      .then(res => res.ok ? res.json() : [])
      .then(data => setSavings(Array.isArray(data) ? data : []))
      .catch(err => console.error('Fetch savings error:', err));

    // Fetch documents
    fetch('/api/documents', { headers })
      .then(res => res.ok ? res.json() : [])
      .then(data => setDocuments(Array.isArray(data) ? data : []))
      .catch(err => console.error('Fetch docs error:', err));

    // Fetch packing
    fetch('/api/packing', { headers })
      .then(res => res.ok ? res.json() : [])
      .then(data => setPackingItems(Array.isArray(data) ? data : []))
      .catch(err => console.error('Fetch packing error:', err));

    // Fetch memories
    fetch('/api/memories', { headers })
      .then(res => res.ok ? res.json() : [])
      .then(data => setMemories(Array.isArray(data) ? data : []))
      .catch(err => console.error('Fetch memories error:', err));
  }, [token]);

  // Set randomized tip on load
  useEffect(() => {
    setTipIndex(Math.floor(Math.random() * SAMPLE_TIPS.length));
  }, []);

  // Compute real activities from user records dynamically
  useEffect(() => {
    const list: { id: string; text: string; time: string; timestamp: number; type: string }[] = [];

    // 1. Process trips
    trips.forEach((trip) => {
      const createdTime = trip.createdAt ? new Date(trip.createdAt).getTime() : Date.now() - 86400000;
      list.push({
        id: `trip-${trip.id}`,
        text: `Planned a ${trip.type === 'friends' ? 'Group' : 'Solo'} Trip to ${trip.destination}`,
        time: trip.createdAt ? formatRelativeTime(trip.createdAt) : 'Recently',
        timestamp: createdTime,
        type: 'trip',
      });
    });

    // 2. Process dream savings history entries
    savings.forEach((ds) => {
      if (ds.history && Array.isArray(ds.history)) {
        ds.history.forEach((h, idx) => {
          const savingTime = h.date ? new Date(h.date).getTime() : Date.now() - 172800000;
          list.push({
            id: `saving-${ds.id}-${idx}`,
            text: `Contributed to ${ds.destination} Savings (${user.travelPreferences?.currency || 'USD'} ${h.amount.toLocaleString()})`,
            time: h.date ? formatRelativeTime(h.date) : 'Recently',
            timestamp: savingTime,
            type: 'savings',
          });
        });
      }
    });

    // 3. Process documents uploaded
    documents.forEach((doc) => {
      const uploadedTime = doc.uploadedAt ? new Date(doc.uploadedAt).getTime() : Date.now() - 259200000;
      list.push({
        id: `doc-${doc.id}`,
        text: `Uploaded "${doc.title}" to Travel Wallet`,
        time: doc.uploadedAt ? formatRelativeTime(doc.uploadedAt) : 'Recently',
        timestamp: uploadedTime,
        type: 'wallet',
      });
    });

    // 4. Process logged memories
    memories.forEach((mem) => {
      const memTime = mem.createdAt ? new Date(mem.createdAt).getTime() : Date.now() - 3600000;
      list.push({
        id: `mem-${mem.id}`,
        text: `Logged Memory: "${mem.title}"`,
        time: mem.createdAt ? formatRelativeTime(mem.createdAt) : 'Recently',
        timestamp: memTime,
        type: 'memory',
      });
    });

    // Sort newest first
    const sorted = list.sort((a, b) => b.timestamp - a.timestamp).slice(0, 5);
    setRealActivities(sorted);
  }, [trips, savings, documents, memories, user.travelPreferences?.currency]);

  // Time-based custom greeting
  const getGreeting = () => {
    const hours = new Date().getHours();
    if (hours < 12) return 'Good Morning';
    if (hours < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  // Real primary savings record if present
  const currentSavings = savings.length > 0 ? savings[0] : null;
  const savingsProgress = currentSavings && currentSavings.targetBudget > 0 
    ? Math.min(100, Math.round((currentSavings.currentSaved / currentSavings.targetBudget) * 100))
    : 0;

  // Real trips filtered by active tab using dynamic date-based status
  const filteredTrips = trips.filter(t => getComputedTripStatus(t.startDate, t.endDate) === activeTab);

  // Real document counts
  const documentStats = {
    domestic: documents.filter(d => d.type === 'domestic').length,
    international: documents.filter(d => d.type === 'international').length
  };

  return (
    <div className="w-full max-w-5xl mx-auto py-8 px-4 sm:px-6">
      
      {/* 1. Header/Greeting Section */}
      <div className="mb-8">
        <div>
          <motion.div 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 mb-1.5"
          >
            <span className="text-[10px] font-mono tracking-widest text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 border border-brand-200/50 dark:border-brand-900/50 px-2 py-0.5 rounded-md uppercase font-bold">
              TRIPMATE PLATFORM
            </span>
            <span className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500">• STATUS: ONLINE</span>
          </motion.div>
          <motion.h2 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl font-extrabold text-neutral-900 dark:text-white heading-display"
          >
            {getGreeting()}, <span className="text-brand-500">{user.name}</span>
          </motion.h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Welcome to your personal travel dashboard.
          </p>
        </div>
      </div>

      {/* 2. AI Travel Tip banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="bg-neutral-900 text-white rounded-3xl p-5 mb-8 relative overflow-hidden border border-neutral-800 shadow-xl"
      >
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px]" />
        <div className="absolute top-0 right-0 w-32 h-32 bg-brand-500 rounded-full blur-3xl opacity-15" />
        
        <div className="flex items-start gap-4 relative z-10">
          <div className="p-2.5 bg-white/10 rounded-xl text-brand-500 backdrop-blur-md flex-shrink-0">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <span className="text-[10px] font-mono tracking-wider font-bold text-brand-500 uppercase">AI TRAVEL COMPANION</span>
              <span className="text-neutral-500 text-xs">•</span>
              <span className="text-neutral-400 text-xs font-mono">Tip of the Day</span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-200 font-medium leading-relaxed">
              "{SAMPLE_TIPS[tipIndex]}"
            </p>
          </div>
        </div>
      </motion.div>

      {/* 3. Primary Core Services Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        
        {/* Core Card 1: Plan Trip */}
        <motion.div
          whileHover={{ y: -4 }}
          onClick={() => onNavigate('plan-trip')}
          className="bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200/60 dark:border-neutral-800 shadow-xs hover:shadow-md cursor-pointer flex flex-col justify-between transition-all"
        >
          <div>
            <div className="w-12 h-12 bg-brand-50 dark:bg-brand-950/60 rounded-2xl flex items-center justify-center text-brand-500 mb-4 border border-brand-100 dark:border-brand-900/50">
              <Compass className="w-6 h-6 stroke-[1.8]" />
            </div>
            <h3 className="text-lg font-bold text-neutral-900 dark:text-white heading-display mb-1">Plan Trip</h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
              Create and manage your trips.
            </p>
          </div>
          <div className="mt-5">
            <button
              onClick={(e) => { e.stopPropagation(); onNavigate('plan-trip'); }}
              className="bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold py-2.5 px-4 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <span>Explore</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>

        {/* Core Card 2: Join Trip */}
        <motion.div
          whileHover={{ y: -4 }}
          onClick={() => onNavigate('join-trip')}
          className="bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200/60 dark:border-neutral-800 shadow-xs hover:shadow-md cursor-pointer flex flex-col justify-between transition-all"
        >
          <div>
            <div className="w-12 h-12 bg-orange-50 dark:bg-orange-950/60 rounded-2xl flex items-center justify-center text-orange-600 dark:text-orange-400 mb-4 border border-orange-100 dark:border-orange-900/50">
              <UserPlus className="w-6 h-6 stroke-[1.8]" />
            </div>
            <h3 className="text-lg font-bold text-neutral-900 dark:text-white heading-display mb-1">Join Trip</h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
              Join a trip using an invitation code.
            </p>
          </div>
          <div className="mt-5">
            <button
              onClick={(e) => { e.stopPropagation(); onNavigate('join-trip'); }}
              className="bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold py-2.5 px-4 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <span>Join Now</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>

        {/* Core Card 2: Dream Savings */}
        <motion.div
          whileHover={{ y: -4 }}
          onClick={() => onNavigate('savings')}
          className="bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200/60 dark:border-neutral-800 shadow-xs hover:shadow-md cursor-pointer flex flex-col justify-between transition-all"
        >
          <div>
            <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950/60 rounded-2xl flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-4 border border-emerald-100 dark:border-emerald-900/50">
              <PiggyBank className="w-6 h-6 stroke-[1.8]" />
            </div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-lg font-bold text-neutral-900 dark:text-white heading-display">Dream Savings</h3>
              {savings.length > 0 && currentSavings && (
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 rounded-md">
                  {savingsProgress}%
                </span>
              )}
            </div>

            {savings.length > 0 && currentSavings ? (
              <div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium mb-3">
                  Save for your next adventure.
                </p>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-neutral-600 dark:text-neutral-300 font-medium">
                    <span className="truncate max-w-[120px]">{currentSavings.destination}</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {getCurrencySymbol(user?.travelPreferences?.currency)}{currentSavings.currentSaved.toLocaleString()} / {getCurrencySymbol(user?.travelPreferences?.currency)}{currentSavings.targetBudget.toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${savingsProgress}%` }}
                      className="h-full bg-emerald-500" 
                    />
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                No savings goal yet.
              </p>
            )}
          </div>
          <div className="mt-5">
            <button
              onClick={(e) => { e.stopPropagation(); onNavigate('savings'); }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2.5 px-4 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <span>{savings.length > 0 ? 'Open' : 'Create Goal'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>

        {/* Core Card 3: Document Wallet */}
        <motion.div
          whileHover={{ y: -4 }}
          onClick={() => onNavigate('wallet')}
          className="bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200/60 dark:border-neutral-800 shadow-xs hover:shadow-md cursor-pointer flex flex-col justify-between transition-all"
        >
          <div>
            <div className="w-12 h-12 bg-blue-50 dark:bg-blue-950/60 rounded-2xl flex items-center justify-center text-blue-600 dark:text-blue-400 mb-4 border border-blue-100 dark:border-blue-900/50">
              <FolderHeart className="w-6 h-6 stroke-[1.8]" />
            </div>
            <h3 className="text-lg font-bold text-neutral-900 dark:text-white heading-display mb-1">Document Wallet</h3>
            
            {documents.length > 0 ? (
              <div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium mb-3">
                  Store travel documents securely.
                </p>
                <div className="grid grid-cols-2 gap-2 text-center text-[11px]">
                  <div className="bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-100 dark:border-neutral-700/50 rounded-xl py-1 px-2">
                    <span className="font-mono text-neutral-400 dark:text-neutral-500 block uppercase text-[8px] font-bold">Domestic</span>
                    <span className="font-bold text-neutral-700 dark:text-neutral-200">{documentStats.domestic} Files</span>
                  </div>
                  <div className="bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-100 dark:border-neutral-700/50 rounded-xl py-1 px-2">
                    <span className="font-mono text-neutral-400 dark:text-neutral-500 block uppercase text-[8px] font-bold">International</span>
                    <span className="font-bold text-neutral-700 dark:text-neutral-200">{documentStats.international} Files</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                No documents uploaded.
              </p>
            )}
          </div>
          <div className="mt-5">
            <button
              onClick={(e) => { e.stopPropagation(); onNavigate('wallet'); }}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2.5 px-4 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <span>{documents.length > 0 ? 'Open' : 'Upload Document'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>

      </div>

      {/* 4. Trips Section & Secondary Activities Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Columns: Trips list */}
        <div className="lg:col-span-2 space-y-6">

          {/* Prominent AI Local Guide Section */}
          <motion.div
            whileHover={{ y: -2 }}
            onClick={() => onNavigate('ai-local-guide')}
            className="bg-gradient-to-r from-teal-500/10 via-brand-500/10 to-indigo-500/10 dark:from-teal-950/40 dark:via-neutral-900 dark:to-neutral-900 rounded-3xl p-5 sm:p-6 border border-teal-500/20 dark:border-teal-500/30 shadow-xs hover:shadow-md transition-all cursor-pointer relative overflow-hidden"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6">
              <div className="flex items-start gap-3.5 sm:gap-4">
                <div className="w-12 h-12 bg-teal-50 dark:bg-teal-950/60 rounded-2xl flex items-center justify-center text-teal-600 dark:text-teal-400 flex-shrink-0 border border-teal-200/50 dark:border-teal-900/50">
                  <Sparkles className="w-6 h-6 stroke-[1.8]" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold tracking-wider uppercase text-teal-700 dark:text-teal-300 bg-teal-100/70 dark:bg-teal-900/50 px-2 py-0.5 rounded-md">
                      AI Powered
                    </span>
                    <span className="text-[11px] text-neutral-400 font-medium hidden sm:inline">• Local Intelligence</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white heading-display">
                    AI Local Guide
                  </h3>
                  <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed max-w-xl">
                    Discover real nearby places, uncover authentic local hidden gems, and get instant travel assistance for your journey.
                  </p>
                </div>
              </div>

              <div className="flex-shrink-0 self-start sm:self-center">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate('ai-local-guide');
                  }}
                  className="px-4 sm:px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span>Explore Local Guide</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200/50 dark:border-neutral-800 pb-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4.5 h-4.5 text-neutral-500 dark:text-neutral-400" />
              <h3 className="text-lg font-bold text-neutral-900 dark:text-white heading-display">My Trips</h3>
            </div>
            
            {/* Custom Tabs */}
            <div className="flex bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl text-xs font-medium self-start sm:self-auto">
              <button
                onClick={() => { setActiveTab('active'); setHasUserChangedTab(true); }}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${activeTab === 'active' ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-xs font-semibold' : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'}`}
              >
                <span>Active</span>
                {activeTripsCount > 0 && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${activeTab === 'active' ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300' : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-400'}`}>
                    {activeTripsCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => { setActiveTab('upcoming'); setHasUserChangedTab(true); }}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${activeTab === 'upcoming' ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-xs font-semibold' : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'}`}
              >
                <span>Upcoming</span>
                {upcomingTripsCount > 0 && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${activeTab === 'upcoming' ? 'bg-brand-100 dark:bg-brand-950/80 text-brand-700 dark:text-brand-300' : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-400'}`}>
                    {upcomingTripsCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => { setActiveTab('completed'); setHasUserChangedTab(true); }}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${activeTab === 'completed' ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-xs font-semibold' : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'}`}
              >
                <span>Completed</span>
                {completedTripsCount > 0 && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${activeTab === 'completed' ? 'bg-neutral-200 dark:bg-neutral-600 text-neutral-800 dark:text-neutral-100' : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-400'}`}>
                    {completedTripsCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Tab content list */}
          <div className="space-y-4">
            <AnimatePresence mode="wait">
              {filteredTrips.length === 0 ? (
                <motion.div
                  key="empty-trips"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-white/60 dark:bg-neutral-900/60 rounded-3xl p-8 border border-neutral-200/60 dark:border-neutral-800 text-center flex flex-col items-center justify-center py-12"
                >
                  <Compass className="w-10 h-10 text-neutral-300 dark:text-neutral-700 stroke-[1.2] mb-3" />
                  <p className="text-base font-extrabold text-neutral-800 dark:text-neutral-200">No trips yet</p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-xs">
                    Create your first trip.
                  </p>
                  <button
                    onClick={() => onNavigate('plan-trip')}
                    className="mt-5 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs py-2.5 px-5 rounded-2xl flex items-center gap-2 shadow-sm cursor-pointer transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Create Trip</span>
                  </button>
                </motion.div>
              ) : (
                filteredTrips.map((trip) => (
                  <motion.div
                    key={trip.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    whileHover={{ scale: 1.01 }}
                    className="bg-white dark:bg-neutral-900 rounded-3xl p-5 border border-neutral-200/60 dark:border-neutral-800 shadow-2xs hover:border-neutral-300 dark:hover:border-neutral-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all"
                  >
                    <div className="flex items-start gap-4">
                      {/* Trip Icon Indicator */}
                      <div className="w-12 h-12 bg-neutral-50 dark:bg-neutral-800 border border-neutral-100 dark:border-neutral-700 rounded-2xl flex items-center justify-center text-neutral-600 dark:text-neutral-300 flex-shrink-0 mt-0.5">
                        {trip.isDomestic ? (
                          <MapPin className="w-5 h-5 text-brand-500" />
                        ) : (
                          <Globe className="w-5 h-5 text-accent-blue" />
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="text-base font-extrabold text-neutral-900 dark:text-white heading-display">{trip.title}</h4>
                          <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full uppercase font-bold tracking-wider ${
                            trip.type === 'friends' 
                              ? 'bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 border border-orange-100 dark:border-orange-900/50' 
                              : trip.type === 'family'
                              ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900/50'
                              : 'bg-neutral-50 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border border-neutral-100 dark:border-neutral-700'
                          }`}>
                            {trip.type === 'friends' ? 'Group' : trip.type === 'family' ? 'Family' : 'Solo'}
                          </span>
                        </div>

                        {/* Location, Dates, Members details */}
                        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-neutral-400 dark:text-neutral-500" />
                            {trip.destination}, {trip.country}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-neutral-400 dark:text-neutral-500" />
                            {new Date(trip.startDate).toLocaleDateString()} - {new Date(trip.endDate).toLocaleDateString()}
                          </span>
                        </div>

                        {/* If group trip, display real member initial badges */}
                        {trip.type === 'friends' && trip.members && trip.members.length > 0 && (
                          <div className="flex items-center gap-2 mt-3 text-xs text-neutral-400 dark:text-neutral-500 font-medium">
                            <div className="flex -space-x-2">
                              {trip.members.map((m, i) => (
                                <div 
                                  key={i} 
                                  className="w-5 h-5 rounded-full bg-brand-100 dark:bg-brand-900/80 border border-white dark:border-neutral-800 flex items-center justify-center text-[8px] font-extrabold text-brand-700 dark:text-brand-200 font-mono uppercase"
                                  title={m.name}
                                >
                                  {m.name ? m.name.charAt(0) : 'M'}
                                </div>
                              ))}
                            </div>
                            <span>{trip.members.length} members</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right elements: budget and action buttons */}
                    <div className="flex sm:flex-col items-end justify-between sm:justify-center gap-2.5 sm:text-right border-t sm:border-t-0 border-neutral-100 dark:border-neutral-800 pt-3 sm:pt-0">
                      {trip.budget && (
                        <div className="font-mono text-neutral-400 dark:text-neutral-500 text-[10px]">
                          <span className="text-neutral-400 dark:text-neutral-500 block uppercase tracking-wider font-bold">Budget</span>
                          <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200">{getCurrencySymbol(user?.travelPreferences?.currency)}{trip.budget.total}</span>
                        </div>
                      )}
                      <div className="flex gap-1.5 flex-wrap sm:flex-col sm:items-end">
                        {(() => {
                          const dynamicStatus = getComputedTripStatus(trip.startDate, trip.endDate);
                          const packed = isTripPacked(trip.id, user.email || user.id, packingItems);

                          return (
                            <>
                              <button
                                onClick={() => {
                                  if (dynamicStatus === 'completed') {
                                    onNavigate('memories');
                                  } else if (trip.type === 'solo' || trip.type === 'family') {
                                    if (onSelectSoloTrip) {
                                      onSelectSoloTrip(trip.id);
                                    } else {
                                      onNavigate('plan-trip');
                                    }
                                  } else {
                                    if (onSelectGroupTrip) {
                                      onSelectGroupTrip(trip.id);
                                    } else {
                                      onNavigate('plan-trip');
                                    }
                                  }
                                }}
                                className="py-1.5 px-3 rounded-xl bg-neutral-50 dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 hover:text-neutral-900 dark:hover:text-white border border-neutral-200/80 dark:border-neutral-700 text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                              >
                                {dynamicStatus === 'completed' 
                                  ? 'Memories' 
                                  : (dynamicStatus === 'active' ? 'Expenses & Itinerary' : 'Itinerary')}
                                <ChevronRight className="w-3 h-3" />
                              </button>

                              {dynamicStatus === 'completed' ? (
                                <button
                                  onClick={() => onNavigate('map')}
                                  className="py-1.5 px-3 rounded-xl bg-brand-50 dark:bg-brand-950/60 hover:bg-brand-100 dark:hover:bg-brand-900 text-brand-700 dark:text-brand-300 border border-brand-200/80 dark:border-brand-900/60 text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                                >
                                  Travel Map
                                  <ChevronRight className="w-3 h-3" />
                                </button>
                              ) : (
                                <button
                                  onClick={() => {
                                    if (onSelectPackingTrip) {
                                      onSelectPackingTrip(trip.id);
                                    } else {
                                      onNavigate('packing');
                                    }
                                  }}
                                  className={`py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                    packed
                                      ? 'bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                                      : 'bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-900/60'
                                  }`}
                                >
                                  {packed ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 stroke-[2.5]" />
                                      <span>Packed</span>
                                    </>
                                  ) : (
                                    <>
                                      <span>Pack Luggage</span>
                                      <ChevronRight className="w-3 h-3" />
                                    </>
                                  )}
                                </button>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right 1 Column: Quick Hub Modules & Activity log */}
        <div className="space-y-6">
          
          {/* Quick Actions & Travel Modules Grid */}
          <div className="bg-white dark:bg-neutral-900 rounded-3xl p-5 border border-neutral-200/60 dark:border-neutral-800 shadow-2xs">
            <div className="flex items-center gap-2 mb-4 border-b border-neutral-100 dark:border-neutral-800 pb-2.5">
              <Lightbulb className="w-4 h-4 text-brand-500" />
              <h4 className="text-sm font-bold text-neutral-900 dark:text-white heading-display">Travel Modules</h4>
            </div>

            <div className="space-y-3">
              {/* Packing Module */}
              <div className="p-3 bg-neutral-50 dark:bg-neutral-800/60 rounded-2xl border border-neutral-100 dark:border-neutral-700/60 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Luggage className="w-4.5 h-4.5 text-indigo-500" />
                  <div>
                    <p className="text-xs font-bold text-neutral-900 dark:text-white">Packing</p>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      {packingItems.length > 0 ? `${packingItems.filter((p: any) => p.packed).length} of ${packingItems.length} packed` : 'No packing lists.'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('packing')}
                  className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100 text-xs font-bold rounded-xl transition-all cursor-pointer"
                >
                  {packingItems.length > 0 ? 'View List' : 'Create Checklist'}
                </button>
              </div>

              {/* Memories Module */}
              <div className="p-3 bg-neutral-50 dark:bg-neutral-800/60 rounded-2xl border border-neutral-100 dark:border-neutral-700/60 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Camera className="w-4.5 h-4.5 text-purple-500" />
                  <div>
                    <p className="text-xs font-bold text-neutral-900 dark:text-white">Memories</p>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      {memories.length > 0 ? `${memories.length} saved memories` : 'No memories yet.'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('memories')}
                  className="px-3 py-1.5 bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-300 hover:bg-purple-100 text-xs font-bold rounded-xl transition-all cursor-pointer"
                >
                  {memories.length > 0 ? 'Open' : 'Start Journal'}
                </button>
              </div>

              {/* Map Module */}
              <div className="p-3 bg-neutral-50 dark:bg-neutral-800/60 rounded-2xl border border-neutral-100 dark:border-neutral-700/60 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Globe className="w-4.5 h-4.5 text-amber-500" />
                  <div>
                    <p className="text-xs font-bold text-neutral-900 dark:text-white">Travel Map</p>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      {trips.length > 0 ? `${trips.length} pinned destinations` : 'No trips to display.'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('map')}
                  className="px-3 py-1.5 bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 hover:bg-amber-100 text-xs font-bold rounded-xl transition-all cursor-pointer"
                >
                  Open Map
                </button>
              </div>

              {/* Connect with Guide Module */}
              <div className="p-3 bg-neutral-50 dark:bg-neutral-800/60 rounded-2xl border border-neutral-100 dark:border-neutral-700/60 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <HeartHandshake className="w-4.5 h-4.5 text-teal-600 dark:text-teal-400" />
                  <div>
                    <p className="text-xs font-bold text-neutral-900 dark:text-white">🤝 Connect with Guide</p>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Find local guides & agencies.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('connect-guide')}
                  className="px-3 py-1.5 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 hover:bg-teal-100 text-xs font-bold rounded-xl transition-all cursor-pointer"
                >
                  Connect
                </button>
              </div>
            </div>
          </div>

          {/* Recent Activity Log */}
          <div className="bg-white dark:bg-neutral-900 rounded-3xl p-5 border border-neutral-200/60 dark:border-neutral-800 shadow-2xs">
            <div className="flex items-center justify-between mb-4 border-b border-neutral-100 dark:border-neutral-800 pb-2.5">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                <h4 className="text-sm font-bold text-neutral-900 dark:text-white heading-display">Recent Activity</h4>
              </div>
              <span className="text-[10px] text-neutral-400 dark:text-neutral-500 font-mono">Real-time</span>
            </div>

            <div className="space-y-4">
              {realActivities.length === 0 ? (
                <div className="text-center py-6 border border-dashed border-neutral-150 dark:border-neutral-800 rounded-2xl p-4 space-y-2">
                  <Activity className="w-5 h-5 mx-auto text-neutral-300 dark:text-neutral-700 animate-pulse" />
                  <div>
                    <p className="text-[11px] font-bold text-neutral-500 dark:text-neutral-400">No Recent Activities</p>
                    <p className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-0.5 leading-normal max-w-[180px] mx-auto">
                      Plan trips, save budgets, or upload files to see dynamic log updates!
                    </p>
                  </div>
                </div>
              ) : (
                realActivities.map((activity) => (
                  <div key={activity.id} className="flex gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-2 flex-shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 leading-normal">{activity.text}</p>
                      <span className="text-[10px] text-neutral-400 dark:text-neutral-500 font-mono flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" />
                        {activity.time}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
