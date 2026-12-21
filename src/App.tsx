/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import Splash from './components/Splash';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import PlanTripSolo from './components/PlanTripSolo';
import PlanTripGroup from './components/PlanTripGroup';
import DreamSavingsComponent from './components/DreamSavings';
import TravelDocumentWallet from './components/TravelDocumentWallet';
import TravelPackingChecklist from './components/TravelPackingChecklist';
import JourneyMemories from './components/JourneyMemories';
import PersonalMap from './components/PersonalMap';
import Settings from './components/Settings';
import PrivacyPolicy from './components/PrivacyPolicy';
import ConnectWithGuide from './components/ConnectWithGuide';
import AILocalGuide from './components/AILocalGuide';
import { User, Trip, TravelDocument } from './types';
import { getComputedTripStatus } from './utils/tripLifecycle';
import { 
  LogOut, Compass, MapPin, Sparkles, Calendar, Settings as SettingsIcon,
  PiggyBank, FolderHeart, Globe, Image, User as UserIcon, Luggage, HeartHandshake
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type ActiveView = 'dashboard' | 'plan-trip' | 'savings' | 'wallet' | 'memories' | 'map' | 'settings' | 'packing' | 'connect-guide' | 'ai-local-guide';

export default function App() {
  const [isSplashComplete, setIsSplashComplete] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<ActiveView>('dashboard');
  const [viewHistory, setViewHistory] = useState<ActiveView[]>([]);
  const [isPrivacyPolicyRoute, setIsPrivacyPolicyRoute] = useState<boolean>(() => {
    return typeof window !== 'undefined' && window.location.pathname === '/privacy-policy';
  });
  const [trips, setTrips] = useState<Trip[]>([]);
  const [planMode, setPlanMode] = useState<'solo' | 'friends'>('solo');
  const [groupViewMode, setGroupViewMode] = useState<'hub' | 'create' | 'join'>('hub');
  const [prefilledDestination, setPrefilledDestination] = useState<string>('');
  const [prefilledBudget, setPrefilledBudget] = useState<number>(0);
  const [prefilledDate, setPrefilledDate] = useState<string>('');
  const [preselectedTripId, setPreselectedTripId] = useState<string>('');
  const [selectedSoloTripId, setSelectedSoloTripId] = useState<string>('');
  const [selectedGroupTripId, setSelectedGroupTripId] = useState<string>('');

  // Navigate to a view and push to navigation stack
  const navigateToView = (nextView: ActiveView, replace: boolean = false) => {
    if (nextView === currentView) return;
    if (!replace) {
      setViewHistory(prev => [...prev, currentView]);
    }
    setCurrentView(nextView);
    try {
      window.history.pushState({ view: nextView }, '', window.location.pathname);
    } catch (e) {}
  };

  // Return to immediately previous view
  const handleGoBack = () => {
    if (viewHistory.length > 0) {
      const previousView = viewHistory[viewHistory.length - 1];
      setViewHistory(prev => prev.slice(0, -1));
      setCurrentView(previousView);
    } else if (currentView !== 'dashboard') {
      setCurrentView('dashboard');
    }
  };

  // Handle URL path changes and browser popstate
  useEffect(() => {
    const handleLocationChange = (e: PopStateEvent) => {
      if (window.location.pathname === '/privacy-policy') {
        setIsPrivacyPolicyRoute(true);
        return;
      }
      setIsPrivacyPolicyRoute(false);
      if (e.state && e.state.view) {
        setCurrentView(e.state.view);
      } else if (viewHistory.length > 0) {
        const previousView = viewHistory[viewHistory.length - 1];
        setViewHistory(prev => prev.slice(0, -1));
        setCurrentView(previousView);
      } else if (currentView !== 'dashboard') {
        setCurrentView('dashboard');
      }
    };

    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, [viewHistory, currentView]);

  const navigateToPrivacyPolicy = () => {
    window.history.pushState({}, '', '/privacy-policy');
    setIsPrivacyPolicyRoute(true);
  };

  const navigateToHome = () => {
    window.history.pushState({}, '', '/');
    setIsPrivacyPolicyRoute(false);
  };

  // Load user data from local storage and fetch trips
  const fetchTrips = async (activeToken: string) => {
    try {
      const response = await fetch('/api/trips', {
        headers: {
          'Authorization': `Bearer ${activeToken}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        const rawTrips: Trip[] = data.trips || [];
        const enrichedTrips = rawTrips.map((t: Trip) => ({
          ...t,
          status: getComputedTripStatus(t.startDate, t.endDate)
        }));
        setTrips(enrichedTrips);
      } else if (response.status === 401 || response.status === 403) {
        localStorage.removeItem('tripmate_token');
        localStorage.removeItem('tripmate_user');
        setUser(null);
        setToken(null);
        setTrips([]);
      }
    } catch (err) {
      console.error('Error fetching trips:', err);
    }
  };

  useEffect(() => {
    const storedToken = localStorage.getItem('tripmate_token');
    const storedUser = localStorage.getItem('tripmate_user');
    if (storedToken && storedUser) {
      setToken(storedToken);
      try {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
        fetchTrips(storedToken);
      } catch {
        // Clear if corrupt
        localStorage.removeItem('tripmate_token');
        localStorage.removeItem('tripmate_user');
      }
    }
  }, []);

  useEffect(() => {
    const theme = user?.travelPreferences?.theme || 'system';
    const root = window.document.documentElement;

    const applyTheme = () => {
      root.classList.remove('light', 'dark');
      if (theme === 'system') {
        const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        root.classList.add(systemTheme);
      } else {
        root.classList.add(theme);
      }
    };

    applyTheme();

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = () => {
      if (theme === 'system') {
        applyTheme();
      }
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleSystemThemeChange);
    } else {
      mediaQuery.addListener(handleSystemThemeChange);
    }

    return () => {
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener('change', handleSystemThemeChange);
      } else {
        mediaQuery.removeListener(handleSystemThemeChange);
      }
    };
  }, [user?.travelPreferences?.theme]);

  const handleAuthSuccess = (newToken: string, newUser: User) => {
    localStorage.setItem('tripmate_token', newToken);
    localStorage.setItem('tripmate_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    setCurrentView('dashboard');
    fetchTrips(newToken);
  };

  const handleSignOut = () => {
    localStorage.removeItem('tripmate_token');
    localStorage.removeItem('tripmate_user');
    setToken(null);
    setUser(null);
    setTrips([]);
  };

  // 0. Public Privacy Policy Route (Accessible without logging in)
  if (isPrivacyPolicyRoute) {
    return <PrivacyPolicy onBack={navigateToHome} />;
  }

  // 1. Splash Screen
  if (!isSplashComplete) {
    return <Splash onComplete={() => setIsSplashComplete(true)} />;
  }

  // 2. Auth Flow
  if (!user || !token) {
    return (
      <Auth 
        onAuthSuccess={handleAuthSuccess} 
        onOpenPrivacyPolicy={navigateToPrivacyPolicy}
      />
    );
  }

  // Render secondary modular placeholders for subsequent confirmation
  const renderPlaceholderView = (viewName: string, icon: React.ReactNode, nextModuleNum: number) => {
    return (
      <div className="w-full max-w-2xl mx-auto py-16 px-4">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md rounded-3xl p-8 sm:p-10 border border-neutral-200/60 dark:border-neutral-800 shadow-xl shadow-neutral-100 dark:shadow-none text-center relative overflow-hidden"
        >
          {/* Accent Glow */}
          <div className="absolute -top-12 -left-12 w-24 h-24 bg-brand-100 dark:bg-brand-950/40 rounded-full blur-2xl opacity-65" />
          
          <div className="inline-flex items-center justify-center p-3.5 bg-brand-50 dark:bg-brand-950/40 text-brand-500 rounded-2xl mb-6 border border-brand-100 dark:border-brand-900/50">
            {icon}
          </div>

          <h3 className="text-2xl font-extrabold text-neutral-900 dark:text-white heading-display mb-3 uppercase">
            {viewName} Module
          </h3>
          
          <p className="text-sm text-neutral-600 dark:text-neutral-300 max-w-md mx-auto leading-relaxed mb-6">
            The high-fidelity blueprint for <strong>{viewName}</strong> is fully registered in our architecture. This premium feature will be progressively activated in the upcoming steps.
          </p>

          <div className="p-4 bg-brand-50/50 dark:bg-brand-950/30 rounded-2xl border border-brand-100/80 dark:border-brand-900/50 max-w-md mx-auto text-xs text-brand-700 dark:text-brand-300 font-medium text-center">
            🚧 Ready for confirmation. Next sequence to activate: <strong>Module {nextModuleNum}</strong>.
          </div>

          <button
            onClick={() => setCurrentView('dashboard')}
            className="mt-6 text-xs font-extrabold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 hover:underline cursor-pointer"
          >
            ← Return to Dashboard
          </button>
        </motion.div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-linear-to-b from-[#fdfbf7] via-[#faf6f0] to-[#f5efe4] dark:from-[#0b0f19] dark:via-[#111827] dark:to-[#0b0f19] text-neutral-900 dark:text-neutral-100 flex flex-col justify-between relative transition-colors duration-200">
      <div className="absolute inset-0 opacity-[0.02] dark:opacity-[0.05] pointer-events-none bg-[radial-gradient(#f26419_1.5px,transparent_1.5px)] [background-size:24px_24px]" />

      {/* Header */}
      <header className="w-full bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md sticky top-0 border-b border-neutral-200/50 dark:border-neutral-800 z-30 shadow-xs">
        <div className="max-w-5xl mx-auto flex items-center justify-between py-3.5 px-4 sm:px-6">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setCurrentView('dashboard')}>
            <div className="w-9 h-9 bg-brand-500 rounded-xl flex items-center justify-center text-white shadow-xs">
              <Compass className="w-5 h-5 stroke-[1.8]" />
            </div>
            <span className="text-xl font-extrabold text-neutral-900 dark:text-white heading-display">
              TripMate<span className="text-brand-500 font-light">AI</span>
            </span>
          </div>

          {/* Navigation Items (Interactive) */}
          <nav className="hidden md:flex items-center gap-1 text-xs font-bold text-neutral-500 dark:text-neutral-400">
            <button
              onClick={() => navigateToView('dashboard')}
              className={`px-3 py-2 rounded-xl hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer ${currentView === 'dashboard' ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-400' : ''}`}
            >
              Dashboard
            </button>
            <button
              onClick={() => navigateToView('savings')}
              className={`px-3 py-2 rounded-xl hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer ${currentView === 'savings' ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-400' : ''}`}
            >
              Savings
            </button>
            <button
              onClick={() => navigateToView('wallet')}
              className={`px-3 py-2 rounded-xl hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer ${currentView === 'wallet' ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-400' : ''}`}
            >
              Documents
            </button>
            <button
              onClick={() => navigateToView('packing')}
              className={`px-3 py-2 rounded-xl hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer ${currentView === 'packing' ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-400' : ''}`}
            >
              Packing
            </button>
            <button
              onClick={() => navigateToView('memories')}
              className={`px-3 py-2 rounded-xl hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer ${currentView === 'memories' ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-400' : ''}`}
            >
              Memories
            </button>
            <button
              onClick={() => navigateToView('map')}
              className={`px-3 py-2 rounded-xl hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer ${currentView === 'map' ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-400' : ''}`}
            >
              Map
            </button>
            <button
              onClick={() => navigateToView('connect-guide')}
              className={`px-3 py-2 rounded-xl hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer flex items-center gap-1.5 ${currentView === 'connect-guide' ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-400' : ''}`}
            >
              <span>Guides</span>
            </button>
          </nav>

          <div className="flex items-center gap-3">
            {user.profilePhoto ? (
              <img 
                src={user.profilePhoto} 
                alt={user.name}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full border border-neutral-200 dark:border-neutral-700 object-cover" 
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-950/80 border border-brand-200 dark:border-brand-800 flex items-center justify-center text-brand-600 dark:text-brand-400 font-bold text-xs">
                {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </div>
            )}
            <div className="hidden sm:flex flex-col items-end text-right">
              <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200">{user.name}</span>
              <span className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500">{user.email}</span>
            </div>
            
            {/* Settings button */}
            <button 
              onClick={() => navigateToView('settings')}
              className={`p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 transition-all cursor-pointer ${currentView === 'settings' ? 'bg-brand-50 text-brand-700 border-brand-200 dark:bg-brand-950/60 dark:text-brand-400 dark:border-brand-800' : 'bg-white dark:bg-neutral-800/80 hover:bg-neutral-50 dark:hover:bg-neutral-700/80'}`}
              title="Preferences"
            >
              <SettingsIcon className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
            </button>

            {/* Sign Out */}
            <button
              onClick={handleSignOut}
              className="p-2 rounded-xl bg-white dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-700/80 text-neutral-600 dark:text-neutral-400 hover:text-red-600 dark:hover:text-red-400 transition-all flex items-center justify-center cursor-pointer text-xs font-semibold shadow-xs"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Small screen sub-nav bar */}
        <div className="md:hidden flex items-center justify-start sm:justify-around border-t border-neutral-200/40 dark:border-neutral-800/60 py-2 bg-neutral-50/60 dark:bg-neutral-900/60 text-[10px] font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider overflow-x-auto px-2 whitespace-nowrap scrollbar-none">
          <button onClick={() => navigateToView('dashboard')} className={`px-2.5 py-1 shrink-0 ${currentView === 'dashboard' ? 'text-brand-600 dark:text-brand-400 font-extrabold' : ''}`}>Home</button>
          <button onClick={() => navigateToView('savings')} className={`px-2.5 py-1 shrink-0 ${currentView === 'savings' ? 'text-brand-600 dark:text-brand-400 font-extrabold' : ''}`}>Savings</button>
          <button onClick={() => navigateToView('wallet')} className={`px-2.5 py-1 shrink-0 ${currentView === 'wallet' ? 'text-brand-600 dark:text-brand-400 font-extrabold' : ''}`}>Wallet</button>
          <button onClick={() => navigateToView('packing')} className={`px-2.5 py-1 shrink-0 ${currentView === 'packing' ? 'text-brand-600 dark:text-brand-400 font-extrabold' : ''}`}>Packing</button>
          <button onClick={() => navigateToView('memories')} className={`px-2.5 py-1 shrink-0 ${currentView === 'memories' ? 'text-brand-600 dark:text-brand-400 font-extrabold' : ''}`}>Memories</button>
          <button onClick={() => navigateToView('map')} className={`px-2.5 py-1 shrink-0 ${currentView === 'map' ? 'text-brand-600 dark:text-brand-400 font-extrabold' : ''}`}>Map</button>
          <button onClick={() => navigateToView('connect-guide')} className={`px-2.5 py-1 shrink-0 ${currentView === 'connect-guide' ? 'text-brand-600 dark:text-brand-400 font-extrabold' : ''}`}>Guides</button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-full py-4 z-10 px-2 sm:px-4 overflow-x-hidden min-w-0">
        <AnimatePresence mode="wait">
          {currentView === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <Dashboard 
                user={user} 
                token={token || undefined}
                trips={trips} 
                onNavigate={(v) => {
                  if (v === 'join-trip') {
                    setPlanMode('friends');
                    setGroupViewMode('join');
                    navigateToView('plan-trip');
                  } else if (v === 'plan-trip') {
                    setGroupViewMode('hub');
                    navigateToView('plan-trip');
                  } else {
                    navigateToView(v as ActiveView);
                  }
                }} 
                onSelectPackingTrip={(tripId) => {
                  setPreselectedTripId(tripId);
                  navigateToView('packing');
                }}
                onSelectSoloTrip={(tripId) => {
                  setPlanMode('solo');
                  setSelectedSoloTripId(tripId);
                  navigateToView('plan-trip');
                }}
                onSelectGroupTrip={(tripId) => {
                  setPlanMode('friends');
                  setSelectedGroupTripId(tripId);
                  setGroupViewMode('hub');
                  navigateToView('plan-trip');
                }}
              />
            </motion.div>
          )}

          {currentView === 'plan-trip' && (
            <motion.div
              key="plan-trip"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-4"
            >
              {/* Plan Mode Switcher */}
              <div className="w-full max-w-3xl mx-auto flex bg-neutral-100 dark:bg-neutral-800/80 p-1.5 rounded-2xl text-xs font-semibold mb-2 border border-neutral-200/50 dark:border-neutral-700/50">
                <button
                  type="button"
                  onClick={() => setPlanMode('solo')}
                  className={`flex-1 py-2.5 rounded-xl transition-all cursor-pointer text-center ${planMode === 'solo' ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs font-extrabold' : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'}`}
                >
                  🏖️ Solo / Family Planner
                </button>
                <button
                  type="button"
                  onClick={() => setPlanMode('friends')}
                  className={`flex-1 py-2.5 rounded-xl transition-all cursor-pointer text-center ${planMode === 'friends' ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs font-extrabold' : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'}`}
                >
                  👥 Friends & Colleagues Hub
                </button>
              </div>

              {planMode === 'solo' ? (
                <PlanTripSolo 
                  user={user!}
                  token={token || undefined}
                  trips={trips}
                  selectedTripId={selectedSoloTripId}
                  onSelectTripId={(id) => setSelectedSoloTripId(id)}
                  onTripCreated={() => {
                    fetchTrips(token!);
                  }}
                  onCancel={() => {
                    setPrefilledDestination('');
                    setPrefilledBudget(0);
                    setPrefilledDate('');
                    setSelectedSoloTripId('');
                    handleGoBack();
                  }}
                  initialDestination={prefilledDestination}
                  initialBudget={prefilledBudget}
                  initialStartDate={prefilledDate}
                />
              ) : (
                <PlanTripGroup
                  user={user!}
                  trips={trips}
                  token={token || undefined}
                  initialViewMode={groupViewMode}
                  selectedTripId={selectedGroupTripId}
                  onTripCreated={() => fetchTrips(token!)}
                  onCancel={() => {
                    setGroupViewMode('hub');
                    setSelectedGroupTripId('');
                    handleGoBack();
                  }}
                />
              )}
            </motion.div>
          )}

          {currentView === 'savings' && (
            <motion.div
              key="savings"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <DreamSavingsComponent 
                token={token!}
                user={user!}
                onNavigate={(v) => navigateToView(v as ActiveView)}
                onBack={handleGoBack}
                onPlanTrip={(dest, budget, date) => {
                  setPrefilledDestination(dest);
                  setPrefilledBudget(budget);
                  if (date) {
                    setPrefilledDate(date);
                  }
                  setPlanMode('solo');
                  navigateToView('plan-trip');
                }}
              />
            </motion.div>
          )}

          {currentView === 'wallet' && (
            <motion.div
              key="wallet"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <TravelDocumentWallet 
                token={token!} 
                trips={trips} 
                onNavigate={(v) => navigateToView(v as ActiveView)}
                onBack={handleGoBack}
              />
            </motion.div>
          )}

          {currentView === 'packing' && (
            <motion.div
              key="packing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <TravelPackingChecklist 
                token={token!} 
                trips={trips} 
                preselectedTripId={preselectedTripId}
                onNavigate={(v) => navigateToView(v as ActiveView)}
                onBack={handleGoBack}
              />
            </motion.div>
          )}

          {currentView === 'memories' && (
            <motion.div
              key="memories"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <JourneyMemories 
                token={token!} 
                trips={trips} 
                onNavigate={(v) => navigateToView(v as ActiveView)}
                onBack={handleGoBack}
              />
            </motion.div>
          )}

          {currentView === 'map' && (
            <motion.div
              key="map"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              <PersonalMap 
                token={token!} 
                user={user!} 
                trips={trips} 
                onTripUpdated={() => fetchTrips(token!)} 
                onNavigate={(v) => navigateToView(v as ActiveView)}
                onBack={handleGoBack}
              />
            </motion.div>
          )}

          {currentView === 'connect-guide' && (
            <motion.div
              key="connect-guide"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              <ConnectWithGuide 
                user={user!} 
                token={token!} 
                onNavigate={(v) => navigateToView(v as ActiveView)} 
                onBack={handleGoBack}
              />
            </motion.div>
          )}

          {currentView === 'ai-local-guide' && (
            <motion.div
              key="ai-local-guide"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              <AILocalGuide 
                user={user!} 
                token={token!} 
                trips={trips}
                onNavigate={(v) => navigateToView(v as ActiveView)} 
                onBack={handleGoBack}
              />
            </motion.div>
          )}

          {currentView === 'settings' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              <Settings 
                token={token!} 
                user={user!} 
                onUserUpdated={setUser} 
                onSignOut={handleSignOut} 
                onNavigate={(v) => navigateToView(v as ActiveView)}
                onBack={handleGoBack}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="w-full text-center text-xs text-neutral-400 dark:text-neutral-500 font-mono py-6 border-t border-neutral-200/20 dark:border-neutral-800/30 z-10 bg-white/30 dark:bg-neutral-900/30 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-6 px-4">
        <span>TRIPMATE AI PLATFORM • CO-CREATED WITH EXTREME PRECISION</span>
        <button
          onClick={navigateToPrivacyPolicy}
          className="text-neutral-500 dark:text-neutral-400 hover:text-brand-500 dark:hover:text-brand-400 hover:underline transition-colors cursor-pointer text-xs font-medium"
        >
          Privacy Policy
        </button>
      </footer>
    </div>
  );
}
