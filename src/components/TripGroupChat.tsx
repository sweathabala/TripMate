import React, { useState, useEffect, useRef } from 'react';
import { Trip, ChatMessage, ChatLocationData } from '../types';
import { 
  Send, 
  MessageSquare, 
  Users, 
  RefreshCw, 
  AlertCircle, 
  Clock, 
  ArrowLeft,
  ShieldAlert,
  Sparkles,
  MapPin,
  Radio,
  X,
  ExternalLink,
  StopCircle,
  Navigation
} from 'lucide-react';

interface TripGroupChatProps {
  trip: Trip;
  currentUser: any;
  token?: string;
  onClose?: () => void;
  onMarkAsRead?: () => void;
}

interface SelectedMapLocation {
  senderName: string;
  latitude: number;
  longitude: number;
  isLive: boolean;
  isActive?: boolean;
  expiresAt?: string;
}

export function TripGroupChat({ trip, currentUser, token, onClose, onMarkAsRead }: TripGroupChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  
  // Location sharing states
  const [showLocationMenu, setShowLocationMenu] = useState(false);
  const [locationSharingLoading, setLocationSharingLoading] = useState(false);
  const [activeLiveSessionId, setActiveLiveSessionId] = useState<string | null>(null);
  const [liveSessionExpiresAt, setLiveSessionExpiresAt] = useState<string | null>(null);
  const [selectedMapLocation, setSelectedMapLocation] = useState<SelectedMapLocation | null>(null);

  const watchIdRef = useRef<number | null>(null);
  const expiryTimeoutRef = useRef<any>(null);
  const lastUpdateRef = useRef<number>(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const authToken = token || localStorage.getItem('tripmate_token') || '';

  const userEmail = (currentUser?.email || '').toLowerCase().trim();
  const currentMember = trip.members?.find(m => m.email.toLowerCase().trim() === userEmail);
  const isApproved = currentMember && (currentMember.approved || currentMember.role === 'organizer');
  const approvedMembersCount = trip.members?.filter(m => m.approved || m.role === 'organizer').length || 1;

  // Scroll to bottom helper
  const scrollToBottom = (smooth = true) => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
    }
  };

  // Fetch messages from backend
  const fetchMessages = async (silent = false) => {
    if (!isApproved) {
      setLoading(false);
      return;
    }
    try {
      if (!silent) setRefreshing(true);
      const res = await fetch(`/api/trips/${trip.id}/chat`, {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });

      if (!res.ok) {
        if (res.status === 403) {
          setError('Access restricted: Only approved crew members can access this chat.');
        } else {
          const data = await res.json().catch(() => ({}));
          setError(data.error || 'Failed to load chat messages.');
        }
        return;
      }

      const data = await res.json();
      const fetched: ChatMessage[] = data.messages || [];
      setMessages(fetched);
      setError(null);

      // Check if user has an ongoing active live location session
      const now = Date.now();
      const myActiveSession = fetched.find(m => 
        (m.senderEmail || '').toLowerCase().trim() === userEmail &&
        m.locationData?.type === 'live' &&
        m.locationData?.isActive &&
        m.locationData?.expiresAt &&
        new Date(m.locationData.expiresAt).getTime() > now
      );

      if (myActiveSession?.locationData?.sessionId) {
        setActiveLiveSessionId(myActiveSession.locationData.sessionId);
        setLiveSessionExpiresAt(myActiveSession.locationData.expiresAt || null);
      } else if (activeLiveSessionId) {
        // If expired on backend, clear local active state
        const stillActive = fetched.some(m => 
          m.locationData?.sessionId === activeLiveSessionId &&
          m.locationData?.isActive &&
          m.locationData?.expiresAt &&
          new Date(m.locationData.expiresAt).getTime() > now
        );
        if (!stillActive) {
          stopLocalWatcher();
        }
      }

      // Mark as read in local storage and notify parent badge
      localStorage.setItem(`tripmate_chat_last_read_${trip.id}_${userEmail}`, String(Date.now()));
      if (onMarkAsRead) {
        onMarkAsRead();
      }
    } catch (err: any) {
      if (!silent) {
        setError('Network error: Unable to connect to trip chat.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchMessages();
  }, [trip.id, isApproved]);

  // Auto-scroll when messages length increases
  useEffect(() => {
    scrollToBottom(false);
  }, [messages.length]);

  // Polling every 4 seconds when tab is active and user is approved
  useEffect(() => {
    if (!isApproved) return;
    const interval = setInterval(() => {
      fetchMessages(true);
    }, 4000);
    return () => clearInterval(interval);
  }, [trip.id, isApproved, authToken, activeLiveSessionId]);

  // Cleanup geolocation watchers on unmount
  useEffect(() => {
    return () => {
      stopLocalWatcher();
    };
  }, []);

  const stopLocalWatcher = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (expiryTimeoutRef.current) {
      clearTimeout(expiryTimeoutRef.current);
      expiryTimeoutRef.current = null;
    }
    setActiveLiveSessionId(null);
    setLiveSessionExpiresAt(null);
  };

  // Handle message send
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanText = inputText.trim();
    if (!cleanText || sending || !isApproved) return;

    setSending(true);
    setError(null);

    try {
      const res = await fetch(`/api/trips/${trip.id}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ message: cleanText })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Failed to send message. Please try again.');
        return;
      }

      const data = await res.json();
      if (data.message) {
        setMessages(prev => [...prev, data.message]);
        setInputText('');
        localStorage.setItem(`tripmate_chat_last_read_${trip.id}_${userEmail}`, String(Date.now()));
        if (onMarkAsRead) onMarkAsRead();
        setTimeout(() => scrollToBottom(true), 50);
      }
    } catch (err: any) {
      setError('Failed to deliver message. Check connection.');
    } finally {
      setSending(false);
    }
  };

  // Handle Enter to send
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Share Static (Current) Location
  const handleShareCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    setShowLocationMenu(false);
    setLocationSharingLoading(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const locationData: ChatLocationData = {
            type: 'static',
            latitude,
            longitude,
            address: `Coordinates: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
            isActive: false
          };

          const res = await fetch(`/api/trips/${trip.id}/chat`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({
              message: '📍 Shared Current Location',
              locationData
            })
          });

          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            setError(data.error || 'Failed to share location.');
            return;
          }

          const data = await res.json();
          if (data.message) {
            setMessages(prev => [...prev, data.message]);
            setTimeout(() => scrollToBottom(true), 50);
          }
        } catch (err) {
          setError('Failed to transmit location to trip chat.');
        } finally {
          setLocationSharingLoading(false);
        }
      },
      (err) => {
        setLocationSharingLoading(false);
        if (err.code === 1) {
          setError('Location access was denied. Please allow location permissions in your browser to share your position.');
        } else {
          setError('Unable to retrieve location. Please check your GPS or network.');
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
    );
  };

  // Share Temporary Live Location
  const handleStartLiveLocation = (durationMinutes: number) => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    setShowLocationMenu(false);
    setLocationSharingLoading(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000).toISOString();
          const sessionId = `live_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

          const locationData: ChatLocationData = {
            type: 'live',
            latitude,
            longitude,
            durationMinutes,
            expiresAt,
            isActive: true,
            sessionId
          };

          const res = await fetch(`/api/trips/${trip.id}/chat`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({
              message: `📍 Started sharing live location (${durationMinutes} min)`,
              locationData
            })
          });

          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            setError(data.error || 'Failed to start live location sharing.');
            return;
          }

          const data = await res.json();
          if (data.message) {
            setMessages(prev => [...prev, data.message]);
            setTimeout(() => scrollToBottom(true), 50);
          }

          // Store local active session
          setActiveLiveSessionId(sessionId);
          setLiveSessionExpiresAt(expiresAt);

          // Setup watcher to periodically stream location updates
          if (watchIdRef.current !== null) {
            navigator.geolocation.clearWatch(watchIdRef.current);
          }

          watchIdRef.current = navigator.geolocation.watchPosition(
            (watchPos) => {
              const now = Date.now();
              // Throttle updates to at most once every 10 seconds
              if (now - lastUpdateRef.current < 10000) return;
              lastUpdateRef.current = now;

              fetch(`/api/trips/${trip.id}/chat/live-location`, {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${authToken}`
                },
                body: JSON.stringify({
                  sessionId,
                  latitude: watchPos.coords.latitude,
                  longitude: watchPos.coords.longitude
                })
              }).catch(() => {});
            },
            () => {},
            { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
          );

          // Setup automatic expiration timer
          if (expiryTimeoutRef.current) {
            clearTimeout(expiryTimeoutRef.current);
          }
          expiryTimeoutRef.current = setTimeout(() => {
            handleStopLiveLocation(sessionId);
          }, durationMinutes * 60 * 1000);

        } catch (err) {
          setError('Failed to initialize live location session.');
        } finally {
          setLocationSharingLoading(false);
        }
      },
      (err) => {
        setLocationSharingLoading(false);
        if (err.code === 1) {
          setError('Location access was denied. Please allow location permissions in your browser to share live location.');
        } else {
          setError('Unable to retrieve location. Please check your GPS signal.');
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
    );
  };

  // Stop Live Location
  const handleStopLiveLocation = async (sessionIdToStop?: string) => {
    const sId = sessionIdToStop || activeLiveSessionId;
    if (!sId) return;

    try {
      await fetch(`/api/trips/${trip.id}/chat/live-location`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          sessionId: sId,
          isActive: false
        })
      });

      // Update local message list
      setMessages(prev => prev.map(m => {
        if (m.locationData?.sessionId === sId) {
          return {
            ...m,
            locationData: {
              ...m.locationData,
              isActive: false
            }
          };
        }
        return m;
      }));

      stopLocalWatcher();
    } catch (err) {
      console.error('Stop live location error:', err);
    }
  };

  // Format timestamp helper
  const formatTime = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return '';
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const formatDateLabel = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const today = new Date();
      if (date.toDateString() === today.toDateString()) return 'Today';
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    } catch {
      return '';
    }
  };

  // Avatar color generator based on email
  const getAvatarColor = (email: string) => {
    const colors = [
      'bg-orange-500 text-white',
      'bg-blue-600 text-white',
      'bg-emerald-600 text-white',
      'bg-purple-600 text-white',
      'bg-rose-500 text-white',
      'bg-amber-600 text-white',
      'bg-teal-600 text-white',
    ];
    let hash = 0;
    for (let i = 0; i < email.length; i++) {
      hash = email.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  // If user is not approved
  if (!isApproved) {
    return (
      <div className="bg-white rounded-3xl border border-neutral-200/70 p-6 md:p-8 text-center space-y-4 shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-base font-extrabold text-neutral-900">Trip Chat Restricted</h3>
          <p className="text-xs text-neutral-500 max-w-md mx-auto mt-1 leading-relaxed">
            Only approved crew members of <strong>{trip.title}</strong> can access this group discussion. 
            Once the expedition organizer approves your join request, you will be able to read and send messages here.
          </p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
          >
            Back to Trip Overview
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-neutral-200/70 overflow-hidden shadow-sm flex flex-col h-[640px] max-h-[82vh] relative">
      {/* Chat Header */}
      <div className="px-5 py-4 border-b border-neutral-100 bg-neutral-900 text-white flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-neutral-300 transition-colors cursor-pointer"
              title="Return to Expedition Hub"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div className="w-9 h-9 rounded-2xl bg-orange-500/20 border border-orange-500/40 text-orange-400 flex items-center justify-center flex-shrink-0">
            <MessageSquare className="w-4.5 h-4.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-extrabold text-white leading-tight truncate max-w-[200px] sm:max-w-xs">
                {trip.title}
              </h3>
              <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-md bg-orange-500/20 text-orange-300 border border-orange-500/30">
                CREW CHAT
              </span>
            </div>
            <p className="text-[10px] text-neutral-400 flex items-center gap-1.5 mt-0.5">
              <Users className="w-3 h-3 text-neutral-500" />
              <span>{approvedMembersCount} approved {approvedMembersCount === 1 ? 'member' : 'members'}</span>
              <span className="text-neutral-600">•</span>
              <span className="text-emerald-400 font-medium flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live Hub
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchMessages(false)}
            disabled={refreshing}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-neutral-300 transition-all cursor-pointer disabled:opacity-50"
            title="Refresh messages"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-orange-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Active Live Location Banner (If Current User is actively sharing) */}
      {activeLiveSessionId && (
        <div className="px-4 py-2.5 bg-red-500 text-white flex items-center justify-between gap-3 text-xs flex-shrink-0 animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 animate-pulse flex-shrink-0" />
            <span className="font-bold">
              You are sharing your live location with crew members
              {liveSessionExpiresAt && ` (until ${formatTime(liveSessionExpiresAt)})`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleStopLiveLocation()}
            className="px-2.5 py-1 bg-white text-red-600 font-black text-[10px] rounded-lg hover:bg-neutral-100 transition-all cursor-pointer flex items-center gap-1 shadow-xs flex-shrink-0"
          >
            <StopCircle className="w-3 h-3" />
            Stop Sharing
          </button>
        </div>
      )}

      {/* Error notification banner */}
      {error && (
        <div className="px-4 py-2.5 bg-red-50 border-b border-red-100 text-red-700 text-xs flex items-center justify-between gap-2 flex-shrink-0">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-500" />
            <span className="font-medium">{error}</span>
          </div>
          <button 
            type="button" 
            onClick={() => setError(null)} 
            className="text-red-500 hover:text-red-800 font-bold text-xs cursor-pointer px-1.5"
          >
            ×
          </button>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div 
        ref={messagesContainerRef}
        className="flex-1 p-4 md:p-5 overflow-y-auto space-y-3 bg-neutral-50/50"
      >
        {loading ? (
          <div className="flex flex-col items-center justify-center h-full text-neutral-400 space-y-2">
            <RefreshCw className="w-6 h-6 animate-spin text-orange-500" />
            <span className="text-xs font-semibold">Loading conversation...</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-6 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-neutral-800">No messages yet</p>
              <p className="text-xs text-neutral-400 mt-1 max-w-xs leading-relaxed">
                Kick off the group discussion! Share ideas, coordinates, or live locations with your crew.
              </p>
            </div>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isOwn = (msg.senderEmail || '').toLowerCase().trim() === userEmail;
            const prevMsg = index > 0 ? messages[index - 1] : null;
            const showDateHeader = !prevMsg || 
              new Date(msg.createdAt).toDateString() !== new Date(prevMsg.createdAt).toDateString();
            const showSender = !isOwn && (!prevMsg || prevMsg.senderEmail !== msg.senderEmail || showDateHeader);

            const hasLocation = Boolean(msg.locationData);
            const isLive = msg.locationData?.type === 'live';
            const isLiveActive = Boolean(
              isLive &&
              msg.locationData?.isActive &&
              msg.locationData?.expiresAt &&
              new Date(msg.locationData.expiresAt).getTime() > Date.now()
            );

            return (
              <React.Fragment key={msg.id || index}>
                {showDateHeader && (
                  <div className="flex items-center justify-center my-3">
                    <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-neutral-400 bg-white border border-neutral-200/60 px-3 py-0.5 rounded-full shadow-3xs">
                      {formatDateLabel(msg.createdAt)}
                    </span>
                  </div>
                )}

                <div className={`flex items-end gap-2 ${isOwn ? 'justify-end' : 'justify-start'}`}>
                  {/* Avatar for other members */}
                  {!isOwn && (
                    <div className="flex-shrink-0 mb-0.5">
                      {showSender ? (
                        <div 
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-extrabold font-mono shadow-2xs ${getAvatarColor(msg.senderEmail || msg.senderName)}`}
                          title={msg.senderName || msg.senderEmail}
                        >
                          {(msg.senderName || msg.senderEmail || 'U').charAt(0).toUpperCase()}
                        </div>
                      ) : (
                        <div className="w-7" />
                      )}
                    </div>
                  )}

                  {/* Message Bubble Container */}
                  <div className={`max-w-[85%] sm:max-w-[75%] space-y-1 ${isOwn ? 'items-end' : 'items-start'}`}>
                    {showSender && !isOwn && (
                      <span className="text-[10px] font-bold text-neutral-600 block pl-1">
                        {msg.senderName}
                      </span>
                    )}

                    <div
                      className={`p-3 rounded-2xl text-xs leading-relaxed break-words shadow-3xs ${
                        isOwn
                          ? 'bg-orange-500 text-white rounded-br-xs'
                          : 'bg-white text-neutral-900 border border-neutral-200/70 rounded-bl-xs'
                      }`}
                    >
                      {/* Text content */}
                      {msg.message && (
                        <p className="whitespace-pre-wrap">{msg.message}</p>
                      )}

                      {/* Location Card Component */}
                      {hasLocation && msg.locationData && (
                        <div className={`mt-2 p-3 rounded-xl border text-neutral-900 ${
                          isOwn 
                            ? 'bg-white text-neutral-900 border-orange-200 shadow-xs' 
                            : 'bg-neutral-50 text-neutral-900 border-neutral-200 shadow-xs'
                        }`}>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-1.5 text-xs font-extrabold text-neutral-900">
                              <MapPin className={`w-4 h-4 ${isLiveActive ? 'text-red-500 animate-bounce' : isLive ? 'text-neutral-400' : 'text-orange-500'}`} />
                              <span>{isLive ? (isLiveActive ? 'Live Location' : 'Live Location (Ended)') : 'Shared Location'}</span>
                            </div>

                            {isLive ? (
                              isLiveActive ? (
                                <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold border border-red-200">
                                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
                                  Active
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-neutral-200 text-neutral-600 text-[10px] font-medium">
                                  Ended
                                </span>
                              )
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 text-[10px] font-bold border border-orange-200">
                                Pin
                              </span>
                            )}
                          </div>

                          <div className="text-[11px] text-neutral-600 font-mono space-y-0.5 mb-2.5">
                            <div>Lat: {msg.locationData.latitude.toFixed(4)}, Lng: {msg.locationData.longitude.toFixed(4)}</div>
                            {isLive && msg.locationData.expiresAt && (
                              <div className="text-[10px] text-neutral-500 font-sans">
                                {isLiveActive 
                                  ? `Sharing active until ${formatTime(msg.locationData.expiresAt)}`
                                  : `Ended at ${formatTime(msg.locationData.expiresAt)}`
                                }
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-neutral-100">
                            <button
                              type="button"
                              onClick={() => setSelectedMapLocation({
                                senderName: msg.senderName,
                                latitude: msg.locationData!.latitude,
                                longitude: msg.locationData!.longitude,
                                isLive,
                                isActive: isLiveActive,
                                expiresAt: msg.locationData?.expiresAt
                              })}
                              className="px-2.5 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                            >
                              <Navigation className="w-3 h-3 text-orange-400" />
                              <span>View Map</span>
                            </button>

                            {isOwn && isLiveActive && (
                              <button
                                type="button"
                                onClick={() => handleStopLiveLocation(msg.locationData?.sessionId)}
                                className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <StopCircle className="w-3 h-3" />
                                <span>Stop Sharing</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                      
                      <div className={`flex items-center gap-1 justify-end mt-1 text-[9px] font-mono ${isOwn ? 'text-orange-200' : 'text-neutral-400'}`}>
                        <Clock className="w-2.5 h-2.5 inline" />
                        <span>{formatTime(msg.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Location Selector Menu Popover */}
      {showLocationMenu && (
        <div className="absolute bottom-16 left-4 bg-white border border-neutral-200 rounded-2xl shadow-xl p-3 z-30 w-72 space-y-2 animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-center justify-between pb-1.5 border-b border-neutral-100">
            <span className="text-xs font-extrabold text-neutral-900 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-orange-500" />
              Share Location
            </span>
            <button
              type="button"
              onClick={() => setShowLocationMenu(false)}
              className="p-1 text-neutral-400 hover:text-neutral-700 rounded-md cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleShareCurrentLocation}
            disabled={locationSharingLoading}
            className="w-full text-left p-2.5 hover:bg-neutral-50 rounded-xl transition-all cursor-pointer flex items-center gap-2.5 group"
          >
            <div className="w-7 h-7 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center flex-shrink-0 group-hover:bg-orange-500 group-hover:text-white transition-colors">
              <MapPin className="w-3.5 h-3.5" />
            </div>
            <div>
              <p className="text-xs font-bold text-neutral-800">Current Location</p>
              <p className="text-[10px] text-neutral-400">Send one-time coordinates</p>
            </div>
          </button>

          <div className="pt-1 border-t border-neutral-100">
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block px-1 mb-1">
              Temporary Live Location
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { mins: 15, label: '15m' },
                { mins: 30, label: '30m' },
                { mins: 60, label: '1h' },
              ].map(({ mins, label }) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => handleStartLiveLocation(mins)}
                  disabled={locationSharingLoading}
                  className="px-2 py-2 bg-neutral-50 hover:bg-red-50 hover:text-red-600 border border-neutral-200 hover:border-red-200 rounded-xl text-center text-xs font-bold transition-all cursor-pointer disabled:opacity-50 flex flex-col items-center gap-0.5"
                >
                  <Radio className="w-3 h-3 text-red-500" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
            <p className="text-[9px] text-neutral-400 mt-1.5 px-1 leading-tight">
              Stops automatically when time expires. Stoppable anytime.
            </p>
          </div>
        </div>
      )}

      {/* Message Input Box */}
      <form 
        onSubmit={handleSendMessage}
        className="p-3 md:p-4 bg-white border-t border-neutral-100 flex items-center gap-2 flex-shrink-0 relative"
      >
        {/* Location Button */}
        <button
          type="button"
          onClick={() => setShowLocationMenu(prev => !prev)}
          disabled={locationSharingLoading}
          className={`p-2.5 rounded-2xl border transition-all cursor-pointer flex-shrink-0 flex items-center justify-center ${
            showLocationMenu
              ? 'bg-orange-500 text-white border-orange-500 shadow-xs'
              : 'bg-neutral-50 hover:bg-neutral-100 text-neutral-600 border-neutral-200'
          }`}
          title="Share Location or Live Session"
        >
          {locationSharingLoading ? (
            <RefreshCw className="w-4 h-4 animate-spin text-orange-500" />
          ) : (
            <MapPin className="w-4 h-4 text-orange-500" />
          )}
        </button>

        <textarea
          rows={1}
          placeholder="Type a message to the crew... (Press Enter to send)"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={sending}
          className="flex-1 px-4 py-2.5 bg-neutral-50 border border-neutral-200 rounded-2xl text-xs text-neutral-900 placeholder:text-neutral-400 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-orange-500 resize-none max-h-24 font-medium transition-all"
        />

        <button
          type="submit"
          disabled={!inputText.trim() || sending}
          className="px-4 py-2.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-40 text-white font-bold rounded-2xl text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer disabled:cursor-not-allowed flex-shrink-0"
          title="Send Message"
        >
          {sending ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Send</span>
            </>
          )}
        </button>
      </form>

      {/* Map View Modal */}
      {selectedMapLocation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-neutral-200 shadow-2xl max-w-lg w-full overflow-hidden flex flex-col max-h-[85vh]">
            {/* Header */}
            <div className="px-5 py-4 bg-neutral-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-orange-500/20 border border-orange-500/40 text-orange-400 flex items-center justify-center">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-white leading-tight">
                    {selectedMapLocation.senderName}&apos;s Location
                  </h4>
                  <p className="text-[10px] text-neutral-400 font-mono mt-0.5">
                    {selectedMapLocation.latitude.toFixed(5)}, {selectedMapLocation.longitude.toFixed(5)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {selectedMapLocation.isLive && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    selectedMapLocation.isActive 
                      ? 'bg-red-500/20 text-red-300 border border-red-500/30 flex items-center gap-1'
                      : 'bg-neutral-800 text-neutral-400'
                  }`}>
                    {selectedMapLocation.isActive && <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-ping" />}
                    {selectedMapLocation.isActive ? 'Live' : 'Ended'}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedMapLocation(null)}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-neutral-300 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Map Frame */}
            <div className="relative w-full h-72 sm:h-80 bg-neutral-100">
              <iframe
                title="Shared Location Map"
                className="w-full h-full border-0"
                loading="lazy"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${selectedMapLocation.longitude - 0.008}%2C${selectedMapLocation.latitude - 0.006}%2C${selectedMapLocation.longitude + 0.008}%2C${selectedMapLocation.latitude + 0.006}&layer=mapnik&marker=${selectedMapLocation.latitude}%2C${selectedMapLocation.longitude}`}
              />
            </div>

            {/* Footer Actions */}
            <div className="p-4 bg-neutral-50 border-t border-neutral-200/80 flex items-center justify-between gap-3">
              <div className="text-[11px] text-neutral-500">
                {selectedMapLocation.expiresAt ? (
                  <span>Sharing duration ends at {formatTime(selectedMapLocation.expiresAt)}</span>
                ) : (
                  <span>Static coordinate snapshot</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={`https://www.google.com/maps?q=${selectedMapLocation.latitude},${selectedMapLocation.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-white hover:bg-neutral-100 border border-neutral-200 text-neutral-700 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-neutral-500" />
                  <span>Google Maps</span>
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedMapLocation(null)}
                  className="px-3.5 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
