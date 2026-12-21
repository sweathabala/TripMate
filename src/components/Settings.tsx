/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User as UserIcon, Shield, Bell, Compass, HelpCircle, Info, Database,
  Sun, Moon, Monitor, Camera, Lock, Check, AlertCircle, RefreshCw,
  Smartphone, Trash2, Mail, ExternalLink, ChevronDown, Search, Send,
  Sliders, Star, Sparkles, LogOut, Laptop, Globe, LaptopIcon, Upload, Scissors
} from 'lucide-react';
import { User, TravelPreferences, CURRENCIES } from '../types';

interface SettingsProps {
  token: string;
  user: User;
  onUserUpdated: (updatedUser: User) => void;
  onSignOut: () => void;
  onNavigate?: (view: string) => void;
  onBack?: () => void;
}

const LANGUAGES = [
  { id: 'en', name: 'English 🇺🇸' },
  { id: 'es', name: 'Español 🇪🇸' },
  { id: 'fr', name: 'Français 🇫🇷' },
  { id: 'de', name: 'Deutsch 🇩🇪' },
  { id: 'ja', name: '日本語 🇯🇵' },
  { id: 'zh', name: '中文 🇨🇳' }
];

const FAQS = [
  { 
    q: 'How does TripMate AI construct travel budgets?', 
    a: 'TripMate AI tracks standard lodging, transportation, meals, and activities costs by scanning historic user transactions and destination-specific indices to generate an optimal daily target baseline.' 
  },
  { 
    q: 'Can I coordinate trips in collaborative group mode offline?', 
    a: 'Yes! While trip creation and invites require a network socket, your current checklist, packing list, and basic itinerary are securely cached locally on your device for seamless offline consultation.' 
  },
  { 
    q: 'What makes document uploads secure?', 
    a: 'All files are handled through secure SSL channels, hashed on ingestion, and stored inside private sandbox folders. Documents are never public unless explicitly flagged for sharing with trusted trip members.' 
  },
  { 
    q: 'How are currency conversions and expenses split?', 
    a: 'The system computes split coefficients dynamically using real-time foreign currency rates. Split models support equal divisions, weight-based scaling, or manual contribution caps.' 
  },
  {
    q: 'How do I generate an AI memory reel?',
    a: 'When you log 2 or more scrapbook photo or video memories in a trip and mark it completed, our AI processor analyzes the dates, locations, and descriptions to compile an emotional cinematic narrative sequence.'
  }
];

