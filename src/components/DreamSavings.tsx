/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  PiggyBank, Target, Calendar, Globe, Plus, Trash2, ArrowRight,
  TrendingUp, Sparkles, Smile, History, ChevronRight, Check,
  Shirt, Briefcase, Camera, Sun, Ticket, Heart, AlertCircle, RefreshCw
} from 'lucide-react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, 
  Tooltip as RechartsTooltip, CartesianGrid, ReferenceLine 
} from 'recharts';
import { DreamSavings as DreamSavingsType, User, getCurrencySymbol } from '../types';

// Dynamic, beautifully detailed SVG Suitcase representing stages of packing progress
const renderSuitcaseSVG = (p: number, size: 'sm' | 'lg' = 'lg') => {
  const isSm = size === 'sm';
  const width = isSm ? 100 : 280;
  const height = isSm ? 80 : 220;
  
  // Determine packed milestones
  const packedClothes = p >= 20;
  const packedShoes = p >= 40;
  const packedEssentials = p >= 60;
  const packedGadgets = p >= 80;
  const packedPassport = p >= 100;

  return (
    <svg 
      viewBox="0 0 320 250" 
      width={width} 
      height={height} 
      className={`overflow-visible select-none drop-shadow-md mx-auto ${isSm ? 'hover:scale-105 transition-transform duration-300' : 'animate-[float_6s_infinite_ease-in-out]'}`}
    >
      <defs>
        {/* Coral-terracotta leather shell */}
        <linearGradient id="suitcaseShell" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f48c5b" />
          <stop offset="50%" stopColor="#df6c3d" />
          <stop offset="100%" stopColor="#c54f21" />
        </linearGradient>
        {/* Metal corners/locks */}
        <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fbde9a" />
          <stop offset="100%" stopColor="#d59933" />
        </linearGradient>
        {/* Inner lining */}
        <linearGradient id="liningGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#faf2eb" />
          <stop offset="100%" stopColor="#ebd7ca" />
        </linearGradient>
        {/* Drop shadow */}
        <filter id="suitcaseShadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodOpacity="0.12" />
        </filter>
      </defs>

      {/* --- Ambient base shadow --- */}
      <ellipse cx="160" cy="225" rx="105" ry="10" fill="#000" fillOpacity="0.08" />

      {/* --- TOP OPEN LID (Backing panel) --- */}
      <g filter="url(#suitcaseShadow)">
        {/* Outer Lid Shell */}
        <rect x="60" y="25" width="200" height="90" rx="16" fill="url(#suitcaseShell)" stroke="#a53e16" strokeWidth="2" />
        {/* Inner Lid Lining */}
        <rect x="68" y="33" width="184" height="74" rx="10" fill="url(#liningGrad)" />
        
        {/* Lid Pocket (Elastic mesh style) */}
        <rect x="68" y="70" width="184" height="37" rx="3" fill="#dfc6b7" opacity="0.6" />
        {/* Pocket Top Band */}
        <line x1="68" y1="70" x2="252" y2="70" stroke="#ca6b44" strokeWidth="2" strokeDasharray="4,2" />

        {/* LID POCKET ITEMS (Essentials packed at >= 60%) */}
        {packedEssentials && (
          <g>
            {/* Blue Sunscreen Bottle */}
            <rect x="80" y="46" width="16" height="32" rx="3" fill="#38bdf8" />
            <rect x="84" y="41" width="8" height="5" fill="#e2e8f0" />
            <circle cx="88" cy="58" r="3" fill="#fef08a" />
            
            {/* Pink Lotion Tube */}
            <path d="M 108 45 L 122 45 L 118 72 L 112 72 Z" fill="#ec4899" />
            <rect x="110" y="42" width="10" height="3" fill="#dca445" />
            
            {/* Yellow Comb */}
            <rect x="135" y="48" width="8" height="26" fill="#facc15" rx="1" transform="rotate(-15 139 61)" />
            <line x1="135" y1="52" x2="141" y2="50" stroke="#b45309" strokeWidth="0.8" />
            <line x1="135" y1="56" x2="141" y2="54" stroke="#b45309" strokeWidth="0.8" />
            <line x1="135" y1="60" x2="141" y2="58" stroke="#b45309" strokeWidth="0.8" />
          </g>
        )}
      </g>

      {/* --- METAL HINGES --- */}
      <rect x="90" y="106" width="14" height="12" fill="url(#goldGrad)" rx="2" />
      <rect x="216" y="106" width="14" height="12" fill="url(#goldGrad)" rx="2" />

      {/* --- LEATHER HANDLE --- */}
      <path d="M 130 25 Q 160 5 190 25" fill="none" stroke="#a53e16" strokeWidth="6" strokeLinecap="round" />
      <path d="M 130 25 Q 160 5 190 25" fill="none" stroke="url(#goldGrad)" strokeWidth="2.5" strokeLinecap="round" />

      {/* --- BOTTOM BASE (Trunk section) --- */}
      <g filter="url(#suitcaseShadow)">
        {/* Outer Trunk */}
        <rect x="52" y="112" width="216" height="110" rx="20" fill="url(#suitcaseShell)" stroke="#9c320a" strokeWidth="2.5" />
        
        {/* Gold Corner Protectors */}
        <path d="M 52 135 A 20 20 0 0 1 72 112 L 52 112 Z" fill="url(#goldGrad)" />
        <circle cx="60" cy="122" r="1.2" fill="#fff" opacity="0.6" />
        
        <path d="M 248 112 A 20 20 0 0 1 268 135 L 268 112 Z" fill="url(#goldGrad)" />
        <circle cx="260" cy="122" r="1.2" fill="#fff" opacity="0.6" />
        
        <path d="M 52 199 A 20 20 0 0 0 72 222 L 52 222 Z" fill="url(#goldGrad)" />
        <path d="M 248 222 A 20 20 0 0 0 268 199 L 268 222 Z" fill="url(#goldGrad)" />

        {/* Gold edge lock clasps */}
        <rect x="80" y="108" width="20" height="14" rx="2" fill="url(#goldGrad)" stroke="#b45309" strokeWidth="0.5" />
        <circle cx="90" cy="115" r="2" fill="#334155" />
        
        <rect x="220" y="108" width="20" height="14" rx="2" fill="url(#goldGrad)" stroke="#b45309" strokeWidth="0.5" />
        <circle cx="230" cy="115" r="2" fill="#334155" />

        {/* Inner Lining Cavity */}
        <rect x="58" y="118" width="204" height="98" rx="14" fill="url(#liningGrad)" />

        {/* Straps */}
        <line x1="84" y1="118" x2="84" y2="216" stroke="#ca6b44" strokeWidth="1" strokeDasharray="3,3" opacity="0.25" />
        <line x1="236" y1="118" x2="236" y2="216" stroke="#ca6b44" strokeWidth="1" strokeDasharray="3,3" opacity="0.25" />
      </g>

      {/* --- PACKED CONTENT INSIDE THE BASE CAVITY --- */}

      {/* 20% - CLOTHES */}
      {packedClothes && (
        <g>
          {/* Blue folded shirts pile */}
          <rect x="68" y="148" width="68" height="15" rx="4" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="0.5" />
          <rect x="71" y="153" width="62" height="16" rx="4" fill="#60a5fa" stroke="#2563eb" strokeWidth="0.5" />
          
          {/* Pink folded shirt on top */}
          <rect x="66" y="164" width="70" height="15" rx="4" fill="#f472b6" stroke="#be185d" strokeWidth="0.5" />
          <line x1="80" y1="165" x2="80" y2="178" stroke="#fdf2f8" strokeWidth="2" />
          <line x1="100" y1="165" x2="100" y2="178" stroke="#fdf2f8" strokeWidth="2" />
          <line x1="120" y1="165" x2="120" y2="178" stroke="#fdf2f8" strokeWidth="2" />
        </g>
      )}

      {/* 40% - SNEAKERS / SHOES */}
      {packedShoes && (
        <g>
          {/* Yellow shirts pile */}
          <rect x="144" y="152" width="60" height="14" rx="4" fill="#fef08a" stroke="#ca8a04" strokeWidth="0.5" />
          <rect x="142" y="161" width="64" height="15" rx="4" fill="#facc15" stroke="#d97706" strokeWidth="0.5" />

          {/* White Sneakers */}
          {/* Sneaker 1 */}
          <g transform="translate(204, 134) rotate(-10)">
            <path d="M 0 15 C 0 5, 12 0, 32 8 C 36 12, 38 24, 32 28 C 12 30, 0 25, 0 15 Z" fill="#ffffff" stroke="#94a3b8" strokeWidth="1" />
            <path d="M 2 21 L 30 25" stroke="#cbd5e1" strokeWidth="2.5" />
            <circle cx="28" cy="14" r="2" fill="#10b981" />
            <path d="M 12 8 L 18 16" stroke="#64748b" strokeWidth="0.8" strokeLinecap="round" />
            <path d="M 16 6 L 22 14" stroke="#64748b" strokeWidth="0.8" strokeLinecap="round" />
          </g>
          {/* Sneaker 2 */}
          <g transform="translate(216, 154) rotate(-8)">
            <path d="M 0 15 C 0 5, 12 0, 32 8 C 36 12, 38 24, 32 28 C 12 30, 0 25, 0 15 Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1" />
            <path d="M 2 21 L 30 25" stroke="#cbd5e1" strokeWidth="2.5" />
            <circle cx="28" cy="14" r="2" fill="#10b981" />
            <path d="M 12 8 L 18 16" stroke="#64748b" strokeWidth="0.8" strokeLinecap="round" />
            <path d="M 16 6 L 22 14" stroke="#64748b" strokeWidth="0.8" strokeLinecap="round" />
          </g>
        </g>
      )}

      {/* 60% - TOILETRIES */}
      {packedEssentials && (
        <g>
          {/* Green bottle at bottom left */}
          <rect x="74" y="125" width="22" height="20" rx="4" fill="#059669" stroke="#047857" strokeWidth="0.5" />
          <rect x="81" y="121" width="8" height="4" fill="#cbd5e1" />
          
          {/* Blue eye mask sitting on pink shirt */}
          <path d="M 76 172 C 72 168, 92 166, 100 172 C 108 166, 128 168, 124 172 C 122 178, 78 178, 76 172 Z" fill="#1e3a8a" opacity="0.95" />
          <line x1="73" y1="172" x2="127" y2="172" stroke="#1d4ed8" strokeWidth="0.5" />
        </g>
      )}

      {/* 80% - CAMERA & SUNGLASSES */}
      {packedGadgets && (
        <g>
          {/* Retro Camera */}
          <g transform="translate(115, 120)">
            <rect x="0" y="6" width="46" height="30" rx="5" fill="#4b5563" stroke="#1f2937" strokeWidth="1" />
            <rect x="0" y="14" width="46" height="15" fill="#854d0e" />
            <rect x="6" y="1" width="12" height="5" fill="#cbd5e1" rx="1" />
            <circle cx="36" cy="12" r="2.5" fill="#e2e8f0" />
            
            {/* Camera lens */}
            <circle cx="23" cy="21" r="11" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
            <circle cx="23" cy="21" r="6" fill="#0f172a" />
            <circle cx="20" cy="18" r="2" fill="#ffffff" fillOpacity="0.7" />
          </g>

          {/* Sunglasses */}
          <g transform="translate(162, 134) rotate(15)">
            <ellipse cx="14" cy="8" rx="11" ry="8" fill="#1e293b" stroke="#0f172a" strokeWidth="1" />
            <path d="M 6 5 L 12 7" stroke="#ffffff" strokeWidth="0.8" opacity="0.5" />
            <ellipse cx="36" cy="8" rx="11" ry="8" fill="#1e293b" stroke="#0f172a" strokeWidth="1" />
            <path d="M 28 5 L 34 7" stroke="#ffffff" strokeWidth="0.8" opacity="0.5" />
            <path d="M 23 6 Q 25 4 27 6" fill="none" stroke="#0f172a" strokeWidth="2" />
            <path d="M 3 6 L -3 2" fill="none" stroke="#0f172a" strokeWidth="1" />
            <path d="M 47 6 L 53 2" fill="none" stroke="#0f172a" strokeWidth="1" />
          </g>
        </g>
      )}

      {/* 100% - PASSPORT & TICKETS */}
      {packedPassport && (
        <g>
          {/* Blue Passport */}
          <g transform="translate(196, 122) rotate(20)">
            <rect x="0" y="0" width="30" height="42" rx="3" fill="#1e3a8a" stroke="#172554" strokeWidth="0.5" />
            <circle cx="15" cy="18" r="5" fill="none" stroke="#fbbf24" strokeWidth="0.5" />
            <line x1="15" y1="13" x2="15" y2="23" stroke="#fbbf24" strokeWidth="0.5" />
            <line x1="10" y1="18" x2="20" y2="18" stroke="#fbbf24" strokeWidth="0.5" />
            <rect x="8" y="30" width="14" height="3" fill="#fbbf24" rx="0.5" />
          </g>

          {/* Boarding ticket */}
          <g transform="translate(182, 102) rotate(-15)">
            <rect x="0" y="0" width="22" height="46" rx="2" fill="#fffdf5" stroke="#f59e0b" strokeWidth="0.5" strokeDasharray="2,1" />
            <line x1="0" y1="12" x2="22" y2="12" stroke="#f59e0b" strokeWidth="0.5" />
            <path d="M 4 5 L 18 5 M 4 8 L 12 8" stroke="#d97706" strokeWidth="1" />
            <line x1="4" y1="20" x2="18" y2="20" stroke="#78350f" strokeWidth="0.5" />
            <line x1="4" y1="24" x2="18" y2="24" stroke="#78350f" strokeWidth="0.5" />
            <line x1="4" y1="28" x2="18" y2="28" stroke="#78350f" strokeWidth="0.5" />
            {/* Barcode */}
            <line x1="4" y1="36" x2="4" y2="41" stroke="#000" strokeWidth="0.5" />
            <line x1="7" y1="36" x2="7" y2="41" stroke="#000" strokeWidth="1" />
            <line x1="10" y1="36" x2="10" y2="41" stroke="#000" strokeWidth="0.5" />
            <line x1="13" y1="36" x2="13" y2="41" stroke="#000" strokeWidth="1" />
            <line x1="17" y1="36" x2="17" y2="41" stroke="#000" strokeWidth="0.5" />
          </g>
        </g>
      )}
    </svg>
  );
};

