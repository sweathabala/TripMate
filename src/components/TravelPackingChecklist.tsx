/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Luggage, Plus, Trash2, Edit3, Search, Filter, Check, HelpCircle, 
  Sparkles, AlertCircle, RefreshCw, CheckCircle2, ChevronRight, CheckSquare, 
  Square, Calendar, User, Users, Sun, CloudRain, Flame, Snowflake, Info,
  HeartHandshake, Lightbulb, CheckSquare2, Undo, Smile, Compass, MapPin
} from 'lucide-react';
import { Trip, PackingItem } from '../types';
import { persistTripPackingStatus } from '../utils/tripLifecycle';

interface TravelPackingChecklistProps {
  token: string;
  trips?: Trip[];
  preselectedTripId?: string;
  onNavigate?: (view: string) => void;
  onBack?: () => void;
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  'Clothes': <span className="text-lg">👕</span>,
  'Footwear': <span className="text-lg">👟</span>,
  'Toiletries': <span className="text-lg">🧴</span>,
  'Medicines': <span className="text-lg">💊</span>,
  'Electronics': <span className="text-lg">🔌</span>,
  'Travel Documents': <span className="text-lg">📄</span>,
  'Accessories': <span className="text-lg">🕶️</span>,
  'Essentials': <span className="text-lg">🔑</span>,
  'Custom Items': <span className="text-lg">📦</span>,
};

const CATEGORIES = [
  'Clothes',
  'Footwear',
  'Toiletries',
  'Medicines',
  'Electronics',
  'Travel Documents',
  'Accessories',
  'Essentials',
  'Custom Items'
];

const EMPTY_ARRAY: any[] = [];

