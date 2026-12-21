/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MapPin, Calendar, Users, Plus, CheckCircle2, 
  Trash2, Sparkles, ChevronRight,
  AlertCircle, ArrowLeft,
  Search, Edit2, X, Check, Wallet, CreditCard, ShieldAlert,
  TrendingUp, Utensils, Plane, Car, Building, Ticket, ShoppingBag,
  Layers, Receipt, Camera, Compass
} from 'lucide-react';
import { Trip, Expense, getCurrencySymbol } from '../types';
import { getComputedTripStatus } from '../utils/tripLifecycle';
import DayWiseItinerary from './DayWiseItinerary';

export const EXPENSE_CATEGORIES = [
  { id: 'food', label: 'Food & Dining', icon: Utensils, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400 border-amber-200 dark:border-amber-900/60' },
  { id: 'transport', label: 'Transit & Flights', icon: Plane, color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-400 border-blue-200 dark:border-blue-900/60' },
  { id: 'localTransport', label: 'Local Commute', icon: Car, color: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950/60 dark:text-cyan-400 border-cyan-200 dark:border-cyan-900/60' },
  { id: 'hotel', label: 'Hotel & Lodging', icon: Building, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900/60' },
  { id: 'activities', label: 'Sightseeing & Passes', icon: Ticket, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/60' },
  { id: 'shopping', label: 'Shopping & Souvenirs', icon: ShoppingBag, color: 'text-pink-600 bg-pink-50 dark:bg-pink-950/60 dark:text-pink-400 border-pink-200 dark:border-pink-900/60' },
  { id: 'miscellaneous', label: 'Miscellaneous', icon: Layers, color: 'text-purple-600 bg-purple-50 dark:bg-purple-950/60 dark:text-purple-400 border-purple-200 dark:border-purple-900/60' },
];

interface ActiveTripExpenseTrackerProps {
  trip: Trip;
  user: any;
  token?: string;
  onTripUpdated?: () => void;
  onBack?: () => void;
  tripTypeLabel?: string;
  headerSubtitle?: string;
  headerControls?: React.ReactNode;
  topBanner?: React.ReactNode;
  extraSections?: React.ReactNode;
  showBackNavigation?: boolean;
  initialTab?: 'expenses' | 'itinerary';
}

export default function ActiveTripExpenseTracker({
  trip,
  user,
  token,
  onTripUpdated,
  onBack,
  tripTypeLabel,
  headerSubtitle,
  headerControls,
  topBanner,
  extraSections,
  showBackNavigation = true,
  initialTab = 'expenses'
}: ActiveTripExpenseTrackerProps) {
  // Tab state: Expenses & Budget vs Itinerary
  const [activeMainTab, setActiveMainTab] = useState<'expenses' | 'itinerary'>(initialTab);

  // Local dynamic status
  const dynamicStatus = getComputedTripStatus(trip.startDate, trip.endDate);
  const plannedBudget = Number(trip.budget?.total) || 0;
  const expensesList = trip.expenses || [];

  // Total Actual Spending
  const totalSpent = expensesList.reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0);

  // Remaining Budget (Planned - Actual)
  const remainingBudget = plannedBudget - totalSpent;
  const isOverBudget = remainingBudget < 0;
  const overBudgetAmount = Math.abs(remainingBudget);

  // Budget Burn Percentage
  const budgetBurnPct = plannedBudget > 0 ? Math.min(100, Math.round((totalSpent / plannedBudget) * 100)) : (totalSpent > 0 ? 100 : 0);

  // Category-wise Spent calculations
  const categoryTotals: Record<string, number> = {
    food: 0,
    transport: 0,
    localTransport: 0,
    hotel: 0,
    activities: 0,
    shopping: 0,
    miscellaneous: 0
  };

  expensesList.forEach(exp => {
    const cat = exp.category || 'miscellaneous';
    if (categoryTotals[cat] !== undefined) {
      categoryTotals[cat] += Number(exp.amount) || 0;
    } else {
      categoryTotals.miscellaneous += Number(exp.amount) || 0;
    }
  });

  // Expense Modal States
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [expenseCategory, setExpenseCategory] = useState<string>('food');
  const [expenseAmount, setExpenseAmount] = useState<string>('');
  const [expenseDate, setExpenseDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [expenseNotes, setExpenseNotes] = useState<string>('');
  const [expenseFilterCategory, setExpenseFilterCategory] = useState<string>('all');
  const [expenseSearchQuery, setExpenseSearchQuery] = useState<string>('');
  const [isSubmittingExpense, setIsSubmittingExpense] = useState(false);
  const [expenseSuccessMsg, setExpenseSuccessMsg] = useState<string | null>(null);
  const [expenseError, setExpenseError] = useState<string | null>(null);

  // Auto-dismiss success message
  useEffect(() => {
    if (expenseSuccessMsg) {
      const timer = setTimeout(() => setExpenseSuccessMsg(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [expenseSuccessMsg]);

  // Open Expense Modal in Add mode
  const handleOpenAddExpense = () => {
    setEditingExpenseId(null);
    setExpenseCategory('food');
    setExpenseAmount('');
    setExpenseDate(new Date().toISOString().split('T')[0]);
    setExpenseNotes('');
    setExpenseError(null);
    setIsExpenseModalOpen(true);
  };

  // Open Expense Modal in Edit mode
  const handleOpenEditExpense = (expense: Expense) => {
    setEditingExpenseId(expense.id);
    setExpenseCategory(expense.category || 'food');
    setExpenseAmount(expense.amount.toString());
    setExpenseDate(expense.date || new Date().toISOString().split('T')[0]);
    setExpenseNotes(expense.notes || '');
    setExpenseError(null);
    setIsExpenseModalOpen(true);
  };

  // Save Expense (Add or Edit)
  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setExpenseError(null);
    const amountNum = Number(expenseAmount);

    if (isNaN(amountNum) || amountNum <= 0) {
      setExpenseError('Please enter a valid expense amount greater than 0.');
      return;
    }

    setIsSubmittingExpense(true);

    try {
      const authToken = token || localStorage.getItem('tripmate_token');
      const url = editingExpenseId 
        ? `/api/trips/${trip.id}/expenses/${editingExpenseId}`
        : `/api/trips/${trip.id}/expenses`;
      const method = editingExpenseId ? 'PUT' : 'POST';

      const approvedEmails = (trip.members && trip.members.length > 0)
        ? trip.members.filter(m => m.approved).map(m => m.email)
        : [user?.email || 'traveler@tripmate.ai'];

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          expense: {
            category: expenseCategory,
            amount: amountNum,
            paidBy: user?.email || user?.name || 'Traveler',
            splitBetween: approvedEmails.length > 0 ? approvedEmails : [user?.email || 'traveler@tripmate.ai'],
            notes: expenseNotes,
            date: expenseDate || new Date().toISOString().split('T')[0]
          }
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to save expense. Please try again.');
      }

      setExpenseSuccessMsg(editingExpenseId ? 'Expense updated successfully!' : 'Expense recorded successfully!');
      setIsExpenseModalOpen(false);
      if (onTripUpdated) onTripUpdated();
    } catch (err: any) {
      setExpenseError(err.message || 'Error occurred while saving expense.');
    } finally {
      setIsSubmittingExpense(false);
    }
  };

  // Delete Expense
  const handleDeleteExpense = async (expenseId: string) => {
    setExpenseError(null);
    try {
      const authToken = token || localStorage.getItem('tripmate_token');
      const response = await fetch(`/api/trips/${trip.id}/expenses/${expenseId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to remove expense record.');
      }

      setExpenseSuccessMsg('Expense removed.');
      if (onTripUpdated) onTripUpdated();
    } catch (err: any) {
      setExpenseError(err.message || 'Could not delete expense.');
    }
  };

  // Filtered expenses list
  const filteredExpenses = expensesList.filter(exp => {
    const matchesCat = expenseFilterCategory === 'all' || exp.category === expenseFilterCategory;
    const matchesSearch = !expenseSearchQuery.trim() || 
      (exp.notes && exp.notes.toLowerCase().includes(expenseSearchQuery.toLowerCase())) ||
      (exp.category && exp.category.toLowerCase().includes(expenseSearchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  }).sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());

  // Determine label if not explicitly provided
  const derivedTypeLabel = tripTypeLabel || (
    trip.type === 'family' 
      ? 'FAMILY EXPEDITION' 
      : trip.type === 'friends' 
      ? 'GROUP EXPEDITION' 
      : 'SOLO EXPEDITION'
  );

  return (
    <div className="w-full max-w-4xl mx-auto py-6 px-4 sm:px-6 space-y-6">
      
      {/* Top Breadcrumb & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200/60 dark:border-neutral-800">
        <div className="flex items-center gap-3">
          {showBackNavigation && onBack && (
            <button
              type="button"
              onClick={onBack}
              className="p-2 rounded-xl bg-neutral-100 dark:bg-neutral-850 hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 transition-colors cursor-pointer"
              title="Back to Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono tracking-widest text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 border border-brand-200/50 dark:border-brand-900/50 px-2 py-0.5 rounded-md uppercase font-bold">
                {derivedTypeLabel}
              </span>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md uppercase flex items-center gap-1.5 ${
                dynamicStatus === 'active' 
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900' 
                  : dynamicStatus === 'completed'
                  ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-900'
                  : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${dynamicStatus === 'active' ? 'bg-emerald-500 animate-pulse' : dynamicStatus === 'completed' ? 'bg-purple-500' : 'bg-blue-500'}`} />
                {dynamicStatus === 'active' ? 'Active In Progress' : dynamicStatus === 'completed' ? 'Completed Journey' : 'Upcoming Journey'}
              </span>
            </div>
            <h2 className="text-2xl font-extrabold text-neutral-900 dark:text-white heading-display mt-1">
              {trip.title || `${derivedTypeLabel.toLowerCase()} to ${trip.destination}`}
            </h2>
            {headerSubtitle && (
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">{headerSubtitle}</p>
            )}
          </div>
        </div>

        {headerControls && (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            {headerControls}
          </div>
        )}
      </div>

      {/* Optional Top Custom Banner */}
      {topBanner}

      {/* Success / Error Alerts */}
      {expenseSuccessMsg && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200 rounded-2xl text-xs flex items-center gap-2 font-semibold"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          {expenseSuccessMsg}
        </motion.div>
      )}

      {expenseError && (
        <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-200 rounded-2xl text-xs flex items-center gap-2 font-semibold">
          <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
          {expenseError}
        </div>
      )}

      {/* Trip Meta Card */}
      <div className="bg-white dark:bg-neutral-900 rounded-3xl p-5 border border-neutral-200/60 dark:border-neutral-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-neutral-600 dark:text-neutral-300 font-medium">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-brand-500 flex-shrink-0" />
            <span className="font-bold text-neutral-900 dark:text-white">{trip.destination}</span>
            <span className="text-neutral-400 dark:text-neutral-500 font-normal">({trip.country || (trip.isDomestic ? 'Domestic' : 'International')})</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-neutral-400 dark:text-neutral-500 flex-shrink-0" />
            <span>
              {new Date(trip.startDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
              {' — '}
              {new Date(trip.endDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-neutral-400 dark:text-neutral-500 flex-shrink-0" />
            <span>
              {trip.type === 'solo' 
                ? 'Solo Expedition (1 Traveler)' 
                : trip.type === 'family' 
                ? `Family Journey (${trip.members?.length || 1} Travelers)` 
                : `Group Expedition (${trip.members?.filter(m => m.approved).length || 1} Members)`}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenAddExpense}
          className="py-2.5 px-4 rounded-xl bg-brand-500 hover:bg-brand-600 active:bg-brand-700 text-white text-xs font-bold transition-all flex items-center gap-2 shadow-md shadow-brand-500/15 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Expense
        </button>
      </div>

      {/* Active Trip Navigation Tabs: Expenses & Budget vs Itinerary */}
      <div className="flex items-center justify-between gap-3 border-b border-neutral-200/80 dark:border-neutral-800 pb-2">
        <div className="flex items-center gap-1.5 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-2xl">
          <button
            type="button"
            onClick={() => setActiveMainTab('expenses')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeMainTab === 'expenses'
                ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs'
                : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            <Wallet className="w-3.5 h-3.5 text-brand-500" />
            <span>Expenses & Budget</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveMainTab('itinerary')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeMainTab === 'itinerary'
                ? 'bg-white dark:bg-neutral-900 text-brand-600 dark:text-brand-400 shadow-xs'
                : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-brand-500" />
            <span>Itinerary</span>
            {trip.attractions && trip.attractions.length > 0 && (
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400">
                {trip.attractions.length}
              </span>
            )}
          </button>
        </div>

        {activeMainTab === 'itinerary' && (
          <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider hidden sm:inline-block">
            ✨ Smart Day-wise Route Optimization Available
          </span>
        )}
      </div>

      {activeMainTab === 'itinerary' ? (
        <DayWiseItinerary
          trip={trip}
          user={user}
          token={token}
          onTripUpdated={() => {
            if (onTripUpdated) onTripUpdated();
          }}
        />
      ) : (
        <>
          {/* FINANCIAL OVERVIEW & BUDGET DASHBOARD */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Planned Budget Card */}
        <div className="bg-white dark:bg-neutral-900 rounded-3xl p-5 border border-neutral-200/60 dark:border-neutral-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">Planned Budget</span>
            <div className="w-8 h-8 rounded-xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-600 dark:text-neutral-300">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div>
            <span className="text-2xl font-extrabold text-neutral-900 dark:text-white heading-display block">
              {getCurrencySymbol(user?.travelPreferences?.currency)}{plannedBudget.toLocaleString()}
            </span>
            <span className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-1 block">
              Target allocation for this expedition
            </span>
          </div>
        </div>

        {/* Actual Spending Card */}
        <div className="bg-white dark:bg-neutral-900 rounded-3xl p-5 border border-neutral-200/60 dark:border-neutral-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">Actual Spending</span>
            <div className="w-8 h-8 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div>
            <span className="text-2xl font-extrabold text-neutral-900 dark:text-white heading-display block">
              {getCurrencySymbol(user?.travelPreferences?.currency)}{totalSpent.toLocaleString()}
            </span>
            <span className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-1 block">
              {expensesList.length} logged {expensesList.length === 1 ? 'transaction' : 'transactions'}
            </span>
          </div>
        </div>

        {/* Remaining Budget / Over-Budget Status Card */}
        <div className={`rounded-3xl p-5 border shadow-xs flex flex-col justify-between transition-colors ${
          isOverBudget 
            ? 'bg-rose-50/50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60 text-rose-900 dark:text-rose-100' 
            : 'bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60 text-emerald-900 dark:text-emerald-100'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider opacity-80">
              {isOverBudget ? 'Budget Exceeded' : 'Remaining Budget'}
            </span>
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
              isOverBudget ? 'bg-rose-100 dark:bg-rose-900/80 text-rose-600 dark:text-rose-300' : 'bg-emerald-100 dark:bg-emerald-900/80 text-emerald-600 dark:text-emerald-300'
            }`}>
              {isOverBudget ? <ShieldAlert className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            </div>
          </div>
          <div>
            <span className={`text-2xl font-extrabold heading-display block ${isOverBudget ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
              {isOverBudget ? `-${getCurrencySymbol(user?.travelPreferences?.currency)}${overBudgetAmount.toLocaleString()}` : `${getCurrencySymbol(user?.travelPreferences?.currency)}${remainingBudget.toLocaleString()}`}
            </span>
            <span className="text-[10px] font-semibold opacity-85 mt-1 block">
              {isOverBudget 
                ? `⚠️ Over target budget by ${getCurrencySymbol(user?.travelPreferences?.currency)}${overBudgetAmount.toLocaleString()}` 
                : `✨ ${Math.max(0, 100 - budgetBurnPct)}% of total budget remaining`}
            </span>
          </div>
        </div>

      </div>

      {/* Budget Progress / Burn Bar */}
      <div className="bg-white dark:bg-neutral-900 rounded-3xl p-5 border border-neutral-200/60 dark:border-neutral-800 shadow-xs space-y-3">
        <div className="flex justify-between items-center text-xs">
          <span className="font-bold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-brand-500" />
            Budget Utilization
          </span>
          <span className={`font-mono font-bold ${isOverBudget ? 'text-rose-600 dark:text-rose-400' : 'text-neutral-600 dark:text-neutral-300'}`}>
            {budgetBurnPct}% Spent ({getCurrencySymbol(user?.travelPreferences?.currency)}{totalSpent.toLocaleString()} / {getCurrencySymbol(user?.travelPreferences?.currency)}{plannedBudget.toLocaleString()})
          </span>
        </div>

        <div className="w-full h-3 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden p-0.5 border border-neutral-200/50 dark:border-neutral-700/50">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, budgetBurnPct)}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className={`h-full rounded-full transition-all ${
              isOverBudget 
                ? 'bg-rose-500 dark:bg-rose-600' 
                : budgetBurnPct > 80 
                ? 'bg-amber-500' 
                : 'bg-emerald-500'
            }`}
          />
        </div>

        {isOverBudget && (
          <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium flex items-center gap-1.5 pt-1">
            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
            Your actual expenses have surpassed your planned budget. Review the itemized breakdown below to identify high-spend categories.
          </p>
        )}
      </div>

      {/* CATEGORY BREAKDOWN CARDS */}
      <div className="bg-white dark:bg-neutral-900 rounded-3xl p-5 border border-neutral-200/60 dark:border-neutral-800 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-neutral-900 dark:text-white heading-display">
              Category Spending vs. Planned Allocations
            </h3>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Track how much you have spent in each specific travel segment.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenAddExpense}
            className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Expense
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {EXPENSE_CATEGORIES.map((cat) => {
            const spent = categoryTotals[cat.id] || 0;
            const planned = Number((trip.budget as any)?.[cat.id]) || 0;
            const Icon = cat.icon;
            const catPct = planned > 0 ? Math.min(100, Math.round((spent / planned) * 100)) : (spent > 0 ? 100 : 0);
            const isCatOver = planned > 0 && spent > planned;

            return (
              <div 
                key={cat.id} 
                className="p-3.5 rounded-2xl bg-neutral-50/70 dark:bg-neutral-850/50 border border-neutral-200/60 dark:border-neutral-800/80 flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`p-1.5 rounded-lg border ${cat.color}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200">{cat.label}</span>
                  </div>
                  {isCatOver && (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300 rounded-md font-mono">
                      OVER
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex justify-between items-baseline text-xs mb-1.5">
                    <span className="font-extrabold text-neutral-900 dark:text-white font-mono">
                      {getCurrencySymbol(user?.travelPreferences?.currency)}{spent.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-neutral-400 dark:text-neutral-500 font-mono">
                      {planned > 0 ? `Planned: ${getCurrencySymbol(user?.travelPreferences?.currency)}${planned.toLocaleString()}` : 'Unplanned'}
                    </span>
                  </div>

                  {planned > 0 && (
                    <div className="w-full h-1.5 bg-neutral-200 dark:bg-neutral-700 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${isCatOver ? 'bg-rose-500' : 'bg-brand-500'}`}
                        style={{ width: `${catPct}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* EXPENSE LOG & MANAGEMENT SECTION */}
      <div className="bg-white dark:bg-neutral-900 rounded-3xl p-5 border border-neutral-200/60 dark:border-neutral-800 shadow-xs space-y-4">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-2 border-b border-neutral-100 dark:border-neutral-800">
          <div>
            <h3 className="text-sm font-extrabold text-neutral-900 dark:text-white heading-display flex items-center gap-2">
              <Receipt className="w-4 h-4 text-brand-500" />
              Expense Ledger
              <span className="text-xs font-mono font-bold text-neutral-400 dark:text-neutral-500">
                ({expensesList.length})
              </span>
            </h3>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              All itemized purchases recorded during this journey.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-auto">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                placeholder="Search notes or category..."
                value={expenseSearchQuery}
                onChange={(e) => setExpenseSearchQuery(e.target.value)}
                className="w-full sm:w-56 pl-8 pr-3 py-1.5 bg-neutral-50 dark:bg-neutral-850 border border-neutral-200 dark:border-neutral-800 rounded-xl text-xs text-neutral-800 dark:text-neutral-200 focus:outline-hidden focus:ring-1 focus:ring-brand-500"
              />
            </div>

            <button
              type="button"
              onClick={handleOpenAddExpense}
              className="w-full sm:w-auto py-1.5 px-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer flex-shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Purchase
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 text-xs">
          <button
            type="button"
            onClick={() => setExpenseFilterCategory('all')}
            className={`px-3 py-1 rounded-xl font-bold transition-all cursor-pointer flex-shrink-0 ${
              expenseFilterCategory === 'all'
                ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900'
                : 'bg-neutral-100 dark:bg-neutral-850 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-800'
            }`}
          >
            All Categories ({expensesList.length})
          </button>
          {EXPENSE_CATEGORIES.map(cat => {
            const count = expensesList.filter(e => e.category === cat.id).length;
            if (count === 0 && expenseFilterCategory !== cat.id) return null;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setExpenseFilterCategory(cat.id)}
                className={`px-3 py-1 rounded-xl font-bold transition-all cursor-pointer flex-shrink-0 flex items-center gap-1.5 ${
                  expenseFilterCategory === cat.id
                    ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900'
                    : 'bg-neutral-100 dark:bg-neutral-850 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-800'
                }`}
              >
                <span>{cat.label}</span>
                <span className="text-[10px] opacity-70 font-mono">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Expenses List View */}
        {filteredExpenses.length === 0 ? (
          <div className="text-center py-10 px-4 bg-neutral-50/50 dark:bg-neutral-850/30 rounded-2xl border border-dashed border-neutral-200 dark:border-neutral-800 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-neutral-400 mx-auto flex items-center justify-center">
              <Receipt className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-extrabold text-neutral-800 dark:text-neutral-200">No Expenses Recorded Yet</h4>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-sm mx-auto mt-0.5">
                Start logging your real travel purchases, meals, tickets, and stays to monitor your budget in real-time.
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenAddExpense}
              className="py-2 px-4 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add First Expense
            </button>
          </div>
        ) : (
          <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
            {filteredExpenses.map((expense) => {
              const catConfig = EXPENSE_CATEGORIES.find(c => c.id === expense.category) || EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1];
              const Icon = catConfig.icon;

              return (
                <div
                  key={expense.id}
                  className="p-3.5 rounded-2xl bg-neutral-50/60 dark:bg-neutral-850/40 hover:bg-neutral-100/80 dark:hover:bg-neutral-800/80 border border-neutral-200/50 dark:border-neutral-800 flex items-center justify-between gap-3 transition-all group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`p-2 rounded-xl border flex-shrink-0 ${catConfig.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                          {expense.notes || catConfig.label}
                        </span>
                        <span className="text-[10px] font-mono font-semibold px-2 py-0.2 rounded-md bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-500 dark:text-neutral-400">
                          {catConfig.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-neutral-400 dark:text-neutral-500 mt-0.5">
                        <Calendar className="w-3 h-3" />
                        <span>
                          {expense.date 
                            ? new Date(expense.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
                            : 'Recent'}
                        </span>
                        {expense.paidBy && trip.type === 'friends' && (
                          <>
                            <span>•</span>
                            <span className="text-[10px] font-mono text-neutral-400">
                              Paid by: {expense.paidBy.split('@')[0]}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="text-sm font-extrabold text-neutral-900 dark:text-white font-mono">
                      {getCurrencySymbol(user?.travelPreferences?.currency)}{Number(expense.amount).toLocaleString()}
                    </span>
                    <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => handleOpenEditExpense(expense)}
                        className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-white dark:hover:bg-neutral-750 transition-colors cursor-pointer"
                        title="Edit Expense"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(expense.id)}
                        className="p-1.5 rounded-lg text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                        title="Delete Expense"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>

      {/* Extra sections (e.g. Group crew / settlements or democracy) */}
      {extraSections}

      {/* ATTRACTIONS & ITINERARY PREVIEW */}
      {trip.attractions && trip.attractions.length > 0 && (
        <div className="bg-white dark:bg-neutral-900 rounded-3xl p-5 border border-neutral-200/60 dark:border-neutral-800 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-neutral-900 dark:text-white heading-display flex items-center gap-2">
              <Ticket className="w-4 h-4 text-brand-500" />
              Planned Attractions & Highlights
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveMainTab('itinerary')}
                className="py-1 px-2.5 rounded-lg bg-brand-50 hover:bg-brand-100 dark:bg-brand-950/60 dark:hover:bg-brand-900 text-brand-600 dark:text-brand-400 text-[11px] font-bold transition flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>Day Itinerary & Route Optimizer</span>
                <ChevronRight className="w-3 h-3" />
              </button>
              <span className="text-xs font-bold text-neutral-400 dark:text-neutral-500">
                {trip.attractions.length} spots
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {trip.attractions.map((attr, idx) => (
              <div 
                key={attr.id || idx}
                className="p-3 rounded-2xl bg-neutral-50/70 dark:bg-neutral-850/50 border border-neutral-200/50 dark:border-neutral-800 flex items-start gap-2.5"
              >
                <div className="w-5 h-5 rounded-md bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center flex-shrink-0 text-[10px] font-bold mt-0.5">
                  {idx + 1}
                </div>
                <div>
                  <h5 className="text-xs font-bold text-neutral-900 dark:text-white">{attr.name}</h5>
                  {attr.description && (
                    <p className="text-[10px] text-neutral-500 dark:text-neutral-400 line-clamp-2 mt-0.5">
                      {attr.description}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
        </>
      )}

      {/* COMPLETED TRIP EXPERIENCE FOOTER */}
      {dynamicStatus === 'completed' && (
        <div className="bg-gradient-to-r from-purple-500/10 via-brand-500/10 to-indigo-500/10 rounded-3xl p-5 border border-purple-200/60 dark:border-purple-900/60 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-purple-500 text-white rounded-2xl shadow-md">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-extrabold text-neutral-900 dark:text-white">Trip Completed!</h4>
              <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-0.5">
                Your journey has finished. Preserve travel memories and photos in your scrapbook.
              </p>
            </div>
          </div>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
            >
              Back to Dashboard <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* ADD / EDIT EXPENSE MODAL */}
      <AnimatePresence>
        {isExpenseModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-neutral-900 w-full max-w-md rounded-3xl p-6 border border-neutral-200 dark:border-neutral-800 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400">
                    <Receipt className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-neutral-900 dark:text-white heading-display">
                      {editingExpenseId ? 'Edit Expense' : 'Log New Expense'}
                    </h3>
                    <p className="text-[10px] text-neutral-400 dark:text-neutral-500">
                      {trip.destination} • {derivedTypeLabel}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsExpenseModalOpen(false)}
                  className="p-1.5 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {expenseError && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 rounded-xl text-xs flex items-center gap-2 font-medium">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {expenseError}
                </div>
              )}

              <form onSubmit={handleSaveExpense} className="space-y-4">
                {/* Category Selector */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider">
                    Category
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {EXPENSE_CATEGORIES.map(cat => {
                      const Icon = cat.icon;
                      const isSelected = expenseCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setExpenseCategory(cat.id)}
                          className={`p-2.5 rounded-xl border text-left flex items-center gap-2 text-xs font-bold transition-all cursor-pointer ${
                            isSelected
                              ? 'border-brand-500 bg-brand-50/40 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 ring-2 ring-brand-500/20'
                              : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 text-neutral-600 dark:text-neutral-400 bg-white dark:bg-neutral-850'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                          <span className="truncate">{cat.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Amount Input */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider">
                    Amount ({getCurrencySymbol(user?.travelPreferences?.currency)})
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono font-bold text-neutral-400 text-sm">
                      {getCurrencySymbol(user?.travelPreferences?.currency)}
                    </span>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      required
                      placeholder="0.00"
                      value={expenseAmount}
                      onChange={(e) => setExpenseAmount(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 bg-neutral-50 dark:bg-neutral-850 border border-neutral-200 dark:border-neutral-800 rounded-xl text-sm font-mono font-bold text-neutral-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-brand-500/20"
                    />
                  </div>
                </div>

                {/* Date Input */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider">
                    Date
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                    <input
                      type="date"
                      required
                      value={expenseDate}
                      onChange={(e) => setExpenseDate(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-neutral-50 dark:bg-neutral-850 border border-neutral-200 dark:border-neutral-800 rounded-xl text-xs font-semibold text-neutral-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-brand-500/20"
                    />
                  </div>
                </div>

                {/* Notes / Description */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider">
                    Notes / Description
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Dinner at coastal seafood cafe, metro transit card"
                    value={expenseNotes}
                    onChange={(e) => setExpenseNotes(e.target.value)}
                    className="w-full px-4 py-2.5 bg-neutral-50 dark:bg-neutral-850 border border-neutral-200 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-hidden focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setIsExpenseModalOpen(false)}
                    className="py-2 px-4 rounded-xl text-xs font-bold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingExpense}
                    className="py-2 px-5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-brand-500/15 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmittingExpense ? (
                      <>
                        <Sparkles className="w-3.5 h-3.5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        {editingExpenseId ? 'Update Expense' : 'Save Expense'}
                      </>
                    )}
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
