/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, MapPin, Compass, Search, ArrowLeft, ArrowRight, 
  Utensils, Landmark, ShieldCheck, Bus, HelpCircle, MessageSquare,
  ChevronRight, Lightbulb, CheckCircle2, Globe, Navigation, 
  Loader2, AlertCircle, Phone, ExternalLink, RefreshCw, Send,
  MapPinOff, Building2, Hotel, Hospital, Stethoscope, ShoppingBag,
  Landmark as LandmarkIcon, DollarSign, Fuel, Coffee, TramFront
} from 'lucide-react';
import { User, Trip, RealPlaceItem, AILocalGuideMessage } from '../types';

interface AILocalGuideProps {
  user: User;
  token: string;
  trips?: Trip[];
  onNavigate: (view: 'dashboard' | 'plan-trip' | 'savings' | 'wallet' | 'memories' | 'map' | 'settings' | 'packing' | 'connect-guide' | 'ai-local-guide') => void;
  onBack?: () => void;
}

const SAMPLE_QUERIES = [
  'What are authentic local food spots near Fort Kochi?',
  'How do I use the Tokyo Metro subway pass efficiently?',
  'What are essential cultural etiquette tips for visiting Kyoto shrines?',
  'Are there hidden scenic viewpoints around Munnar tea gardens?',
  'inga pakathula nalla food spot iruka?',
  'nearest hospital enga?'
];