export default function TravelPackingChecklist({ token, trips = EMPTY_ARRAY, preselectedTripId }: TravelPackingChecklistProps) {
  const [items, setItems] = useState<PackingItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedTripId, setSelectedTripId] = useState<string>('');
  
  // Custom Generation parameters
  const [destination, setDestination] = useState('');
  const [weather, setWeather] = useState('warm');
  const [season, setSeason] = useState('summer');
  const [duration, setDuration] = useState(4);
  const [travelers, setTravelers] = useState(1);
  const [tripType, setTripType] = useState('Solo');

  // Search, category & status filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'packed' | 'pending'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // New manual item form state
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('Clothes');
  const [newItemQty, setNewItemQty] = useState(1);
  const [isAddingItem, setIsAddingItem] = useState(false);

  // Edit item state
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('Clothes');
  const [editQty, setEditQty] = useState(1);

  // Expandable long item names state
  const [expandedItemIds, setExpandedItemIds] = useState<Set<string>>(new Set());

  const toggleExpandItem = (id: string) => {
    setExpandedItemIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // AI recommendations & reminders
  const [aiReminders, setAiReminders] = useState<string[]>([]);
  const [aiMotivation, setAiMotivation] = useState('');
  const [loadingReminders, setLoadingReminders] = useState(false);
  const [generationLoading, setGenerationLoading] = useState(false);

  // Celebration overlay & show condition
  const [showCelebration, setShowCelebration] = useState(false);
  const [hasCelebrated, setHasCelebrated] = useState(false);

  // Fetch packing items
  const fetchItems = async (tripId?: string) => {
    setLoading(true);
    try {
      const url = tripId ? `/api/packing?tripId=${tripId}` : '/api/packing';
      const res = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setItems(data);
      }
    } catch (err) {
      console.error('Error fetching packing items:', err);
    } finally {
      setLoading(false);
    }
  };

  // Sync parameters when selected trip changes
  useEffect(() => {
    if (selectedTripId && selectedTripId !== 'custom') {
      const trip = trips.find(t => t.id === selectedTripId);
      if (trip) {
        setDestination(trip.destination);
        // Estimate duration in days
        const start = new Date(trip.startDate);
        const end = new Date(trip.endDate);
        const diffTime = Math.abs(end.getTime() - start.getTime());
        const diffDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
        setDuration(diffDays);
        setTravelers(trip.members?.length || 1);
        const formattedType = (trip.type as string) === 'friends' ? 'Friends Trip' : (trip.type as string) === 'family' ? 'Family Trip' : 'Solo Trip';
        setTripType(formattedType);
        fetchItems(trip.id);
      }
    } else {
      setSelectedTripId('custom');
      fetchItems('');
    }
    setAiReminders([]);
    setAiMotivation('');
    setHasCelebrated(false);
    setShowCelebration(false);
  }, [selectedTripId, trips]);

  // Initial fetch
  useEffect(() => {
    if (preselectedTripId) {
      setSelectedTripId(preselectedTripId);
    } else if (trips.length > 0) {
      setSelectedTripId(trips[0].id);
    } else {
      setSelectedTripId('custom');
    }
  }, [trips, preselectedTripId]);

  // Check 100% completion for celebration
  const totalItemsCount = items.length;
  const packedItemsCount = items.filter(i => i.packed).length;
  const progressPercent = totalItemsCount > 0 ? Math.round((packedItemsCount / totalItemsCount) * 100) : 0;

  useEffect(() => {
    if (totalItemsCount > 0 && progressPercent === 100) {
      if (!hasCelebrated) {
        setShowCelebration(true);
        setHasCelebrated(true);
      }
      if (selectedTripId && selectedTripId !== 'custom') {
        persistTripPackingStatus(selectedTripId, undefined, true);
      }
    } else if (progressPercent < 100) {
      // Allow resetting celebration if they uncheck items
      setHasCelebrated(false);
      setShowCelebration(false);
      if (selectedTripId && selectedTripId !== 'custom') {
        persistTripPackingStatus(selectedTripId, undefined, false);
      }
    }
  }, [progressPercent, totalItemsCount, hasCelebrated, selectedTripId]);

  // Handle packed checkbox toggle
  const handleTogglePacked = async (item: PackingItem) => {
    try {
      const res = await fetch(`/api/packing/${item.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ packed: !item.packed })
      });
      if (res.ok) {
        const updated = await res.json();
        setItems(prev => prev.map(i => i.id === item.id ? updated : i));
      }
    } catch (err) {
      console.error('Error toggling packed:', err);
    }
  };

  // Generate packing list with AI
  const handleGenerateChecklist = async () => {
    if (!destination.trim()) return;
    setGenerationLoading(true);
    setAiReminders([]);
    setAiMotivation('');
    try {
      const res = await fetch('/api/packing/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          destination,
          weather,
          season,
          duration,
          travelers,
          tripType,
          tripId: selectedTripId !== 'custom' ? selectedTripId : undefined
        })
      });
      if (res.ok) {
        const generatedItems = await res.json();
        setItems(generatedItems);
        setHasCelebrated(false);
        setShowCelebration(false);
      }
    } catch (err) {
      console.error('Error generating packing list:', err);
    } finally {
      setGenerationLoading(false);
    }
  };

  // Load AI reminders/warnings
  const handleLoadAIReminders = async () => {
    setLoadingReminders(true);
    try {
      const packedNames = items.filter(i => i.packed).map(i => `${i.name} (${i.category})`);
      const pendingNames = items.filter(i => !i.packed).map(i => `${i.name} (${i.category})`);

      const res = await fetch('/api/packing/reminders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          destination: destination || 'your destination',
          weather,
          season,
          duration,
          packedItems: packedNames,
          pendingItems: pendingNames
        })
      });

      if (res.ok) {
        const data = await res.json();
        setAiReminders(data.reminders || []);
        setAiMotivation(data.motivation || '');
      }
    } catch (err) {
      console.error('Error fetching AI packing reminders:', err);
    } finally {
      setLoadingReminders(false);
    }
  };

  // Add a manual custom item
  const handleAddManualItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;

    try {
      const res = await fetch('/api/packing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: newItemName.trim(),
          category: newItemCategory,
          quantity: newItemQty,
          tripId: selectedTripId !== 'custom' ? selectedTripId : undefined,
          custom: true
        })
      });

      if (res.ok) {
        const added = await res.json();
        setItems(prev => [added, ...prev]);
        setNewItemName('');
        setNewItemQty(1);
        setIsAddingItem(false);
      }
    } catch (err) {
      console.error('Error adding packing item:', err);
    }
  };

  // Start editing item
  const startEditing = (item: PackingItem) => {
    setEditingItemId(item.id);
    setEditName(item.name);
    setEditCategory(item.category);
    setEditQty(item.quantity || 1);
  };

  // Save edited item
  const handleSaveEdit = async (id: string) => {
    if (!editName.trim()) return;
    try {
      const res = await fetch(`/api/packing/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: editName.trim(),
          category: editCategory,
          quantity: editQty
        })
      });
      if (res.ok) {
        const updated = await res.json();
        setItems(prev => prev.map(i => i.id === id ? updated : i));
        setEditingItemId(null);
      }
    } catch (err) {
      console.error('Error saving item edit:', err);
    }
  };

  // Delete item
  const handleDeleteItem = async (id: string) => {
    try {
      const res = await fetch(`/api/packing/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        setItems(prev => prev.filter(i => i.id !== id));
      }
    } catch (err) {
      console.error('Error deleting packing item:', err);
    }
  };

  // Automatically add an AI suggested reminder as a checklist item
  const handleAddAIItemDirectly = async (reminderText: string) => {
    // Extract a cleaner name from the reminder string, or use a simplified slice
    let cleanName = reminderText.replace(/^(Important|High Priority|Universal Adapter|Personal Medications|Cold Weather Guard|Rain Alert|First Aid|Travel Insurance|Toiletry sizes|Warning|Attention):\s*/i, '');
    // Take first clause or shorten to 40 chars
    const dotIndex = cleanName.indexOf('.');
    if (dotIndex !== -1) {
      cleanName = cleanName.substring(0, dotIndex);
    }
    const colonIndex = cleanName.indexOf(':');
    if (colonIndex !== -1) {
      cleanName = cleanName.substring(0, colonIndex);
    }
    if (cleanName.length > 50) {
      cleanName = cleanName.substring(0, 47) + '...';
    }

    // Attempt to guess category based on text
    let guessedCategory = 'Essentials';
    const lowerText = reminderText.toLowerCase();
    if (lowerText.includes('passport') || lowerText.includes('id') || lowerText.includes('insurance') || lowerText.includes('document')) {
      guessedCategory = 'Travel Documents';
    } else if (lowerText.includes('medicine') || lowerText.includes('tablet') || lowerText.includes('prescription')) {
      guessedCategory = 'Medicines';
    } else if (lowerText.includes('adapter') || lowerText.includes('phone') || lowerText.includes('charger') || lowerText.includes('electronics')) {
      guessedCategory = 'Electronics';
    } else if (lowerText.includes('coat') || lowerText.includes('jacket') || lowerText.includes('socks') || lowerText.includes('thermal')) {
      guessedCategory = 'Clothes';
    } else if (lowerText.includes('umbrella') || lowerText.includes('bag') || lowerText.includes('sunglasses')) {
      guessedCategory = 'Accessories';
    } else if (lowerText.includes('shampoo') || lowerText.includes('liquid') || lowerText.includes('toothbrush')) {
      guessedCategory = 'Toiletries';
    }

    try {
      const res = await fetch('/api/packing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: cleanName,
          category: guessedCategory,
          quantity: 1,
          tripId: selectedTripId !== 'custom' ? selectedTripId : undefined,
          custom: true
        })
      });

      if (res.ok) {
        const added = await res.json();
        setItems(prev => [added, ...prev]);
        // Remove from the local suggestions list to give immediate visual feedback
        setAiReminders(prev => prev.filter(r => r !== reminderText));
      }
    } catch (err) {
      console.error('Error adding suggested item:', err);
    }
  };

  // Filter items based on search query, status and category tabs
  const filteredItems = items.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || 
                          (statusFilter === 'packed' && item.packed) || 
                          (statusFilter === 'pending' && !item.packed);
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    return matchesSearch && matchesStatus && matchesCategory;
  });

  return (
    <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Celebration animation backdrop & dialog */}
      <AnimatePresence>
        {showCelebration && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
          >
            {/* Confetti simulation elements */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {[...Array(30)].map((_, idx) => {
                const color = ['bg-amber-400', 'bg-blue-400', 'bg-emerald-400', 'bg-rose-400', 'bg-purple-400'][idx % 5];
                const size = Math.random() * 12 + 6;
                return (
                  <motion.div
                    key={idx}
                    initial={{ 
                      x: `${Math.random() * 100}%`, 
                      y: '110%', 
                      rotate: 0,
                      scale: 0.2
                    }}
                    animate={{ 
                      y: '-10%', 
                      rotate: Math.random() * 720,
                      scale: [0.2, 1, 0.8, 0],
                      x: [`${Math.random() * 100}%`, `${Math.random() * 100}%`]
                    }}
                    transition={{ 
                      duration: Math.random() * 4 + 3, 
                      repeat: Infinity,
                      ease: "easeOut"
                    }}
                    className={`absolute rounded-full opacity-75 ${color}`}
                    style={{ width: size, height: size }}
                  />
                );
              })}
            </div>

            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white dark:bg-slate-900 rounded-3xl p-8 max-w-lg w-full text-center shadow-2xl border border-emerald-100 dark:border-slate-800 relative overflow-hidden"
            >
              <div className="absolute -top-10 -right-10 w-32 h-32 bg-emerald-100 dark:bg-emerald-950/30 rounded-full blur-3xl opacity-60"></div>
              <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-amber-100 dark:bg-amber-950/30 rounded-full blur-3xl opacity-60"></div>

              <div className="inline-flex items-center justify-center w-20 h-20 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-500 rounded-full mb-6 relative">
                <motion.div
                  animate={{ scale: [1, 1.15, 1] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                  className="absolute inset-0 rounded-full bg-emerald-100 dark:bg-emerald-900/20 opacity-50"
                />
                <Luggage className="w-10 h-10 relative z-10" />
              </div>

              <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-3">
                Bon Voyage! 🎉
              </h3>
              <p className="text-emerald-600 dark:text-emerald-400 font-semibold mb-6">
                100% Packed & Prepared!
              </p>

              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-6 mb-8 text-left border border-slate-100 dark:border-slate-800">
                <div className="flex gap-3">
                  <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">AI Coach Message</h4>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                      "Outstanding preparation! Every essential, travel document, and item on your checklist for <span className="text-slate-900 dark:text-white font-semibold">{destination || 'your destination'}</span> is secured. You have successfully planned a safe, flawless journey. Unpack your worries, because your bags are perfect. Safe travels!"
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setShowCelebration(false)}
                  className="flex-1 py-3.5 px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-600 active:scale-95 transition text-white font-bold shadow-lg shadow-emerald-500/25"
                >
                  Awesome, let's go!
                </button>
                <button
                  onClick={() => {
                    setShowCelebration(false);
                    setHasCelebrated(false);
                  }}
                  className="py-3.5 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold"
                  title="Reset celebration trigger"
                >
                  <Undo className="w-5 h-5" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header and selection */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 mb-2">
            <Luggage className="w-3.5 h-3.5" /> Module 7: Packing Assistant
          </span>
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            AI Packing Checklist
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Generate and manage your luggage requirements with intelligent, real-time weather and destination context.
          </p>
        </div>

        {/* Trip select dropdown */}
        <div className="flex items-center gap-3 bg-white dark:bg-slate-900 px-4 py-2.5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-400 whitespace-nowrap">Checklist for:</span>
          <select
            value={selectedTripId}
            onChange={(e) => setSelectedTripId(e.target.value)}
            className="text-sm font-bold text-slate-700 dark:text-white bg-transparent border-none outline-none cursor-pointer focus:ring-0 max-w-[180px] sm:max-w-xs"
          >
            {trips.map(trip => (
              <option key={trip.id} value={trip.id}>
                📍 {trip.destination} ({trip.title})
              </option>
            ))}
            <option value="custom">✨ Create Custom List</option>
          </select>
        </div>
      </div>

      {/* Top statistics progress bar banner */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800 mb-8 overflow-hidden relative">
        <div className="absolute right-0 top-0 w-64 h-64 bg-indigo-50 dark:bg-indigo-950/15 rounded-full blur-3xl pointer-events-none opacity-50" />
        <div className="relative flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center shrink-0">
              <Luggage className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-lg font-bold text-slate-900 dark:text-white">Your Packing Journey</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {totalItemsCount > 0 
                  ? `${packedItemsCount} of ${totalItemsCount} items safely packed in your suitcase` 
                  : 'Start by generating or adding items to your packing list below'}
              </p>
            </div>
          </div>

          <div className="w-full md:w-96 shrink-0">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Suitcase Progress</span>
              <span className="text-sm font-extrabold text-slate-900 dark:text-white">{progressPercent}%</span>
            </div>
            <div className="w-full h-3.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden p-[2px]">
              <motion.div 
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-500 relative"
                initial={{ width: 0 }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
              >
                <div className="absolute inset-0 bg-[linear-gradient(45deg,rgba(255,255,255,0.15)_25%,transparent_25%,transparent_50%,rgba(255,255,255,0.15)_50%,rgba(255,255,255,0.15)_75%,transparent_75%,transparent)] bg-[length:1rem_1rem] animate-[shimmer_1s_infinite_linear]" />
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: List Generator Context */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 mb-6">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">AI Checklist Generator</h3>
            </div>

            <div className="space-y-4">
              {/* Read-Only Active Trip Summary Card */}
              {selectedTripId !== 'custom' ? (
                <div className="bg-slate-50/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-700/60 pb-2">
                    <span className="text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Active Trip Details
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
                      Auto-loaded
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                      <span className="text-[10px] text-slate-400 font-bold block uppercase mb-0.5">📍 Destination</span>
                      <span className="font-extrabold text-slate-900 dark:text-white truncate block">{destination || 'Not specified'}</span>
                    </div>

                    <div className="p-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                      <span className="text-[10px] text-slate-400 font-bold block uppercase mb-0.5">🗓 Duration</span>
                      <span className="font-extrabold text-slate-900 dark:text-white truncate block">{duration} {duration === 1 ? 'Day' : 'Days'}</span>
                    </div>

                    <div className="p-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                      <span className="text-[10px] text-slate-400 font-bold block uppercase mb-0.5">👥 Travelers</span>
                      <span className="font-extrabold text-slate-900 dark:text-white truncate block">{travelers} {travelers === 1 ? 'Traveler' : 'Travelers'}</span>
                    </div>

                    <div className="p-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                      <span className="text-[10px] text-slate-400 font-bold block uppercase mb-0.5">🎒 Trip Type</span>
                      <span className="font-extrabold text-slate-900 dark:text-white truncate block">{tripType.endsWith('Trip') ? tripType : `${tripType} Trip`}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Destination</label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-2.5 w-4.5 h-4.5 text-slate-400" />
                      <input
                        type="text"
                        value={destination}
                        onChange={(e) => setDestination(e.target.value)}
                        placeholder="e.g. Kerala, India"
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl text-sm outline-none focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-white transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Duration (Days)</label>
                    <input
                      type="number"
                      min="1"
                      max="60"
                      value={duration}
                      onChange={(e) => setDuration(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl text-sm outline-none focus:border-indigo-500 text-slate-800 dark:text-white"
                    />
                  </div>
                </div>
              )}

              {/* Weather & Season Choices */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Weather / Forecast</label>
                  <select
                    value={weather}
                    onChange={(e) => setWeather(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl text-sm outline-none focus:border-indigo-500 text-slate-800 dark:text-white transition cursor-pointer"
                  >
                    <option value="warm">☀️ Warm / Sun</option>
                    <option value="cold">❄️ Cold / Chilly</option>
                    <option value="rainy">🌧️ Rainy / Wet</option>
                    <option value="snowy">🌨️ Snowy / Freeze</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Season</label>
                  <select
                    value={season}
                    onChange={(e) => setSeason(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl text-sm outline-none focus:border-indigo-500 text-slate-800 dark:text-white transition cursor-pointer"
                  >
                    <option value="summer">☀️ Summer</option>
                    <option value="winter">❄️ Winter</option>
                    <option value="spring">🌱 Spring</option>
                    <option value="autumn">🍁 Autumn</option>
                  </select>
                </div>
              </div>

              {/* Generate button */}
              <button
                type="button"
                onClick={handleGenerateChecklist}
                disabled={generationLoading || !destination.trim()}
                className="w-full mt-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl flex items-center justify-center gap-2 transition duration-200 active:scale-98 shadow-lg shadow-indigo-600/20 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
              >
                {generationLoading ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    Generating your list...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    Generate AI Checklist
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Smart AI Missing Warnings Sidebox */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-amber-500" />
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">AI Coach Insights</h3>
              </div>
              <button
                onClick={handleLoadAIReminders}
                disabled={loadingReminders || items.length === 0}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700 disabled:opacity-50 flex items-center gap-1 transition"
                title="Refresh missing item analysis"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingReminders ? 'animate-spin' : ''}`} />
                Analyze List
              </button>
            </div>

            {items.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-sm">
                <Luggage className="w-8 h-8 mx-auto mb-2 opacity-40 text-indigo-500" />
                Add some items to enable intelligent missing item reminders.
              </div>
            ) : aiReminders.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-xs text-slate-400 leading-relaxed mb-4">
                  Let the AI Travel Coach review your list to search for crucial missing essentials (adapters, weather gear, medication limits).
                </p>
                <button
                  onClick={handleLoadAIReminders}
                  disabled={loadingReminders}
                  className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900 text-indigo-600 dark:text-indigo-400 font-bold rounded-xl text-xs transition inline-flex items-center gap-1.5 shadow-sm"
                >
                  {loadingReminders ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  Analyze with AI Coach
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {aiMotivation && (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
                    💡 "{aiMotivation}"
                  </p>
                )}
                
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Crucial Reminders</span>
                  {aiReminders.map((reminder, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className="text-xs bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-100 dark:border-slate-800 flex items-start justify-between gap-2 text-slate-600 dark:text-slate-300 relative group"
                    >
                      <div className="flex gap-2">
                        <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                        <span>{reminder}</span>
                      </div>
                      <button
                        onClick={() => handleAddAIItemDirectly(reminder)}
                        className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 px-2 py-1 rounded-lg border border-indigo-100 dark:border-indigo-900/40 shrink-0 self-end md:self-center transition md:opacity-0 md:group-hover:opacity-100"
                        title="Directly add this suggested item to your packing list"
                      >
                        + Add Item
                      </button>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Packing items management */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800">
            {/* Toolbar: Filters and Search */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
              
              {/* Search input */}
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search packing items..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl text-xs outline-none focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-white transition"
                />
              </div>

              {/* Filter tabs */}
              <div className="flex items-center gap-1.5 self-start">
                {[
                  { key: 'all', label: 'All' },
                  { key: 'pending', label: 'Pending' },
                  { key: 'packed', label: 'Packed' },
                ].map(tab => (
                  <button
                    key={tab.key}
                    onClick={() => setStatusFilter(tab.key as any)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition duration-200 ${
                      statusFilter === tab.key
                        ? 'bg-slate-900 dark:bg-slate-800 text-white shadow-sm'
                        : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto py-4 scrollbar-none border-b border-slate-50 dark:border-slate-800/60">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap ${
                  selectedCategory === 'all'
                    ? 'bg-indigo-500 text-white'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-750'
                }`}
              >
                🌐 All Categories
              </button>
              {CATEGORIES.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
                    selectedCategory === cat
                      ? 'bg-indigo-500 text-white'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-750'
                  }`}
                >
                  {CATEGORY_ICONS[cat]} {cat}
                </button>
              ))}
            </div>

            {/* Quick add and Inline item adding form */}
            <div className="py-4">
              <AnimatePresence initial={false}>
                {!isAddingItem ? (
                  <motion.button
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    onClick={() => setIsAddingItem(true)}
                    className="w-full py-2.5 border-2 border-dashed border-slate-100 hover:border-indigo-400 dark:border-slate-800 dark:hover:border-slate-700 text-slate-400 hover:text-indigo-500 font-bold text-xs rounded-2xl flex items-center justify-center gap-2 transition duration-200"
                  >
                    <Plus className="w-4 h-4" /> Add Custom Packing Item
                  </motion.button>
                ) : (
                  <motion.form
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    onSubmit={handleAddManualItem}
                    className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-3"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                      {/* Name */}
                      <div className="md:col-span-5">
                        <input
                          type="text"
                          required
                          value={newItemName}
                          onChange={(e) => setNewItemName(e.target.value)}
                          placeholder="Item name (e.g. Travel adapter, socks)"
                          className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-700 rounded-xl text-xs outline-none focus:border-indigo-500 text-slate-800 dark:text-white"
                        />
                      </div>
                      
                      {/* Category */}
                      <div className="md:col-span-3">
                        <select
                          value={newItemCategory}
                          onChange={(e) => setNewItemCategory(e.target.value)}
                          className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-700 rounded-xl text-xs outline-none focus:border-indigo-500 text-slate-800 dark:text-white"
                        >
                          {CATEGORIES.map(c => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>

                      {/* Quantity */}
                      <div className="md:col-span-2">
                        <input
                          type="number"
                          min="1"
                          value={newItemQty}
                          onChange={(e) => setNewItemQty(Math.max(1, Number(e.target.value)))}
                          placeholder="Qty"
                          className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-700 rounded-xl text-xs outline-none focus:border-indigo-500 text-slate-800 dark:text-white"
                        />
                      </div>

                      {/* Actions */}
                      <div className="md:col-span-2 flex gap-2">
                        <button
                          type="submit"
                          className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition duration-200 flex items-center justify-center"
                        >
                          Add
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsAddingItem(false)}
                          className="px-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-600 dark:text-slate-400 font-bold text-xs rounded-xl transition duration-200"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>

            {/* Items List */}
            {loading ? (
              <div className="text-center py-12 space-y-3">
                <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
                <p className="text-xs text-slate-400">Loading packing checklist items...</p>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="text-center py-16 space-y-4">
                <div className="w-16 h-16 bg-slate-50 dark:bg-slate-850 rounded-full flex items-center justify-center mx-auto text-indigo-500">
                  <Luggage className="w-8 h-8 opacity-40" />
                </div>
                <div className="max-w-xs mx-auto">
                  <p className="text-sm font-bold text-slate-700 dark:text-white">Suitcase is Empty</p>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    No items match the current search or filters. Use the AI Generator on the left or add customized elements!
                  </p>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-50 dark:divide-slate-850">
                {/* Render categories containing matching items */}
                {CATEGORIES.map(category => {
                  const categoryItems = filteredItems.filter(i => i.category === category);
                  if (categoryItems.length === 0) return null;

                  return (
                    <div key={category} className="py-4 first:pt-0 last:pb-0">
                      {/* Category Header */}
                      <div className="flex items-center gap-2 mb-3.5 mt-2">
                        {CATEGORY_ICONS[category]}
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{category}</span>
                        <span className="text-[10px] font-bold text-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 px-1.5 py-0.5 rounded-md">
                          {categoryItems.length}
                        </span>
                      </div>

                      {/* Items loop */}
                      <div className="space-y-2 pl-1">
                        {categoryItems.map(item => {
                          const isEditing = editingItemId === item.id;
                          const isExpanded = expandedItemIds.has(item.id);
                          const isLongName = item.name.length > 42;

                          return (
                            <div 
                              key={item.id}
                              className={`flex items-start justify-between gap-3 p-3.5 rounded-2xl border transition duration-200 ${
                                item.packed 
                                  ? 'bg-slate-50/50 dark:bg-slate-850/20 border-slate-100/50 dark:border-slate-850/50 opacity-75' 
                                  : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800/80 hover:shadow-sm'
                              }`}
                            >
                              {/* Left Side: Checkbox + Info */}
                              <div className="flex items-start gap-3 flex-1 min-w-0">
                                <button
                                  type="button"
                                  onClick={() => handleTogglePacked(item)}
                                  className={`w-6 h-6 rounded-xl flex items-center justify-center shrink-0 border-2 transition duration-200 mt-0.5 ${
                                    item.packed 
                                      ? 'bg-emerald-500 border-emerald-500 text-white' 
                                      : 'border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                                  }`}
                                >
                                  {item.packed && <Check className="w-4 h-4 stroke-[3px]" />}
                                </button>

                                {isEditing ? (
                                  <div className="flex flex-col sm:flex-row gap-2 flex-1 min-w-0">
                                    <input
                                      type="text"
                                      value={editName}
                                      onChange={(e) => setEditName(e.target.value)}
                                      className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-lg text-xs outline-none text-slate-800 dark:text-white flex-1"
                                    />
                                    <input
                                      type="number"
                                      min="1"
                                      value={editQty}
                                      onChange={(e) => setEditQty(Math.max(1, Number(e.target.value)))}
                                      className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-lg text-xs outline-none text-slate-800 dark:text-white w-16"
                                    />
                                    <select
                                      value={editCategory}
                                      onChange={(e) => setEditCategory(e.target.value)}
                                      className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-lg text-xs outline-none text-slate-800 dark:text-white"
                                    >
                                      {CATEGORIES.map(c => (
                                        <option key={c} value={c}>{c}</option>
                                      ))}
                                    </select>
                                  </div>
                                ) : (
                                  <div className="min-w-0 flex-1">
                                    <span className={`text-xs sm:text-sm font-bold block leading-snug break-words transition duration-200 ${
                                      !isExpanded && isLongName ? 'line-clamp-2' : ''
                                    } ${
                                      item.packed 
                                        ? 'text-slate-400 dark:text-slate-500 line-through' 
                                        : 'text-slate-800 dark:text-slate-100'
                                    }`}>
                                      {item.name}
                                    </span>

                                    {isLongName && (
                                      <button
                                        type="button"
                                        onClick={() => toggleExpandItem(item.id)}
                                        className="text-[10px] sm:text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline mt-0.5 inline-block cursor-pointer"
                                      >
                                        {isExpanded ? 'Show Less' : 'Show More'}
                                      </button>
                                    )}

                                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mt-1">
                                      Qty: {item.quantity || 1} {item.custom && '• Custom manual item'}
                                    </span>
                                  </div>
                                )}
                              </div>

                              {/* Right Side: Actions */}
                              <div className="flex items-center gap-1 shrink-0 mt-0.5">
                                {isEditing ? (
                                  <>
                                    <button
                                      onClick={() => handleSaveEdit(item.id)}
                                      className="px-2.5 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs rounded-xl transition"
                                    >
                                      Save
                                    </button>
                                    <button
                                      onClick={() => setEditingItemId(null)}
                                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-500 font-bold text-xs rounded-xl transition"
                                    >
                                      Cancel
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button
                                      onClick={() => startEditing(item)}
                                      className="p-2 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-xl transition"
                                      title="Edit item"
                                    >
                                      <Edit3 className="w-4 h-4" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteItem(item.id)}
                                      className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition"
                                      title="Delete item"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