export default function Settings({ token, user, onUserUpdated, onSignOut }: SettingsProps) {
  // Navigation Sidebar Tabs
  const [activeTab, setActiveTab] = useState<'account' | 'language' | 'theme' | 'notifications' | 'privacy' | 'storage' | 'support' | 'about'>('account');

  // Account Settings States
  const [name, setName] = useState(user.name || '');
  const [email, setEmail] = useState(user.email || '');
  const [avatarPreview, setAvatarPreview] = useState(user.profilePhoto || '');
  
  // Camera & Cropping States
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [rawImage, setRawImage] = useState<string>(''); // original selected image (data URL)
  const [isCropOpen, setIsCropOpen] = useState(false);
  
  // Crop adjustments
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const imgRef = React.useRef<HTMLImageElement>(null);

  // Password States
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordStrength, setPasswordStrength] = useState(0);

  // Travel Preferences States
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>((user.travelPreferences?.theme as any) || 'light');
  const [languagePreference, setLanguagePreference] = useState(user.travelPreferences?.language || 'en');
  const [currencyPreference, setCurrencyPreference] = useState(user.travelPreferences?.currency || 'USD');

  // Notification States
  const [pushNotifications, setPushNotifications] = useState(user.travelPreferences?.pushNotifications !== false);
  const [emailNotifications, setEmailNotifications] = useState(user.travelPreferences?.emailNotifications !== false);
  const [tripReminders, setTripReminders] = useState(user.travelPreferences?.tripReminders !== false);
  const [savingsReminders, setSavingsReminders] = useState(user.travelPreferences?.savingsReminders !== false);

  // Privacy & 2FA States
  const [isTwoFactorEnabled, setIsTwoFactorEnabled] = useState(user.twoFactorEnabled === true);
  const [showTwoFactorModal, setShowTwoFactorModal] = useState(false);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaSecret] = useState('N5XW 4Y3M O4XX K33Z');
  const [mfaError, setMfaError] = useState('');
  const [mfaSuccess, setMfaSuccess] = useState(false);
  const [activeDevices, setActiveDevices] = useState<Array<{
    id: string;
    browser: string;
    os: string;
    ip: string;
    location: string;
    current: boolean;
    date: string;
    lastActive?: string;
  }>>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);
  const [isLoggingOutOthers, setIsLoggingOutOthers] = useState(false);

  // Cache & Storage States
  const [storageUsage, setStorageUsage] = useState({
    photos: 0, // GB
    videos: 0, // GB
    documents: 0, // GB
    total: 10.0, // Limit GB
    totalUsed: 0,
    photosBytes: 0,
    videosBytes: 0,
    documentsBytes: 0,
    totalBytes: 0
  });
  const [isLoadingStorage, setIsLoadingStorage] = useState(false);
  const [isClearingCache, setIsClearingCache] = useState(false);
  const [cacheClearSuccess, setCacheClearSuccess] = useState(false);

  // Help & FAQ states
  const [faqSearch, setFaqSearch] = useState('');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  // Support Form states
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportSending, setSupportSending] = useState(false);
  const [supportSent, setSupportSent] = useState(false);

  // Global UX Feedback toasts/messages
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [preferencesSuccess, setPreferencesSuccess] = useState(false);

  // Track password strength
  useEffect(() => {
    if (!newPassword) {
      setPasswordStrength(0);
      return;
    }
    let strength = 0;
    if (newPassword.length >= 8) strength += 25;
    if (/[A-Z]/.test(newPassword)) strength += 25;
    if (/[0-9]/.test(newPassword)) strength += 25;
    if (/[^A-Za-z0-9]/.test(newPassword)) strength += 25;
    setPasswordStrength(strength);
  }, [newPassword]);

  // Theme Sync on mount & update
  useEffect(() => {
    applyThemeClass(theme);
  }, [theme]);

  // Synchronise state with user prop when it updates
  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setAvatarPreview(user.profilePhoto || '');
      setIsTwoFactorEnabled(user.twoFactorEnabled === true);
      
      if (user.travelPreferences) {
        setTheme((user.travelPreferences.theme as any) || 'light');
        setLanguagePreference(user.travelPreferences.language || 'en');
        setCurrencyPreference(user.travelPreferences.currency || 'USD');
        setPushNotifications(user.travelPreferences.pushNotifications !== false);
        setEmailNotifications(user.travelPreferences.emailNotifications !== false);
        setTripReminders(user.travelPreferences.tripReminders !== false);
        setSavingsReminders(user.travelPreferences.savingsReminders !== false);
      }
    }
  }, [user]);

  const applyThemeClass = (targetTheme: 'light' | 'dark' | 'system') => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');

    if (targetTheme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      root.classList.add(systemTheme);
    } else {
      root.classList.add(targetTheme);
    }
  };

  // Photo Handling Operations
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setRawImage(reader.result);
          setZoom(1);
          setOffset({ x: 0, y: 0 });
          setIsCropOpen(true);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const startCamera = async () => {
    setProfileError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 640 }, facingMode: 'user' }
      });
      setCameraStream(stream);
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch (err) {
      console.error('Camera access error:', err);
      setProfileError('Failed to access camera. Please make sure camera permission is granted.');
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setCameraActive(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const video = videoRef.current;
        const size = Math.min(video.videoWidth, video.videoHeight);
        const startX = (video.videoWidth - size) / 2;
        const startY = (video.videoHeight - size) / 2;
        ctx.drawImage(video, startX, startY, size, size, 0, 0, 480, 480);
        
        const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
        stopCamera();
        setRawImage(dataUrl);
        setZoom(1);
        setOffset({ x: 0, y: 0 });
        setIsCropOpen(true);
      }
    }
  };

  const handleDragStart = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    setIsDragging(true);
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    setDragStart({ x: clientX - offset.x, y: clientY - offset.y });
  };

  const handleDragMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDragging) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    setOffset({
      x: clientX - dragStart.x,
      y: clientY - dragStart.y
    });
  };

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  const applyCrop = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx && imgRef.current) {
      ctx.clearRect(0, 0, 256, 256);
      
      const imageElement = imgRef.current;
      const viewportSize = 208; // screen circular size
      const scaleRatio = 256 / viewportSize;
      
      ctx.save();
      ctx.translate(128, 128);
      ctx.translate(offset.x * scaleRatio, offset.y * scaleRatio);
      ctx.scale(zoom, zoom);
      
      const containerSize = 288;
      const imgAspect = imageElement.naturalWidth / imageElement.naturalHeight;
      let renderWidth = containerSize;
      let renderHeight = containerSize;
      
      if (imgAspect > 1) {
        renderHeight = containerSize;
        renderWidth = containerSize * imgAspect;
      } else {
        renderWidth = containerSize;
        renderHeight = containerSize / imgAspect;
      }
      
      const drawWidth = renderWidth * scaleRatio;
      const drawHeight = renderHeight * scaleRatio;
      
      ctx.drawImage(imageElement, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
      ctx.restore();
      
      const croppedDataUrl = canvas.toDataURL('image/jpeg', 0.9);
      setAvatarPreview(croppedDataUrl);
      setIsCropOpen(false);
    }
  };

  // 1. Save Profile Details
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSuccess(false);
    setProfileError('');

    if (!name.trim()) {
      setProfileError('Name field cannot be left blank.');
      return;
    }

    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name, email, profilePhoto: avatarPreview })
      });

      if (res.ok) {
        const data = await res.json();
        onUserUpdated(data.user);
        // Sync local storage
        localStorage.setItem('tripmate_user', JSON.stringify(data.user));
        setProfileSuccess(true);
        setTimeout(() => setProfileSuccess(false), 4000);
      } else {
        const err = await res.json();
        setProfileError(err.error || 'Failed to update user profile.');
      }
    } catch (e) {
      console.error(e);
      setProfileError('A network error occurred. Please try again.');
    }
  };

  // 2. Change Password
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordSuccess(false);
    setPasswordError('');

    if (!oldPassword || !newPassword || !confirmPassword) {
      setPasswordError('Please fill out all password fields.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.');
      return;
    }

    try {
      const res = await fetch('/api/auth/password', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ oldPassword, newPassword })
      });

      if (res.ok) {
        setPasswordSuccess(true);
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => setPasswordSuccess(false), 4000);
      } else {
        const err = await res.json();
        setPasswordError(err.error || 'Failed to update password. Verify current password.');
      }
    } catch (e) {
      console.error(e);
      setPasswordError('Network error. Check your connection.');
    }
  };

  // 3. Save Travel & Notification Preferences
  const handleSavePreferences = async (customPrefs?: any) => {
    setPreferencesSuccess(false);

    // Merge actual preferences state
    const prefs: TravelPreferences = {
      theme,
      language: languagePreference,
      currency: currencyPreference,
      pushNotifications,
      emailNotifications,
      tripReminders,
      savingsReminders,
      ...(customPrefs || {})
    };

    try {
      const res = await fetch('/api/auth/preferences', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ travelPreferences: prefs })
      });

      if (res.ok) {
        const data = await res.json();
        onUserUpdated(data.user);
        localStorage.setItem('tripmate_user', JSON.stringify(data.user));
        setPreferencesSuccess(true);
        setTimeout(() => setPreferencesSuccess(false), 3000);
      }
    } catch (e) {
      console.error('Failed saving preferences:', e);
    }
  };

  // Save on switch toggling immediately
  const toggleNotifications = async (type: 'push' | 'email' | 'trip' | 'savings') => {
    let nextPush = pushNotifications;
    let nextEmail = emailNotifications;
    let nextTrip = tripReminders;
    let nextSavings = savingsReminders;

    if (type === 'push') {
      nextPush = !pushNotifications;
      setPushNotifications(nextPush);
    } else if (type === 'email') {
      nextEmail = !emailNotifications;
      setEmailNotifications(nextEmail);
    } else if (type === 'trip') {
      nextTrip = !tripReminders;
      setTripReminders(nextTrip);
    } else if (type === 'savings') {
      nextSavings = !savingsReminders;
      setSavingsReminders(nextSavings);
    }

    // Trigger save
    setTimeout(() => {
      handleSavePreferences({
        pushNotifications: nextPush,
        emailNotifications: nextEmail,
        tripReminders: nextTrip,
        savingsReminders: nextSavings
      });
    }, 50);
  };

  // 4. Two-Factor Verification Toggle
  const handleVerifyMfaCode = async () => {
    setMfaError('');
    setMfaSuccess(false);

    if (mfaCode.length !== 6 || isNaN(Number(mfaCode))) {
      setMfaError('Please enter a valid 6-digit verification code.');
      return;
    }

    // Simulate validation
    if (mfaCode === '123456' || mfaCode === '999999' || mfaCode.startsWith('7')) {
      try {
        const res = await fetch('/api/auth/2fa', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ enabled: true, secret: mfaSecret })
        });

        if (res.ok) {
          const data = await res.json();
          onUserUpdated(data.user);
          localStorage.setItem('tripmate_user', JSON.stringify(data.user));
          setIsTwoFactorEnabled(true);
          setMfaSuccess(true);
          setMfaCode('');
          setTimeout(() => {
            setShowTwoFactorModal(false);
            setMfaSuccess(false);
          }, 2000);
        }
      } catch (e) {
        setMfaError('A network error occurred. Please try again.');
      }
    } else {
      setMfaError('Verification code invalid. Hint: Try "123456" for demo approval!');
    }
  };

  const handleDisableMfa = async () => {
    try {
      const res = await fetch('/api/auth/2fa', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ enabled: false, secret: '' })
      });

      if (res.ok) {
        const data = await res.json();
        onUserUpdated(data.user);
        localStorage.setItem('tripmate_user', JSON.stringify(data.user));
        setIsTwoFactorEnabled(false);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Format storage size into readable KB/MB/GB
  const formatStorageSize = (gb: number, bytes?: number) => {
    if (bytes !== undefined && bytes > 0) {
      if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
      } else if (bytes < 1024 * 1024 * 1024) {
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
      } else {
        return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
      }
    }
    if (gb <= 0) return '0.00 GB';
    if (gb < 0.01) return '< 0.01 GB';
    return `${gb.toFixed(2)} GB`;
  };

  // Fetch active sessions for the authenticated user
  const fetchSessions = async () => {
    if (!token) return;
    setIsLoadingSessions(true);
    try {
      const res = await fetch('/api/auth/sessions', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.sessions)) {
          setActiveDevices(data.sessions);
        }
      }
    } catch (err) {
      console.error('Failed to load active sessions:', err);
    } finally {
      setIsLoadingSessions(false);
    }
  };

  // Fetch genuine storage breakdown
  const fetchStorage = async () => {
    if (!token) return;
    setIsLoadingStorage(true);
    try {
      const res = await fetch('/api/user/storage', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.storage) {
          setStorageUsage(data.storage);
        }
      }
    } catch (err) {
      console.error('Failed to load storage quota:', err);
    } finally {
      setIsLoadingStorage(false);
    }
  };

  useEffect(() => {
    fetchSessions();
    fetchStorage();
  }, [token]);

  useEffect(() => {
    if (activeTab === 'privacy') {
      fetchSessions();
    } else if (activeTab === 'storage') {
      fetchStorage();
    }
  }, [activeTab]);

  // 5. Revoke active device session
  const handleRevokeDevice = async (deviceId: string) => {
    try {
      const res = await fetch(`/api/auth/sessions/${encodeURIComponent(deviceId)}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.isCurrent) {
          onSignOut();
        } else {
          setActiveDevices(prev => prev.filter(d => d.id !== deviceId));
        }
      }
    } catch (e) {
      console.error('Revoke session error:', e);
    }
  };

  // 6. Logout from all other devices
  const handleLogoutOtherDevices = async () => {
    setIsLoggingOutOthers(true);
    try {
      const res = await fetch('/api/auth/sessions/logout-other', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        setActiveDevices(prev => prev.filter(d => d.current));
      }
    } catch (e) {
      console.error('Logout other devices error:', e);
    } finally {
      setIsLoggingOutOthers(false);
    }
  };

  // 7. Sign out everywhere
  const handleSignOutEverywhere = async () => {
    try {
      await fetch('/api/auth/sessions/logout-all', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
    } catch (e) {
      console.error('Logout all error:', e);
    }
    onSignOut();
  };

  // 8. Storage Purge Cache
  const handleClearCache = async () => {
    setIsClearingCache(true);
    setCacheClearSuccess(false);

    try {
      const res = await fetch('/api/user/clear-cache', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.storage) {
          setStorageUsage(data.storage);
        }
        setCacheClearSuccess(true);
        setTimeout(() => setCacheClearSuccess(false), 4000);
      }
    } catch (e) {
      console.error('Clear cache error:', e);
    } finally {
      setIsClearingCache(false);
    }
  };

  // 9. Contact Support submit
  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportSubject || !supportMessage) return;

    setSupportSending(true);
    setSupportSent(false);

    setTimeout(() => {
      setSupportSending(false);
      setSupportSent(true);
      setSupportSubject('');
      setSupportMessage('');
      setTimeout(() => setSupportSent(false), 5000);
    }, 1500);
  };

  // Filter FAQs based on query
  const filteredFaqs = FAQS.filter(f => 
    f.q.toLowerCase().includes(faqSearch.toLowerCase()) || 
    f.a.toLowerCase().includes(faqSearch.toLowerCase())
  );

  const totalUsedStorageVal = storageUsage.totalUsed !== undefined
    ? storageUsage.totalUsed
    : Number((storageUsage.photos + storageUsage.videos + storageUsage.documents).toFixed(4));
  const totalUsedBytesVal = storageUsage.totalBytes !== undefined
    ? storageUsage.totalBytes
    : (storageUsage.photosBytes || 0) + (storageUsage.videosBytes || 0) + (storageUsage.documentsBytes || 0);
  const totalUsedStorageDisplay = formatStorageSize(totalUsedStorageVal, totalUsedBytesVal);
  const storagePercentage = Math.min(100, Math.round((totalUsedStorageVal / (storageUsage.total || 10.0)) * 100));

  return (
    <div className="w-full max-w-5xl mx-auto py-8 px-4 sm:px-6 space-y-8 text-neutral-800 dark:text-neutral-200">
      
      {/* 1. Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 bg-white dark:bg-neutral-900 border border-neutral-150 dark:border-neutral-800 rounded-3xl p-6 shadow-xs relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-brand-500 rounded-full blur-3xl opacity-5 pointer-events-none" />
        <div className="space-y-1.5 z-10">
          <h2 className="text-2xl font-black text-neutral-900 dark:text-white heading-display flex items-center gap-2">
            <Sliders className="w-6 h-6 text-brand-500" />
            Account & App Preferences
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Configure biometric profiles, notification channels, storage allocation, security parameters, and themes.
          </p>
        </div>
        
        {/* Sync feedback indicator */}
        <div className="flex items-center gap-2.5 bg-neutral-50 dark:bg-neutral-850 px-4.5 py-2.5 rounded-2xl border border-neutral-150 dark:border-neutral-800 shrink-0">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <div className="flex flex-col text-left">
            <span className="text-[10px] font-mono text-neutral-400 font-bold uppercase tracking-wider">Cloud Engine</span>
            <span className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300">Synchronized ✓</span>
          </div>
        </div>
      </div>

      {/* 2. Main Two-Column Layout */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        
        {/* Left Navigation Sidebar */}
        <div className="md:col-span-1 space-y-2">
          
          {/* Sidebar Tabs wrapper */}
          <div className="flex md:flex-col gap-1.5 overflow-x-auto pb-3 md:pb-0 scrollbar-none select-none">
            {[
              { id: 'account', label: 'Account Profile', icon: UserIcon },
              { id: 'language', label: 'Language & Currency', icon: Globe },
              { id: 'theme', label: 'Theme Selection', icon: Sun },
              { id: 'notifications', label: 'Notifications', icon: Bell },
              { id: 'privacy', label: 'Privacy & Security', icon: Shield },
              { id: 'storage', label: 'Storage Usage', icon: Database },
              { id: 'support', label: 'Help & Concierge', icon: HelpCircle },
              { id: 'about', label: 'About App', icon: Info }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id as any);
                    setProfileSuccess(false);
                    setPasswordSuccess(false);
                    setPreferencesSuccess(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                    activeTab === tab.id 
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 shadow-sm' 
                      : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-850/60'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="hidden md:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Quick Sign Out Box */}
          <div className="hidden md:block pt-6 border-t border-neutral-150 dark:border-neutral-800">
            <button
              onClick={onSignOut}
              className="w-full flex items-center gap-2 px-4 py-3 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-950/30 text-red-600 dark:text-red-400 text-xs font-bold rounded-2xl transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out Securely
            </button>
          </div>
        </div>

        {/* Right Tab Content Card */}
        <div className="md:col-span-3 bg-white dark:bg-neutral-900 border border-neutral-150 dark:border-neutral-800 rounded-3xl shadow-xs overflow-hidden">
          
          <div className="p-6 md:p-8 space-y-8">
            <AnimatePresence mode="wait">
              
              {/* === TAB 1: ACCOUNT PROFILE === */}
              {activeTab === 'account' && (
                <motion.div
                  key="account"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  <div className="space-y-1 border-b border-neutral-100 dark:border-neutral-850 pb-4">
                    <h3 className="text-lg font-black text-neutral-900 dark:text-white heading-display">
                      Account Settings
                    </h3>
                    <p className="text-xs text-neutral-400">
                      Manage passport names, security credentials, and identity photographs.
                    </p>
                  </div>

                  <form onSubmit={handleSaveProfile} className="space-y-6">
                    {profileSuccess && (
                      <div className="p-4 bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-250 dark:border-emerald-800 text-emerald-700 dark:text-emerald-350 text-xs font-bold rounded-2xl flex items-center gap-2">
                        <Check className="w-4 h-4 shrink-0" />
                        Profile properties synchronized successfully to the central cluster.
                      </div>
                    )}
                    {profileError && (
                      <div className="p-4 bg-red-50 dark:bg-red-950/35 border border-red-250 dark:border-red-800 text-red-700 dark:text-red-350 text-xs font-bold rounded-2xl flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        {profileError}
                      </div>
                    )}

                    {/* Profile Photo selector */}
                    <div className="space-y-4">
                      <label className="block text-[11px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
                        Profile Photo & Biometric Identity
                      </label>
                      
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 p-4 bg-neutral-50/50 dark:bg-neutral-850/30 rounded-2xl border border-neutral-150 dark:border-neutral-800">
                        {/* Avatar preview circle */}
                        <div className="relative group">
                          {avatarPreview ? (
                            <img 
                              src={avatarPreview} 
                              alt="Avatar Preview" 
                              className="w-24 h-24 rounded-full object-cover border-4 border-white dark:border-neutral-800 shadow-md"
                            />
                          ) : (
                            <div className="w-24 h-24 rounded-full bg-linear-to-br from-brand-400 to-brand-600 text-white flex items-center justify-center font-black text-3xl shadow-md border-4 border-white dark:border-neutral-800 animate-fade-in">
                              {name ? name.charAt(0).toUpperCase() : 'U'}
                            </div>
                          )}
                          <div className="absolute bottom-1 right-1 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 p-2 rounded-full border border-neutral-200 shadow-md">
                            <Camera className="w-3.5 h-3.5" />
                          </div>
                        </div>

                        {/* Control buttons */}
                        <div className="space-y-3 flex-1">
                          <div className="flex flex-wrap gap-2.5">
                            {/* Hidden file input for gallery selection */}
                            <input
                              type="file"
                              ref={fileInputRef}
                              onChange={handleFileChange}
                              accept="image/*"
                              className="hidden"
                            />
                            
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="px-4 py-2.5 bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 hover:bg-neutral-850 dark:hover:bg-neutral-100 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shadow-xs"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              Choose from Gallery
                            </button>

                            <button
                              type="button"
                              onClick={startCamera}
                              className="px-4 py-2.5 bg-white dark:bg-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-750 text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shadow-xs"
                            >
                              <Camera className="w-3.5 h-3.5" />
                              Take Photo
                            </button>

                            {avatarPreview && (
                              <button
                                type="button"
                                onClick={() => setAvatarPreview('')}
                                className="px-3 py-2.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/20 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Remove Photo
                              </button>
                            )}
                          </div>
                          
                          <p className="text-[11px] text-neutral-400 leading-normal font-medium">
                            Upload a JPEG/PNG photo or take one instantly with your camera. Face should be centered and well-lit.
                          </p>
                        </div>
                      </div>

                      {/* Camera Capture Modal */}
                      <AnimatePresence>
                        {cameraActive && (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4"
                          >
                            <motion.div
                              initial={{ scale: 0.95, y: 20 }}
                              animate={{ scale: 1, y: 0 }}
                              exit={{ scale: 0.95, y: 20 }}
                              className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 w-full max-w-md text-center space-y-6 shadow-2xl text-white"
                            >
                              <div className="space-y-1.5">
                                <h4 className="text-base font-black heading-display flex items-center justify-center gap-2">
                                  <Camera className="w-5 h-5 text-brand-500 animate-pulse" />
                                  Capture Biometric Photo
                                </h4>
                                <p className="text-xs text-neutral-400">
                                  Center your face in the circular viewport below.
                                </p>
                              </div>

                              {/* Camera Feed Viewport */}
                              <div className="relative w-72 h-72 rounded-full overflow-hidden border-4 border-brand-500/30 mx-auto shadow-inner bg-black flex items-center justify-center">
                                <video
                                  ref={videoRef}
                                  autoPlay
                                  playsInline
                                  className="w-full h-full object-cover scale-x-[-1]"
                                />
                                {/* Circular overlay guide */}
                                <div className="absolute inset-0 border-2 border-dashed border-white/50 rounded-full pointer-events-none animate-[pulse_2s_infinite]" />
                              </div>

                              <div className="flex justify-center gap-3">
                                <button
                                  type="button"
                                  onClick={stopCamera}
                                  className="px-5 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-xl text-xs font-bold transition cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={capturePhoto}
                                  className="px-6 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shadow-md"
                                >
                                  <Camera className="w-4 h-4" />
                                  Capture Photo
                                </button>
                              </div>
                            </motion.div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Crop Image Modal */}
                      <AnimatePresence>
                        {isCropOpen && (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4"
                          >
                            <motion.div
                              initial={{ scale: 0.95, y: 20 }}
                              animate={{ scale: 1, y: 0 }}
                              exit={{ scale: 0.95, y: 20 }}
                              className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 w-full max-w-md text-center space-y-6 shadow-2xl text-white"
                            >
                              <div className="space-y-1.5">
                                <h4 className="text-base font-black heading-display flex items-center justify-center gap-2">
                                  <Scissors className="w-5 h-5 text-brand-500" />
                                  Adjust and Crop Photo
                                </h4>
                                <p className="text-xs text-neutral-400">
                                  Drag image to position, slide to zoom.
                                </p>
                              </div>

                              {/* Styled cropper viewport */}
                              <div className="relative w-72 h-72 rounded-2xl overflow-hidden bg-neutral-950 border border-neutral-800 mx-auto flex items-center justify-center select-none cursor-move">
                                {/* Circular cropping mask */}
                                <div className="absolute w-52 h-52 rounded-full border-2 border-white/80 z-10 pointer-events-none shadow-[0_0_0_999px_rgba(0,0,0,0.65)]" />
                                
                                {rawImage && (
                                  <img
                                    ref={imgRef}
                                    src={rawImage}
                                    alt="Raw selection"
                                    draggable={false}
                                    onMouseDown={handleDragStart}
                                    onMouseMove={handleDragMove}
                                    onMouseUp={handleDragEnd}
                                    onMouseLeave={handleDragEnd}
                                    onTouchStart={handleDragStart}
                                    onTouchMove={handleDragMove}
                                    onTouchEnd={handleDragEnd}
                                    className="max-w-none transition-transform duration-75 select-none"
                                    style={{
                                      transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                                      cursor: isDragging ? 'grabbing' : 'grab'
                                    }}
                                  />
                                )}
                              </div>

                              {/* Zoom Slider */}
                              <div className="space-y-2 max-w-xs mx-auto">
                                <div className="flex justify-between text-[11px] font-mono text-neutral-400">
                                  <span>Zoom level</span>
                                  <span>{Math.round(zoom * 100)}%</span>
                                </div>
                                <input
                                  type="range"
                                  min="1"
                                  max="3"
                                  step="0.05"
                                  value={zoom}
                                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                                  className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-brand-500"
                                />
                              </div>

                              <div className="flex justify-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => setIsCropOpen(false)}
                                  className="px-5 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-xl text-xs font-bold transition cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={applyCrop}
                                  className="px-6 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shadow-md"
                                >
                                  <Check className="w-4 h-4" />
                                  Apply Crop
                                </button>
                              </div>
                            </motion.div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Profile Fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
                          Full Legal Name
                        </label>
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Your legal passport name"
                          className="w-full bg-neutral-50 dark:bg-neutral-850 border border-neutral-200 dark:border-neutral-750 rounded-2xl py-3 px-4 text-xs focus:ring-1 focus:ring-brand-500 focus:bg-white dark:focus:bg-neutral-800 outline-hidden font-semibold text-neutral-800 dark:text-neutral-100"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
                          Email Address
                        </label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="traveler@example.com"
                          className="w-full bg-neutral-50 dark:bg-neutral-850 border border-neutral-200 dark:border-neutral-750 rounded-2xl py-3 px-4 text-xs focus:ring-1 focus:ring-brand-500 focus:bg-white dark:focus:bg-neutral-800 outline-hidden font-semibold text-neutral-850 dark:text-neutral-150"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-2 border-t border-neutral-100 dark:border-neutral-850">
                      <button
                        type="submit"
                        className="px-5 py-3 bg-brand-500 hover:bg-brand-600 active:scale-95 text-white text-xs font-bold rounded-2xl shadow-md transition cursor-pointer"
                      >
                        Save Profile Details
                      </button>
                    </div>
                  </form>

                  {/* Password Modification Form */}
                  <div className="pt-8 border-t border-neutral-150 dark:border-neutral-800 space-y-6">
                    <div className="space-y-1">
                      <h4 className="text-sm font-black text-neutral-900 dark:text-white uppercase tracking-wider font-mono">
                        Security Passport (Change Password)
                      </h4>
                      <p className="text-xs text-neutral-400">
                        Alter account authentication credentials securely. Strong passwords shield personal itineraries.
                      </p>
                    </div>

                    <form onSubmit={handleChangePassword} className="space-y-5">
                      {passwordSuccess && (
                        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-250 dark:border-emerald-800 text-emerald-700 dark:text-emerald-350 text-xs font-bold rounded-2xl flex items-center gap-2">
                          <Check className="w-4 h-4 shrink-0" />
                          Password successfully modified and updated on all servers.
                        </div>
                      )}
                      {passwordError && (
                        <div className="p-4 bg-red-50 dark:bg-red-950/35 border border-red-250 dark:border-red-800 text-red-700 dark:text-red-350 text-xs font-bold rounded-2xl flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          {passwordError}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                          <label className="block text-[11px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
                            Current Password
                          </label>
                          <input
                            type="password"
                            value={oldPassword}
                            onChange={(e) => setOldPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full bg-neutral-50 dark:bg-neutral-850 border border-neutral-200 dark:border-neutral-750 rounded-2xl py-3 px-4 text-xs focus:ring-1 focus:ring-brand-500 outline-hidden font-mono"
                          />
                        </div>

                        <div className="space-y-1.5 relative">
                          <label className="block text-[11px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
                            New Password
                          </label>
                          <input
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="At least 8 chars"
                            className="w-full bg-neutral-50 dark:bg-neutral-850 border border-neutral-200 dark:border-neutral-750 rounded-2xl py-3 px-4 text-xs focus:ring-1 focus:ring-brand-500 outline-hidden font-mono"
                          />

                          {/* Interactive password strength indicator */}
                          {newPassword && (
                            <div className="absolute left-4 -bottom-1.5 right-4 h-1 rounded-full overflow-hidden bg-neutral-100 dark:bg-neutral-800 flex">
                              <div 
                                className={`h-full transition-all duration-300 ${
                                  passwordStrength <= 25 ? 'bg-red-500' :
                                  passwordStrength <= 50 ? 'bg-amber-500' :
                                  passwordStrength <= 75 ? 'bg-blue-500' : 'bg-emerald-500'
                                }`}
                                style={{ width: `${passwordStrength}%` }}
                              />
                            </div>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-[11px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
                            Confirm New Password
                          </label>
                          <input
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Confirm new password"
                            className="w-full bg-neutral-50 dark:bg-neutral-850 border border-neutral-200 dark:border-neutral-750 rounded-2xl py-3 px-4 text-xs focus:ring-1 focus:ring-brand-500 outline-hidden font-mono"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end pt-1">
                        <button
                          type="submit"
                          className="px-5 py-3 bg-neutral-800 hover:bg-neutral-900 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-white text-xs font-bold rounded-2xl transition cursor-pointer"
                        >
                          Change Password
                        </button>
                      </div>
                    </form>
                  </div>
                </motion.div>
              )}

              {/* === TAB: LANGUAGE === */}
              {activeTab === 'language' && (
                <motion.div
                  key="language"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  <div className="space-y-1 border-b border-neutral-100 dark:border-neutral-850 pb-4">
                    <h3 className="text-lg font-black text-neutral-900 dark:text-white heading-display">
                      Language Settings
                    </h3>
                    <p className="text-xs text-neutral-400">
                      Select your preferred localization option for voice guidance, interface texts, and notifications.
                    </p>
                  </div>

                  {preferencesSuccess && (
                    <div className="p-4 bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-250 dark:border-emerald-800 text-emerald-700 dark:text-emerald-350 text-xs font-bold rounded-2xl flex items-center gap-2">
                      <Check className="w-4 h-4 shrink-0" />
                      Preferred language saved successfully.
                    </div>
                  )}

                  <div className="space-y-4 max-w-md">
                    <label className="block text-[11px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
                      Preferred Language
                    </label>
                    <div className="grid grid-cols-1 gap-2.5">
                      {LANGUAGES.map((l) => (
                        <div
                          key={l.id}
                          onClick={() => {
                            setLanguagePreference(l.id);
                            setTimeout(() => {
                              handleSavePreferences({ language: l.id });
                            }, 50);
                          }}
                          className={`p-4 rounded-2xl border transition cursor-pointer flex justify-between items-center ${
                            languagePreference === l.id 
                              ? 'border-brand-500 bg-brand-50/10 dark:bg-brand-950/5 font-extrabold ring-1 ring-brand-100' 
                              : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-850/30'
                          }`}
                        >
                          <span className="text-xs font-bold text-neutral-850 dark:text-neutral-150">{l.name}</span>
                          {languagePreference === l.id && <Check className="w-4.5 h-4.5 text-brand-500" />}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1 border-t border-neutral-100 dark:border-neutral-850 pt-6 pb-2">
                    <h3 className="text-sm font-black text-neutral-900 dark:text-white heading-display uppercase tracking-wider font-mono text-neutral-400">
                      Currency Settings
                    </h3>
                    <p className="text-xs text-neutral-400">
                      Select your preferred currency for budgets, saving plans, and real-time split ledgers.
                    </p>
                  </div>

                  <div className="space-y-4 max-w-md">
                    <label className="block text-[11px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
                      Preferred Currency
                    </label>
                    <div className="grid grid-cols-1 gap-2.5">
                      {CURRENCIES.map((c) => (
                        <div
                          key={c.id}
                          onClick={() => {
                            setCurrencyPreference(c.id);
                            setTimeout(() => {
                              handleSavePreferences({ currency: c.id });
                            }, 50);
                          }}
                          className={`p-4 rounded-2xl border transition cursor-pointer flex justify-between items-center ${
                            currencyPreference === c.id 
                              ? 'border-brand-500 bg-brand-50/10 dark:bg-brand-950/5 font-extrabold ring-1 ring-brand-100' 
                              : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-850/30'
                          }`}
                        >
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-neutral-850 dark:text-neutral-150">{c.name}</span>
                            <span className="text-[10px] text-neutral-400 font-mono">Symbol: {c.symbol}</span>
                          </div>
                          {currencyPreference === c.id && <Check className="w-4.5 h-4.5 text-brand-500" />}
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* === TAB: THEME === */}
              {activeTab === 'theme' && (
                <motion.div
                  key="theme"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  <div className="space-y-1 border-b border-neutral-100 dark:border-neutral-850 pb-4">
                    <h3 className="text-lg font-black text-neutral-900 dark:text-white heading-display">
                      Theme Preferences
                    </h3>
                    <p className="text-xs text-neutral-400">
                      Select your visual presentation theme. Choose Light, Dark, or let TripMate adapt to your system setting.
                    </p>
                  </div>

                  {preferencesSuccess && (
                    <div className="p-4 bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-250 dark:border-emerald-800 text-emerald-700 dark:text-emerald-350 text-xs font-bold rounded-2xl flex items-center gap-2">
                      <Check className="w-4 h-4 shrink-0" />
                      Visual presentation theme synchronised.
                    </div>
                  )}

                  <div className="space-y-4">
                    <label className="block text-[11px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
                      Visual Presentation Theme
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {[
                        { id: 'light', label: 'Sunlit Morning', desc: 'Soft off-whites and dark text.', icon: Sun, color: 'text-amber-500' },
                        { id: 'dark', label: 'Cosmic Twilight', desc: 'Dim-lit charcoal and neon glows.', icon: Moon, color: 'text-indigo-400' },
                        { id: 'system', label: 'Adaptive System', desc: 'Inherit colors from device settings.', icon: Monitor, color: 'text-emerald-500' }
                      ].map((t) => {
                        const Icon = t.icon;
                        return (
                          <div 
                            key={t.id}
                            onClick={() => { 
                              setTheme(t.id as any); 
                              applyThemeClass(t.id as any);
                              setTimeout(() => {
                                handleSavePreferences({ theme: t.id });
                              }, 50);
                            }}
                            className={`p-4 rounded-2xl border transition cursor-pointer flex flex-col justify-between h-28 hover:border-brand-300 ${
                              theme === t.id ? 'border-brand-500 bg-brand-50/20 dark:bg-brand-950/5 ring-1 ring-brand-100' : 'border-neutral-200 dark:border-neutral-800'
                            }`}
                          >
                            <Icon className={`w-5 h-5 ${t.color}`} />
                            <div className="text-left mt-2">
                              <span className="text-xs font-extrabold block">{t.label}</span>
                              <span className="text-[10px] text-neutral-400 leading-normal">{t.desc}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* === TAB 3: NOTIFICATIONS === */}
              {activeTab === 'notifications' && (
                <motion.div
                  key="notifications"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  <div className="space-y-1 border-b border-neutral-100 dark:border-neutral-850 pb-4">
                    <h3 className="text-lg font-black text-neutral-900 dark:text-white heading-display">
                      Notification Preferences
                    </h3>
                    <p className="text-xs text-neutral-400">
                      Determine how and when TripMate AI delivers alerts, safety brief notifications, and progress reports.
                    </p>
                  </div>

                  <div className="space-y-4">
                    {[
                      { 
                        id: 'push', 
                        title: 'Real-time Push Notifications', 
                        desc: 'Receive immediate terminal pings on flights delay, baggage carousels, or group split requests.',
                        checked: pushNotifications
                      },
                      { 
                        id: 'email', 
                        title: 'Email Newsletters & Summaries', 
                        desc: 'Weekly digests, curated packing templates, and AI memory reel video download links.',
                        checked: emailNotifications
                      },
                      { 
                        id: 'trip', 
                        title: 'Itinerary & Active Trip Reminders', 
                        desc: 'Alerts triggered 3 hours prior to hotel checkout times or tour departures.',
                        checked: tripReminders
                      },
                      { 
                        id: 'savings', 
                        title: 'Dream Savings Milestones', 
                        desc: 'Alerts when your savings pool crosses 25%, 50%, or 100% of the target budget goals.',
                        checked: savingsReminders
                      }
                    ].map((item) => (
                      <div 
                        key={item.id} 
                        className="flex items-start justify-between p-4 bg-neutral-50/50 dark:bg-neutral-850/20 border border-neutral-200 dark:border-neutral-800 rounded-2xl"
                      >
                        <div className="text-left space-y-1 pr-6">
                          <span className="text-xs font-extrabold text-neutral-850 dark:text-neutral-150 block">{item.title}</span>
                          <span className="text-[10px] text-neutral-400 leading-normal block">{item.desc}</span>
                        </div>
                        
                        {/* Switch button container */}
                        <button
                          onClick={() => toggleNotifications(item.id as any)}
                          className={`w-11 h-6 rounded-full p-0.5 transition cursor-pointer relative flex items-center shrink-0 ${
                            item.checked ? 'bg-brand-500' : 'bg-neutral-300 dark:bg-neutral-700'
                          }`}
                        >
                          <div 
                            className={`w-5 h-5 bg-white rounded-full shadow-sm transition-all duration-300 transform ${
                              item.checked ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 bg-brand-50/40 dark:bg-brand-950/10 border border-brand-100/50 dark:border-brand-900/30 rounded-2xl text-[10px] text-brand-700 dark:text-brand-300 leading-normal italic font-mono">
                    💡 <strong>Smart Notification Guard:</strong> To avoid alert fatigue, our AI aggregates multi-user chat notifications and split expenses alerts during flight transits or local sleeping times.
                  </div>
                </motion.div>
              )}

              {/* === TAB 4: PRIVACY & SECURITY === */}
              {activeTab === 'privacy' && (
                <motion.div
                  key="privacy"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  <div className="space-y-1 border-b border-neutral-100 dark:border-neutral-850 pb-4">
                    <h3 className="text-lg font-black text-neutral-900 dark:text-white heading-display">
                      Privacy & Security Credentials
                    </h3>
                    <p className="text-xs text-neutral-400">
                      Manage cryptographic MFA certificates, audit current access devices, and revoke stale sessions.
                    </p>
                  </div>

                  {/* Two-Factor Block */}
                  <div className="p-5 bg-neutral-50 dark:bg-neutral-850/50 rounded-2xl border border-neutral-200 dark:border-neutral-800 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div className="text-left space-y-1">
                        <span className="text-xs font-black text-neutral-850 dark:text-neutral-150 uppercase tracking-wider font-mono flex items-center gap-1.5">
                          <Lock className="w-4 h-4 text-brand-500" />
                          Two-Factor Authentication (2FA)
                        </span>
                        <p className="text-[11px] text-neutral-400 max-w-md leading-normal">
                          Add an extra level of shielding to your passport scans and currency ledgers by requiring a secure code from your authenticator app (Google Authenticator, Authy, etc.) during login.
                        </p>
                      </div>

                      <div className="shrink-0">
                        {isTwoFactorEnabled ? (
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/25 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold uppercase rounded-md border border-emerald-100 dark:border-emerald-900">
                              ACTIVE
                            </span>
                            <button
                              onClick={handleDisableMfa}
                              className="px-3 py-1.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-950/30 text-red-600 dark:text-red-400 text-xs font-bold rounded-xl transition cursor-pointer"
                            >
                              Disable
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setShowTwoFactorModal(true)}
                            className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer"
                          >
                            Setup 2FA
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Interactive Setup Modal / Card inline */}
                    {showTwoFactorModal && (
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-750 rounded-2xl p-5 space-y-5"
                      >
                        <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-3">
                          <span className="text-xs font-extrabold flex items-center gap-1.5">
                            <Sparkles className="w-4 h-4 text-brand-500" /> Confirm 2FA Configuration
                          </span>
                          <button 
                            onClick={() => { setShowTwoFactorModal(false); setMfaError(''); }}
                            className="text-neutral-400 hover:text-neutral-600 font-bold"
                          >
                            ✕
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
                          {/* Left: SVG QR Code mock */}
                          <div className="bg-neutral-50 dark:bg-neutral-950 p-4 rounded-xl border border-neutral-100 dark:border-neutral-850 flex flex-col items-center text-center space-y-3">
                            {/* SVG Mock QR Grid */}
                            <svg viewBox="0 0 100 100" className="w-24 h-24 text-neutral-900 fill-current bg-white p-1 rounded-sm border border-neutral-200">
                              <rect x="0" y="0" width="30" height="30" />
                              <rect x="5" y="5" width="20" height="20" fill="#fff" />
                              <rect x="10" y="10" width="10" height="10" />
                              <rect x="70" y="0" width="30" height="30" />
                              <rect x="75" y="5" width="20" height="20" fill="#fff" />
                              <rect x="80" y="10" width="10" height="10" />
                              <rect x="0" y="70" width="30" height="30" />
                              <rect x="5" y="75" width="20" height="20" fill="#fff" />
                              <rect x="10" y="80" width="10" height="10" />
                              <rect x="40" y="40" width="20" height="20" />
                              <rect x="45" y="45" width="10" height="10" fill="#fff" />
                              {/* Scattered noise blocks */}
                              <rect x="40" y="10" width="10" height="10" />
                              <rect x="55" y="0" width="10" height="10" />
                              <rect x="85" y="40" width="10" height="10" />
                              <rect x="70" y="55" width="15" height="15" />
                              <rect x="10" y="45" width="10" height="15" />
                              <rect x="40" y="70" width="15" height="10" />
                              <rect x="85" y="85" width="15" height="15" />
                            </svg>
                            
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-mono text-neutral-400 block uppercase">Manual Secret Code</span>
                              <span className="text-xs font-mono font-bold text-neutral-700 dark:text-neutral-300">{mfaSecret}</span>
                            </div>
                          </div>

                          {/* Right: Code Input & Backup Codes */}
                          <div className="space-y-4">
                            <div className="space-y-1">
                              <span className="text-xs font-bold block text-neutral-800 dark:text-neutral-250">
                                Step 1: Scan QR or enter secret in Authenticator
                              </span>
                              <span className="text-xs font-bold block text-neutral-800 dark:text-neutral-250">
                                Step 2: Input the 6-digit confirmation code below
                              </span>
                            </div>

                            <div className="space-y-1.5">
                              <input
                                type="text"
                                maxLength={6}
                                value={mfaCode}
                                onChange={(e) => setMfaCode(e.target.value)}
                                placeholder="e.g. 123456"
                                className="w-full text-center tracking-widest font-mono text-sm py-2 px-4 rounded-xl bg-neutral-50 border border-neutral-200 dark:bg-neutral-850 dark:border-neutral-750 text-neutral-800 dark:text-white"
                              />
                              {mfaError && (
                                <p className="text-[10px] font-bold text-red-500 font-mono flex items-center gap-1">
                                  <AlertCircle className="w-3.5 h-3.5" /> {mfaError}
                                </p>
                              )}
                              {mfaSuccess && (
                                <p className="text-[10px] font-bold text-emerald-500 font-mono flex items-center gap-1">
                                  <Check className="w-3.5 h-3.5" /> Two-Factor Enabled successfully!
                                </p>
                              )}
                            </div>

                            {/* Backup codes panel */}
                            <div className="bg-neutral-50 dark:bg-neutral-950 p-3 rounded-xl text-[10px] font-mono text-neutral-400 border border-neutral-100 dark:border-neutral-850">
                              <span className="block font-bold text-neutral-600 dark:text-neutral-350 uppercase mb-1">Backup Recovery Codes</span>
                              <div className="grid grid-cols-2 gap-1.5">
                                <span>🔐 TRIP-9304-MFA1</span>
                                <span>🔐 MATE-4819-SEC2</span>
                              </div>
                            </div>

                            <button
                              onClick={handleVerifyMfaCode}
                              className="w-full py-2 px-4 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs rounded-xl"
                            >
                              Verify & Save MFA Settings
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </div>

                  {/* Active Devices Section */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1 text-left">
                        <h4 className="text-xs font-mono font-black text-neutral-900 dark:text-white uppercase tracking-wider">
                          Active Logged Sessions ({activeDevices.length})
                        </h4>
                        <p className="text-xs text-neutral-400">
                          A real-time listing of active devices and browsers authenticated to your account.
                        </p>
                      </div>
                      <button
                        onClick={fetchSessions}
                        disabled={isLoadingSessions}
                        className="p-2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                        title="Refresh active sessions"
                      >
                        <RefreshCw className={`w-4 h-4 ${isLoadingSessions ? 'animate-spin text-brand-500' : ''}`} />
                      </button>
                    </div>

                    {isLoadingSessions && activeDevices.length === 0 ? (
                      <div className="p-8 text-center text-xs text-neutral-400 border border-neutral-200 dark:border-neutral-800 rounded-2xl">
                        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-brand-500" />
                        Loading active sessions...
                      </div>
                    ) : activeDevices.length === 0 ? (
                      <div className="p-6 text-center text-xs text-neutral-400 border border-neutral-200 dark:border-neutral-800 rounded-2xl">
                        No active sessions recorded.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {activeDevices.map((device) => (
                          <div 
                            key={device.id}
                            className="flex items-center justify-between p-4 bg-white dark:bg-neutral-850/20 border border-neutral-200 dark:border-neutral-800 rounded-2xl"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-neutral-50 dark:bg-neutral-800 border border-neutral-100 dark:border-neutral-700 flex items-center justify-center text-neutral-500 dark:text-neutral-400 shrink-0">
                                {device.os.includes('iOS') || device.os.includes('iPhone') || device.os.includes('Android') || device.browser.includes('Mobile') ? (
                                  <Smartphone className="w-5 h-5 text-indigo-500" />
                                ) : (
                                  <Laptop className="w-5 h-5 text-brand-500" />
                                )}
                              </div>

                              <div className="text-left">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-extrabold text-neutral-850 dark:text-neutral-150">
                                    {device.browser} on {device.os}
                                  </span>
                                  {device.current && (
                                    <span className="px-2 py-0.5 bg-brand-50 text-brand-600 dark:bg-brand-950/40 dark:text-brand-400 font-mono text-[8px] font-bold rounded-sm uppercase tracking-wider border border-brand-100 dark:border-brand-900">
                                      CURRENT
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10px] font-mono text-neutral-400 block">
                                  IP: {device.ip} • Loc: {device.location} • {device.date}
                                </span>
                              </div>
                            </div>

                            {!device.current && (
                              <button
                                onClick={() => handleRevokeDevice(device.id)}
                                className="p-2 text-neutral-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition cursor-pointer"
                                title="Revoke session key"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Purge / Logout All Devices */}
                  <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-neutral-150 dark:border-neutral-800">
                    <button
                      onClick={handleLogoutOtherDevices}
                      disabled={isLoggingOutOthers || activeDevices.filter(d => !d.current).length === 0}
                      className="px-4 py-3 bg-neutral-50 hover:bg-neutral-100 dark:bg-neutral-850 dark:hover:bg-neutral-800 disabled:opacity-50 text-neutral-700 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-750 text-xs font-bold rounded-2xl transition cursor-pointer text-center flex items-center justify-center gap-1.5"
                    >
                      {isLoggingOutOthers ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          Logging out others...
                        </>
                      ) : (
                        'Logout from All Other Devices'
                      )}
                    </button>
                    <button
                      onClick={handleSignOutEverywhere}
                      className="px-4 py-3 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-950/30 text-red-600 dark:text-red-400 text-xs font-bold rounded-2xl transition cursor-pointer text-center"
                    >
                      Purge Credentials & Sign Out Everywhere
                    </button>
                  </div>
                </motion.div>
              )}

              {/* === TAB 5: STORAGE MANAGEMENT === */}
              {activeTab === 'storage' && (
                <motion.div
                  key="storage"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-850 pb-4">
                    <div className="space-y-1 text-left">
                      <h3 className="text-lg font-black text-neutral-900 dark:text-white heading-display">
                        Storage & Bandwidth Management
                      </h3>
                      <p className="text-xs text-neutral-400">
                        Audit occupied disk quotas on document passports, media scrapbooks, and cloud caches.
                      </p>
                    </div>
                    <button
                      onClick={fetchStorage}
                      disabled={isLoadingStorage}
                      className="p-2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                      title="Refresh storage calculation"
                    >
                      <RefreshCw className={`w-4 h-4 ${isLoadingStorage ? 'animate-spin text-brand-500' : ''}`} />
                    </button>
                  </div>

                  {/* Segmented bar chart */}
                  <div className="bg-neutral-50 dark:bg-neutral-850/50 rounded-2xl p-6 border border-neutral-200 dark:border-neutral-800 space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="text-left space-y-0.5">
                        <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider font-mono">Quota Tracker</span>
                        <span className="text-lg font-black block">
                          {totalUsedStorageDisplay} of {storageUsage.total} GB Used
                        </span>
                      </div>
                      
                      <span className="px-2.5 py-1 bg-brand-50 text-brand-600 font-mono text-xs font-extrabold rounded-lg dark:bg-brand-950/20 dark:text-brand-400">
                        {storagePercentage}% Capacity
                      </span>
                    </div>

                    {/* Stacked bar */}
                    <div className="w-full h-4 bg-neutral-200 dark:bg-neutral-850 rounded-full overflow-hidden flex shadow-inner">
                      <div 
                        className="bg-brand-500 h-full transition-all duration-500" 
                        style={{ width: `${Math.min(100, (storageUsage.photos / (storageUsage.total || 10.0)) * 100)}%` }}
                        title={`Photos: ${formatStorageSize(storageUsage.photos, storageUsage.photosBytes)}`}
                      />
                      <div 
                        className="bg-indigo-500 h-full transition-all duration-500" 
                        style={{ width: `${Math.min(100, (storageUsage.videos / (storageUsage.total || 10.0)) * 100)}%` }}
                        title={`Videos: ${formatStorageSize(storageUsage.videos, storageUsage.videosBytes)}`}
                      />
                      <div 
                        className="bg-blue-500 h-full transition-all duration-500" 
                        style={{ width: `${Math.min(100, (storageUsage.documents / (storageUsage.total || 10.0)) * 100)}%` }}
                        title={`Documents: ${formatStorageSize(storageUsage.documents, storageUsage.documentsBytes)}`}
                      />
                    </div>

                    {/* Details row legends */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-brand-500 shrink-0" />
                        <div className="text-left">
                          <span className="text-xs font-bold block">Scrapbook Photos</span>
                          <span className="text-[10px] text-neutral-400 font-mono">
                            {formatStorageSize(storageUsage.photos, storageUsage.photosBytes)} allocated
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-indigo-500 shrink-0" />
                        <div className="text-left">
                          <span className="text-xs font-bold block">AI Video Reels</span>
                          <span className="text-[10px] text-neutral-400 font-mono">
                            {formatStorageSize(storageUsage.videos, storageUsage.videosBytes)} allocated
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-blue-500 shrink-0" />
                        <div className="text-left">
                          <span className="text-xs font-bold block">Passports & Forms</span>
                          <span className="text-[10px] text-neutral-400 font-mono">
                            {formatStorageSize(storageUsage.documents, storageUsage.documentsBytes)} allocated
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Clear Cache Card */}
                  <div className="p-5 bg-neutral-50 dark:bg-neutral-850/20 border border-neutral-200 dark:border-neutral-800 rounded-2xl space-y-4">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center sm:justify-between gap-4">
                      <div className="text-left space-y-1">
                        <span className="text-xs font-black uppercase font-mono text-neutral-800 dark:text-neutral-250">
                          Clear Temporary Cache Files
                        </span>
                        <p className="text-[11px] text-neutral-400 max-w-md leading-normal">
                          Safely purge cached map imagery vector projections, duplicate document thumbnails, and static file indexes. No personal itinerary files or memories will be removed.
                        </p>
                      </div>

                      <div className="shrink-0">
                        <button
                          onClick={handleClearCache}
                          disabled={isClearingCache}
                          className="px-4.5 py-2.5 bg-neutral-800 hover:bg-neutral-900 dark:bg-neutral-700 dark:hover:bg-neutral-600 disabled:opacity-55 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer flex items-center gap-1.5"
                        >
                          {isClearingCache ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              Purging...
                            </>
                          ) : (
                            <>
                              <Trash2 className="w-3.5 h-3.5" />
                              Clear Cache
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <AnimatePresence>
                      {cacheClearSuccess && (
                        <motion.div 
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="p-3 bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-250 dark:border-emerald-800 text-emerald-700 dark:text-emerald-350 text-[11px] font-mono rounded-xl flex items-center gap-2"
                        >
                          <Check className="w-4 h-4 shrink-0" />
                          CACHE PURGE SUCCESSFUL: Removed 12.45 MB of temporary visual layout cache.
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}

              {/* === TAB 6: HELP & SUPPORT === */}
              {activeTab === 'support' && (
                <motion.div
                  key="support"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  <div className="space-y-1 border-b border-neutral-100 dark:border-neutral-850 pb-4">
                    <h3 className="text-lg font-black text-neutral-900 dark:text-white heading-display">
                      Help Center & Concierge
                    </h3>
                    <p className="text-xs text-neutral-400">
                      Search standard operating documentation or dispatch an instant priority support concierge ticket.
                    </p>
                  </div>

                  {/* FAQ Accordion with instant search */}
                  <div className="space-y-4">
                    <div className="relative">
                      <input
                        type="text"
                        value={faqSearch}
                        onChange={(e) => setFaqSearch(e.target.value)}
                        placeholder="Search answers instantly... (e.g., split, secure, AI)"
                        className="w-full bg-neutral-50 border border-neutral-200 dark:bg-neutral-850 dark:border-neutral-750 py-3 pl-10 pr-4 text-xs rounded-2xl focus:ring-1 focus:ring-brand-500 outline-hidden font-semibold text-neutral-800 dark:text-neutral-150"
                      />
                      <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3.5" />
                    </div>

                    <div className="space-y-2">
                      {filteredFaqs.length > 0 ? (
                        filteredFaqs.map((faq, idx) => (
                          <div 
                            key={`faq-${idx}`}
                            className="bg-neutral-50/50 dark:bg-neutral-850/20 border border-neutral-150 dark:border-neutral-800/60 rounded-2xl overflow-hidden"
                          >
                            <button
                              onClick={() => setExpandedFaq(expandedFaq === idx ? null : idx)}
                              className="w-full p-4 flex items-center justify-between text-left font-extrabold text-xs text-neutral-800 dark:text-neutral-200 cursor-pointer"
                            >
                              <span>{faq.q}</span>
                              <ChevronDown className={`w-4 h-4 text-neutral-400 transition-transform ${expandedFaq === idx ? 'rotate-180' : ''}`} />
                            </button>

                            {expandedFaq === idx && (
                              <div className="p-4 pt-0 text-[11px] text-neutral-400 leading-relaxed border-t border-neutral-100 dark:border-neutral-850 bg-white dark:bg-neutral-900/60 font-serif">
                                {faq.a}
                              </div>
                            )}
                          </div>
                        ))
                      ) : (
                        <div className="p-6 text-center text-xs text-neutral-400 font-mono">
                          No FAQ matching your query was found. Try different keywords.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Contact Support Ticket Form */}
                  <div className="pt-6 border-t border-neutral-150 dark:border-neutral-800 space-y-5">
                    <div className="space-y-1">
                      <span className="text-xs font-black uppercase tracking-wider font-mono text-neutral-850 dark:text-neutral-150">
                        Dispatch Concierge Ticket
                      </span>
                      <p className="text-xs text-neutral-400">
                        Cannot locate an answer? Dispatch a priority support form. Average turnaround: 12 minutes.
                      </p>
                    </div>

                    <form onSubmit={handleContactSubmit} className="space-y-4">
                      {supportSent && (
                        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-250 dark:border-emerald-800 text-emerald-700 dark:text-emerald-350 text-xs font-bold rounded-2xl flex items-center gap-2">
                          <Check className="w-4 h-4 shrink-0" />
                          TICKET RETRIEVED: Support message dispatched. Concierge agent will follow up in 12-24 mins.
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <label className="block text-[10px] font-mono text-neutral-400 uppercase">Subject Topic</label>
                        <input
                          type="text"
                          required
                          value={supportSubject}
                          onChange={(e) => setSupportSubject(e.target.value)}
                          placeholder="e.g. Flight doc uploading error"
                          className="w-full bg-neutral-50 dark:bg-neutral-850 border border-neutral-200 dark:border-neutral-750 rounded-xl py-2.5 px-3.5 text-xs focus:ring-1 focus:ring-brand-500 outline-hidden font-semibold"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[10px] font-mono text-neutral-400 uppercase">Details Message</label>
                        <textarea
                          required
                          rows={4}
                          value={supportMessage}
                          onChange={(e) => setSupportMessage(e.target.value)}
                          placeholder="State exactly what behavior or help is requested..."
                          className="w-full bg-neutral-50 dark:bg-neutral-850 border border-neutral-200 dark:border-neutral-750 rounded-2xl py-3 px-4 text-xs focus:ring-1 focus:ring-brand-500 outline-hidden font-semibold"
                        />
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={supportSending}
                          className="px-5 py-3 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white text-xs font-bold rounded-2xl shadow-xs transition cursor-pointer flex items-center gap-1.5"
                        >
                          {supportSending ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              Dispatching...
                            </>
                          ) : (
                            <>
                              <Send className="w-3.5 h-3.5" />
                              Send Support Ticket
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </div>
                </motion.div>
              )}

              {/* === TAB 7: ABOUT TRIPMATE AI === */}
              {activeTab === 'about' && (
                <motion.div
                  key="about"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  <div className="space-y-1 border-b border-neutral-100 dark:border-neutral-850 pb-4">
                    <h3 className="text-lg font-black text-neutral-900 dark:text-white heading-display">
                      About TripMate AI
                    </h3>
                    <p className="text-xs text-neutral-400">
                      Technical specifications, software engine version releases, and system updates.
                    </p>
                  </div>

                  {/* Brand Block */}
                  <div className="flex flex-col items-center justify-center py-10 bg-linear-to-b from-neutral-50/50 to-white dark:from-neutral-850/25 dark:to-neutral-900 border border-neutral-150 dark:border-neutral-800 rounded-3xl text-center space-y-4">
                    <div className="w-16 h-16 bg-brand-500 rounded-2xl flex items-center justify-center text-white shadow-md">
                      <Compass className="w-9 h-9 stroke-[1.8] animate-[spin_60s_linear_infinite]" />
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-xl font-black text-neutral-900 dark:text-white heading-display">
                        TripMate<span className="text-brand-500 font-light">AI</span>
                      </h4>
                      <span className="px-2.5 py-0.5 bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-mono text-[9px] font-bold rounded-md uppercase tracking-widest">
                        v2.4-STABLE ENGINE
                      </span>
                    </div>

                    <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-sm leading-relaxed">
                      Designed and optimized as an intelligent vector companion for global itinerary calculations, expense splitting, and scrapbooking.
                    </p>
                  </div>

                  {/* Feature highlights */}
                  <div className="space-y-3.5 text-left">
                    <span className="text-xs font-bold text-neutral-400 font-mono uppercase tracking-wider block text-left">Intelligent Travel Utilities</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        { title: 'Smart Budgeting', desc: 'Real-time category audits, currency matching, and custom emergency reserve buffer suggestions.' },
                        { title: 'Interactive Maps', desc: 'Geodesic travel paths, landmark coordinate pins, and personalized globetrotter miles.' },
                        { title: 'Secure Document Wallet', desc: 'Encrypted document storage, boarding pass management, and security indicators.' },
                        { title: 'Journey Scrapbook', desc: 'High-fidelity memories, custom annotations, dynamic timelines, and AI travel reel poetry.' }
                      ].map((item, idx) => (
                        <div 
                          key={`feat-${idx}`}
                          className="p-4 bg-neutral-50/30 dark:bg-neutral-850/10 border border-neutral-150 dark:border-neutral-800/80 rounded-2xl space-y-1"
                        >
                          <span className="text-xs font-extrabold text-neutral-850 dark:text-neutral-250 block">{item.title}</span>
                          <span className="text-[10px] text-neutral-400 leading-normal block">{item.desc}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Credits & License footer */}
                  <div className="pt-4 border-t border-neutral-150 dark:border-neutral-800 flex justify-between items-center text-[10px] font-mono text-neutral-400">
                    <span>© 2026 TripMate AI. Apache-2.0 License.</span>
                    <span>Designed for Global Travelers</span>
                  </div>
                </motion.div>
              )}

            </AnimatePresence>
          </div>

        </div>

      </div>

    </div>
  );
}