interface DreamSavingsProps {
  token: string;
  user?: User;
  onPlanTrip: (destination: string, budget: number, date?: string) => void;
  onNavigate?: (view: string) => void;
  onBack?: () => void;
}

export default function DreamSavings({ token, user, onPlanTrip }: DreamSavingsProps) {
  const currencySymbol = getCurrencySymbol(user?.travelPreferences?.currency || 'USD');
  const [savingsList, setSavingsList] = useState<DreamSavingsType[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Form state for creating a new savings goal
  const [country, setCountry] = useState('');
  const [destination, setDestination] = useState('');
  const [targetBudget, setTargetBudget] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // State for manual savings contribution
  const [saveAmount, setSaveAmount] = useState('');
  const [saveNote, setSaveNote] = useState('');
  const [isSavingEntry, setIsSavingEntry] = useState(false);

  // AI states
  const [aiMessage, setAiMessage] = useState<string>('');
  const [loadingAI, setLoadingAI] = useState(false);

  // Helper to safely parse JSON or handle HTML/proxy responses elegantly
  const safeParseJSON = async (res: Response, fallbackError: string) => {
    const contentType = res.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      try {
        return await res.json();
      } catch (err) {
        console.error('JSON parsing failed:', err);
      }
    }
    return { error: 'Your session has expired. Please sign out and sign in again to refresh your connection.' };
  };

  // Fetch savings on mount
  const fetchSavings = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/savings', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await safeParseJSON(res, 'Failed to parse savings list');
        if (data.error) {
          setError(data.error);
          return;
        }
        setSavingsList(data);
        if (data.length > 0) {
          // Keep selection if it exists, otherwise default to first
          setSelectedId(prev => {
            const exists = data.some((s: any) => s.id === prev);
            return exists ? prev : data[0].id;
          });
        } else {
          setSelectedId(null);
        }
      } else {
        const errData = await safeParseJSON(res, 'Failed to fetch dream savings list');
        setError(errData.error || 'Failed to fetch dream savings list');
      }
    } catch (err) {
      console.error('Fetch savings error:', err);
      setError('Connection failure while loading savings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSavings();
  }, [token]);

  // Current selected savings plan
  const activePlan = savingsList.find(s => s.id === selectedId);

  // Percentage calculations
  const percent = activePlan 
    ? Math.min(100, Math.max(0, Math.round((activePlan.currentSaved / activePlan.targetBudget) * 100))) 
    : 0;

  // Check if target was achieved before target travel date
  const targetDateObj = activePlan ? new Date(activePlan.targetDate) : new Date();
  const today = new Date();
  const achievedBeforeTarget = activePlan 
    ? activePlan.currentSaved >= activePlan.targetBudget && today.getTime() < targetDateObj.getTime()
    : false;

  // Helper to parse history data into cumulative points for AreaChart
  const getChartData = () => {
    if (!activePlan) return [];
    
    // Sort history by date ascending
    const sortedHistory = [...(activePlan.history || [])].sort((a, b) => 
      new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    let cumulativeSum = 0;
    const chartPoints = sortedHistory.map(entry => {
      cumulativeSum += entry.amount;
      return {
        dateStr: new Date(entry.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        fullDate: entry.date,
        amount: entry.amount,
        cumulative: cumulativeSum,
      };
    });

    if (chartPoints.length === 0) {
      // If no history exists, use a starting point
      return [{ dateStr: 'Start', fullDate: 'Establish Date', amount: 0, cumulative: 0 }];
    }

    // prepend a point of 0 just before the first save for a beautiful climbing slope
    const firstSaveTime = new Date(sortedHistory[0].date).getTime();
    const oneDayBefore = new Date(firstSaveTime - 24 * 60 * 60 * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    
    return [
      { dateStr: oneDayBefore, fullDate: 'Savings Initialized', amount: 0, cumulative: 0 },
      ...chartPoints
    ];
  };

  // Helper to calculate AI forecast projection & run-rates based on saving patterns
  const getAIProjection = () => {
    if (!activePlan) return null;
    
    const history = activePlan.history || [];
    if (history.length === 0) {
      return {
        weeklyRate: 0,
        projectedDate: 'N/A',
        daysRemaining: null,
        isAhead: false,
        daysDifference: 0,
        status: 'awaiting_data',
        message: 'Add a contribution to generate a run-rate prediction!'
      };
    }

    const sorted = [...history].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const firstDate = new Date(sorted[0].date);
    
    // Days elapsed from first save to today
    const msDiff = today.getTime() - firstDate.getTime();
    const daysElapsed = Math.max(1, Math.ceil(msDiff / (1000 * 60 * 60 * 24)));
    
    const totalSaved = activePlan.currentSaved;
    const ratePerDay = totalSaved / daysElapsed;
    const target = activePlan.targetBudget;
    const remainingToSave = Math.max(0, target - totalSaved);
    
    if (remainingToSave === 0) {
      return {
        weeklyRate: Math.round(ratePerDay * 7),
        projectedDate: 'Goal Completed',
        daysRemaining: 0,
        isAhead: true,
        daysDifference: 0,
        status: 'fully_funded',
        message: achievedBeforeTarget 
          ? '🏆 Sensational! You funded this trip ahead of your target date! Gold Badge active.' 
          : '🎉 Congratulations! Your dream trip is fully funded! Prepare your suitcases.'
      };
    }
    
    if (ratePerDay <= 0) {
      return {
        weeklyRate: 0,
        projectedDate: 'Indefinite',
        daysRemaining: null,
        isAhead: false,
        daysDifference: 0,
        status: 'stalled',
        message: 'Log regular savings to calculate your estimated departure schedule.'
      };
    }
    
    const daysRemaining = Math.ceil(remainingToSave / ratePerDay);
    const projectedDateObj = new Date(today.getTime() + daysRemaining * 24 * 60 * 60 * 1000);
    const projectedDateStr = projectedDateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    
    const isAhead = projectedDateObj.getTime() < targetDateObj.getTime();
    const diffMs = targetDateObj.getTime() - projectedDateObj.getTime();
    const daysDifference = Math.abs(Math.round(diffMs / (1000 * 60 * 60 * 24)));
    
    const weeklyRate = Math.round(ratePerDay * 7);
    
    let predictionMessage = '';
    if (isAhead) {
      predictionMessage = `✨ At your current run-rate (${currencySymbol}${weeklyRate}/wk), you are on track to meet your target by ${projectedDateStr}—which is ${daysDifference} days AHEAD of your travel schedule!`;
    } else {
      const requiredDaily = remainingToSave / Math.max(1, Math.ceil((targetDateObj.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
      predictionMessage = `📈 To stay on schedule for your travel target date, you need to save approximately ${currencySymbol}${Math.round(requiredDaily * 7)}/week (currently saving ${currencySymbol}${weeklyRate}/week).`;
    }
    
    return {
      weeklyRate,
      projectedDate: projectedDateStr,
      daysRemaining,
      isAhead,
      daysDifference,
      status: isAhead ? 'ahead' : 'behind',
      message: predictionMessage
    };
  };

  const chartData = getChartData();
  const projection = getAIProjection();

  // Fetch AI Motivation Message
  const fetchAIMotivation = async (planId: string) => {
    try {
      setLoadingAI(true);
      const res = await fetch(`/api/savings/${planId}/motivation`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await safeParseJSON(res, 'Failed to parse AI motivation');
        if (data.message) {
          setAiMessage(data.message);
        } else if (data.error) {
          console.warn('AI motivation failed:', data.error);
        }
      }
    } catch (err) {
      console.error('AI motivation fetch failed:', err);
    } finally {
      setLoadingAI(false);
    }
  };

  // Fetch AI message when activePlan changes
  useEffect(() => {
    if (activePlan) {
      fetchAIMotivation(activePlan.id);
    } else {
      setAiMessage('');
    }
  }, [selectedId]);

  // Create new dream goal
  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!country || !destination || !targetBudget || !targetDate) {
      setError('Please fill in all target parameters.');
      return;
    }
    
    try {
      setIsSubmitting(true);
      setError(null);
      const res = await fetch('/api/savings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          country,
          destination,
          targetBudget: Number(targetBudget),
          targetDate
        })
      });

      if (res.ok) {
        const newGoal = await safeParseJSON(res, 'Failed to parse new goal');
        if (newGoal.error) {
          setError(newGoal.error);
          return;
        }
        setSavingsList(prev => [...prev, newGoal]);
        setSelectedId(newGoal.id);
        // Reset form
        setCountry('');
        setDestination('');
        setTargetBudget('');
        setTargetDate('');
      } else {
        const errData = await safeParseJSON(res, 'Could not register savings goal.');
        setError(errData.error || 'Could not register savings goal.');
      }
    } catch (err) {
      console.error('Create savings error:', err);
      setError('Failed to establish savings goal.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Log manual entry
  const handleAddContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlan) return;
    const amountNum = Number(saveAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setError('Please specify a valid positive contribution amount.');
      return;
    }

    try {
      setIsSavingEntry(true);
      setError(null);
      const res = await fetch(`/api/savings/${activePlan.id}/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: amountNum,
          note: saveNote.trim() || 'Manual savings contribution'
        })
      });

      if (res.ok) {
        const updatedPlan = await safeParseJSON(res, 'Failed to parse updated contribution');
        if (updatedPlan.error) {
          setError(updatedPlan.error);
          return;
        }
        setSavingsList(prev => prev.map(s => s.id === updatedPlan.id ? updatedPlan : s));
        setSaveAmount('');
        setSaveNote('');
        // Re-trigger motivation with new percentage
        fetchAIMotivation(updatedPlan.id);
      } else {
        const errData = await safeParseJSON(res, 'Failed to record contribution.');
        setError(errData.error || 'Failed to record contribution.');
      }
    } catch (err) {
      console.error('Add contribution error:', err);
      setError('Failed to transmit savings contribution.');
    } finally {
      setIsSavingEntry(false);
    }
  };

  // Delete plan
  const handleDeletePlan = async (id: string) => {
    if (!confirm('Are you absolutely sure you want to delete this dream savings goal? This will erase all logging history.')) {
      return;
    }

    try {
      const res = await fetch(`/api/savings/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (res.ok) {
        setSavingsList(prev => prev.filter(s => s.id !== id));
        if (selectedId === id) {
          const remaining = savingsList.filter(s => s.id !== id);
          setSelectedId(remaining.length > 0 ? remaining[0].id : null);
        }
      } else {
        setError('Failed to remove savings goal.');
      }
    } catch (err) {
      console.error('Delete savings error:', err);
      setError('Connection issue during goal erasure.');
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-6" id="savings-module-root">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <span className="text-[10px] font-mono font-extrabold tracking-widest text-brand-600 bg-brand-50 border border-brand-200/50 px-3 py-1 rounded-full uppercase">
            MODULE 5 • DREAM TRIP SAVINGS
          </span>
          <h1 className="text-3xl font-black text-neutral-900 dark:text-white heading-display mt-2 flex items-center gap-2">
            <PiggyBank className="w-8 h-8 text-brand-500" />
            Dream Trip Savings
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Fund your wanderlust incrementally. Track packing milestones, unlock items as your suitcase fills up, and generate custom AI travel coaching prompts.
          </p>
        </div>

        {/* Goal Selector or Creation Toggle */}
        {savingsList.length > 0 && (
          <div className="flex items-center gap-2 self-stretch md:self-auto bg-neutral-100/80 dark:bg-neutral-800 p-1 rounded-xl border border-neutral-200/50 dark:border-neutral-700">
            <select
              value={selectedId || ''}
              onChange={(e) => setSelectedId(e.target.value)}
              className="bg-transparent text-xs font-bold text-neutral-700 dark:text-neutral-200 px-3 py-2 border-0 focus:ring-0 cursor-pointer max-w-[200px]"
            >
              {savingsList.map((s) => (
                <option key={s.id} value={s.id} className="bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white">
                  {s.destination} ({s.country})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/40 border border-red-100 dark:border-red-900 text-red-800 dark:text-red-300 text-xs rounded-2xl flex items-center gap-2 shadow-xs">
          <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
          <span className="font-semibold">{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-24">
          <RefreshCw className="w-8 h-8 text-brand-500 animate-spin" />
          <p className="text-xs text-neutral-500 dark:text-neutral-400 font-bold mt-4">Connecting to Tripmate Savings engine...</p>
        </div>
      ) : savingsList.length === 0 ? (
        /* ================= EMPTY STATE / CREATE GOAL FORM ================= */
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-2xl mx-auto bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 sm:p-10 shadow-xl relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-brand-500/5 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-yellow-500/5 rounded-full blur-3xl" />

          <div className="text-center max-w-md mx-auto mb-8">
            <div className="w-16 h-16 bg-brand-50 dark:bg-brand-950/60 border border-brand-100 dark:border-brand-900/50 text-brand-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
              <PiggyBank className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-extrabold text-neutral-900 dark:text-white heading-display">Start Your Dream Travel Fund</h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 leading-relaxed">
              Name your destination, specify a budget target, and map out your path. Watch your dynamic visual suitcase pack itself piece-by-piece as you contribute!
            </p>
          </div>

          <form onSubmit={handleCreateGoal} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block font-bold text-neutral-700 dark:text-neutral-300">Country Location</label>
                <div className="relative">
                  <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Japan, France, Italy"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-white rounded-xl focus:outline-hidden focus:ring-1 focus:ring-brand-500 focus:bg-white dark:focus:bg-neutral-800 placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-neutral-700 dark:text-neutral-300">Dream Destination</label>
                <div className="relative">
                  <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tokyo, Paris, Amalfi Coast"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-white rounded-xl focus:outline-hidden focus:ring-1 focus:ring-brand-500 focus:bg-white dark:focus:bg-neutral-800 placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block font-bold text-neutral-700 dark:text-neutral-300">Target Budget ({user?.travelPreferences?.currency || 'USD'})</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-neutral-400 dark:text-neutral-500">{currencySymbol}</span>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 3500"
                    value={targetBudget}
                    onChange={(e) => setTargetBudget(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-white rounded-xl focus:outline-hidden focus:ring-1 focus:ring-brand-500 focus:bg-white dark:focus:bg-neutral-800 placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-neutral-700 dark:text-neutral-300">Target Travel Date</label>
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-white rounded-xl focus:outline-hidden focus:ring-1 focus:ring-brand-500 focus:bg-white dark:focus:bg-neutral-800"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-brand-500 hover:bg-brand-600 disabled:bg-brand-300 text-white font-extrabold py-3.5 px-6 rounded-xl shadow-md shadow-brand-500/10 hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer text-sm"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Establishing Savings Vault...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" /> Initialize Savings Journey
                </>
              )}
            </button>
          </form>
        </motion.div>
      ) : (
        /* ================= ACTIVE DETAILED TRIP SAVINGS VIEW ================= */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT 7 COLUMNS: TARGET METRICS, DYNAMIC SUITCASE, CONTRIBUTE FORM, AI COACH */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Celebration at 100% overlay */}
            {percent >= 100 && (
              <div className="absolute inset-0 pointer-events-none z-50 overflow-hidden">
                {/* Floating SVG sparkles & confetti */}
                {[...Array(25)].map((_, i) => {
                  const x = Math.random() * 100;
                  const duration = 3 + Math.random() * 4;
                  const delay = Math.random() * 2;
                  const colors = ['bg-amber-400', 'bg-red-400', 'bg-emerald-400', 'bg-blue-400', 'bg-pink-400'];
                  const randColor = colors[Math.floor(Math.random() * colors.length)];
                  const size = 6 + Math.random() * 10;
                  return (
                    <div
                      key={i}
                      className={`absolute rounded-full ${randColor} opacity-75`}
                      style={{
                        left: `${x}%`,
                        bottom: `-5%`,
                        width: `${size}px`,
                        height: `${size}px`,
                        animation: `floatUp ${duration}s linear infinite`,
                        animationDelay: `${delay}s`
                      }}
                    />
                  );
                })}
                <style>{`
                  @keyframes floatUp {
                    0% { transform: translateY(0) rotate(0deg); opacity: 0; }
                    10% { opacity: 1; }
                    90% { opacity: 1; }
                    100% { transform: translateY(-105vh) rotate(360deg); opacity: 0; }
                  }
                `}</style>
              </div>
            )}

            {/* Core Metrics Card */}
            {activePlan && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white dark:bg-neutral-900 rounded-3xl border border-neutral-200/60 dark:border-neutral-800 p-6 shadow-xs relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 w-1 bg-brand-500 h-full" />
                
                <div className="flex justify-between items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <div className="flex items-center gap-1 text-[10px] font-bold text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 px-2.5 py-0.5 rounded-md border border-brand-100 dark:border-brand-900/50 uppercase tracking-wide">
                        <Globe className="w-3 h-3" />
                        {activePlan.country}
                      </div>

                      {achievedBeforeTarget && (
                        <motion.span 
                          initial={{ scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="flex items-center gap-1 text-[10px] font-black text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 px-2.5 py-0.5 rounded-md uppercase tracking-wider shadow-xs animate-pulse"
                          style={{ animationDuration: '2s' }}
                          title="Funding target completed ahead of schedule!"
                        >
                          🏆 Gold Achiever
                        </motion.span>
                      )}

                      {!achievedBeforeTarget && percent >= 100 && (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 px-2.5 py-0.5 rounded-md uppercase tracking-wide">
                          🎉 Fully Funded
                        </span>
                      )}
                    </div>
                    <h2 className="text-2xl font-black text-neutral-900 dark:text-white mt-2 heading-display">{activePlan.destination}</h2>
                  </div>

                  <button
                    onClick={() => handleDeletePlan(activePlan.id)}
                    className="p-2 text-neutral-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-all"
                    title="Delete Savings Goal"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-neutral-100 dark:border-neutral-800 text-xs">
                  <div>
                    <span className="block text-neutral-400 dark:text-neutral-500 font-bold uppercase tracking-wider text-[9px]">Target Budget</span>
                    <span className="block text-lg font-black text-neutral-900 dark:text-white mt-0.5">{currencySymbol}{activePlan.targetBudget.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="block text-neutral-400 dark:text-neutral-500 font-bold uppercase tracking-wider text-[9px]">Total Saved</span>
                    <span className="block text-lg font-black text-brand-600 dark:text-brand-400 mt-0.5">{currencySymbol}{activePlan.currentSaved.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="block text-neutral-400 dark:text-neutral-500 font-bold uppercase tracking-wider text-[9px]">Target Date</span>
                    <span className="block text-lg font-black text-neutral-900 dark:text-white mt-0.5 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-neutral-400 dark:text-neutral-500" />
                      {new Date(activePlan.targetDate).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-6 space-y-2">
                  <div className="flex justify-between text-xs font-bold text-neutral-700 dark:text-neutral-300">
                    <span>Fundraising Progress</span>
                    <span className="font-mono text-brand-600 dark:text-brand-400">{percent}%</span>
                  </div>
                  <div className="w-full h-3 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden border border-neutral-200/30 dark:border-neutral-700/50">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percent}%` }}
                      transition={{ duration: 1, ease: 'easeOut' }}
                      className="h-full bg-linear-to-r from-brand-500 to-amber-500 rounded-full"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* PACK YOUR DREAM TRIP MILESTONES (Inspired by reference image) */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200/60 dark:border-neutral-800 shadow-sm space-y-6"
            >
              <div className="text-center space-y-1.5">
                <h3 className="text-2xl font-black text-indigo-900 dark:text-indigo-200 heading-display flex items-center justify-center gap-2">
                  <span>Pack Your Dream Trip</span>
                  <span className="text-2xl">🧳</span>
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                  Save little by little and watch your suitcase fill up!
                </p>
              </div>

              {/* Milestones horizontal row */}
              <div className="grid grid-cols-3 md:grid-cols-6 gap-4 pt-2 pb-4 border-b border-neutral-100 dark:border-neutral-800 overflow-x-auto scrollbar-none">
                {[
                  { p: 0, color: 'text-rose-500', label: '0%', desc: "Let's start!" },
                  { p: 20, color: 'text-orange-500', label: '20%', desc: 'Clothes added!' },
                  { p: 40, color: 'text-amber-500', label: '40%', desc: 'Shoes coming in!' },
                  { p: 60, color: 'text-emerald-500', label: '60%', desc: 'Essentials packed!' },
                  { p: 80, color: 'text-sky-500', label: '80%', desc: 'Almost there!' },
                  { p: 100, color: 'text-purple-600 dark:text-purple-400', label: '100%', desc: 'All Set!' },
                ].map((stage, idx) => {
                  const isCurrent = percent >= stage.p && (idx === 5 || percent < (idx + 1) * 20);
                  return (
                    <div 
                      key={stage.label} 
                      className={`flex flex-col items-center text-center p-2 rounded-2xl transition-all duration-300 ${
                        isCurrent 
                          ? 'bg-indigo-50/50 dark:bg-indigo-950/30 ring-2 ring-indigo-500/50 shadow-md shadow-indigo-500/5' 
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      <span className={`text-sm font-black ${stage.color}`}>{stage.label}</span>
                      <div className="my-2.5 h-16 flex items-center justify-center">
                        {renderSuitcaseSVG(stage.p, 'sm')}
                      </div>
                      <span className="text-[10px] font-bold text-neutral-700 dark:text-neutral-300 leading-tight">
                        {stage.desc}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Main Active interactive suitcase box */}
              <div className="bg-neutral-50/50 dark:bg-neutral-800/50 rounded-2xl p-6 border border-neutral-150 dark:border-neutral-800/80 flex flex-col items-center justify-center min-h-[300px] relative overflow-hidden">
                <div className="absolute top-3 left-3 bg-white/80 dark:bg-neutral-900/80 px-2.5 py-1 rounded-full border border-neutral-200/50 dark:border-neutral-800 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 shadow-xs uppercase tracking-wide">
                  Active Luggage
                </div>

                <div className="w-full max-w-sm relative flex items-center justify-center py-4">
                  {renderSuitcaseSVG(percent, 'lg')}
                </div>

                {/* Status messages matching reference */}
                <div className="text-center space-y-1.5 max-w-md">
                  {percent === 0 && (
                    <>
                      <h4 className="text-sm font-extrabold text-neutral-850 dark:text-neutral-200">
                        Let's start your journey to {activePlan.destination} 🌴
                      </h4>
                      <p className="text-[11px] text-neutral-400 dark:text-neutral-500">
                        Your suitcase is empty. Add a contribution to start packing clothes!
                      </p>
                    </>
                  )}
                  {percent > 0 && percent < 20 && (
                    <>
                      <h4 className="text-sm font-extrabold text-neutral-850 dark:text-neutral-200">
                        Journey started! Keep it up 🚀
                      </h4>
                      <p className="text-[11px] text-neutral-400 dark:text-neutral-500">
                        You're {percent}% funded. Save a tiny bit more to pack your clothes!
                      </p>
                    </>
                  )}
                  {percent >= 20 && percent < 40 && (
                    <>
                      <h4 className="text-sm font-extrabold text-orange-600 dark:text-orange-400">
                        Clothes added! Keep going 💪
                      </h4>
                      <p className="text-[11px] text-neutral-400 dark:text-neutral-500">
                        Suitcase is starting to fill up. You have packed your holiday outfits!
                      </p>
                    </>
                  )}
                  {percent >= 40 && percent < 60 && (
                    <>
                      <h4 className="text-sm font-extrabold text-amber-600 dark:text-amber-400">
                        Shoes are in! You're doing great ✨
                      </h4>
                      <p className="text-[11px] text-neutral-400 dark:text-neutral-500">
                        A lovely pair of white travel sneakers are officially packed!
                      </p>
                    </>
                  )}
                  {percent >= 60 && percent < 80 && (
                    <>
                      <h4 className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                        Essentials packed! Almost halfway there 🎉
                      </h4>
                      <p className="text-[11px] text-neutral-400 dark:text-neutral-500">
                        Sunscreen, combs, and toiletries are locked in. Halfway to paradise!
                      </p>
                    </>
                  )}
                  {percent >= 80 && percent < 100 && (
                    <>
                      <h4 className="text-sm font-extrabold text-sky-600 dark:text-sky-400">
                        Almost there! Just a little more 🚀
                      </h4>
                      <p className="text-[11px] text-neutral-400 dark:text-neutral-500">
                        Camera and shades are in! Your suitcase is looking incredibly stylish.
                      </p>
                    </>
                  )}
                  {percent >= 100 && (
                    <>
                      <h4 className="text-sm font-extrabold text-purple-600 dark:text-purple-400 animate-pulse">
                        Congratulations! Your dream trip is ready. ✈️
                      </h4>
                      <p className="text-[11px] text-neutral-400 dark:text-neutral-500">
                        100% packed and fully funded! Passport and boarding pass are ready.
                      </p>
                    </>
                  )}

                  <div className="inline-block mt-1 px-3 py-1 bg-neutral-100 dark:bg-neutral-800 text-[10px] font-bold text-neutral-500 dark:text-neutral-400 rounded-full">
                    {percent}% Completed • {activePlan.currentSaved.toLocaleString()} of {activePlan.targetBudget.toLocaleString()} Saved
                  </div>
                </div>
              </div>
            </motion.div>

            {/* MANUAL CONTRIBUTION ENTRY FORM */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="bg-white dark:bg-neutral-900 rounded-3xl border border-neutral-200/60 dark:border-neutral-800 p-5 shadow-xs"
            >
              <h3 className="text-xs font-bold text-neutral-400 dark:text-neutral-500 uppercase mb-3 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-brand-500" />
                Add Contribution
              </h3>

              <form onSubmit={handleAddContribution} className="flex flex-col sm:flex-row gap-3 text-xs">
                <div className="relative flex-1 sm:max-w-[150px]">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-neutral-400 dark:text-neutral-500">{currencySymbol}</span>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="Amount..."
                    value={saveAmount}
                    onChange={(e) => setSaveAmount(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-white rounded-xl focus:outline-hidden focus:ring-1 focus:ring-brand-500 focus:bg-white dark:focus:bg-neutral-800 text-xs placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                  />
                </div>

                <input
                  type="text"
                  placeholder="Note (e.g. Birthday gift, June bonus, Weekly save)..."
                  value={saveNote}
                  onChange={(e) => setSaveNote(e.target.value)}
                  className="w-full flex-1 px-4 py-2.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-white rounded-xl focus:outline-hidden focus:ring-1 focus:ring-brand-500 focus:bg-white dark:focus:bg-neutral-800 text-xs placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                />

                <button
                  type="submit"
                  disabled={isSavingEntry}
                  className="bg-neutral-900 dark:bg-brand-500 hover:bg-neutral-800 dark:hover:bg-brand-600 disabled:bg-neutral-500 text-white font-bold py-2.5 px-5 rounded-xl cursor-pointer shadow-xs whitespace-nowrap"
                >
                  {isSavingEntry ? 'Recording...' : 'Add Save'}
                </button>
              </form>
            </motion.div>

            {/* AI COACH COACHING PROMPTS / MOTIVATION (Module Constraints #8, #11) */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-brand-500/5 dark:bg-brand-950/20 border border-brand-500/10 dark:border-brand-900/30 rounded-3xl p-5 relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                <Sparkles className="w-24 h-24 text-brand-500" />
              </div>

              <div className="flex gap-3 items-start">
                <div className="p-2.5 bg-brand-500 text-white rounded-2xl flex-shrink-0 shadow-md shadow-brand-500/25">
                  <Sparkles className="w-4 h-4 animate-pulse" />
                </div>
                
                <div className="space-y-1 text-xs">
                  <h4 className="font-extrabold text-neutral-800 dark:text-neutral-200 tracking-wide uppercase text-[10px]">
                    {percent >= 100 ? 'AI Congratulations Coach' : 'AI Trip Motivator'}
                  </h4>
                  
                  {loadingAI ? (
                    <div className="flex items-center gap-2 py-2">
                      <RefreshCw className="w-3.5 h-3.5 text-brand-500 animate-spin" />
                      <span className="text-neutral-500 dark:text-neutral-400 italic">Travel Coach is generating guidance...</span>
                    </div>
                  ) : (
                    <p className="text-neutral-700 dark:text-neutral-300 leading-relaxed font-semibold italic pt-1">
                      "{aiMessage || 'Saving for a dream trip is an act of brave foresight. Keep logging your budget contributions to unlock milestones!'}"
                    </p>
                  )}
                </div>
              </div>
            </motion.div>

            {/* PLAN THIS TRIP DYNAMIC ACTION (Constraint #12) */}
            {activePlan && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="pt-2"
              >
                <button
                  onClick={() => onPlanTrip(activePlan.destination, activePlan.targetBudget, activePlan.targetDate)}
                  className="w-full bg-linear-to-r from-brand-500 to-amber-500 hover:from-brand-600 hover:to-amber-600 text-white font-extrabold py-4 px-6 rounded-3xl shadow-lg shadow-brand-500/20 hover:shadow-xl hover:shadow-brand-500/30 transition-all flex items-center justify-center gap-2 cursor-pointer group text-sm border border-brand-400"
                >
                  <ArrowRight className="w-4.5 h-4.5 group-hover:translate-x-1.5 transition-transform" />
                  Plan This Trip Now
                </button>
              </motion.div>
            )}

          </div>

          {/* RIGHT 5 COLUMNS: CONTRIBUTION TIMELINE HISTORY */}
          <div className="lg:col-span-5 space-y-6">
            {activePlan && (
              <motion.div
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white dark:bg-neutral-900 rounded-3xl border border-neutral-200/60 dark:border-neutral-800 p-5 shadow-xs"
              >
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xs font-bold text-neutral-400 dark:text-neutral-500 uppercase flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-brand-500" />
                    Savings Growth & AI Projections
                  </h3>
                  
                  {projection && (
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider ${
                      projection.status === 'fully_funded' 
                        ? 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800' 
                        : projection.status === 'ahead'
                        ? 'text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800'
                        : projection.status === 'stalled'
                        ? 'text-neutral-500 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700'
                        : 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800'
                    }`}>
                      {projection.status === 'fully_funded' 
                        ? 'Fully Funded' 
                        : projection.status === 'ahead' 
                        ? 'Ahead of Schedule' 
                        : projection.status === 'stalled'
                        ? 'No Savings Rate'
                        : 'Needs Accelerating'}
                    </span>
                  )}
                </div>

                {/* Progress Area Chart */}
                <div className="h-44 w-full my-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorSavings" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f26419" stopOpacity={0.15}/>
                          <stop offset="95%" stopColor="#f26419" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f5f4f2" />
                      <XAxis 
                        dataKey="dateStr" 
                        tickLine={false} 
                        axisLine={false} 
                        tick={{ fill: '#a3a19f', fontSize: 9, fontWeight: 500 }} 
                      />
                      <YAxis 
                        tickLine={false} 
                        axisLine={false} 
                        tick={{ fill: '#a3a19f', fontSize: 9, fontWeight: 500 }}
                        tickFormatter={(value) => `${currencySymbol}${value}`}
                      />
                      <RechartsTooltip 
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="bg-neutral-900 text-white text-[11px] px-2.5 py-1.5 rounded-xl shadow-lg border border-neutral-800 font-mono">
                                <p className="text-[9px] text-neutral-400 font-sans mb-0.5">{payload[0].payload.fullDate || 'Savings Point'}</p>
                                <p className="text-brand-400 font-bold">Total: {currencySymbol}{payload[0].value?.toLocaleString()}</p>
                                {payload[0].payload.amount > 0 && (
                                  <p className="text-emerald-400 text-[9px] font-sans mt-0.5">Added: +{currencySymbol}{payload[0].payload.amount}</p>
                                )}
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <ReferenceLine 
                        y={activePlan.targetBudget} 
                        stroke="#b73a05" 
                        strokeDasharray="4 4" 
                        label={{ value: 'Target', fill: '#b73a05', fontSize: 8, position: 'insideTopLeft', fontWeight: 'bold' }} 
                      />
                      <Area 
                        type="monotone" 
                        dataKey="cumulative" 
                        stroke="#f26419" 
                        strokeWidth={2} 
                        fillOpacity={1} 
                        fill="url(#colorSavings)" 
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                {/* AI Timeline Projection Box */}
                {projection && (
                  <div className="mt-4 p-3.5 bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/50 dark:border-neutral-700/50 rounded-2xl space-y-2 text-xs">
                    <div className="flex justify-between items-center text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
                      <span>AI Projection Summary</span>
                      <span className="text-brand-600 dark:text-brand-400 font-mono font-bold lowercase">{projection.weeklyRate > 0 ? currencySymbol + projection.weeklyRate + '/wk rate' : 'no pattern'}</span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2 py-1">
                      <div className="bg-white dark:bg-neutral-800 p-2 rounded-xl border border-neutral-100 dark:border-neutral-700">
                        <span className="block text-[9px] text-neutral-400 dark:text-neutral-500 font-semibold uppercase">Projected Finish</span>
                        <span className="block text-xs font-extrabold text-neutral-800 dark:text-neutral-200 mt-0.5">{projection.projectedDate}</span>
                      </div>
                      <div className="bg-white dark:bg-neutral-800 p-2 rounded-xl border border-neutral-100 dark:border-neutral-700">
                        <span className="block text-[9px] text-neutral-400 dark:text-neutral-500 font-semibold uppercase">Schedule Delta</span>
                        <span className="block text-xs font-extrabold text-neutral-800 dark:text-neutral-200 mt-0.5">
                          {projection.status === 'fully_funded' 
                            ? 'Goal Met!' 
                            : projection.status === 'stalled' 
                            ? 'N/A' 
                            : projection.isAhead 
                            ? `${projection.daysDifference} Days Ahead` 
                            : `${projection.daysDifference} Days Overdue`}
                        </span>
                      </div>
                    </div>

                    <div className="text-neutral-600 dark:text-neutral-300 leading-relaxed text-[11px] font-medium pt-1 flex gap-2 items-start">
                      <Sparkles className="w-3.5 h-3.5 text-brand-500 mt-0.5 flex-shrink-0" />
                      <span>{projection.message}</span>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {activePlan && (
              <motion.div
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white dark:bg-neutral-900 rounded-3xl border border-neutral-200/60 dark:border-neutral-800 p-5 shadow-xs min-h-[350px] flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-xs font-bold text-neutral-400 dark:text-neutral-500 uppercase mb-4 flex items-center gap-1.5">
                    <History className="w-4 h-4 text-brand-500" />
                    Saving Contribution History
                  </h3>

                  <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                    {(!activePlan.history || activePlan.history.length === 0) ? (
                      <div className="text-center py-12 text-xs text-neutral-400 dark:text-neutral-500">
                        <Smile className="w-8 h-8 text-neutral-300 dark:text-neutral-700 mx-auto mb-2" />
                        No contributions logged yet. Add your first contribution above!
                      </div>
                    ) : (
                      activePlan.history.map((log, idx) => (
                        <div key={idx} className="p-3 bg-neutral-50/50 dark:bg-neutral-800/50 rounded-2xl border border-neutral-100 dark:border-neutral-800 flex justify-between items-center text-xs">
                          <div className="space-y-0.5">
                            <span className="font-bold text-neutral-800 dark:text-neutral-200 block">{log.note || 'Contribution'}</span>
                            <span className="text-[10px] text-neutral-400 dark:text-neutral-500 block">{new Date(log.date).toLocaleDateString()}</span>
                          </div>
                          <span className="font-mono font-black text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 px-2.5 py-1 rounded-lg border border-brand-100 dark:border-brand-900/50">
                            +{currencySymbol}{log.amount}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800 text-[10px] text-neutral-400 dark:text-neutral-500 text-center font-semibold">
                  TRIPMATE LEDGER ENGINE • ENCRYPTED SECURELY
                </div>
              </motion.div>
            )}
          </div>

        </div>
      )}
    </div>
  );
}
