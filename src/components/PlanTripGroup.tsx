/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Compass, MapPin, Calendar, Users, DollarSign, Plus, CheckCircle2, 
  Trash2, Sparkles, ChevronRight, ChevronLeft, Plane, HelpCircle, 
  AlertCircle, Info, Copy, Check, Lock, Unlock, ArrowRight, UserPlus, LogOut,
  MessageSquare
} from 'lucide-react';
import { Trip, Attraction, TripBudget, TripMember, DestinationOption, getCurrencySymbol } from '../types';
import { detectIsDomestic, calculateRealisticBudget } from '../utils/budgetCalculator';
import { getComputedTripStatus } from '../utils/tripLifecycle';
import { TripGroupChat } from './TripGroupChat';
import DayWiseItinerary from './DayWiseItinerary';

interface PlanTripGroupProps {
  user: any;
  trips: Trip[];
  token?: string;
  onTripCreated: () => void;
  onCancel: () => void;
  initialViewMode?: 'hub' | 'create' | 'join';
  selectedTripId?: string;
}

export default function PlanTripGroup({ user, trips, token, onTripCreated, onCancel, initialViewMode = 'hub', selectedTripId }: PlanTripGroupProps) {
  // Navigation states
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null);
  const [viewMode, setViewMode] = useState<'hub' | 'create' | 'join'>(initialViewMode);
  const [activeGroupTab, setActiveGroupTab] = useState<'overview' | 'itinerary' | 'chat'>('overview');
  const [unreadChatCount, setUnreadChatCount] = useState<number>(0);

  const currentUserEmail = (user?.email || '').toLowerCase().trim();
  const getReadStorageKey = (tripId: string) => `tripmate_chat_last_read_${tripId}_${currentUserEmail}`;

  // Check unread messages for the active trip
  const checkUnreadMessages = async () => {
    if (!activeTrip?.id || !token || !currentUserEmail) return;
    try {
      const res = await fetch(`/api/trips/${activeTrip.id}/chat`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) return;
      const data = await res.json();
      const messages: any[] = data.messages || [];
      const storedLastRead = localStorage.getItem(getReadStorageKey(activeTrip.id));
      const lastReadTime = storedLastRead ? parseInt(storedLastRead, 10) : 0;

      // Unread: messages from other members created after lastReadTime
      const unread = messages.filter(m => {
        const isFromOther = (m.senderEmail || '').toLowerCase().trim() !== currentUserEmail;
        const msgTime = new Date(m.createdAt).getTime();
        return isFromOther && msgTime > lastReadTime;
      }).length;

      if (activeGroupTab === 'chat') {
        setUnreadChatCount(0);
        localStorage.setItem(getReadStorageKey(activeTrip.id), String(Date.now()));
      } else {
        setUnreadChatCount(unread);
      }
    } catch {
      // Safe fallback
    }
  };

  useEffect(() => {
    setActiveGroupTab('overview');
  }, [activeTrip?.id]);

  useEffect(() => {
    if (!activeTrip?.id) {
      setUnreadChatCount(0);
      return;
    }
    checkUnreadMessages();
    const interval = setInterval(checkUnreadMessages, 5000);
    return () => clearInterval(interval);
  }, [activeTrip?.id, activeGroupTab, token, currentUserEmail]);

  const handleOpenChat = () => {
    setActiveGroupTab('chat');
    setUnreadChatCount(0);
    if (activeTrip?.id) {
      localStorage.setItem(getReadStorageKey(activeTrip.id), String(Date.now()));
    }
  };

  useEffect(() => {
    if (selectedTripId) {
      const match = trips.find(t => t.id === selectedTripId);
      if (match) {
        setActiveTrip(match);
        setViewMode('hub');
      }
    }
  }, [selectedTripId, trips]);

  useEffect(() => {
    if (initialViewMode) {
      setViewMode(initialViewMode);
    }
  }, [initialViewMode]);

  // Periodic real-time synchronization for destination voting
  useEffect(() => {
    if (!activeTrip || activeTrip.destinationConfirmed || viewMode !== 'hub') return;

    const intervalId = setInterval(async () => {
      try {
        const activeToken = token || localStorage.getItem('tripmate_token');
        if (!activeToken) return;
        const res = await fetch(`/api/trips/${activeTrip.id}`, {
          headers: { 'Authorization': `Bearer ${activeToken}` }
        });
        if (res.ok) {
          const data = await res.json();
          if (data.trip) {
            setActiveTrip(prev => {
              if (!prev || prev.id !== data.trip.id) return data.trip;
              const prevVotesJson = JSON.stringify(prev.destinationOptions);
              const newVotesJson = JSON.stringify(data.trip.destinationOptions);
              if (prevVotesJson !== newVotesJson || prev.destinationConfirmed !== data.trip.destinationConfirmed) {
                return data.trip;
              }
              return prev;
            });
          }
        }
      } catch {
        // background sync non-blocking
      }
    }, 4000);

    return () => clearInterval(intervalId);
  }, [activeTrip?.id, activeTrip?.destinationConfirmed, viewMode, token]);
  
  // Create Form States
  const [title, setTitle] = useState('');
  const [isDomestic, setIsDomestic] = useState(true);
  const [startingLocation, setStartingLocation] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [rawOptions, setRawOptions] = useState<string[]>(['']);
  
  // Custom states
  const [invitationCodeInput, setInvitationCodeInput] = useState('');
  const [customDestinationOption, setCustomDestinationOption] = useState('');
  const [customAttraction, setCustomAttraction] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  // Status & Error indicators
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Real-time Expenses & Settlement States
  const [expenseCategory, setExpenseCategory] = useState('food');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expensePaidBy, setExpensePaidBy] = useState('');
  const [expenseNotes, setExpenseNotes] = useState('');
  const [expenseSplitBetween, setExpenseSplitBetween] = useState<string[]>([]);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [isSubmittingExpense, setIsSubmittingExpense] = useState(false);
  const [expenseFilter, setExpenseFilter] = useState<string>('all');

  // Pre-populate expense defaults when activeTrip changes
  useEffect(() => {
    if (activeTrip) {
      const approvedEmails = activeTrip.members?.filter(m => m.approved).map(m => m.email) || [];
      if (!expensePaidBy) {
        setExpensePaidBy(user.email);
      }
      setExpenseSplitBetween(approvedEmails);
    }
  }, [activeTrip]);

  // Auto-detect Domestic/International route context in Group Trip Planning
  useEffect(() => {
    const firstOption = rawOptions.find(o => o.trim().length > 0) || '';
    if (startingLocation || firstOption) {
      const autoDom = detectIsDomestic(startingLocation, firstOption);
      setIsDomestic(autoDom);
    }
  }, [startingLocation, rawOptions]);

  // Group filter
  const groupTrips = trips.filter(t => t.type === 'friends');

  // Fetch single trip to ensure real-time synced values
  const refreshActiveTrip = async (tripId: string) => {
    try {
      const token = localStorage.getItem('tripmate_token');
      const response = await fetch(`/api/trips`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        const found = (data.trips || []).find((t: Trip) => t.id === tripId);
        if (found) {
          setActiveTrip(found);
        }
      }
    } catch (err) {
      console.error('Error refreshing active trip:', err);
    }
  };

  // Set initial default options when creating a trip
  const handleAddRawOptionField = () => {
    setRawOptions([...rawOptions, '']);
  };

  const handleRawOptionChange = (idx: number, val: string) => {
    const updated = [...rawOptions];
    updated[idx] = val;
    setRawOptions(updated);
  };

  const handleRemoveRawOptionField = (idx: number) => {
    if (rawOptions.length <= 1) return;
    setRawOptions(rawOptions.filter((_, i) => i !== idx));
  };

  // Helper to copy code
  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  // Check user role & approval
  const getMemberStatus = (trip: Trip) => {
    const userIdentifier = (user?.email || user?.id || '').toLowerCase().trim();
    const found = trip.members?.find(m => 
      (m.email && m.email.toLowerCase().trim() === userIdentifier) || 
      (m.id && m.id.toLowerCase().trim() === userIdentifier)
    );
    const role = found?.role === 'organizer' ? 'organizer' : found?.role === 'co-organizer' ? 'co-organizer' : 'member';
    return found ? { isApproved: Boolean(found.approved), role } : { isApproved: false, role: 'member' };
  };

  // Create a collaborative group trip
  const handleCreateGroupTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const filteredOptions = rawOptions.map(o => o.trim()).filter(Boolean);
    if (filteredOptions.length === 0) {
      setError('Please add at least one destination option for voting.');
      setLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem('tripmate_token');
      // Auto-generate 6-character clean invitation code
      const uniqueCode = `TRIP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

      // Convert options list to structured DestinationOptions
      const destinationOptions: DestinationOption[] = filteredOptions.map(opt => ({
        name: opt,
        votes: []
      }));

      const payload = {
        title: title || 'Group Expedition',
        type: 'friends',
        isDomestic,
        startingLocation,
        country: isDomestic ? 'Domestic' : 'International',
        destination: 'Pending Confirmation',
        startDate,
        endDate,
        invitationCode: uniqueCode,
        destinationOptions,
        destinationConfirmed: false,
        attractions: [],
        budget: {
          hotel: 0,
          transport: 0,
          food: 0,
          localTransport: 0,
          activities: 0,
          entryTickets: 0,
          miscellaneous: 0,
          total: 0
        },
        members: [{
          email: user.email,
          name: user.name,
          approved: true,
          role: 'organizer'
        }],
        expenseMode: 'shared',
        status: 'upcoming'
      };

      const response = await fetch('/api/trips', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error('Could not persist collaborative trip in Cloud storage.');
      }

      const data = await response.json();
      setSuccessMsg('Collaborative trip successfully created!');
      onTripCreated();
      setActiveTrip(data.trip);
      setViewMode('hub');
    } catch (err: any) {
      setError(err?.message || 'Error occurred creating group trip.');
    } finally {
      setLoading(false);
    }
  };

  // Join a trip via code
  const handleJoinTripWithCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (!invitationCodeInput.trim()) {
      setError('Please provide a valid invitation code.');
      setLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem('tripmate_token');
      const response = await fetch('/api/trips/join', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ invitationCode: invitationCodeInput.trim() })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not join trip with this code.');
      }

      setSuccessMsg(data.message || 'Successfully joined trip! Awaiting organizer approval.');
      onTripCreated();
      setActiveTrip(data.trip);
      setViewMode('hub');
      setInvitationCodeInput('');
    } catch (err: any) {
      setError(err?.message || 'Failed to sync with invitation network.');
    } finally {
      setLoading(false);
    }
  };

  // Approve a member (organizer only)
  const handleApproveMember = async (memberEmail: string, approved: boolean) => {
    if (!activeTrip) return;
    setError(null);
    try {
      const token = localStorage.getItem('tripmate_token');
      const response = await fetch(`/api/trips/${activeTrip.id}/members`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ memberEmail, approved })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update member status.');
      }

      setActiveTrip(data.trip);
      onTripCreated();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Toggle user vote for a destination
  const handleVoteDestination = async (optionName: string) => {
    if (!activeTrip) return;
    setError(null);
    try {
      const activeToken = token || localStorage.getItem('tripmate_token');
      const response = await fetch(`/api/trips/${activeTrip.id}/destination-vote`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${activeToken}`
        },
        body: JSON.stringify({ optionName })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to register your vote.');
      }

      if (data.trip) {
        setActiveTrip(data.trip);
      }
      onTripCreated();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Add custom destination option (organizer only)
  const handleAddDestinationOption = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrip || !customDestinationOption.trim()) return;

    setError(null);
    try {
      const activeToken = token || localStorage.getItem('tripmate_token');
      const currentOptions = activeTrip.destinationOptions?.map(o => o.name) || [];
      const updatedOptions = [...currentOptions, customDestinationOption.trim()];

      const response = await fetch(`/api/trips/${activeTrip.id}/destination-options`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${activeToken}`
        },
        body: JSON.stringify({ options: updatedOptions })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to add destination option.');
      }

      if (data.trip) {
        setActiveTrip(data.trip);
      }
      setCustomDestinationOption('');
      onTripCreated();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Confirm final destination (organizer only)
  const handleConfirmDestination = async (destination: string) => {
    if (!activeTrip) return;
    setError(null);
    setLoading(true);

    try {
      const activeToken = token || localStorage.getItem('tripmate_token');
      const response = await fetch(`/api/trips/${activeTrip.id}/destination-confirm`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${activeToken}`
        },
        body: JSON.stringify({ destination })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to lock final destination.');
      }

      if (data.trip) {
        setActiveTrip(data.trip);
      }
      setSuccessMsg(`Destination confirmed as ${destination}! AI Itinerary and budget automatically populated.`);
      onTripCreated();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Add a manual attraction (any approved member can add)
  const handleAddManualAttraction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrip || !customAttraction.trim()) return;

    setError(null);
    try {
      const token = localStorage.getItem('tripmate_token');
      const currentAttractions = activeTrip.attractions || [];
      const newAttr: Attraction = {
        id: `custom-${Date.now()}`,
        name: customAttraction.trim(),
        selected: true,
        custom: true
      };

      const updatedAttractions = [...currentAttractions, newAttr];
      const response = await fetch(`/api/trips/${activeTrip.id}/attractions`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ attractions: updatedAttractions })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to add manual attraction.');
      }

      setActiveTrip(data.trip);
      setCustomAttraction('');
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Toggle attraction checkbox (any approved member)
  const handleToggleAttraction = async (id: string) => {
    if (!activeTrip) return;
    setError(null);

    try {
      const token = localStorage.getItem('tripmate_token');
      const updatedAttractions = (activeTrip.attractions || []).map(a => 
        a.id === id ? { ...a, selected: !a.selected } : a
      );

      const response = await fetch(`/api/trips/${activeTrip.id}/attractions`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ attractions: updatedAttractions })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to toggle attraction.');
      }

      setActiveTrip(data.trip);
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Delete custom attraction (any approved member)
  const handleDeleteAttraction = async (id: string) => {
    if (!activeTrip) return;
    setError(null);

    try {
      const token = localStorage.getItem('tripmate_token');
      const updatedAttractions = (activeTrip.attractions || []).filter(a => a.id !== id);

      const response = await fetch(`/api/trips/${activeTrip.id}/attractions`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ attractions: updatedAttractions })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete attraction.');
      }

      setActiveTrip(data.trip);
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Live slider changes (organizer only)
  const handleBudgetChange = (category: keyof TripBudget, val: number) => {
    if (!activeTrip) return;
    const updatedBudget = { ...(activeTrip.budget || {}), [category]: val } as TripBudget;
    
    // Live compute total
    const computedTotal = 
      (updatedBudget.hotel || 0) + 
      (updatedBudget.transport || 0) + 
      (updatedBudget.food || 0) + 
      (updatedBudget.localTransport || 0) + 
      (updatedBudget.activities || 0) + 
      (updatedBudget.entryTickets || 0) + 
      (updatedBudget.shopping || 0) + 
      (updatedBudget.miscellaneous || 0);
    
    updatedBudget.total = computedTotal;

    setActiveTrip({
      ...activeTrip,
      budget: updatedBudget
    });
  };

  // Background persistence on slider release
  const handlePersistBudget = async (budgetToPersist?: TripBudget) => {
    if (!activeTrip) return;
    try {
      const activeToken = token || localStorage.getItem('tripmate_token');
      const b = budgetToPersist || activeTrip.budget;
      const response = await fetch(`/api/trips/${activeTrip.id}/budget`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${activeToken}`
        },
        body: JSON.stringify({
          budget: b,
          expenseMode: activeTrip.expenseMode || 'shared'
        })
      });
      if (response.ok) {
        const data = await response.json();
        if (data.trip) {
          setActiveTrip(data.trip);
        }
        onTripCreated();
      }
    } catch {
      // Non-blocking save
    }
  };

  // Save budget adjustments & expense mode (organizer only)
  const handleSaveBudgetAndExpenses = async (mode?: 'shared' | 'organizer_managed') => {
    if (!activeTrip) return;
    setError(null);
    setLoading(true);

    try {
      const token = localStorage.getItem('tripmate_token');
      const response = await fetch(`/api/trips/${activeTrip.id}/budget`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          budget: activeTrip.budget,
          expenseMode: mode || activeTrip.expenseMode || 'shared'
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to persist budget decisions.');
      }

      setActiveTrip(data.trip);
      setSuccessMsg('Group budget configurations finalized successfully!');
      onTripCreated();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Clear messages
  useEffect(() => {
    if (error || successMsg) {
      const timer = setTimeout(() => {
        setError(null);
        setSuccessMsg(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [error, successMsg]);

  // Real-time background synchronization for active group trip, voting, and expenses
  useEffect(() => {
    if (!activeTrip) return;

    // Polling interval of 4 seconds for immediate background sync
    const interval = setInterval(() => {
      refreshActiveTrip(activeTrip.id);
    }, 4000);

    return () => clearInterval(interval);
  }, [activeTrip?.id]);

  // Shared Expenses Settlement Solver
  const calculateSettlements = () => {
    if (!activeTrip) return [];
    const approved = activeTrip.members?.filter(m => m.approved) || [];
    const expenses = activeTrip.expenses || [];
    
    // Initialize balances to 0 for all approved members
    const balances: { [email: string]: number } = {};
    approved.forEach(m => {
      balances[m.email.toLowerCase()] = 0;
    });

    // Calculate net balance for each person
    expenses.forEach(exp => {
      const amount = Number(exp.amount) || 0;
      const paidByEmail = exp.paidBy.toLowerCase();
      
      // Filter splitBetween to only count currently approved members to avoid dangles
      const participants = (exp.splitBetween || [])
        .map(e => e.toLowerCase())
        .filter(e => approved.some(m => m.email.toLowerCase() === e));

      if (participants.length === 0) return;

      const share = amount / participants.length;

      // The person who paid gets a positive credit of the total amount
      if (balances[paidByEmail] !== undefined) {
        balances[paidByEmail] += amount;
      }

      // Everyone who split it gets a negative debit of their share
      participants.forEach(pEmail => {
        if (balances[pEmail] !== undefined) {
          balances[pEmail] -= share;
        }
      });
    });

    // Separate into debtors and creditors
    const debtors: { email: string; name: string; balance: number }[] = [];
    const creditors: { email: string; name: string; balance: number }[] = [];

    approved.forEach(m => {
      const emailLower = m.email.toLowerCase();
      const bal = balances[emailLower] || 0;
      if (bal < -0.01) {
        debtors.push({ email: m.email, name: m.name, balance: bal });
      } else if (bal > 0.01) {
        creditors.push({ email: m.email, name: m.name, balance: bal });
      }
    });

    // Greedily match debtors with creditors
    const settlements: { from: string; fromName: string; to: string; toName: string; amount: number }[] = [];

    debtors.sort((a, b) => a.balance - b.balance); // most negative first
    creditors.sort((a, b) => b.balance - a.balance); // most positive first

    let dIdx = 0;
    let cIdx = 0;

    while (dIdx < debtors.length && cIdx < creditors.length) {
      const debtor = debtors[dIdx];
      const creditor = creditors[cIdx];

      const debtAmount = -debtor.balance;
      const creditAmount = creditor.balance;

      const settleValue = Math.min(debtAmount, creditAmount);

      if (settleValue > 0.01) {
        settlements.push({
          from: debtor.email,
          fromName: debtor.name,
          to: creditor.email,
          toName: creditor.name,
          amount: Math.round(settleValue * 100) / 100
        });
      }

      debtor.balance += settleValue;
      creditor.balance -= settleValue;

      if (Math.abs(debtor.balance) < 0.01) dIdx++;
      if (Math.abs(creditor.balance) < 0.01) cIdx++;
    }

    return settlements;
  };

  // Submit an expense (Add or Edit)
  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrip) return;
    setError(null);
    setIsSubmittingExpense(true);

    const amountNum = Number(expenseAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setError('Please specify a valid positive expense amount.');
      setIsSubmittingExpense(false);
      return;
    }

    if (!expensePaidBy) {
      setError('Please specify who paid for this expense.');
      setIsSubmittingExpense(false);
      return;
    }

    const mode = activeTrip.expenseMode || 'shared';
    const splitBetweenList = mode === 'shared' ? expenseSplitBetween : (activeTrip.members?.filter(m => m.approved).map(m => m.email) || []);
    if (mode === 'shared' && splitBetweenList.length === 0) {
      setError('Please select at least one traveler to split this expense with.');
      setIsSubmittingExpense(false);
      return;
    }

    try {
      const token = localStorage.getItem('tripmate_token');
      const url = editingExpenseId 
        ? `/api/trips/${activeTrip.id}/expenses/${editingExpenseId}`
        : `/api/trips/${activeTrip.id}/expenses`;
      const method = editingExpenseId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          expense: {
            category: expenseCategory,
            amount: amountNum,
            paidBy: expensePaidBy,
            splitBetween: splitBetweenList,
            notes: expenseNotes,
            date: new Date().toISOString().split('T')[0]
          }
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to persist expense transaction.');
      }

      setActiveTrip(data.trip);
      setSuccessMsg(editingExpenseId ? 'Expense updated successfully!' : 'Expense added successfully!');
      onTripCreated();

      // Reset form
      setExpenseAmount('');
      setExpenseNotes('');
      setEditingExpenseId(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSubmittingExpense(false);
    }
  };

  // Delete an expense
  const handleDeleteExpense = async (expenseId: string) => {
    if (!activeTrip) return;
    setError(null);
    try {
      const token = localStorage.getItem('tripmate_token');
      const response = await fetch(`/api/trips/${activeTrip.id}/expenses/${expenseId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete expense.');
      }

      setActiveTrip(data.trip);
      setSuccessMsg('Expense deleted successfully.');
      onTripCreated();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Update member contribution
  const handleUpdateContribution = async (memberEmail: string, contribution: number) => {
    if (!activeTrip) return;
    setError(null);
    try {
      const token = localStorage.getItem('tripmate_token');
      const response = await fetch(`/api/trips/${activeTrip.id}/contributions`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ memberEmail, contribution })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update contribution.');
      }

      setActiveTrip(data.trip);
      onTripCreated();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Toggle trip status (Complete/Active)
  const handleToggleTripStatus = async () => {
    if (!activeTrip) return;
    setError(null);
    const newStatus = activeTrip.status === 'completed' ? 'active' : 'completed';
    try {
      const token = localStorage.getItem('tripmate_token');
      const response = await fetch(`/api/trips/${activeTrip.id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update trip status.');
      }

      setActiveTrip(data.trip);
      setSuccessMsg(`Trip successfully marked as ${newStatus}!`);
      onTripCreated();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Update member role (e.g., Promote/Demote)
  const handleUpdateMemberRole = async (memberEmail: string, role: 'organizer' | 'co-organizer' | 'member') => {
    if (!activeTrip) return;
    setError(null);
    try {
      const token = localStorage.getItem('tripmate_token');
      const response = await fetch(`/api/trips/${activeTrip.id}/members`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ memberEmail, role })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update member role.');
      }

      setActiveTrip(data.trip);
      setSuccessMsg('Member role updated successfully!');
      onTripCreated();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto py-8 px-4 sm:px-6">
      
      {/* Dynamic Notifications */}
      <AnimatePresence>
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-55 bg-red-50 border border-red-100 text-red-700 p-4 rounded-2xl text-xs flex items-start gap-2.5 shadow-xl max-w-md"
          >
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-500 mt-0.5" />
            <div>
              <p className="font-bold">Colleague Sync Incident</p>
              <p className="mt-0.5 leading-relaxed">{error}</p>
            </div>
          </motion.div>
        )}
        {successMsg && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-55 bg-emerald-50 border border-emerald-100 text-emerald-800 p-4 rounded-2xl text-xs flex items-start gap-2.5 shadow-xl max-w-md"
          >
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-500 mt-0.5" />
            <div>
              <p className="font-bold">Coordinated Successfully</p>
              <p className="mt-0.5 leading-relaxed">{successMsg}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Primary header & Navigation tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-4 border-b border-neutral-200/50">
        <div>
          <span className="text-[10px] font-mono tracking-widest text-orange-600 bg-orange-50 px-2.5 py-0.5 rounded-md uppercase font-bold">
            MODULE 4 • COLLABORATIVE PORTAL
          </span>
          <h2 className="text-2xl font-extrabold text-neutral-900 heading-display mt-1">
            Friends & Colleagues Hub
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {activeTrip && (
            <button
              onClick={() => {
                setActiveTrip(null);
                setViewMode('hub');
              }}
              className="py-1.5 px-3 rounded-lg border border-neutral-200 hover:bg-neutral-50 text-xs font-bold text-neutral-600 transition-colors cursor-pointer"
            >
              Exit Trip Hub
            </button>
          )}
          <button 
            onClick={onCancel}
            className="py-1.5 px-3 text-xs font-bold text-neutral-400 hover:text-neutral-600 transition-colors cursor-pointer"
          >
            Exit Module
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        
        {/* VIEW 1: HUB LANDING - List current trips, join or create buttons */}
        {!activeTrip && viewMode === 'hub' && (
          <motion.div
            key="hub"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            {/* Quick CTAs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setViewMode('create')}
                className="p-6 bg-gradient-to-br from-orange-50/50 to-amber-50/30 border border-orange-100 hover:border-orange-200 rounded-3xl text-left transition-all cursor-pointer group flex flex-col justify-between h-40 shadow-xs hover:shadow-md"
              >
                <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center text-white">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-neutral-900 flex items-center gap-1.5 group-hover:text-orange-600">
                    Plan New Group Trip
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </h4>
                  <p className="text-[11px] text-neutral-500 mt-1 leading-normal">
                    Generate an invitation code, define destination options, and vote collectively.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('join')}
                className="p-6 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 rounded-3xl text-left transition-all cursor-pointer group flex flex-col justify-between h-40 shadow-xs hover:shadow-md"
              >
                <div className="w-10 h-10 bg-neutral-900 dark:bg-white rounded-xl flex items-center justify-center text-white dark:text-neutral-900">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-neutral-900 dark:text-white flex items-center gap-1.5 group-hover:text-neutral-700 dark:group-hover:text-neutral-200">
                    Join Existing Trip
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </h4>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 leading-normal">
                    Enter an invitation code to join a trip created by someone else.
                  </p>
                </div>
              </button>
            </div>

            {/* Existing Collaborative trips list */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-widest">Active Coordinated Trips</h3>
              {groupTrips.length === 0 ? (
                <div className="bg-neutral-50 dark:bg-neutral-850 rounded-2xl p-8 border border-neutral-200/40 dark:border-neutral-800 text-center py-10">
                  <Compass className="w-8 h-8 text-neutral-300 dark:text-neutral-600 mx-auto mb-2 animate-spin" style={{ animationDuration: '40s' }} />
                  <p className="text-xs font-bold text-neutral-600 dark:text-neutral-300">No group trips coordinated yet.</p>
                  <p className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-0.5">Plan a new group trip above or join one with an invite code.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {groupTrips.map(t => {
                    const approvedCount = t.members?.filter(m => m.approved).length || 1;
                    const pendingCount = t.members?.filter(m => !m.approved).length || 0;
                    const { isApproved, role } = getMemberStatus(t);

                    return (
                      <div 
                        key={t.id}
                        onClick={() => {
                          setActiveTrip(t);
                          refreshActiveTrip(t.id);
                        }}
                        className="p-4 bg-white dark:bg-neutral-900 hover:bg-neutral-50/50 dark:hover:bg-neutral-800/50 border border-neutral-200/60 dark:border-neutral-800 rounded-2xl cursor-pointer flex items-center justify-between transition-all"
                      >
                        <div className="flex items-center gap-3.5">
                          <div className="w-10 h-10 bg-orange-50/50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 rounded-xl border border-orange-100 dark:border-orange-900/50 flex items-center justify-center flex-shrink-0">
                            <Users className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <h4 className="text-xs font-bold text-neutral-900 dark:text-white">{t.title}</h4>
                              {role === 'organizer' ? (
                                <span className="text-[8px] font-mono bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 px-1 rounded-sm font-bold uppercase">ORGANIZER</span>
                              ) : (
                                <span className="text-[8px] font-mono bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 px-1 rounded-sm font-bold uppercase">CREW MEMBER</span>
                              )}
                              {!isApproved && (
                                <span className="text-[8px] font-mono bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 px-1 rounded-sm font-bold uppercase">PENDING APPROVAL</span>
                              )}
                            </div>
                            <p className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-0.5">
                              {t.destinationConfirmed ? `Confirmed: ${t.destination}` : '🗳️ Destination Voting active'} • {approvedCount} approved members {pendingCount > 0 && `(${pendingCount} pending)`}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold font-mono text-neutral-700 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded-md">
                            {t.invitationCode}
                          </span>
                          <ChevronRight className="w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* VIEW 2: CREATE GROUP EXPEDITION */}
        {viewMode === 'create' && (
          <motion.div
            key="create-group"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-neutral-200/60 dark:border-neutral-800 space-y-5"
          >
            <div>
              <h3 className="text-base font-extrabold text-neutral-900 dark:text-white">Initiate Group Expedition</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Form a collective, set multiple destination options for democracy, and coordinate.</p>
            </div>

            <form onSubmit={handleCreateGroupTrip} className="space-y-4 text-xs text-neutral-700 dark:text-neutral-300">
              
              {/* Trip Title */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-neutral-500 dark:text-neutral-400 uppercase">Trip Budget Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Annual Team Retreat, EuroTrip 2026"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl focus:bg-white dark:focus:bg-neutral-800 focus:outline-hidden focus:ring-1 focus:ring-orange-500/20 text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                />
              </div>

              {/* Context Flight */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-neutral-500 dark:text-neutral-400 uppercase">Starting From</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-2.5 w-3.5 h-3.5 text-neutral-400 dark:text-neutral-500" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. San Francisco, USA"
                      value={startingLocation}
                      onChange={(e) => setStartingLocation(e.target.value)}
                      className="w-full pl-8 pr-4 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl focus:bg-white dark:focus:bg-neutral-800 focus:outline-hidden text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-neutral-500 dark:text-neutral-400 uppercase">Route Category</label>
                  <div className="py-2 px-3 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-xs font-extrabold text-neutral-800 dark:text-neutral-200 flex items-center justify-between border border-neutral-200 dark:border-neutral-700 h-[38px]">
                    <span className="flex items-center gap-1.5">
                      <Plane className="w-3.5 h-3.5 text-brand-500" />
                      {isDomestic ? 'Domestic Trip' : 'International Trip'}
                    </span>
                    <span className="text-[9px] font-normal text-neutral-500 dark:text-neutral-400 bg-white dark:bg-neutral-900 px-1.5 py-0.5 rounded border border-neutral-200 dark:border-neutral-700">
                      Auto-detected
                    </span>
                  </div>
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-neutral-500 uppercase">Departure Date</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-4 py-2 bg-neutral-50 border border-neutral-200 rounded-xl focus:bg-white focus:outline-hidden"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-neutral-500 uppercase">Return Date</label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-4 py-2 bg-neutral-50 border border-neutral-200 rounded-xl focus:bg-white focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Destination Voting Options */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="block text-[10px] font-bold text-neutral-500 uppercase">Democracy Destination Options</label>
                  <button
                    type="button"
                    onClick={handleAddRawOptionField}
                    className="text-orange-600 hover:text-orange-700 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Destination choice
                  </button>
                </div>
                
                <div className="space-y-2">
                  {rawOptions.map((opt, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        type="text"
                        required
                        placeholder={`e.g. Option ${i + 1} (e.g. Kyoto, Hawaii, Iceland)`}
                        value={opt}
                        onChange={(e) => handleRawOptionChange(i, e.target.value)}
                        className="flex-1 px-4 py-2 bg-neutral-50 border border-neutral-200 rounded-xl focus:bg-white focus:outline-hidden"
                      />
                      {rawOptions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveRawOptionField(i)}
                          className="text-neutral-400 hover:text-red-500 p-2 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-between pt-4 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setViewMode('hub')}
                  className="py-2.5 px-4 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-bold rounded-xl transition-all cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="py-2.5 px-6 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white font-bold rounded-xl shadow-md shadow-orange-500/10 cursor-pointer disabled:opacity-50 transition-all flex items-center gap-1.5"
                >
                  {loading ? <Sparkles className="w-3.5 h-3.5 animate-spin" /> : <Users className="w-3.5 h-3.5" />}
                  Generate Group Budget & Invite Code
                </button>
              </div>

            </form>
          </motion.div>
        )}

        {/* VIEW 3: JOIN GROUP EXPEDITION WITH CODE */}
        {viewMode === 'join' && (
          <motion.div
            key="join-group"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="bg-white p-6 rounded-3xl border border-neutral-200/60 space-y-4"
          >
            <div>
              <h3 className="text-base font-extrabold text-neutral-900">Enter Expedition Token</h3>
              <p className="text-xs text-neutral-500">Insert an active invitation code received from your colleague/organizer to submit approval.</p>
            </div>

            <form onSubmit={handleJoinTripWithCode} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-neutral-500 uppercase">Invitation Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. TRIP-VOTE5"
                  value={invitationCodeInput}
                  onChange={(e) => setInvitationCodeInput(e.target.value.toUpperCase())}
                  className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl focus:bg-white text-center font-mono font-bold tracking-widest text-lg uppercase focus:outline-hidden focus:ring-1 focus:ring-neutral-900"
                />
              </div>

              <div className="flex justify-between pt-4 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => {
                    if (initialViewMode === 'join' && onCancel) {
                      onCancel();
                    } else {
                      setViewMode('hub');
                    }
                  }}
                  className="py-2.5 px-4 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-bold rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="py-2.5 px-6 bg-neutral-900 hover:bg-neutral-800 text-white font-bold rounded-xl shadow-md cursor-pointer disabled:opacity-50 transition-all flex items-center gap-1.5"
                >
                  {loading ? <Sparkles className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
                  Submit Request
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {/* VIEW 4: ACTIVE GROUP EXPEDITION HUB PANEL */}
        {activeTrip && (
          <motion.div
            key="active-hub"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6"
          >
            {/* Header info card */}
            <div className="p-5 bg-neutral-900 text-white rounded-3xl relative overflow-hidden border border-neutral-800 shadow-xl">
              <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500 rounded-full blur-3xl opacity-15 pointer-events-none" />
              
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[9px] font-mono tracking-wider text-orange-400 bg-orange-950/50 px-2 py-0.5 rounded-sm font-bold uppercase">
                      ACTIVE EXPEDITION
                    </span>
                    <span className="text-neutral-500 text-xs">•</span>
                    <span className="text-neutral-400 text-xs font-mono">
                      {new Date(activeTrip.startDate).toLocaleDateString()} - {new Date(activeTrip.endDate).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="text-xl font-extrabold heading-display">{activeTrip.title}</h3>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    Starting Point: {activeTrip.startingLocation}
                  </p>
                </div>

                {/* Actions & Invitation Box */}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (activeGroupTab === 'chat') {
                        setActiveGroupTab('overview');
                      } else {
                        handleOpenChat();
                      }
                    }}
                    className={`px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 border ${
                      activeGroupTab === 'chat'
                        ? 'bg-white text-neutral-900 border-white shadow-md'
                        : 'bg-white/10 hover:bg-white/20 text-white border-white/10'
                    }`}
                    title={activeGroupTab === 'chat' ? 'Switch to Trip Overview' : 'Open Trip Group Chat'}
                  >
                    <MessageSquare className={`w-4 h-4 ${activeGroupTab === 'chat' ? 'text-orange-500' : 'text-orange-400'}`} />
                    <span>{activeGroupTab === 'chat' ? 'Trip Details' : 'Trip Chat'}</span>
                    {unreadChatCount > 0 && activeGroupTab !== 'chat' && (
                      <span className="flex items-center gap-1 bg-red-500 text-white font-extrabold text-[10px] px-1.5 py-0.5 rounded-full shadow-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                        {unreadChatCount}
                      </span>
                    )}
                  </button>

                  <div className="bg-white/5 border border-white/10 rounded-2xl p-3 flex items-center justify-between gap-4">
                    <div>
                      <span className="block text-[8px] font-mono text-neutral-500 uppercase tracking-widest font-bold">Invite Code</span>
                      <span className="font-mono text-sm font-extrabold text-orange-400 tracking-wider uppercase">
                        {activeTrip.invitationCode}
                      </span>
                    </div>
                    <button
                      onClick={() => handleCopyCode(activeTrip.invitationCode || '')}
                      className="p-2 bg-white/10 hover:bg-white/20 active:bg-white/30 rounded-xl transition-all cursor-pointer text-neutral-300"
                      title="Copy Invitation Token"
                    >
                      {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Sub-navigation Tabs: Trip Overview vs Trip Chat */}
            <div className="flex items-center justify-between gap-2 border-b border-neutral-200/80 pb-2">
              <div className="flex items-center gap-1.5 p-1 bg-neutral-100 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setActiveGroupTab('overview')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeGroupTab === 'overview'
                      ? 'bg-white text-neutral-900 shadow-xs'
                      : 'text-neutral-500 hover:text-neutral-900'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Trip Overview</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGroupTab('itinerary')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeGroupTab === 'itinerary'
                      ? 'bg-white text-brand-600 shadow-xs'
                      : 'text-neutral-500 hover:text-neutral-900'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5 text-brand-500" />
                  <span>Itinerary</span>
                  {activeTrip.destinationConfirmed && activeTrip.attractions && activeTrip.attractions.length > 0 && (
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-brand-50 text-brand-600">
                      {activeTrip.attractions.length}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleOpenChat}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeGroupTab === 'chat'
                      ? 'bg-white text-orange-600 shadow-xs'
                      : 'text-neutral-500 hover:text-neutral-900'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5 text-orange-500" />
                  <span>Trip Chat</span>
                  {unreadChatCount > 0 && activeGroupTab !== 'chat' && (
                    <span className="bg-red-500 text-white font-extrabold text-[9px] px-1.5 py-0.5 rounded-full leading-none flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      {unreadChatCount}
                    </span>
                  )}
                  {!getMemberStatus(activeTrip).isApproved && (
                    <span className="text-[8px] font-mono bg-amber-100 text-amber-800 px-1 py-0.2 rounded">Restricted</span>
                  )}
                </button>
              </div>
            </div>

            {/* Conditional Tab Rendering: Trip Chat vs Itinerary vs Trip Overview */}
            {activeGroupTab === 'chat' ? (
              <TripGroupChat
                trip={activeTrip}
                currentUser={user}
                token={token}
                onClose={() => setActiveGroupTab('overview')}
                onMarkAsRead={() => {
                  setUnreadChatCount(0);
                  if (activeTrip?.id) {
                    localStorage.setItem(getReadStorageKey(activeTrip.id), String(Date.now()));
                  }
                }}
              />
            ) : activeGroupTab === 'itinerary' ? (
              !activeTrip.destinationConfirmed ? (
                <div className="bg-white dark:bg-neutral-900 rounded-3xl p-12 border border-neutral-200/60 dark:border-neutral-800 text-center space-y-3 shadow-xs">
                  <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                    <Compass className="w-7 h-7" />
                  </div>
                  <h4 className="text-base font-extrabold text-neutral-900 dark:text-white heading-display">
                    Destination Not Confirmed Yet
                  </h4>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto leading-relaxed">
                    The expedition itinerary and attractions will be generated once the organizer confirms the final destination on the Democracy Board.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveGroupTab('overview')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-bold transition-all hover:opacity-90 cursor-pointer mt-2"
                  >
                    <span>Back to Trip Overview</span>
                  </button>
                </div>
              ) : (
                <DayWiseItinerary
                  trip={activeTrip}
                  user={user}
                  token={token}
                  onTripUpdated={(updated) => {
                    setActiveTrip(updated);
                    onTripCreated();
                  }}
                />
              )
            ) : (
              <>

            {/* Check Member status/approval warning */}
            {!getMemberStatus(activeTrip).isApproved && (
              <div className="bg-amber-50 border border-amber-100 text-amber-800 p-4 rounded-2xl text-xs flex items-start gap-2.5 shadow-xs">
                <AlertCircle className="w-4.5 h-4.5 flex-shrink-0 text-amber-500 mt-0.5" />
                <div>
                  <p className="font-bold uppercase tracking-wider text-[10px]">Awaiting Organizer Approval</p>
                  <p className="mt-0.5 leading-relaxed font-medium">
                    You have successfully registered on this trip using the invitation token. You will gain full access to voting, custom attraction planning, and real-time budgets once the organizer approves you!
                  </p>
                </div>
              </div>
            )}

            {/* Grid for Members Control & Dest Voting */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Left Column: Members Management */}
              <div className="md:col-span-1 bg-white p-5 rounded-3xl border border-neutral-200/50 space-y-4">
                <div className="border-b border-neutral-100 pb-2">
                  <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider">Expedition Crew</h4>
                  <p className="text-[10px] text-neutral-400">Total crew count: {activeTrip.members?.length || 1}</p>
                </div>

                <div className="space-y-2.5">
                  {/* List Approved Members */}
                  <div>
                    <span className="text-[9px] font-mono text-neutral-400 font-bold block mb-1.5 uppercase tracking-wider">Approved Members</span>
                    <div className="space-y-1.5">
                      {activeTrip.members?.filter(m => m.approved).map((member, idx) => {
                        const { role: currentUserRole } = getMemberStatus(activeTrip);
                        const isPrimaryOrganizer = member.role === 'organizer';
                        const isSelf = member.email.toLowerCase() === user.email.toLowerCase();
                        const showRoleSelector = currentUserRole === 'organizer' && !isPrimaryOrganizer && !isSelf;

                        return (
                          <div key={idx} className="flex flex-col gap-1.5 p-2 rounded-xl hover:bg-neutral-50 border border-neutral-100/50 bg-white shadow-2xs">
                            <div className="flex items-center justify-between text-xs">
                              <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-full bg-orange-100 text-[10px] font-extrabold text-orange-700 flex items-center justify-center font-mono flex-shrink-0">
                                  {member.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <span className="font-semibold block text-neutral-800 leading-tight truncate">{member.name}</span>
                                  <span className="text-[9px] text-neutral-400 font-mono block leading-none truncate">{member.email}</span>
                                </div>
                              </div>
                              
                              <div className="flex items-center gap-1">
                                {showRoleSelector ? (
                                  <select
                                    value={member.role}
                                    onChange={(e) => handleUpdateMemberRole(member.email, e.target.value as any)}
                                    className="text-[9px] bg-neutral-100 text-neutral-700 rounded px-1.5 py-0.5 font-bold cursor-pointer border-none focus:outline-hidden"
                                  >
                                    <option value="member">Crew Member</option>
                                    <option value="co-organizer">Co-Organizer</option>
                                  </select>
                                ) : (
                                  <span className={`text-[8px] font-mono px-2 py-0.5 rounded-sm uppercase font-bold tracking-wider ${member.role === 'organizer' ? 'bg-orange-100 text-orange-800' : member.role === 'co-organizer' ? 'bg-purple-100 text-purple-800' : 'bg-neutral-100 text-neutral-600'}`}>
                                    {member.role === 'organizer' ? 'Organizer' : member.role === 'co-organizer' ? 'Co-Organizer' : 'Crew Member'}
                                  </span>
                                )}
                              </div>
                            </div>

                            {activeTrip.expenseMode === 'organizer_managed' && (
                              <div className="flex justify-between items-center mt-1 text-[10px] pl-8 border-t border-neutral-100/60 pt-1 text-neutral-400">
                                <span className="font-semibold">Paid Contrib:</span>
                                <span className="font-mono text-neutral-800 font-bold">${member.contribution || 0}</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* List Pending Approval Members (Organizer only sees approving buttons, members see list only) */}
                  {activeTrip.members?.some(m => !m.approved) && (
                    <div className="pt-3 border-t border-neutral-100">
                      <span className="text-[9px] font-mono text-amber-600 font-bold block mb-1.5 uppercase tracking-wider">
                        Pending Approvals ({activeTrip.members?.filter(m => !m.approved).length})
                      </span>
                      
                      <div className="space-y-2">
                        {activeTrip.members?.filter(m => !m.approved).map((member, idx) => {
                          const isOrganizer = getMemberStatus(activeTrip).role === 'organizer';

                          return (
                            <div key={idx} className="flex flex-col gap-1.5 text-xs p-2 bg-amber-50/50 border border-amber-100/30 rounded-xl">
                              <div className="flex items-center gap-2">
                                <div className="w-5 h-5 rounded-full bg-amber-100 text-[9px] font-bold text-amber-700 flex items-center justify-center font-mono">
                                  {member.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <span className="font-semibold block text-neutral-800 leading-tight truncate">{member.name}</span>
                                  <span className="text-[9px] text-neutral-400 font-mono block leading-none truncate">{member.email}</span>
                                </div>
                              </div>
                              
                              {/* Organizer Action Buttons */}
                              {isOrganizer ? (
                                <div className="flex gap-1.5 mt-1">
                                  <button
                                    onClick={() => handleApproveMember(member.email, true)}
                                    className="flex-1 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[9px] rounded-lg transition-colors cursor-pointer"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    onClick={() => handleApproveMember(member.email, false)}
                                    className="py-1 px-2.5 bg-neutral-200 hover:bg-neutral-300 text-neutral-700 font-semibold text-[9px] rounded-lg transition-colors cursor-pointer"
                                  >
                                    Decline
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[8px] text-neutral-400 font-medium italic block">Awaiting approval...</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                </div>
              </div>

              {/* Right Columns (2/3): Democracy voting panel OR Attraction/Budget Panel depending on confirmation */}
              <div className="md:col-span-2 space-y-6">
                
                {/* PHASE 1: DESTINATION SELECTION & DEMOCRACY VOTING */}
                {!activeTrip.destinationConfirmed ? (
                  <div className="bg-white p-5 rounded-3xl border border-neutral-200/50 space-y-4">
                    <div className="border-b border-neutral-100 pb-2 flex justify-between items-center">
                      <div>
                        <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider flex items-center gap-1">
                          🗳️ Democracy Board
                        </h4>
                        <p className="text-[10px] text-neutral-400">Vote for your favorite destination option. Organizer holds final approval.</p>
                      </div>
                    </div>

                    {/* Show Destination Choices and Vote tally */}
                    <div className="space-y-2.5">
                      {(() => {
                        const destinationOpts = activeTrip.destinationOptions || [];
                        const maxVotes = Math.max(0, ...destinationOpts.map((o: any) => o.votes?.length || 0));
                        const memberStatus = getMemberStatus(activeTrip);
                        const isOrganizer = memberStatus.role === 'organizer';
                        const isCrewApproved = memberStatus.isApproved || isOrganizer;
                        const leadingOptions = destinationOpts.filter((o: any) => (o.votes?.length || 0) === maxVotes && maxVotes > 0);
                        const userEmail = (user?.email || user?.id || '').toLowerCase().trim();

                        return (
                          <>
                            {/* Organizer Leading Status Banner */}
                            {isOrganizer && maxVotes > 0 && (
                              <div className="p-3 bg-amber-50/90 border border-amber-200/80 rounded-2xl flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2">
                                  <span className="text-base">👑</span>
                                  <div>
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">Leading Choice</span>
                                    <span className="text-xs font-extrabold text-neutral-900">
                                      {leadingOptions.map((o: any) => o.name).join(', ')}
                                      <span className="ml-1.5 text-[11px] font-medium text-amber-700 font-mono">
                                        ({maxVotes} {maxVotes === 1 ? 'vote' : 'votes'})
                                      </span>
                                    </span>
                                  </div>
                                </div>
                                <span className="text-[10px] text-amber-900/70 font-medium hidden sm:inline">
                                  Review votes and confirm destination below
                                </span>
                              </div>
                            )}

                            {destinationOpts.map((opt: any, idx: number) => {
                              const userVoted = (opt.votes || []).some((v: string) => v?.toLowerCase().trim() === userEmail);
                              const voteCount = opt.votes?.length || 0;
                              const isWinning = maxVotes > 0 && voteCount === maxVotes;

                              return (
                                <div 
                                  key={idx}
                                  className={`p-3.5 border rounded-2xl flex items-center justify-between transition-all ${
                                    userVoted 
                                      ? 'border-orange-500 bg-orange-50/20 shadow-xs' 
                                      : isWinning 
                                        ? 'border-amber-300 bg-amber-50/10' 
                                        : 'border-neutral-200 hover:border-neutral-300'
                                  }`}
                                >
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs font-bold text-neutral-900">{opt.name}</span>
                                      {isWinning && (
                                        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-200/60 flex items-center gap-0.5">
                                          👑 Leading
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-1.5 text-[10px] text-neutral-500">
                                      <Users className="w-3 h-3 text-neutral-400" />
                                      <span className="font-semibold text-neutral-700">
                                        {voteCount} {voteCount === 1 ? 'vote' : 'votes'}
                                      </span>
                                      {opt.votes && opt.votes.length > 0 && (
                                        <span className="text-neutral-400 font-mono text-[9px]">
                                          ({opt.votes.map((v: string) => v.split('@')[0]).join(', ')})
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    {/* Vote button */}
                                    <button
                                      disabled={!isCrewApproved}
                                      onClick={() => handleVoteDestination(opt.name)}
                                      className={`py-1.5 px-3 rounded-xl text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                                        userVoted 
                                          ? 'bg-orange-600 hover:bg-orange-700 text-white shadow-xs' 
                                          : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 disabled:opacity-50'
                                      }`}
                                    >
                                      {userVoted ? (
                                        <>
                                          <Check className="w-3 h-3 text-white" /> Voted
                                        </>
                                      ) : (
                                        'Vote'
                                      )}
                                    </button>

                                    {/* Confirm destination button (Organizer only) */}
                                    {isOrganizer && (
                                      <button
                                        disabled={loading}
                                        onClick={() => handleConfirmDestination(opt.name)}
                                        className="py-1.5 px-3 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 disabled:opacity-50 shadow-xs"
                                        title="Manually confirm and lock this destination for the trip"
                                      >
                                        {loading ? (
                                          'Confirming...'
                                        ) : (
                                          <>
                                            <Check className="w-3 h-3 text-emerald-400" /> Confirm Destination
                                          </>
                                        )}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </>
                        );
                      })()}

                      {/* Organizer option addition form */}
                      {getMemberStatus(activeTrip).role === 'organizer' && (
                        <form onSubmit={handleAddDestinationOption} className="flex gap-2 pt-2">
                          <input
                            type="text"
                            placeholder="Propose another choice..."
                            value={customDestinationOption}
                            onChange={(e) => setCustomDestinationOption(e.target.value)}
                            className="flex-1 px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:bg-white focus:outline-hidden"
                          />
                          <button
                            type="submit"
                            className="bg-neutral-900 hover:bg-neutral-800 text-white font-bold px-4 rounded-xl text-xs flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" /> Add
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                ) : (
                  
                  // DEMOCRACY LOCK ACHIEVED: SHOW CONFIRMED BANNER
                  <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 p-4.5 rounded-3xl flex items-start gap-3 shadow-xs">
                    <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600 mt-0.5" />
                    <div className="flex-1">
                      <span className="text-[9px] font-mono uppercase bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-sm font-bold tracking-wider">
                        DEMOCRACY COMPLETE
                      </span>
                      <h4 className="text-sm font-extrabold text-neutral-900 mt-1">
                        Destination confirmed as: <span className="text-emerald-700 font-extrabold">{activeTrip.destination}</span>
                      </h4>
                      <p className="mt-0.5 leading-relaxed text-xs text-neutral-600 font-medium">
                        The group consensus has been established. The organizer has confirmed this destination option, prompting immediate AI suggestion generation.
                      </p>
                    </div>
                  </div>
                )}

                {/* PHASE 2: ATTRACTIONS & COLLABORATIVE PLANNING (Only available once locked) */}
                {activeTrip.destinationConfirmed && (
                  <div className="bg-white p-5 rounded-3xl border border-neutral-200/50 space-y-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono tracking-wider font-bold text-orange-500 bg-orange-50 px-2 py-0.5 rounded-md uppercase">AI-SUGGESTED ITINERARY</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveGroupTab('itinerary')}
                            className="py-1 px-2.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-600 text-[11px] font-bold transition flex items-center gap-1 cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>Day Itinerary & Route Optimizer</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                          <span className="text-neutral-400 text-xs font-mono">Location: {activeTrip.destination}</span>
                        </div>
                      </div>
                      <h3 className="text-base font-extrabold text-neutral-900 mt-1">Select & Propose Spots</h3>
                      <p className="text-xs text-neutral-500">Every crew member can select spots or manually add unique hidden gems.</p>
                    </div>

                    {/* Attractions list with check/uncheck persistence */}
                    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                      {(activeTrip.attractions || []).map((attr) => {
                        const isCrewApproved = getMemberStatus(activeTrip).isApproved;

                        return (
                          <div 
                            key={attr.id}
                            onClick={() => isCrewApproved && handleToggleAttraction(attr.id)}
                            className={`p-3 rounded-xl border flex items-center justify-between transition-all ${isCrewApproved ? 'cursor-pointer' : ''} ${attr.selected ? 'border-orange-500 bg-orange-50/10' : 'border-neutral-200 text-neutral-400'}`}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center ${attr.selected ? 'bg-orange-500 border-orange-500 text-white' : 'border-neutral-300'}`}>
                                {attr.selected && <Check className="w-3.5 h-3.5" />}
                              </div>
                              <span className={`text-xs font-bold ${attr.selected ? 'text-neutral-800' : 'text-neutral-400 line-through'}`}>{attr.name}</span>
                              {attr.custom && (
                                <span className="text-[8px] font-mono font-bold bg-neutral-100 text-neutral-600 px-1.5 py-0.5 rounded-sm">CUSTOM</span>
                              )}
                            </div>
                            {attr.custom && isCrewApproved && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteAttraction(attr.id);
                                }}
                                className="text-neutral-400 hover:text-red-600 p-1 rounded-sm cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Adding Attraction Form (approved crew only) */}
                    {getMemberStatus(activeTrip).isApproved ? (
                      <form onSubmit={handleAddManualAttraction} className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Manually add a spot to list..."
                          value={customAttraction}
                          onChange={(e) => setCustomAttraction(e.target.value)}
                          className="flex-1 px-4 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:bg-white focus:outline-hidden"
                        />
                        <button
                          type="submit"
                          className="bg-neutral-900 hover:bg-neutral-800 text-white font-bold px-4 rounded-xl text-xs flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Propose Spot
                        </button>
                      </form>
                    ) : (
                      <p className="text-[10px] text-neutral-400 italic">You must be approved by organizer to propose custom spots.</p>
                    )}
                  </div>
                )}

                {/* PHASE 3: DYNAMIC AI GROUP BUDGET ESTIMATION */}
                {activeTrip.destinationConfirmed && (
                  <div className="bg-white p-5 rounded-3xl border border-neutral-200/50 space-y-5">
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="text-[10px] font-mono tracking-wider font-bold text-orange-500 bg-orange-50 px-2 py-0.5 rounded-md uppercase font-semibold">FINANCIAL ESTIMATION</span>
                        <span className="text-neutral-400 text-xs">•</span>
                        <span className="text-neutral-500 text-xs">Based on {activeTrip.members?.filter(m => m.approved).length || 1} Crew members</span>
                      </div>
                      <h3 className="text-base font-extrabold text-neutral-900">Coordinated Financial Layout</h3>
                      <p className="text-xs text-neutral-500">
                        Our algorithm combined flight requirements, local hotel rates, and daily dining parameters customized to your crew size.
                      </p>
                    </div>

                    {/* AI Budget Advice Box */}
                    <div className="bg-orange-50/40 border border-orange-100 text-orange-900 p-4 rounded-2xl text-xs flex items-start gap-2.5">
                      <Sparkles className="w-4.5 h-4.5 flex-shrink-0 text-orange-600 mt-0.5 animate-pulse" />
                      <div>
                        <p className="font-bold">AI Budget Counsel</p>
                        <p className="mt-0.5 leading-relaxed text-neutral-600 font-medium">
                          "We estimated accommodation costs by splitting your group of {activeTrip.members?.filter(m => m.approved).length || 1} people into optimal hotel allocations. Local transits and admissions have been integrated into shared group ranges. Keep in mind booking in high seasons might raise lodging rates."
                        </p>
                      </div>
                    </div>

                    {/* Financial details sliders (only adjustable by organizers) */}
                    <div className="space-y-4 bg-neutral-50 p-5 rounded-3xl border border-neutral-200/40">
                      
                      <div className="flex justify-between items-end border-b border-neutral-200/50 pb-3 mb-3">
                        <div>
                          <span className="text-[9px] font-mono text-neutral-400 uppercase tracking-widest font-bold">Consolidated Group Estimation</span>
                          <span className="block text-2xl font-extrabold text-neutral-900 heading-display">{getCurrencySymbol(user?.travelPreferences?.currency)}{activeTrip.budget?.total || 0}</span>
                        </div>
                        <span className="text-[10px] font-mono text-neutral-400 bg-white px-2 py-0.5 rounded-md border border-neutral-200/30">
                          ~{getCurrencySymbol(user?.travelPreferences?.currency)}{Math.round((activeTrip.budget?.total || 0) / (activeTrip.members?.filter(m => m.approved).length || 1))} per traveler
                        </span>
                      </div>

                      {/* Sliders list */}
                      <div className="space-y-3.5 text-xs text-neutral-700">
                        {/* Hotel */}
                        <div className="space-y-1">
                          <div className="flex justify-between font-semibold">
                            <span>Hotel Accommodation</span>
                            <span className="font-mono font-bold">{getCurrencySymbol(user?.travelPreferences?.currency)}{activeTrip.budget?.hotel || 0}</span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="50000"
                            step="25"
                            disabled={getMemberStatus(activeTrip).role !== 'organizer'}
                            value={Number(activeTrip.budget?.hotel) || 0}
                            onChange={(e) => handleBudgetChange('hotel', Number(e.target.value) || 0)}
                            onPointerUp={() => handlePersistBudget()}
                            onKeyUp={() => handlePersistBudget()}
                            className="w-full accent-orange-500 cursor-pointer"
                          />
                        </div>

                        {/* Transport */}
                        <div className="space-y-1">
                          <div className="flex justify-between font-semibold">
                            <span>Shared Transportation (Flights/Trains)</span>
                            <span className="font-mono font-bold">{getCurrencySymbol(user?.travelPreferences?.currency)}{activeTrip.budget?.transport || 0}</span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="50000"
                            step="25"
                            disabled={getMemberStatus(activeTrip).role !== 'organizer'}
                            value={Number(activeTrip.budget?.transport) || 0}
                            onChange={(e) => handleBudgetChange('transport', Number(e.target.value) || 0)}
                            onPointerUp={() => handlePersistBudget()}
                            onKeyUp={() => handlePersistBudget()}
                            className="w-full accent-orange-500 cursor-pointer"
                          />
                        </div>

                        {/* Food */}
                        <div className="space-y-1">
                          <div className="flex justify-between font-semibold">
                            <span>Shared Food & Dining</span>
                            <span className="font-mono font-bold">{getCurrencySymbol(user?.travelPreferences?.currency)}{activeTrip.budget?.food || 0}</span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="50000"
                            step="20"
                            disabled={getMemberStatus(activeTrip).role !== 'organizer'}
                            value={Number(activeTrip.budget?.food) || 0}
                            onChange={(e) => handleBudgetChange('food', Number(e.target.value) || 0)}
                            onPointerUp={() => handlePersistBudget()}
                            onKeyUp={() => handlePersistBudget()}
                            className="w-full accent-orange-500 cursor-pointer"
                          />
                        </div>

                        {/* Activities */}
                        <div className="space-y-1">
                          <div className="flex justify-between font-semibold">
                            <span>Coordinated Activities</span>
                            <span className="font-mono font-bold">{getCurrencySymbol(user?.travelPreferences?.currency)}{activeTrip.budget?.activities || 0}</span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="50000"
                            step="20"
                            disabled={getMemberStatus(activeTrip).role !== 'organizer'}
                            value={Number(activeTrip.budget?.activities) || 0}
                            onChange={(e) => handleBudgetChange('activities', Number(e.target.value) || 0)}
                            onPointerUp={() => handlePersistBudget()}
                            onKeyUp={() => handlePersistBudget()}
                            className="w-full accent-orange-500 cursor-pointer"
                          />
                        </div>
                      </div>

                    </div>

                    {/* Expense mode selector (Organizer only adjustable, members see selection status) */}
                    <div className="space-y-2 pt-1">
                      <label className="block text-[10px] font-bold text-neutral-500 uppercase">Expense settlement configuration</label>
                      
                      {getMemberStatus(activeTrip).role === 'organizer' ? (
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => handleSaveBudgetAndExpenses('shared')}
                            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${activeTrip.expenseMode === 'shared' ? 'border-orange-500 bg-orange-50/25 ring-2 ring-orange-500/10' : 'border-neutral-200 text-neutral-500 hover:border-neutral-300 bg-white'}`}
                          >
                            <span className="block text-xs font-bold text-neutral-900">Shared Expenses</span>
                            <span className="text-[9px] text-neutral-400 mt-0.5 leading-normal">
                              Everyone inputs receipts; system automatically recalculates and balances debts among travelers.
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveBudgetAndExpenses('organizer_managed')}
                            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${activeTrip.expenseMode === 'organizer_managed' ? 'border-orange-500 bg-orange-50/25 ring-2 ring-orange-500/10' : 'border-neutral-200 text-neutral-500 hover:border-neutral-300 bg-white'}`}
                          >
                            <span className="block text-xs font-bold text-neutral-900">Organizer Managed</span>
                            <span className="text-[9px] text-neutral-400 mt-0.5 leading-normal">
                              Organizer pays and controls bulk expenditures, distributing custom shares afterwards.
                            </span>
                          </button>
                        </div>
                      ) : (
                        <div className="p-3.5 bg-neutral-100 rounded-2xl text-xs font-medium text-neutral-700 flex items-center gap-2">
                          <Info className="w-4 h-4 text-neutral-500 flex-shrink-0" />
                          <span>
                            Settlement Strategy set as:{' '}
                            <strong>
                              {activeTrip.expenseMode === 'organizer_managed' ? 'Organizer Managed' : 'Shared Expenses (Splitting evenly)'}
                            </strong>
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Save Changes (Organizer only) */}
                    {getMemberStatus(activeTrip).role === 'organizer' && (
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleSaveBudgetAndExpenses()}
                        className="w-full py-3 bg-neutral-900 hover:bg-neutral-800 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5 mt-3"
                      >
                        {loading ? <Sparkles className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5 text-orange-400" />}
                        Confirm & Save Financial Itinerary
                      </button>
                    )}

                  </div>
                )}

                {/* PHASE 4: EXPERT REAL-TIME EXPENSES & SETTLEMENTS */}
                {activeTrip.destinationConfirmed && (
                  <div className="bg-white p-5 rounded-3xl border border-neutral-200/50 space-y-6">
                    
                    {/* Header with toggle or status badge */}
                    <div className="flex justify-between items-start border-b border-neutral-100 pb-3">
                      <div>
                        <span className="text-[10px] font-mono tracking-wider font-bold text-orange-500 bg-orange-50 px-2.5 py-0.5 rounded-md uppercase">
                          {activeTrip.expenseMode === 'organizer_managed' ? 'ORGANIZER MANAGED MODE' : 'SHARED EXPENSES MODE'}
                        </span>
                        <h3 className="text-base font-extrabold text-neutral-900 mt-1.5 flex items-center gap-1.5">
                          💰 Expenses & Settlements
                        </h3>
                        <p className="text-xs text-neutral-500 mt-0.5">
                          {activeTrip.expenseMode === 'organizer_managed'
                            ? 'The Organizer & Co-organizers manage bulk payments, track collections, and calculate surplus refunds/shortfalls.'
                            : 'All approved crew members can log receipts. System automatically calculates split offsets and settlements.'}
                        </p>
                      </div>

                      {/* Organizer Complete Trip controls */}
                      {(getMemberStatus(activeTrip).role === 'organizer' || getMemberStatus(activeTrip).role === 'co-organizer') && (
                        <button
                          type="button"
                          onClick={handleToggleTripStatus}
                          className={`py-1.5 px-3 rounded-xl text-[10px] font-bold cursor-pointer transition-all border flex items-center gap-1 ${activeTrip.status === 'completed' ? 'bg-emerald-500 border-emerald-500 text-white hover:bg-emerald-600' : 'bg-white border-neutral-200 hover:bg-neutral-50 text-neutral-700'}`}
                        >
                          {activeTrip.status === 'completed' ? '🟢 Reopen Trip' : '🏁 Complete Trip'}
                        </button>
                      )}
                    </div>

                    {/* DYNAMIC METRICS BOARD DEPENDING ON MODE */}
                    {activeTrip.expenseMode === 'organizer_managed' ? (
                      // Organizer Managed Metrics
                      (() => {
                        const approved = activeTrip.members?.filter(m => m.approved) || [];
                        const totalBudgetCollected = approved.reduce((acc, m) => acc + (m.contribution || 0), 0);
                        const totalAmountSpent = (activeTrip.expenses || []).reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
                        const remainingBalance = totalBudgetCollected - totalAmountSpent;
                        const perPersonRefund = remainingBalance > 0 ? (remainingBalance / approved.length) : 0;
                        const perPersonShortfall = remainingBalance < 0 ? (-remainingBalance / approved.length) : 0;

                        return (
                          <div className="space-y-4">
                            <div className="grid grid-cols-3 gap-3">
                              <div className="p-3 bg-neutral-50 border border-neutral-200/50 rounded-2xl">
                                <span className="block text-[8px] font-mono text-neutral-400 uppercase font-bold">Collected Budget</span>
                                <span className="text-base font-extrabold text-neutral-900 font-mono">{getCurrencySymbol(user?.travelPreferences?.currency)}{totalBudgetCollected}</span>
                              </div>
                              <div className="p-3 bg-neutral-50 border border-neutral-200/50 rounded-2xl">
                                <span className="block text-[8px] font-mono text-neutral-400 uppercase font-bold">Total Spent</span>
                                <span className="text-base font-extrabold text-neutral-900 font-mono">{getCurrencySymbol(user?.travelPreferences?.currency)}{totalAmountSpent}</span>
                              </div>
                              <div className={`p-3 border rounded-2xl ${remainingBalance >= 0 ? 'bg-emerald-50/50 border-emerald-100/50 text-emerald-800' : 'bg-red-50/50 border-red-100/50 text-red-800'}`}>
                                <span className="block text-[8px] font-mono text-neutral-400 uppercase font-bold">Remaining Balance</span>
                                <span className="text-base font-extrabold font-mono">{getCurrencySymbol(user?.travelPreferences?.currency)}{remainingBalance}</span>
                              </div>
                            </div>

                            {/* Post Trip Calculations */}
                            {activeTrip.status === 'completed' && (
                              <div className={`p-4 rounded-2xl text-xs border flex items-start gap-2.5 shadow-sm ${remainingBalance >= 0 ? 'bg-emerald-50 border-emerald-100 text-emerald-800' : 'bg-amber-50 border-amber-100 text-amber-800'}`}>
                                <Info className="w-5 h-5 flex-shrink-0 mt-0.5 text-neutral-600" />
                                <div className="space-y-1">
                                  <p className="font-extrabold uppercase text-[10px] tracking-wider">Post-Trip Financial Settlement</p>
                                  {remainingBalance > 0 ? (
                                    <p className="font-medium">
                                      🎉 The trip is completed with a surplus of <strong>{getCurrencySymbol(user?.travelPreferences?.currency)}{remainingBalance}</strong>! Each of the {approved.length} crew members is owed a refund of <strong className="text-emerald-700">{getCurrencySymbol(user?.travelPreferences?.currency)}{perPersonRefund.toFixed(2)}</strong>.
                                    </p>
                                  ) : remainingBalance < 0 ? (
                                    <p className="font-medium">
                                      ⚠️ Expenses exceeded the collected budget by <strong>{getCurrencySymbol(user?.travelPreferences?.currency)}{-remainingBalance}</strong>. Each of the {approved.length} crew members must contribute an additional collection amount of <strong className="text-amber-700">{getCurrencySymbol(user?.travelPreferences?.currency)}{perPersonShortfall.toFixed(2)}</strong> to settle the shortfall.
                                    </p>
                                  ) : (
                                    <p className="font-medium">
                                      Perfect budget precision! Collected budget perfectly covered all expenditures. No refunds or extra collections required.
                                    </p>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()
                    ) : (
                      // Shared Splitwise Mode Metrics
                      (() => {
                        const totalSpent = (activeTrip.expenses || []).reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
                        const settlementsList = calculateSettlements();

                        return (
                          <div className="space-y-4">
                            <div className="p-4 bg-orange-50/20 border border-orange-100/60 rounded-2xl flex justify-between items-center">
                              <div>
                                <span className="block text-[8px] font-mono text-neutral-400 uppercase font-bold">Consolidated Group Spending</span>
                                <span className="text-xl font-extrabold text-neutral-900 font-mono">{getCurrencySymbol(user?.travelPreferences?.currency)}{totalSpent}</span>
                              </div>
                              <span className="text-[10px] font-mono text-neutral-500 bg-white px-2.5 py-1 rounded-lg border border-neutral-200/50 shadow-2xs">
                                Split dynamically among participants
                              </span>
                            </div>

                            {/* Settlements Tally */}
                            <div className="bg-neutral-50 border border-neutral-200/40 rounded-2xl p-4 space-y-2.5">
                              <span className="text-[9px] font-mono text-neutral-400 uppercase tracking-wider font-bold block">Dynamic Balances & Settlements</span>
                              {settlementsList.length === 0 ? (
                                <p className="text-xs text-neutral-500 italic">All debts are perfectly settled! No outstanding payments.</p>
                              ) : (
                                <div className="space-y-2">
                                  {settlementsList.map((settle, idx) => (
                                    <div key={idx} className="flex items-center justify-between text-xs p-2 bg-white border border-neutral-200/50 rounded-xl shadow-3xs">
                                      <div className="flex items-center gap-1.5">
                                        <span className="font-bold text-red-600">{settle.fromName}</span>
                                        <span className="text-neutral-400 text-[10px]">owes</span>
                                        <span className="font-bold text-emerald-600">{settle.toName}</span>
                                      </div>
                                      <span className="font-mono font-extrabold text-neutral-900 bg-neutral-100 px-2.5 py-0.5 rounded-md">
                                        {getCurrencySymbol(user?.travelPreferences?.currency)}{settle.amount.toFixed(2)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })()
                    )}

                    {/* DYNAMIC FORM FOR ADDING / EDITING EXPENSES */}
                    {(() => {
                      const { isApproved, role } = getMemberStatus(activeTrip);
                      const isSharedMode = activeTrip.expenseMode !== 'organizer_managed';
                      const canManageExpenses = isSharedMode ? isApproved : (role === 'organizer' || role === 'co-organizer');

                      if (!canManageExpenses) {
                        return (
                          <div className="p-3.5 bg-neutral-50 border border-neutral-200/50 rounded-xl text-xs text-neutral-400 italic">
                            {isSharedMode 
                              ? 'Your account is pending approval. You will be able to log expenses once approved.'
                              : 'Only the Organizer and Co-organizers can add or edit expenses in Organizer Managed mode.'}
                          </div>
                        );
                      }

                      const approvedMembersList = activeTrip.members?.filter(m => m.approved) || [];

                      return (
                        <form onSubmit={handleSaveExpense} className="bg-neutral-50 border border-neutral-200/30 p-4.5 rounded-2xl space-y-4 text-xs">
                          <h4 className="font-extrabold text-neutral-900 border-b border-neutral-200/60 pb-1.5 uppercase tracking-wider text-[10px]">
                            {editingExpenseId ? '📝 Edit Expense Log' : '➕ Log New Expense'}
                          </h4>

                          <div className="grid grid-cols-2 gap-3">
                            {/* Category selector */}
                            <div className="space-y-1">
                              <label className="block text-[9px] font-bold text-neutral-400 uppercase">Category</label>
                              <select
                                value={expenseCategory}
                                onChange={(e) => setExpenseCategory(e.target.value)}
                                className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl focus:outline-hidden text-neutral-800 font-semibold"
                              >
                                <option value="food">🍽️ Food & Dining</option>
                                <option value="hotel">🏨 Hotel accommodation</option>
                                <option value="transport">✈️ Flights / Transport</option>
                                <option value="localTransport">🚕 Local Transit</option>
                                <option value="activities">🎟️ Activities / Tickets</option>
                                <option value="miscellaneous">📦 Miscellaneous</option>
                              </select>
                            </div>

                            {/* Amount Input */}
                            <div className="space-y-1">
                              <label className="block text-[9px] font-bold text-neutral-400 uppercase">Amount ({getCurrencySymbol(user?.travelPreferences?.currency)})</label>
                              <input
                                type="number"
                                step="0.01"
                                placeholder="0.00"
                                required
                                value={expenseAmount}
                                onChange={(e) => setExpenseAmount(e.target.value)}
                                className="w-full px-3 py-1.5 bg-white border border-neutral-200 rounded-xl focus:outline-hidden font-mono font-bold"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            {/* Paid By selector */}
                            <div className="space-y-1">
                              <label className="block text-[9px] font-bold text-neutral-400 uppercase">Who Paid?</label>
                              <select
                                value={expensePaidBy}
                                onChange={(e) => setExpensePaidBy(e.target.value)}
                                className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl focus:outline-hidden text-neutral-800 font-semibold"
                              >
                                <option value="" disabled>Select payer...</option>
                                {approvedMembersList.map((m, idx) => (
                                  <option key={idx} value={m.email}>{m.name} ({m.email.split('@')[0]})</option>
                                ))}
                              </select>
                            </div>

                            {/* Notes Input */}
                            <div className="space-y-1">
                              <label className="block text-[9px] font-bold text-neutral-400 uppercase">Notes (optional)</label>
                              <input
                                type="text"
                                placeholder="e.g. Lunch at beachside, Airport Taxi"
                                value={expenseNotes}
                                onChange={(e) => setExpenseNotes(e.target.value)}
                                className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl focus:outline-hidden"
                              />
                            </div>
                          </div>

                          {/* Split between list (Only visible in Shared mode, since organizer managed mode splits evenly by definition) */}
                          {isSharedMode && (
                            <div className="space-y-2 pt-1 border-t border-neutral-200/50">
                              <div className="flex justify-between items-center">
                                <label className="block text-[9px] font-bold text-neutral-400 uppercase">Split Between Participants</label>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const all = approvedMembersList.map(m => m.email);
                                    setExpenseSplitBetween(expenseSplitBetween.length === all.length ? [] : all);
                                  }}
                                  className="text-[9px] font-bold text-orange-600 hover:text-orange-700 cursor-pointer"
                                >
                                  {expenseSplitBetween.length === approvedMembersList.length ? 'Deselect All' : 'Select All'}
                                </button>
                              </div>

                              <div className="grid grid-cols-2 gap-2 max-h-[120px] overflow-y-auto p-1 bg-white border border-neutral-100 rounded-xl">
                                {approvedMembersList.map((m, idx) => {
                                  const isChecked = expenseSplitBetween.includes(m.email);
                                  return (
                                    <label key={idx} className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-neutral-50 cursor-pointer text-[11px] font-medium text-neutral-700 select-none">
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() => {
                                          if (isChecked) {
                                            setExpenseSplitBetween(expenseSplitBetween.filter(e => e !== m.email));
                                          } else {
                                            setExpenseSplitBetween([...expenseSplitBetween, m.email]);
                                          }
                                        }}
                                        className="rounded border-neutral-300 text-orange-500 focus:ring-orange-500"
                                      />
                                      <span className="truncate">{m.name}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          <div className="flex justify-end gap-2 pt-1">
                            {editingExpenseId && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingExpenseId(null);
                                  setExpenseAmount('');
                                  setExpenseNotes('');
                                }}
                                className="py-2 px-4 bg-neutral-200 hover:bg-neutral-300 text-neutral-700 font-bold rounded-xl transition-all cursor-pointer"
                              >
                                Cancel Edit
                              </button>
                            )}
                            <button
                              type="submit"
                              disabled={isSubmittingExpense}
                              className="py-2 px-5 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white font-bold rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5 transition-all disabled:opacity-50 animate-pulse-slow"
                            >
                              {isSubmittingExpense ? <Sparkles className="w-3.5 h-3.5 animate-spin" /> : <DollarSign className="w-3.5 h-3.5" />}
                              {editingExpenseId ? 'Update Expense Log' : 'Add Expense Record'}
                            </button>
                          </div>
                        </form>
                      );
                    })()}

                    {/* DEDICATED MEMBER CONTRIBUTIONS LEDGER (Only visible to Organizer/Co-Organizer in Organizer Managed mode) */}
                    {activeTrip.expenseMode === 'organizer_managed' && 
                     (getMemberStatus(activeTrip).role === 'organizer' || getMemberStatus(activeTrip).role === 'co-organizer') && (
                      <div className="bg-neutral-50/80 border border-neutral-200/40 p-4.5 rounded-2xl space-y-3">
                        <div className="flex justify-between items-center border-b border-neutral-200/50 pb-1.5">
                          <h4 className="font-extrabold text-neutral-900 uppercase tracking-wider text-[10px] flex items-center gap-1">
                            💳 Budget Collection Ledger
                          </h4>
                          <span className="text-[9px] font-mono text-neutral-400">Total contributors: {activeTrip.members?.filter(m => m.approved).length}</span>
                        </div>

                        <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                          {activeTrip.members?.filter(m => m.approved).map((m, idx) => (
                            <div key={idx} className="flex items-center justify-between gap-4 text-xs p-2 bg-white border border-neutral-100 rounded-xl shadow-3xs">
                              <div>
                                <span className="font-bold block text-neutral-800 leading-tight">{m.name}</span>
                                <span className="text-[9px] text-neutral-400 block font-mono">{m.email}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] text-neutral-400 font-semibold">Contrib:</span>
                                <div className="relative w-24">
                                  <span className="absolute left-2.5 top-1 font-mono text-neutral-400 font-bold">{getCurrencySymbol(user?.travelPreferences?.currency)}</span>
                                  <input
                                    type="number"
                                    min="0"
                                    placeholder="0"
                                    value={m.contribution || ''}
                                    onChange={(e) => handleUpdateContribution(m.email, Number(e.target.value) || 0)}
                                    className="w-full pl-6 pr-2 py-1 bg-neutral-50 border border-neutral-200 rounded-lg text-right font-mono font-bold text-neutral-800 focus:outline-hidden focus:bg-white"
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* HISTORIC TRANSACTION LOG LIST */}
                    <div className="space-y-3">
                      <div className="flex justify-between items-center border-b border-neutral-100 pb-1.5">
                        <h4 className="font-extrabold text-neutral-900 uppercase tracking-wider text-[10px]">
                          📜 Expense Transaction History
                        </h4>
                        <div className="flex gap-1.5 text-[9px] font-bold">
                          <button
                            type="button"
                            onClick={() => setExpenseFilter('all')}
                            className={`px-2 py-0.5 rounded cursor-pointer ${expenseFilter === 'all' ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-500 hover:text-neutral-800'}`}
                          >
                            All
                          </button>
                          {['food', 'hotel', 'transport', 'localTransport', 'activities', 'miscellaneous'].map(cat => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setExpenseFilter(cat)}
                              className={`px-2 py-0.5 rounded uppercase font-mono cursor-pointer ${expenseFilter === cat ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-500 hover:text-neutral-800'}`}
                            >
                              {cat === 'localTransport' ? 'transit' : cat === 'miscellaneous' ? 'misc' : cat}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Expenses Ledger mapping */}
                      {(() => {
                        const expenses = activeTrip.expenses || [];
                        const filtered = expenseFilter === 'all' ? expenses : expenses.filter(e => e.category === expenseFilter);

                        if (filtered.length === 0) {
                          return (
                            <p className="text-xs text-neutral-400 italic text-center py-4 bg-neutral-50/50 rounded-2xl border border-neutral-200/20">
                              No expenses recorded {expenseFilter !== 'all' && `for category: ${expenseFilter}`}.
                            </p>
                          );
                        }

                        const { isApproved, role } = getMemberStatus(activeTrip);
                        const isSharedMode = activeTrip.expenseMode !== 'organizer_managed';

                        return (
                          <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                            {filtered.map((exp) => {
                              // Check editing permissions
                              const canEditExpense = isSharedMode ? isApproved : (role === 'organizer' || role === 'co-organizer');
                              const payerName = activeTrip.members?.find(m => m.email.toLowerCase() === exp.paidBy.toLowerCase())?.name || exp.paidBy.split('@')[0];
                              const participantNames = (exp.splitBetween || [])
                                .map(email => activeTrip.members?.find(m => m.email.toLowerCase() === email.toLowerCase())?.name || email.split('@')[0])
                                .join(', ');

                              return (
                                <div key={exp.id} className="p-3 bg-white hover:bg-neutral-50/50 border border-neutral-200/60 rounded-2xl shadow-3xs flex items-center justify-between gap-4 transition-all">
                                  <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center flex-shrink-0 font-bold text-lg">
                                      {exp.category === 'food' ? '🍽️' : exp.category === 'hotel' ? '🏨' : exp.category === 'transport' ? '✈️' : exp.category === 'localTransport' ? '🚕' : exp.category === 'activities' ? '🎟️' : '📦'}
                                    </div>
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5">
                                        <span className="font-extrabold text-neutral-800 text-xs truncate">
                                          {exp.notes || `${exp.category.charAt(0).toUpperCase() + exp.category.slice(1)} Expense`}
                                        </span>
                                        <span className="text-[9px] text-neutral-400 font-mono font-bold uppercase">{exp.date}</span>
                                      </div>
                                      <p className="text-[10px] text-neutral-500 font-semibold mt-0.5">
                                        Paid by <strong className="text-neutral-700 font-extrabold">{payerName}</strong> 
                                        {isSharedMode && (
                                          <> • Split with: <span className="font-medium text-neutral-600 font-mono italic">{participantNames}</span></>
                                        )}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2.5 flex-shrink-0">
                                    <span className="font-mono text-xs font-black text-neutral-900 bg-neutral-100 px-2 py-1 rounded-md">
                                      {getCurrencySymbol(user?.travelPreferences?.currency)}{exp.amount}
                                    </span>
                                    
                                    {canEditExpense && (
                                      <div className="flex items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingExpenseId(exp.id);
                                            setExpenseCategory(exp.category);
                                            setExpenseAmount(exp.amount.toString());
                                            setExpensePaidBy(exp.paidBy);
                                            setExpenseNotes(exp.notes || '');
                                            setExpenseSplitBetween(exp.splitBetween || []);
                                          }}
                                          className="text-neutral-400 hover:text-orange-500 p-1 rounded-md cursor-pointer transition-colors"
                                          title="Edit Expense"
                                        >
                                          📝
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteExpense(exp.id)}
                                          className="text-neutral-400 hover:text-red-500 p-1 rounded-md cursor-pointer transition-colors"
                                          title="Delete Expense"
                                        >
                                          🗑️
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </div>

                  </div>
                )}

              </div>

            </div>

              </>
            )}

          </motion.div>
        )}

      </AnimatePresence>

    </div>
  );
}
