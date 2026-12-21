/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Search, Users, Star, Phone, Mail, MapPin, Globe, CheckCircle2, 
  Clock, XCircle, ShieldCheck, ArrowRight, Sparkles, Building2, 
  MessageSquare, UserCheck, AlertCircle, X, ChevronRight, Edit3, 
  Plus, Check, Award, Compass, HeartHandshake, PhoneCall, Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GuideProfile, GuideConnection, GuideRating, User } from '../types';

interface ConnectWithGuideProps {
  user: User;
  token: string;
  onNavigate?: (view: string) => void;
  onBack?: () => void;
}

const GUIDE_CATEGORIES = [
  'General & Sightseeing',
  'Historical & Heritage',
  'Adventure & Trekking',
  'Nature & Wildlife',
  'City & Food Walk',
  'Culture & Spiritual',
  'Photography & Art',
];

const AVAILABILITY_OPTIONS = [
  'Available',
  'Not Available',
  'Busy',
  'Weekends Only',
  'Accepting Bookings',
  'Seasonal',
];

export default function ConnectWithGuide({ user, token, onNavigate }: ConnectWithGuideProps) {
  const [activeTab, setActiveTab] = useState<'find' | 'my-connections'>('find');
  const [searchLocation, setSearchLocation] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [guides, setGuides] = useState<GuideProfile[]>([]);
  const [isLoadingGuides, setIsLoadingGuides] = useState(false);
  
  // Connections
  const [sentRequests, setSentRequests] = useState<GuideConnection[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<GuideConnection[]>([]);
  
  // Guide Registration / Profile Modal
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [myGuideProfile, setMyGuideProfile] = useState<GuideProfile | null>(null);
  const [isRegisteredGuide, setIsRegisteredGuide] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [guideFormData, setGuideFormData] = useState({
    name: user.name || '',
    phone: '',
    locationsServed: '',
    companyName: '',
    languages: 'English',
    category: 'General & Sightseeing',
    description: '',
    availability: 'Available',
  });
  const [regStatusMessage, setRegStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [isDeletingGuide, setIsDeletingGuide] = useState(false);
  const [showDeleteGuideConfirm, setShowDeleteGuideConfirm] = useState(false);

  // Modals
  const [selectedGuideForModal, setSelectedGuideForModal] = useState<GuideProfile | null>(null);
  const [ratingModalGuide, setRatingModalGuide] = useState<GuideProfile | null>(null);
  const [selectedRatingScore, setSelectedRatingScore] = useState<number>(5);
  const [ratingReviewText, setRatingReviewText] = useState('');
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);

  // Fetch Guides with location query
  const fetchGuides = async (loc?: string) => {
    setIsLoadingGuides(true);
    try {
      const url = loc ? `/api/guides?location=${encodeURIComponent(loc.trim())}` : '/api/guides';
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setGuides(data.guides || []);
      }
    } catch (err) {
      console.error('Error fetching guides:', err);
    } finally {
      setIsLoadingGuides(false);
    }
  };

  // Fetch User Connections
  const fetchConnections = async () => {
    try {
      const res = await fetch('/api/guides-connections/my', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setSentRequests(data.sentRequests || []);
        setIncomingRequests(data.incomingRequests || []);
      }
    } catch (err) {
      console.error('Error fetching connections:', err);
    }
  };

  // Fetch Current User's Guide Profile
  const fetchMyGuideProfile = async () => {
    try {
      const res = await fetch('/api/guides/my-profile', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.guide) {
          setMyGuideProfile(data.guide);
          setIsRegisteredGuide(true);
          setGuideFormData({
            name: data.guide.name || user.name || '',
            phone: data.guide.phone || '',
            locationsServed: Array.isArray(data.guide.locationsServed) ? data.guide.locationsServed.join(', ') : '',
            companyName: data.guide.companyName || '',
            languages: Array.isArray(data.guide.languages) ? data.guide.languages.join(', ') : 'English',
            category: data.guide.category || 'General & Sightseeing',
            description: data.guide.description || '',
            availability: data.guide.availability || 'Available',
          });
        }
      }
    } catch (err) {
      console.error('Error fetching my guide profile:', err);
    }
  };

  useEffect(() => {
    fetchGuides();
    fetchConnections();
    fetchMyGuideProfile();
  }, [token]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedSearch(searchLocation.trim());
    fetchGuides(searchLocation.trim());
  };

  const handleClearSearch = () => {
    setSearchLocation('');
    setAppliedSearch('');
    fetchGuides();
  };

  // Connect request
  const handleConnect = async (guideId: string) => {
    try {
      const res = await fetch(`/api/guides/${guideId}/connect`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          destination: appliedSearch || undefined
        })
      });
      if (res.ok) {
        await fetchConnections();
        await fetchGuides(appliedSearch);
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to send connection request');
      }
    } catch (err) {
      console.error('Error connecting with guide:', err);
    }
  };

  // Cancel connection request
  const handleCancelRequest = async (connectionId: string) => {
    try {
      const res = await fetch(`/api/guides-connections/${connectionId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: 'cancelled' })
      });
      if (res.ok) {
        await fetchConnections();
        await fetchGuides(appliedSearch);
      }
    } catch (err) {
      console.error('Error cancelling connection:', err);
    }
  };

  // Guide accept/decline request
  const handleUpdateStatus = async (connectionId: string, status: 'accepted' | 'declined') => {
    try {
      const res = await fetch(`/api/guides-connections/${connectionId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        await fetchConnections();
      }
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  // Save/Register Guide Profile
  const handleSaveGuideProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsRegistering(true);
    setRegStatusMessage(null);

    try {
      const res = await fetch('/api/guides/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(guideFormData)
      });

      const data = await res.json();
      if (res.ok) {
        setMyGuideProfile(data.guide);
        setIsRegisteredGuide(true);
        setRegStatusMessage({ text: 'Guide profile saved successfully!', type: 'success' });
        await fetchGuides(appliedSearch);
      } else {
        setRegStatusMessage({ text: data.error || 'Failed to save guide profile', type: 'error' });
      }
    } catch (err) {
      setRegStatusMessage({ text: 'Error saving guide profile', type: 'error' });
    } finally {
      setIsRegistering(false);
    }
  };

  // Delete Guide Profile (Removes only the guide profile, leaves traveler account untouched)
  const handleDeleteGuideProfile = async () => {
    setIsDeletingGuide(true);
    setRegStatusMessage(null);

    try {
      const res = await fetch('/api/guides/my-profile', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await res.json();
      if (res.ok) {
        setMyGuideProfile(null);
        setIsRegisteredGuide(false);
        setShowDeleteGuideConfirm(false);
        setGuideFormData({
          name: user.name || '',
          phone: '',
          locationsServed: '',
          companyName: '',
          languages: 'English',
          category: 'General & Sightseeing',
          description: '',
          availability: 'Available',
        });
        setRegStatusMessage({
          text: 'Guide profile has been permanently removed. Your TripMate traveler account remains active.',
          type: 'success'
        });
        await fetchGuides(appliedSearch);
        await fetchConnections();
      } else {
        setRegStatusMessage({
          text: data.error || 'Failed to remove guide profile',
          type: 'error'
        });
      }
    } catch (err) {
      setRegStatusMessage({
        text: 'Error removing guide profile. Please try again.',
        type: 'error'
      });
    } finally {
      setIsDeletingGuide(false);
    }
  };

  // Submit Rating for a Guide
  const handleSubmitRating = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ratingModalGuide) return;
    setIsSubmittingRating(true);

    try {
      const res = await fetch(`/api/guides/${ratingModalGuide.id}/rate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          rating: selectedRatingScore,
          review: ratingReviewText.trim()
        })
      });

      if (res.ok) {
        const data = await res.json();
        setRatingModalGuide(null);
        setRatingReviewText('');
        // Update local guides
        await fetchGuides(appliedSearch);
        if (selectedGuideForModal && selectedGuideForModal.id === ratingModalGuide.id) {
          setSelectedGuideForModal(data.guide);
        }
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to submit rating');
      }
    } catch (err) {
      console.error('Error submitting rating:', err);
    } finally {
      setIsSubmittingRating(false);
    }
  };

  // Helper to find connection for a guide
  const getConnectionForGuide = (guideId: string) => {
    return sentRequests.find(c => c.guideId === guideId);
  };

  // Contact Guide via Native Phone / Dialer application (tel: URI)
  const handleContactGuide = async (phone?: string, guideName?: string, guideId?: string) => {
    let targetPhone = phone;

    // If phone is missing in local state, attempt to fetch from guide endpoint
    if (!targetPhone && guideId) {
      try {
        const res = await fetch(`/api/guides/${guideId}`);
        if (res.ok) {
          const data = await res.json();
          targetPhone = data.guide?.phone;
        }
      } catch (err) {
        console.warn('Error fetching guide phone:', err);
      }
    }

    if (!targetPhone || !targetPhone.trim()) {
      alert(`Contact phone number for ${guideName || 'this guide'} is not available.`);
      return;
    }

    // Clean phone number for standard tel: protocol
    const cleanPhone = targetPhone.trim().replace(/[^\d+]/g, '');
    if (!cleanPhone) {
      alert(`Invalid phone number for ${guideName || 'this guide'}.`);
      return;
    }

    try {
      // Use standard tel: URL to open the device's native phone/dialer application with pre-filled number.
      // This will NOT automatically initiate the call; the user must manually press the Call button in the device dialer.
      window.location.href = `tel:${cleanPhone}`;
    } catch (err) {
      console.warn('Unable to open native dialer:', err);
      alert(`Guide Phone: ${targetPhone}`);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 pb-12">
      
      {/* Header Banner */}
      <div className="relative overflow-hidden bg-white dark:bg-neutral-900 rounded-3xl p-6 sm:p-8 border border-neutral-200/70 dark:border-neutral-800 shadow-xs">
        <div className="absolute top-0 right-0 w-80 h-80 bg-brand-500/10 dark:bg-brand-500/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 rounded-xl text-xs font-bold border border-brand-100 dark:border-brand-900/50">
              <HeartHandshake className="w-3.5 h-3.5" />
              <span>LOCAL TRAVEL EXPERTISE</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-white heading-display tracking-tight">
              Connect with Verified Travel Guides
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-300 max-w-2xl leading-relaxed">
              Find experienced local tour guides and verified travel companies for your destination. Connect directly for tailored local insights, cultural walks, and seamless trip assistance.
            </p>
          </div>

          {/* Quick Registration CTA - Single Entry Point */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setIsGuideModalOpen(true)}
              className="px-4 py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-neutral-100 dark:hover:bg-white dark:text-neutral-900 rounded-2xl text-xs font-bold shadow-xs transition-all flex items-center gap-2 cursor-pointer flex-shrink-0"
            >
              <Building2 className="w-4 h-4 text-brand-400 dark:text-brand-600" />
              <span>{isRegisteredGuide ? 'My Guide Profile' : 'Register as a Guide'}</span>
              {incomingRequests.filter(r => r.status === 'pending').length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full bg-amber-400 text-neutral-900 text-[10px] font-extrabold animate-pulse">
                  {incomingRequests.filter(r => r.status === 'pending').length} New
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Navigation Tabs - Find Guides & My Connections ONLY */}
        <div className="flex items-center gap-2 mt-6 pt-4 border-t border-neutral-100 dark:border-neutral-800 overflow-x-auto text-xs font-bold">
          <button
            onClick={() => setActiveTab('find')}
            className={`px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'find'
                ? 'bg-brand-500 text-white shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Find Guides</span>
          </button>

          <button
            onClick={() => setActiveTab('my-connections')}
            className={`px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'my-connections'
                ? 'bg-brand-500 text-white shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>My Connections</span>
            {sentRequests.length > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-white/20 text-[10px]">
                {sentRequests.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* TAB 1: FIND GUIDES */}
      {activeTab === 'find' && (
        <div className="space-y-6">
          {/* Destination Search Bar */}
          <div className="bg-white dark:bg-neutral-900 rounded-3xl p-5 border border-neutral-200/70 dark:border-neutral-800 shadow-xs">
            <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row items-center gap-3">
              <div className="relative flex-1 w-full">
                <Search className="w-5 h-5 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search guides by destination (e.g. Kochi, Munnar, Manali, Florence)..."
                  value={searchLocation}
                  onChange={(e) => setSearchLocation(e.target.value)}
                  className="w-full pl-11 pr-10 py-3.5 bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 rounded-2xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-500 dark:text-white"
                />
                {searchLocation && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="submit"
                  className="w-full sm:w-auto px-6 py-3.5 bg-brand-500 hover:bg-brand-600 text-white rounded-2xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  <span>Search Location</span>
                </button>

                {appliedSearch && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="px-4 py-3.5 bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 rounded-2xl text-xs font-bold transition-all hover:bg-neutral-200 dark:hover:bg-neutral-700 cursor-pointer"
                  >
                    Show All
                  </button>
                )}
              </div>
            </form>

            {/* Applied search status */}
            {appliedSearch && (
              <div className="mt-3 flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <div className="flex items-center gap-1.5">
                  <span>Showing guides serving:</span>
                  <span className="font-bold text-brand-600 dark:text-brand-400 px-2 py-0.5 bg-brand-50 dark:bg-brand-950/60 rounded-md border border-brand-100 dark:border-brand-900">
                    "{appliedSearch}"
                  </span>
                  <span>({guides.length} {guides.length === 1 ? 'guide found' : 'guides found'})</span>
                </div>
              </div>
            )}
          </div>

          {/* Guide Cards Grid */}
          {isLoadingGuides ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-neutral-500 font-medium">Searching registered travel guides...</p>
            </div>
          ) : guides.length === 0 ? (
            <div className="bg-white dark:bg-neutral-900 rounded-3xl p-12 text-center border border-neutral-200/70 dark:border-neutral-800 shadow-xs space-y-4">
              <div className="w-14 h-14 bg-neutral-100 dark:bg-neutral-800 rounded-2xl flex items-center justify-center text-neutral-400 mx-auto">
                <MapPin className="w-7 h-7" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                  {appliedSearch ? 'No guides available for this destination yet.' : 'No verified guides found'}
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  {appliedSearch 
                    ? `No verified guides currently serve "${appliedSearch}". Try searching for another destination or clear the search filter.`
                    : `There are currently no registered travel guides in the directory. You can register as a local guide or agency to offer your services.`}
                </p>
              </div>
              <div className="flex items-center justify-center gap-3 pt-2">
                {appliedSearch ? (
                  <button
                    onClick={handleClearSearch}
                    className="px-4 py-2 bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 text-xs font-bold rounded-xl hover:bg-brand-100 dark:hover:bg-brand-900/80 transition-all cursor-pointer"
                  >
                    Clear Destination Filter
                  </button>
                ) : (
                  <button
                    onClick={() => setIsGuideModalOpen(true)}
                    className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Building2 className="w-4 h-4" />
                    <span>{isRegisteredGuide ? 'View My Guide Profile' : 'Register as a Guide'}</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {guides.map((guide) => {
                const conn = getConnectionForGuide(guide.id);
                const isMyGuideProfile = guide.userId === user.id;

                return (
                  <motion.div
                    key={guide.id}
                    layout
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200/70 dark:border-neutral-800 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Header */}
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-bold text-neutral-900 dark:text-white heading-display">
                              {guide.name}
                            </h3>
                            {isMyGuideProfile && (
                              <span className="px-1.5 py-0.5 bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 text-[10px] font-bold rounded-md">
                                You
                              </span>
                            )}
                          </div>
                          {guide.companyName && (
                            <p className="text-xs font-semibold text-brand-600 dark:text-brand-400 flex items-center gap-1 mt-0.5">
                              <Building2 className="w-3 h-3" />
                              <span>{guide.companyName}</span>
                            </p>
                          )}
                        </div>

                        {/* Availability badge */}
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-tight uppercase flex-shrink-0 ${
                          guide.availability === 'Available' || guide.availability === 'Accepting Bookings'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                        }`}>
                          {guide.availability || 'Available'}
                        </span>
                      </div>

                      {/* Category & Rating */}
                      <div className="flex items-center justify-between py-2 border-y border-neutral-100 dark:border-neutral-800/80 mb-3 text-xs">
                        <span className="text-neutral-500 dark:text-neutral-400 font-medium">
                          {guide.category || 'General & Sightseeing'}
                        </span>
                        <div className="flex items-center gap-1 font-bold text-neutral-800 dark:text-neutral-200">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <span>{guide.averageRating ? guide.averageRating.toFixed(1) : '5.0'}</span>
                          <span className="text-[11px] text-neutral-400 font-normal">
                            ({guide.totalReviews || 0})
                          </span>
                        </div>
                      </div>

                      {/* Description */}
                      <p className="text-xs text-neutral-600 dark:text-neutral-300 line-clamp-2 leading-relaxed mb-4">
                        {guide.description || 'Experienced local guide providing cultural tours, custom itineraries, and guided adventures.'}
                      </p>

                      {/* Locations Served */}
                      <div className="space-y-1.5 mb-3">
                        <span className="text-[10px] uppercase tracking-wider font-bold text-neutral-400 dark:text-neutral-500 block">
                          Locations Served
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {guide.locationsServed && guide.locationsServed.length > 0 ? (
                            guide.locationsServed.map((loc, idx) => (
                              <span
                                key={idx}
                                className={`px-2 py-0.5 rounded-lg text-[11px] font-medium ${
                                  appliedSearch && loc.toLowerCase().includes(appliedSearch.toLowerCase())
                                    ? 'bg-brand-500 text-white font-bold'
                                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                                }`}
                              >
                                {loc}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-neutral-400">Multiple Destinations</span>
                          )}
                        </div>
                      </div>

                      {/* Languages */}
                      <div className="space-y-1.5 mb-4">
                        <span className="text-[10px] uppercase tracking-wider font-bold text-neutral-400 dark:text-neutral-500 block">
                          Languages
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {guide.languages && guide.languages.length > 0 ? (
                            guide.languages.map((lang, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/60 dark:border-neutral-700/60 text-neutral-600 dark:text-neutral-300 rounded-md text-[10px]"
                              >
                                {lang}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-neutral-400">English</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Card Bottom Actions */}
                    <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800 space-y-2">
                      <div className="flex items-center gap-2">
                        {/* View Profile */}
                        <button
                          onClick={() => setSelectedGuideForModal(guide)}
                          className="flex-1 py-2.5 px-3 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 rounded-xl text-xs font-bold transition-all text-center cursor-pointer"
                        >
                          View Profile
                        </button>

                        {/* Connect Button States */}
                        {isMyGuideProfile ? (
                          <button
                            disabled
                            className="flex-1 py-2.5 px-3 bg-neutral-50 dark:bg-neutral-800/40 text-neutral-400 rounded-xl text-xs font-bold cursor-not-allowed"
                          >
                            Your Profile
                          </button>
                        ) : conn?.status === 'accepted' ? (
                          <button
                            onClick={() => handleContactGuide(guide.phone, guide.name, guide.id)}
                            className="flex-1 py-2.5 px-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <PhoneCall className="w-3.5 h-3.5" />
                            <span>Contact Guide</span>
                          </button>
                        ) : conn?.status === 'pending' ? (
                          <button
                            onClick={() => handleCancelRequest(conn.id)}
                            className="flex-1 py-2.5 px-3 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800 hover:bg-amber-100 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
                            title="Click to cancel pending request"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Pending (Cancel)</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => handleConnect(guide.id)}
                            className="flex-1 py-2.5 px-3 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 shadow-2xs cursor-pointer"
                          >
                            <HeartHandshake className="w-3.5 h-3.5" />
                            <span>Connect</span>
                          </button>
                        )}
                      </div>

                      {/* If connected, provide option to Rate Guide */}
                      {conn?.status === 'accepted' && (
                        <button
                          onClick={() => setRatingModalGuide(guide)}
                          className="w-full py-2 px-3 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                          <span>Rate Experience (⭐ 1–5)</span>
                        </button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MY CONNECTIONS */}
      {activeTab === 'my-connections' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200/70 dark:border-neutral-800 shadow-xs">
            <h2 className="text-lg font-bold text-neutral-900 dark:text-white heading-display mb-1">
              Your Guide Connections & Requests
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Track requests sent to local tour guides and access verified contact information once approved.
            </p>

            <div className="mt-6 space-y-4">
              {sentRequests.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3">
                  <HeartHandshake className="w-8 h-8 mx-auto text-neutral-300 dark:text-neutral-700" />
                  <p className="text-xs font-bold text-neutral-600 dark:text-neutral-400">No Guide Connections Yet</p>
                  <p className="text-xs text-neutral-400 max-w-sm mx-auto">
                    Browse registered guides in your destination and click "Connect" to request direct travel guidance.
                  </p>
                  <button
                    onClick={() => setActiveTab('find')}
                    className="px-4 py-2 bg-brand-500 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Find Local Guides
                  </button>
                </div>
              ) : (
                sentRequests.map((conn) => {
                  const guide = guides.find(g => g.id === conn.guideId);

                  return (
                    <div
                      key={conn.id}
                      className="p-5 bg-neutral-50 dark:bg-neutral-800/60 rounded-2xl border border-neutral-200/70 dark:border-neutral-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-neutral-900 dark:text-white">
                            {conn.guideName || 'Tour Guide'}
                          </h4>
                          {conn.companyName && (
                            <span className="text-xs text-brand-600 dark:text-brand-400 font-semibold">
                              • {conn.companyName}
                            </span>
                          )}
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                            conn.status === 'accepted'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : conn.status === 'pending'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                          }`}>
                            {conn.status}
                          </span>
                        </div>

                        {conn.destination && (
                          <p className="text-xs text-neutral-500 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-neutral-400" />
                            <span>Destination: <strong>{conn.destination}</strong></span>
                          </p>
                        )}
                        <p className="text-[11px] text-neutral-400">
                          Requested on {new Date(conn.createdAt).toLocaleDateString()}
                        </p>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {conn.status === 'accepted' ? (
                          <>
                            <button
                              onClick={() => handleContactGuide(guide?.phone, conn.guideName || guide?.name, conn.guideId)}
                              className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>Contact Guide</span>
                            </button>
                            {guide && (
                              <button
                                onClick={() => setRatingModalGuide(guide)}
                                className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                              >
                                <Star className="w-3.5 h-3.5 fill-white" />
                                <span>Rate</span>
                              </button>
                            )}
                          </>
                        ) : conn.status === 'pending' ? (
                          <button
                            onClick={() => handleCancelRequest(conn.id)}
                            className="px-3.5 py-2 bg-neutral-200 hover:bg-neutral-300 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-neutral-700 dark:text-neutral-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
                          >
                            Cancel Request
                          </button>
                        ) : (
                          <button
                            onClick={() => handleConnect(conn.guideId)}
                            className="px-3.5 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                          >
                            Re-connect
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 0: GUIDE REGISTRATION & MANAGEMENT MODAL (Accessed exclusively via top-right "Register as a Guide" / "My Guide Profile") */}
      <AnimatePresence>
        {isGuideModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-neutral-900 rounded-3xl p-6 sm:p-8 max-w-2xl w-full border border-neutral-200 dark:border-neutral-800 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-neutral-800">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 rounded-2xl">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-neutral-900 dark:text-white heading-display">
                      {isRegisteredGuide ? 'My Guide Profile & Management' : 'Register as a Travel Guide'}
                    </h2>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      {isRegisteredGuide
                        ? 'Manage your guide profile details and incoming traveler connections.'
                        : 'Register to list your local guide or agency services in our travel directory.'}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setIsGuideModalOpen(false)}
                  className="p-1.5 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Guide's Incoming Requests (if registered) */}
              {isRegisteredGuide && (
                <div className="p-5 bg-neutral-50 dark:bg-neutral-800/50 rounded-2xl border border-neutral-200/80 dark:border-neutral-700/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-neutral-900 dark:text-white uppercase tracking-wider">
                        Incoming Traveler Requests
                      </h3>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Travelers requesting to connect with your services for their trips.
                      </p>
                    </div>
                    <span className="px-2 py-0.5 bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 rounded-lg text-xs font-bold">
                      {incomingRequests.length} Total
                    </span>
                  </div>

                  <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                    {incomingRequests.length === 0 ? (
                      <div className="text-center py-6 border border-dashed border-neutral-200 dark:border-neutral-700 rounded-xl p-3">
                        <p className="text-xs text-neutral-400">No traveler connection requests received yet.</p>
                      </div>
                    ) : (
                      incomingRequests.map((req) => (
                        <div
                          key={req.id}
                          className="p-3 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200/70 dark:border-neutral-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-bold text-neutral-900 dark:text-white">
                                {req.travelerName}
                              </h4>
                              <span className="text-[11px] text-neutral-500">({req.travelerEmail})</span>
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                                req.status === 'accepted' ? 'bg-emerald-100 text-emerald-800' :
                                req.status === 'declined' ? 'bg-red-100 text-red-800' :
                                'bg-amber-100 text-amber-800'
                              }`}>
                                {req.status}
                              </span>
                            </div>
                            {req.destination && (
                              <p className="text-xs text-neutral-500 mt-0.5">
                                Destination: <strong>{req.destination}</strong>
                              </p>
                            )}
                          </div>

                          {req.status === 'pending' && (
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleUpdateStatus(req.id, 'accepted')}
                                className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                <span>Accept</span>
                              </button>
                              <button
                                onClick={() => handleUpdateStatus(req.id, 'declined')}
                                className="px-2.5 py-1 bg-neutral-200 hover:bg-red-100 hover:text-red-700 text-neutral-700 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                                <span>Decline</span>
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Guide Registration / Edit Form */}
              <div className="space-y-4">
                {regStatusMessage && (
                  <div className={`p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                    regStatusMessage.type === 'success'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'bg-red-50 text-red-800 border border-red-200 dark:bg-red-950/50 dark:text-red-300'
                  }`}>
                    {regStatusMessage.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                    <span>{regStatusMessage.text}</span>
                  </div>
                )}

                <form onSubmit={handleSaveGuideProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Guide Name */}
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                        Guide / Representative Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Arun Kumar"
                        value={guideFormData.name}
                        onChange={(e) => setGuideFormData({ ...guideFormData, name: e.target.value })}
                        className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-brand-500 focus:outline-none dark:text-white"
                      />
                    </div>

                    {/* Phone Number */}
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                        Contact Phone Number *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. +91 98470 12345"
                        value={guideFormData.phone}
                        onChange={(e) => setGuideFormData({ ...guideFormData, phone: e.target.value })}
                        className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-brand-500 focus:outline-none dark:text-white"
                      />
                    </div>

                    {/* Company Name */}
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                        Company / Agency Name (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Wings Travel"
                        value={guideFormData.companyName}
                        onChange={(e) => setGuideFormData({ ...guideFormData, companyName: e.target.value })}
                        className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-brand-500 focus:outline-none dark:text-white"
                      />
                    </div>

                    {/* Category */}
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                        Guide Category
                      </label>
                      <select
                        value={guideFormData.category}
                        onChange={(e) => setGuideFormData({ ...guideFormData, category: e.target.value })}
                        className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-brand-500 focus:outline-none dark:text-white"
                      >
                        {GUIDE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Locations Served (Comma separated) */}
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                      Locations Served (comma-separated destinations) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Kochi, Munnar, Vagamon, Alleppey"
                      value={guideFormData.locationsServed}
                      onChange={(e) => setGuideFormData({ ...guideFormData, locationsServed: e.target.value })}
                      className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-brand-500 focus:outline-none dark:text-white"
                    />
                    <p className="text-[10px] text-neutral-400 mt-1">
                      Travelers searching for these destinations will find your profile.
                    </p>
                  </div>

                  {/* Languages & Availability */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                        Languages Spoken (comma-separated)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. English, Tamil, Malayalam, Hindi"
                        value={guideFormData.languages}
                        onChange={(e) => setGuideFormData({ ...guideFormData, languages: e.target.value })}
                        className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-brand-500 focus:outline-none dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                        Current Availability
                      </label>
                      <select
                        value={guideFormData.availability}
                        onChange={(e) => setGuideFormData({ ...guideFormData, availability: e.target.value })}
                        className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-brand-500 focus:outline-none dark:text-white"
                      >
                        {AVAILABILITY_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                      About / Experience & Specialities
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Share details about your local expertise, certifications, tour itineraries, or customized services..."
                      value={guideFormData.description}
                      onChange={(e) => setGuideFormData({ ...guideFormData, description: e.target.value })}
                      className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-brand-500 focus:outline-none dark:text-white resize-none"
                    />
                  </div>

                  {/* Delete Guide Profile Section (When already registered) */}
                  {isRegisteredGuide && (
                    <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800">
                      {!showDeleteGuideConfirm ? (
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 bg-red-50/60 dark:bg-red-950/20 rounded-2xl border border-red-200/70 dark:border-red-900/40">
                          <div>
                            <h4 className="text-xs font-bold text-red-900 dark:text-red-300">
                              Remove Guide Profile
                            </h4>
                            <p className="text-[11px] text-red-700/80 dark:text-red-400">
                              Remove your guide listing and stop receiving traveler requests. Deletes ONLY your guide profile (your normal TripMate account remains active).
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowDeleteGuideConfirm(true)}
                            className="px-3 py-1.5 bg-white dark:bg-neutral-800 hover:bg-red-600 hover:text-white dark:hover:bg-red-600 text-red-600 dark:text-red-400 rounded-xl text-xs font-bold border border-red-200 dark:border-red-800 transition-all flex items-center gap-1.5 cursor-pointer flex-shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete Guide Profile</span>
                          </button>
                        </div>
                      ) : (
                        <div className="p-4 bg-red-100/70 dark:bg-red-950/50 rounded-2xl border border-red-300 dark:border-red-800 space-y-3">
                          <div className="flex items-start gap-2.5">
                            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="text-xs font-bold text-red-900 dark:text-red-200">
                                Confirm Guide Profile Deletion
                              </p>
                              <p className="text-[11px] text-red-800/90 dark:text-red-300/90 mt-0.5 leading-relaxed">
                                Are you sure you want to remove your guide profile? This will delete only your listing from the guide directory. Your traveler account, trips, savings, and memories will remain safe.
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setShowDeleteGuideConfirm(false)}
                              disabled={isDeletingGuide}
                              className="px-3 py-1.5 bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 rounded-xl text-xs font-bold hover:bg-neutral-100 transition-all cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={handleDeleteGuideProfile}
                              disabled={isDeletingGuide}
                              className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                              {isDeletingGuide ? (
                                <span>Deleting...</span>
                              ) : (
                                <>
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Yes, Delete Profile</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                    <button
                      type="button"
                      onClick={() => setIsGuideModalOpen(false)}
                      className="px-4 py-2 text-neutral-600 dark:text-neutral-400 text-xs font-bold hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl transition-all cursor-pointer"
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      disabled={isRegistering}
                      className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {isRegistering ? (
                        <span>Saving...</span>
                      ) : (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>{isRegisteredGuide ? 'Update Profile' : 'Register Profile'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 1: VIEW FULL GUIDE PROFILE */}
      <AnimatePresence>
        {selectedGuideForModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-neutral-900 rounded-3xl p-6 sm:p-8 max-w-xl w-full border border-neutral-200 dark:border-neutral-800 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-neutral-900 dark:text-white heading-display">
                      {selectedGuideForModal.name}
                    </h2>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      selectedGuideForModal.availability === 'Available' || selectedGuideForModal.availability === 'Accepting Bookings'
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                        : selectedGuideForModal.availability === 'Not Available'
                        ? 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
                        : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                    }`}>
                      {selectedGuideForModal.availability || 'Available'}
                    </span>
                  </div>
                  {selectedGuideForModal.companyName && (
                    <p className="text-xs font-semibold text-brand-600 dark:text-brand-400 mt-0.5">
                      {selectedGuideForModal.companyName}
                    </p>
                  )}
                </div>

                <button
                  onClick={() => setSelectedGuideForModal(null)}
                  className="p-1.5 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Rating & Category Overview */}
              <div className="p-3.5 bg-neutral-50 dark:bg-neutral-800/60 rounded-2xl flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-neutral-400 block">Category</span>
                  <span className="font-bold text-neutral-800 dark:text-neutral-200">
                    {selectedGuideForModal.category || 'General & Sightseeing'}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-neutral-400 block">Average Rating</span>
                  <div className="flex items-center gap-1 font-extrabold text-neutral-900 dark:text-white">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span>{selectedGuideForModal.averageRating ? selectedGuideForModal.averageRating.toFixed(1) : '5.0'}</span>
                    <span className="text-neutral-400 text-[11px] font-normal">
                      ({selectedGuideForModal.totalReviews || 0} reviews)
                    </span>
                  </div>
                </div>
              </div>

              {/* Bio / Description */}
              <div>
                <h4 className="text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  About & Experience
                </h4>
                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {selectedGuideForModal.description || 'Experienced travel guide certified to provide personalized regional itineraries, cultural heritage walks, and assistance.'}
                </p>
              </div>

              {/* Locations Served */}
              <div>
                <h4 className="text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Locations Served
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedGuideForModal.locationsServed?.map((loc, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200/80 dark:border-brand-900/60 rounded-lg text-xs font-medium"
                    >
                      {loc}
                    </span>
                  ))}
                </div>
              </div>

              {/* Languages */}
              <div>
                <h4 className="text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Languages Spoken
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedGuideForModal.languages?.map((lang, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 rounded-lg text-xs"
                    >
                      {lang}
                    </span>
                  ))}
                </div>
              </div>

              {/* Contact Information (Always displayed if connected or previewable) */}
              <div className="p-4 bg-brand-50/50 dark:bg-brand-950/30 rounded-2xl border border-brand-100 dark:border-brand-900/50 space-y-2">
                <h4 className="text-xs font-bold text-brand-900 dark:text-brand-300 flex items-center gap-1.5">
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Direct Contact Information</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-2 text-neutral-700 dark:text-neutral-300">
                    <Phone className="w-3.5 h-3.5 text-neutral-400" />
                    <span className="font-semibold">{selectedGuideForModal.phone || 'Available upon connection'}</span>
                  </div>
                  {selectedGuideForModal.email && (
                    <div className="flex items-center gap-2 text-neutral-700 dark:text-neutral-300">
                      <Mail className="w-3.5 h-3.5 text-neutral-400" />
                      <span className="font-semibold">{selectedGuideForModal.email}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Traveler Reviews List */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-neutral-900 dark:text-white">
                    Traveler Reviews ({selectedGuideForModal.ratings?.length || 0})
                  </h4>
                  <button
                    onClick={() => {
                      const g = selectedGuideForModal;
                      setSelectedGuideForModal(null);
                      setRatingModalGuide(g);
                    }}
                    className="text-[11px] font-bold text-brand-600 dark:text-brand-400 hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Write Review</span>
                  </button>
                </div>

                {selectedGuideForModal.ratings && selectedGuideForModal.ratings.length > 0 ? (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {selectedGuideForModal.ratings.map((r) => (
                      <div
                        key={r.id}
                        className="p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl border border-neutral-100 dark:border-neutral-800 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-neutral-800 dark:text-neutral-200">
                            {r.userName}
                          </span>
                          <div className="flex items-center text-amber-400">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3 h-3 ${i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-neutral-300 dark:text-neutral-700'}`}
                              />
                            ))}
                          </div>
                        </div>
                        {r.review && (
                          <p className="text-neutral-600 dark:text-neutral-300 text-[11px] leading-normal">
                            "{r.review}"
                          </p>
                        )}
                        <span className="text-[10px] text-neutral-400 block font-mono">
                          {new Date(r.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-neutral-400 italic">No written reviews yet. Be the first traveler to rate!</p>
                )}
              </div>

              {/* Modal Bottom Actions */}
              <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex justify-end">
                <button
                  onClick={() => setSelectedGuideForModal(null)}
                  className="px-5 py-2.5 bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: SUBMIT 1-5 STAR RATING */}
      <AnimatePresence>
        {ratingModalGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-neutral-900 rounded-3xl p-6 sm:p-8 max-w-md w-full border border-neutral-200 dark:border-neutral-800 shadow-2xl space-y-5"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-bold text-neutral-900 dark:text-white heading-display">
                    Rate Guide: {ratingModalGuide.name}
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Your rating is recorded directly on {ratingModalGuide.name}'s profile and dynamically updates their overall score.
                  </p>
                </div>
                <button
                  onClick={() => setRatingModalGuide(null)}
                  className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitRating} className="space-y-4">
                {/* 1-5 Star Selector */}
                <div className="text-center py-3 bg-neutral-50 dark:bg-neutral-800/60 rounded-2xl space-y-2">
                  <span className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block">
                    Select Your Rating
                  </span>
                  <div className="flex items-center justify-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setSelectedRatingScore(star)}
                        className="p-1 hover:scale-125 transition-transform cursor-pointer"
                      >
                        <Star
                          className={`w-8 h-8 ${
                            star <= selectedRatingScore
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-neutral-300 dark:text-neutral-700'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <span className="text-xs font-extrabold text-amber-600 dark:text-amber-400 block">
                    {selectedRatingScore} out of 5 Stars
                  </span>
                </div>

                {/* Optional Review Text */}
                <div>
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1.5">
                    Optional Review / Feedback
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Describe your experience, local knowledge, punctuality, or recommended tours..."
                    value={ratingReviewText}
                    onChange={(e) => setRatingReviewText(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-brand-500 focus:outline-none dark:text-white resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setRatingModalGuide(null)}
                    className="px-4 py-2 text-neutral-600 dark:text-neutral-400 text-xs font-bold hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingRating}
                    className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSubmittingRating ? 'Saving...' : 'Submit Rating'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