export default function AILocalGuide({ user, token, trips = [], onNavigate, onBack }: AILocalGuideProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [messages, setMessages] = useState<AILocalGuideMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Live Location State
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationStatus, setLocationStatus] = useState<'idle' | 'requesting' | 'granted' | 'denied' | 'unavailable'>('idle');
  const [locationErrorText, setLocationErrorText] = useState<string | null>(null);

  // Selected Active Trip (if any)
  const activeTrips = trips.filter(t => t.status === 'active');
  const [selectedActiveTripId, setSelectedActiveTripId] = useState<string>(
    activeTrips.length > 0 ? activeTrips[0].id : ''
  );

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Request user's live device location
  const handleRequestLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus('unavailable');
      setLocationErrorText('Geolocation is not supported by your browser.');
      return;
    }

    setLocationStatus('requesting');
    setLocationErrorText(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const userLat = pos.coords.latitude;
        const userLng = pos.coords.longitude;
        setCoords({ lat: userLat, lng: userLng });
        setLocationStatus('granted');
      },
      (err) => {
        console.warn('Geolocation error:', err);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationStatus('denied');
          setLocationErrorText('Location permission was denied. You can still ask destination questions!');
        } else {
          setLocationStatus('unavailable');
          setLocationErrorText('Unable to retrieve current coordinates.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleExecuteQuery = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || isLoading) return;

    setErrorMessage(null);
    const userMsgId = `user_${Date.now()}`;
    const userMsg: AILocalGuideMessage = {
      id: userMsgId,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMsg]);
    setSearchQuery('');
    setIsLoading(true);

    try {
      const activeTrip = trips.find(t => t.id === selectedActiveTripId);

      const res = await fetch('/api/ai-local-guide/query', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          userQuery: trimmed,
          userCoords: coords || undefined,
          activeTripId: selectedActiveTripId || undefined,
          conversationHistory: messages.slice(-10).map(m => ({ sender: m.sender, text: m.text }))
        })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to get response from AI Local Guide');
      }

      const data = await res.json();

      const assistantMsg: AILocalGuideMessage = {
        id: `assistant_${Date.now()}`,
        sender: 'assistant',
        text: data.conversationalResponse || 'Here is what I found for your request.',
        places: Array.isArray(data.places) ? data.places : [],
        detectedCategory: data.detectedCategory,
        detectedLocationName: data.detectedLocationName,
        coordsUsed: data.coordsUsed,
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error('AI Local Guide query failed:', err);
      setErrorMessage(err.message || 'Unable to connect to AI Local Guide. Please try again.');
      
      const errorAssistantMsg: AILocalGuideMessage = {
        id: `err_${Date.now()}`,
        sender: 'assistant',
        text: `Sorry, I encountered an issue retrieving real local information. ${err.message || 'Please check your connection and try again.'}`,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorAssistantMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleExecuteQuery(searchQuery);
  };

  const handleSelectSample = (q: string) => {
    setSearchQuery(q);
    handleExecuteQuery(q);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'food': return <Utensils className="w-4 h-4 text-amber-500" />;
      case 'cafe': return <Coffee className="w-4 h-4 text-orange-500" />;
      case 'hotel': return <Hotel className="w-4 h-4 text-indigo-500" />;
      case 'hospital': return <Hospital className="w-4 h-4 text-rose-500" />;
      case 'pharmacy': return <Stethoscope className="w-4 h-4 text-emerald-500" />;
      case 'shopping': return <ShoppingBag className="w-4 h-4 text-purple-500" />;
      case 'attraction': return <LandmarkIcon className="w-4 h-4 text-teal-500" />;
      case 'bank': return <DollarSign className="w-4 h-4 text-green-500" />;
      case 'fuel': return <Fuel className="w-4 h-4 text-blue-500" />;
      case 'transit': return <TramFront className="w-4 h-4 text-cyan-500" />;
      default: return <MapPin className="w-4 h-4 text-neutral-500" />;
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto py-4 sm:py-8 px-2 sm:px-6 min-w-0 max-w-full overflow-x-hidden">
      
      {/* Header with Back Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8 min-w-0">
        <div className="min-w-0">
          <button
            onClick={onBack ? onBack : () => onNavigate('dashboard')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-3 transition-colors cursor-pointer border border-neutral-200/60 dark:border-neutral-700/60 shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-mono tracking-widest text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 border border-teal-200/50 dark:border-teal-900/50 px-2 py-0.5 rounded-md uppercase font-bold">
              AI LOCAL ASSISTANT
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-neutral-900 dark:text-white heading-display flex items-center gap-2.5 break-words">
            <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-teal-500 flex-shrink-0" />
            <span>AI Local Guide</span>
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1 max-w-2xl">
            Discover real nearby places, uncover authentic local hidden gems, and get instant travel assistance for your journeys.
          </p>
        </div>

        {/* Live Location Action Badge */}
        <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0">
          {locationStatus === 'granted' && coords ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800 rounded-xl text-xs font-semibold text-emerald-700 dark:text-emerald-300 max-w-full truncate">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Live Active ({coords.lat.toFixed(2)}, {coords.lng.toFixed(2)})</span>
            </div>
          ) : (
            <button
              onClick={handleRequestLocation}
              disabled={locationStatus === 'requesting'}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/50 dark:hover:bg-teal-900/50 border border-teal-200/70 dark:border-teal-800 rounded-xl text-xs font-semibold text-teal-700 dark:text-teal-300 transition-colors cursor-pointer"
            >
              {locationStatus === 'requesting' ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Locating you...</span>
                </>
              ) : (
                <>
                  <Navigation className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>Use My Live Location</span>
                </>
              )}
            </button>
          )}

          {locationErrorText && (
            <p className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1 max-w-full break-words">
              <AlertCircle className="w-3 h-3 flex-shrink-0" />
              <span>{locationErrorText}</span>
            </p>
          )}
        </div>
      </div>

      {/* Active Trip Context Selector (if user has active trips) */}
      {activeTrips.length > 0 && (
        <div className="bg-teal-50/70 dark:bg-teal-950/30 rounded-2xl p-3.5 sm:p-4 border border-teal-100 dark:border-teal-900/50 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-500 animate-pulse shrink-0"></span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-teal-900 dark:text-teal-200">
                Active Trip Context
              </p>
              <p className="text-[11px] text-teal-700 dark:text-teal-400 truncate">
                The AI automatically tailors nearby food, hospitals, and navigation to your active trip destination.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
            <select
              value={selectedActiveTripId}
              onChange={(e) => setSelectedActiveTripId(e.target.value)}
              className="w-full sm:w-auto text-xs font-semibold bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 border border-teal-200 dark:border-teal-800 rounded-xl px-3 py-1.5 focus:ring-2 focus:ring-teal-500 focus:outline-none max-w-full"
            >
              {activeTrips.map(t => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.destination})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Main Search & Query Bar */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-neutral-900 rounded-3xl p-4 sm:p-8 border border-neutral-200/70 dark:border-neutral-800 shadow-xs mb-6 sm:mb-8 space-y-4 sm:space-y-6 min-w-0"
      >
        <div className="flex items-start gap-3 sm:gap-4 min-w-0">
          <div className="p-2.5 sm:p-3 bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 rounded-2xl flex-shrink-0">
            <Compass className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base md:text-lg font-bold text-neutral-900 dark:text-white heading-display break-words">
              Where are you exploring or what do you need assistance with?
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 break-words">
              Ask about nearby sights, authentic dining, customs, emergency hospitals, or transit in English or Tamil/Tanglish.
            </p>
          </div>
        </div>

        <form onSubmit={handleSearchSubmit} className="relative w-full min-w-0">
          <div className="flex flex-col sm:flex-row items-stretch gap-2.5 w-full min-w-0">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Ask e.g. 'nearby food spots', 'nearest hospital enga?'"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                disabled={isLoading}
                className="w-full pl-10 pr-4 py-3 bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 rounded-2xl text-xs sm:text-sm font-medium focus:ring-2 focus:ring-teal-500 focus:outline-none dark:text-white disabled:opacity-50"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading || !searchQuery.trim()}
              className="px-5 sm:px-6 py-3 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-2xl text-xs sm:text-sm font-bold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer flex-shrink-0"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Thinking...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Ask Guide</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Suggestion Prompts */}
        <div className="pt-2 min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-2">
            Suggested Queries
          </p>
          <div className="flex flex-wrap gap-1.5 sm:gap-2 min-w-0">
            {SAMPLE_QUERIES.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSelectSample(q)}
                disabled={isLoading}
                className="text-left text-xs bg-neutral-100 hover:bg-teal-50 dark:bg-neutral-800 dark:hover:bg-teal-950/40 text-neutral-700 dark:text-neutral-300 hover:text-teal-700 dark:hover:text-teal-300 px-2.5 sm:px-3 py-1.5 rounded-xl border border-neutral-200/60 dark:border-neutral-700/60 transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50 max-w-full"
              >
                <HelpCircle className="w-3 h-3 text-teal-500 flex-shrink-0" />
                <span className="truncate max-w-[240px] sm:max-w-xs">{q}</span>
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Feature Capabilities Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mb-8 min-w-0">
        
        <div 
          onClick={() => handleSelectSample('nearby attractions and scenic sights')}
          className="bg-white dark:bg-neutral-900 rounded-3xl p-4 sm:p-5 border border-neutral-200/60 dark:border-neutral-800 shadow-xs space-y-2.5 sm:space-y-3 hover:border-teal-500/40 transition-colors cursor-pointer min-w-0"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 bg-teal-50 dark:bg-teal-950/60 rounded-2xl flex items-center justify-center text-teal-600 dark:text-teal-400">
            <MapPin className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white heading-display">Nearby Discovery</h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 leading-relaxed">
              Find authentic local sights, scenic viewpoints, and attractions near your location.
            </p>
          </div>
        </div>

        <div 
          onClick={() => handleSelectSample('nearby food spots and authentic dining')}
          className="bg-white dark:bg-neutral-900 rounded-3xl p-4 sm:p-5 border border-neutral-200/60 dark:border-neutral-800 shadow-xs space-y-2.5 sm:space-y-3 hover:border-amber-500/40 transition-colors cursor-pointer min-w-0"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 bg-amber-50 dark:bg-amber-950/60 rounded-2xl flex items-center justify-center text-amber-600 dark:text-amber-400">
            <Utensils className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white heading-display">Food & Dining</h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 leading-relaxed">
              Discover traditional specialties, local street food hubs, and dining etiquette.
            </p>
          </div>
        </div>

        <div 
          onClick={() => handleSelectSample('nearest hospital and emergency medical help')}
          className="bg-white dark:bg-neutral-900 rounded-3xl p-4 sm:p-5 border border-neutral-200/60 dark:border-neutral-800 shadow-xs space-y-2.5 sm:space-y-3 hover:border-rose-500/40 transition-colors cursor-pointer min-w-0"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 bg-rose-50 dark:bg-rose-950/60 rounded-2xl flex items-center justify-center text-rose-600 dark:text-rose-400">
            <Hospital className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white heading-display">Hospitals & Safety</h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 leading-relaxed">
              Locate emergency medical centers, 24/7 pharmacies, and essential safety contacts.
            </p>
          </div>
        </div>

        <div 
          onClick={() => handleSelectSample('public transport and transit routes nearby')}
          className="bg-white dark:bg-neutral-900 rounded-3xl p-4 sm:p-5 border border-neutral-200/60 dark:border-neutral-800 shadow-xs space-y-2.5 sm:space-y-3 hover:border-emerald-500/40 transition-colors cursor-pointer min-w-0"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 bg-emerald-50 dark:bg-emerald-950/60 rounded-2xl flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <Bus className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white heading-display">Transit & Navigation</h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 leading-relaxed">
              Get seamless directions, local travel passes, and metro/bus transit points.
            </p>
          </div>
        </div>

      </div>

      {/* Conversation Thread & Real Places Display */}
      {messages.length > 0 ? (
        <div className="space-y-6 mb-8 min-w-0">
          <div className="flex items-center justify-between pb-2 border-b border-neutral-200/60 dark:border-neutral-800 min-w-0">
            <h3 className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-2 truncate">
              <MessageSquare className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>Conversation & Results</span>
            </h3>
            <button
              onClick={() => setMessages([])}
              className="text-xs text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 flex items-center gap-1 cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Clear History</span>
            </button>
          </div>

          <div className="space-y-6 min-w-0">
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'} space-y-3 min-w-0 max-w-full`}
              >
                {/* Message Bubble */}
                <div
                  className={`max-w-full sm:max-w-2xl rounded-3xl p-4 sm:p-5 break-words min-w-0 overflow-hidden ${
                    msg.sender === 'user'
                      ? 'bg-teal-600 text-white rounded-br-none shadow-xs'
                      : 'bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-bl-none shadow-xs'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5 opacity-80">
                    {msg.sender === 'user' ? (
                      <span className="text-[11px] font-bold uppercase tracking-wider">You</span>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                        <span className="text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">AI Local Guide</span>
                      </div>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-line font-normal break-words">
                    {msg.text}
                  </p>
                </div>

                {/* Real Verified Places Grid (if attached to assistant message) */}
                {msg.places && msg.places.length > 0 && (
                  <div className="w-full max-w-4xl space-y-3 pt-2 min-w-0">
                    <div className="flex items-center justify-between min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-teal-500 shrink-0"></span>
                        <span className="text-xs font-bold text-neutral-900 dark:text-white uppercase tracking-wider truncate">
                          Verified Nearby Places ({msg.places.length})
                        </span>
                      </div>
                      <span className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate ml-2">
                        {msg.detectedLocationName || 'Near your location'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-3.5 min-w-0">
                      {msg.places.map((place) => (
                        <div
                          key={place.id}
                          className="bg-white dark:bg-neutral-900 rounded-2xl p-3.5 sm:p-4 border border-neutral-200/70 dark:border-neutral-800 shadow-xs flex flex-col justify-between space-y-3 hover:border-teal-500/40 transition-all min-w-0 break-words overflow-hidden"
                        >
                          <div className="space-y-2 min-w-0">
                            <div className="flex items-start justify-between gap-2 min-w-0">
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="p-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-lg shrink-0">
                                  {getCategoryIcon(place.category)}
                                </div>
                                <span className="text-[10px] font-mono font-bold uppercase text-neutral-500 dark:text-neutral-400 truncate">
                                  {place.categoryLabel}
                                </span>
                              </div>
                              {place.distanceKm !== undefined && (
                                <span className="text-[10px] sm:text-[11px] font-bold font-mono px-2 py-0.5 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 rounded-md border border-teal-200/50 dark:border-teal-900/50 whitespace-nowrap shrink-0">
                                  {place.distanceKm} km
                                </span>
                              )}
                            </div>

                            <h4 className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white heading-display line-clamp-2 break-words">
                              {place.name}
                            </h4>

                            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-2 leading-relaxed break-words">
                              {place.address}
                            </p>

                            {place.phone && (
                              <p className="text-[11px] text-neutral-600 dark:text-neutral-300 flex items-center gap-1 break-all">
                                <Phone className="w-3 h-3 text-neutral-400 shrink-0" />
                                <span>{place.phone}</span>
                              </p>
                            )}
                          </div>

                          {/* Direct Navigation Button to Google Maps */}
                          <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 min-w-0">
                            <a
                              href={place.googleMapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full py-2 bg-neutral-100 hover:bg-teal-600 hover:text-white dark:bg-neutral-800 dark:hover:bg-teal-600 text-neutral-800 dark:text-neutral-200 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer text-center"
                            >
                              <Navigation className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">Navigate in Google Maps</span>
                              <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            ))}

            {isLoading && (
              <div className="flex items-center gap-3 p-4 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200/60 dark:border-neutral-800 max-w-sm">
                <Loader2 className="w-4 h-4 text-teal-600 dark:text-teal-400 animate-spin shrink-0" />
                <span className="text-xs text-neutral-600 dark:text-neutral-300 font-medium">
                  AI Local Guide is exploring verified spatial data...
                </span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>
      ) : (
        <div className="bg-neutral-50 dark:bg-neutral-900/50 rounded-3xl p-6 text-center border border-dashed border-neutral-200 dark:border-neutral-800 space-y-2 min-w-0">
          <Globe className="w-8 h-8 text-neutral-400 mx-auto" />
          <h4 className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
            Ask any question or tap a category above
          </h4>
          <p className="text-xs text-neutral-400 dark:text-neutral-500 max-w-sm mx-auto">
            Discover real nearby restaurants, emergency medical centers, viewpoints, or transportation tips in English or Tamil/Tanglish.
          </p>
        </div>
      )}

    </div>
  );
}
