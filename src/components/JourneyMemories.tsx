/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Camera, Video, FileText, Heart, Search, Filter, Trash2, Edit3, MapPin, 
  Clock, Plus, Sparkles, Check, Play, Pause, Music, Volume2, Calendar, 
  ChevronRight, ArrowRight, ArrowLeft, Layers, LayoutGrid, Award, Compass, RefreshCw, 
  HelpCircle, Eye, Info, X, Share2, HeartHandshake, Film, Download, BookOpen, AlertCircle
} from 'lucide-react';
import { Trip, Memory } from '../types';
import AIMemoryReelPlayer from './AIMemoryReelPlayer';
import { ReelSceneItem } from '../utils/travelReelGenerator';

interface JourneyMemoriesProps {
  token: string;
  trips?: Trip[];
  onNavigate?: (view: string) => void;
  onBack?: () => void;
}

const EMPTY_ARRAY: any[] = [];

export default function JourneyMemories({ 
  token, 
  trips = EMPTY_ARRAY,
  onNavigate,
  onBack
}: JourneyMemoriesProps) {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedTripId, setSelectedTripId] = useState<string>('');

  // Form State
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [type, setType] = useState<'photo' | 'video' | 'note'>('photo');
  const [mediaUrl, setMediaUrl] = useState('');
  const [webUrl, setWebUrl] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [formTripId, setFormTripId] = useState<string>('');
  const [uploadingMemoryFile, setUploadingMemoryFile] = useState(false);
  const [fileError, setFileError] = useState('');

  const checkSupportedMediaFile = (file: File): { isSupported: boolean; mediaCategory: 'photo' | 'video' | 'unsupported' } => {
    const SUPPORTED_IMAGE_EXTS = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
    const SUPPORTED_VIDEO_EXTS = ['.mp4', '.mov', '.avi', '.mkv', '.webm'];

    const name = file.name.toLowerCase();
    const mime = file.type.toLowerCase();

    const isImageExt = SUPPORTED_IMAGE_EXTS.some(ext => name.endsWith(ext));
    const isVideoExt = SUPPORTED_VIDEO_EXTS.some(ext => name.endsWith(ext));

    if (mime.startsWith('image/') || isImageExt) {
      return { isSupported: true, mediaCategory: 'photo' };
    }

    if (mime.startsWith('video/') || isVideoExt) {
      return { isSupported: true, mediaCategory: 'video' };
    }

    return { isSupported: false, mediaCategory: 'unsupported' };
  };

  const handleMemoryFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileError('');
    const { isSupported, mediaCategory } = checkSupportedMediaFile(file);

    if (!isSupported) {
      setFileError('Unsupported file format. Please select an image (.jpg, .jpeg, .png, .webp, .gif) or video (.mp4, .mov, .avi, .mkv, .webm).');
      e.target.value = '';
      return;
    }

    // Auto set category and clear manual web URL
    if (mediaCategory === 'photo' || mediaCategory === 'video') {
      setType(mediaCategory);
    }
    setWebUrl('');
    setUploadedFileName(file.name);

    // Instant direct local preview via FileReader
    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === 'string') {
        setMediaUrl(event.target.result);
      }
    };
    reader.readAsDataURL(file);

    // Upload file directly to backend for permanent storage
    setUploadingMemoryFile(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const authToken = token || localStorage.getItem('tripmate_token') || '';
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authToken}`
        },
        body: formData
      });

      if (res.ok) {
        const data = await res.json();
        if (data.fileUrl) {
          setMediaUrl(data.fileUrl);
        }
      }
    } catch (err) {
      console.warn('File uploaded with local preview fallback:', err);
    } finally {
      setUploadingMemoryFile(false);
    }
  };
  const [location, setLocation] = useState('');
  const [travelDate, setTravelDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [tags, setTags] = useState<string>('');
  const [scrapbookLayout, setScrapbookLayout] = useState<'grid' | 'timeline'>('grid');
  const [showPhotoSelector, setShowPhotoSelector] = useState(false);
  const [showVideoSelector, setShowVideoSelector] = useState(false);
  const [isAddingMemory, setIsAddingMemory] = useState(false);

  // Edit State
  const [editingMemoryId, setEditingMemoryId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editLocation, setEditLocation] = useState('');

  // AI Insights / Analysis State
  const [aiLoading, setAiLoading] = useState(false);
  const [aiData, setAiData] = useState<{
    summary: string;
    highlights: string[];
    timeline: { title: string; description: string; mood: string; timestamp: string }[];
    reel: {
      title: string;
      bgMusicGenre: string;
      vibe: string;
      scenes: { description: string; overlayText: string; duration: number }[];
    };
  } | null>(null);

  // Interactive travel reel simulator state
  const [isPlayingReel, setIsPlayingReel] = useState(false);
  const [currentReelScene, setCurrentReelScene] = useState(0);
  const [reelAudioPlaying, setReelAudioPlaying] = useState(false);

  // New Memory Album and Sharing States
  const [viewMode, setViewMode] = useState<'workspace' | 'album'>('workspace');
  const [allMemories, setAllMemories] = useState<Memory[]>([]);
  const [allMemoriesLoading, setAllMemoriesLoading] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copiedShareText, setCopiedShareText] = useState(false);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'photo' | 'video' | 'note'>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  // Lightbox overlay state
  const [lightboxMedia, setLightboxMedia] = useState<{ url: string; type: string; title: string } | null>(null);

  // AI Recreate Media state
  const [recreatingMemoryId, setRecreatingMemoryId] = useState<string | null>(null);
  const [recreateModalInfo, setRecreateModalInfo] = useState<{
    title: string;
    message: string;
    supported: boolean;
    type?: string;
    originalUrl?: string;
    newUrl?: string;
  } | null>(null);

  // Music Language preference for AI Reel (Auto, Tamil, Malayalam, Hindi, English)
  const [selectedMusicLanguage, setSelectedMusicLanguage] = useState<'auto' | 'tamil' | 'malayalam' | 'hindi' | 'english'>('auto');

  // Fetch all memories for Master Album & Global View
  const fetchAllMemories = async () => {
    const authToken = token || localStorage.getItem('tripmate_token') || '';
    if (!authToken) return;
    setAllMemoriesLoading(true);
    try {
      const res = await fetch('/api/memories', {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setAllMemories(data);
        if (!selectedTripId) {
          setMemories(data);
        }
      }
    } catch (err) {
      console.error('Error fetching all memories:', err);
    } finally {
      setAllMemoriesLoading(false);
    }
  };

  useEffect(() => {
    fetchAllMemories();
  }, []);

  // Fetch memories when trip changes
  const fetchMemories = async (tripId?: string) => {
    const authToken = token || localStorage.getItem('tripmate_token') || '';
    if (!authToken) return;
    setLoading(true);
    try {
      const url = tripId ? `/api/memories?tripId=${tripId}` : '/api/memories';
      const res = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setMemories(data);
      }
    } catch (err) {
      console.error('Error fetching memories:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedTripId) {
      fetchMemories(selectedTripId);
      setFormTripId(selectedTripId);
      setAiData(null); // Reset AI report when shifting trips
      setIsPlayingReel(false);
    } else {
      fetchAllMemories();
      setFormTripId(trips[0]?.id || 'general');
    }
  }, [selectedTripId]);

  useEffect(() => {
    if (trips.length > 0 && !selectedTripId && !formTripId) {
      setFormTripId(trips[0].id);
    }
  }, [trips]);

  // Create a new memory
  const handleCreateMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const authToken = token || localStorage.getItem('tripmate_token') || '';
    const targetTripId = formTripId || selectedTripId || (trips.length > 0 ? trips[0].id : 'general');
    const finalMediaUrl = type !== 'note' ? (mediaUrl || webUrl).trim() : '';

    try {
      const res = await fetch('/api/memories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          tripId: targetTripId,
          title: title.trim(),
          notes: notes.trim(),
          type,
          mediaUrl: finalMediaUrl,
          location: location.trim(),
          date: travelDate || new Date().toISOString().split('T')[0],
          tags: tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : []
        })
      });

      if (res.ok) {
        const newMem = await res.json();
        setMemories(prev => [newMem, ...prev.filter(m => m.id !== newMem.id)]);
        setAllMemories(prev => [newMem, ...prev.filter(m => m.id !== newMem.id)]);
        
        // Reset form
        setTitle('');
        setNotes('');
        setMediaUrl('');
        setWebUrl('');
        setUploadedFileName('');
        setLocation('');
        setTags('');
        setTravelDate(new Date().toISOString().split('T')[0]);
        setFileError('');
        setIsAddingMemory(false);

        // Refresh memories from backend to ensure complete persistence
        fetchAllMemories();
        if (selectedTripId) {
          fetchMemories(selectedTripId);
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        console.error('Failed to create memory:', errData);
      }
    } catch (err) {
      console.error('Error creating memory:', err);
    }
  };

  // Toggle favorite memory
  const handleToggleFavorite = async (memory: Memory) => {
    const authToken = token || localStorage.getItem('tripmate_token') || '';
    try {
      const res = await fetch(`/api/memories/${memory.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ isFavorite: !memory.isFavorite })
      });

      if (res.ok) {
        const updated = await res.json();
        setMemories(prev => prev.map(m => m.id === memory.id ? updated : m));
        setAllMemories(prev => prev.map(m => m.id === memory.id ? updated : m));
      }
    } catch (err) {
      console.error('Error liking memory:', err);
    }
  };

  // Toggle Best Memory of the Trip
  const handleToggleBestMemory = async (memory: Memory) => {
    const authToken = token || localStorage.getItem('tripmate_token') || '';
    const newValue = !memory.isBestMemory;
    try {
      const res = await fetch(`/api/memories/${memory.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ isBestMemory: newValue })
      });

      if (res.ok) {
        const updated = await res.json();
        const updateMemList = (prev: Memory[]) => prev.map(m => {
          if (m.id === memory.id) {
            return updated;
          }
          if (newValue && m.tripId === memory.tripId) {
            return { ...m, isBestMemory: false };
          }
          return m;
        });

        setMemories(updateMemList);
        setAllMemories(updateMemList);
        
        // If the AI reports were generated, reset them to prompt the user to re-analyze with the new centerpiece priority
        setAiData(null);
      }
    } catch (err) {
      console.error('Error toggling best memory:', err);
    }
  };

  // Start Editing
  const startEditing = (m: Memory) => {
    setEditingMemoryId(m.id);
    setEditTitle(m.title);
    setEditNotes(m.notes);
    setEditLocation(m.location || '');
  };

  // Save Edit
  const handleSaveEdit = async (id: string) => {
    if (!editTitle.trim()) return;
    const authToken = token || localStorage.getItem('tripmate_token') || '';
    try {
      const res = await fetch(`/api/memories/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          title: editTitle.trim(),
          notes: editNotes.trim(),
          location: editLocation.trim()
        })
      });

      if (res.ok) {
        const updated = await res.json();
        setMemories(prev => prev.map(m => m.id === id ? updated : m));
        setAllMemories(prev => prev.map(m => m.id === id ? updated : m));
        setEditingMemoryId(null);
      }
    } catch (err) {
      console.error('Error updating memory:', err);
    }
  };

  // Delete Memory
  const handleDeleteMemory = async (id: string) => {
    const authToken = token || localStorage.getItem('tripmate_token') || '';
    try {
      const res = await fetch(`/api/memories/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });

      if (res.ok) {
        setMemories(prev => prev.filter(m => m.id !== id));
        setAllMemories(prev => prev.filter(m => m.id !== id));
      }
    } catch (err) {
      console.error('Error deleting memory:', err);
    }
  };

  // AI Recreate Media: Photo vs Video handling
  const handleRecreateMemory = async (mem: Memory) => {
    // 1. Text Note Handling
    if (mem.type === 'note') {
      setRecreateModalInfo({
        title: 'Text Memory Note',
        message: 'This entry is a written travel note. AI Media Recreation is available for photo memories.',
        supported: false,
        type: 'note'
      });
      return;
    }

    // 2. Video Handling: Clearly inform the user that AI Video recreation is unavailable
    // (preserving authentic uploaded video without faking or generating an image named .mp4)
    if (mem.type === 'video') {
      setRecreateModalInfo({
        title: 'AI Video Recreation Unavailable',
        message: 'AI Video recreation is not currently supported in this environment. Generating or modifying synthetic video files requires a dedicated generative video model (such as Veo), which is not configured. Your original uploaded video and playback remain safely preserved.',
        supported: false,
        type: 'video'
      });
      return;
    }

    // 3. Photo Handling: Recreate photo artwork with AI
    const authToken = token || localStorage.getItem('tripmate_token') || '';
    setRecreatingMemoryId(mem.id);
    try {
      const res = await fetch(`/api/memories/${mem.id}/recreate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          prompt: `${mem.title} ${mem.location ? `in ${mem.location}` : ''} ${mem.notes || ''}`.trim()
        })
      });

      const data = await res.json();
      if (res.ok && data.memory) {
        const updatedMem = data.memory;
        setMemories(prev => prev.map(m => m.id === mem.id ? updatedMem : m));
        setAllMemories(prev => prev.map(m => m.id === mem.id ? updatedMem : m));
        setRecreateModalInfo({
          title: 'Photo Recreated Successfully',
          message: data.message || 'Your photo memory has been transformed into a photographic artwork with AI!',
          supported: true,
          type: 'photo',
          originalUrl: mem.mediaUrl,
          newUrl: updatedMem.mediaUrl
        });
      } else {
        setRecreateModalInfo({
          title: data.supported === false ? 'Recreation Unavailable' : 'Recreation Notice',
          message: data.message || 'Unable to recreate memory media at this time. Original media preserved.',
          supported: data.supported !== false,
          type: 'photo'
        });
      }
    } catch (err) {
      console.error('Error recreating memory media:', err);
      setRecreateModalInfo({
        title: 'Connection Error',
        message: 'Could not connect to the memory recreation service. Your original photo is safe.',
        supported: false,
        type: 'photo'
      });
    } finally {
      setRecreatingMemoryId(null);
    }
  };

  // Trigger AI Memory Archiver (Generates trip summaries, timelines, storyboard reels, bento highlights)
  const handleGenerateAIReport = async () => {
    const authToken = token || localStorage.getItem('tripmate_token') || '';
    setAiLoading(true);
    try {
      const res = await fetch('/api/memories/generate-ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ 
          tripId: selectedTripId || 'all',
          musicLanguage: selectedMusicLanguage
        })
      });

      if (res.ok) {
        const report = await res.json();
        setAiData(report);
        setCurrentReelScene(0);
        setIsPlayingReel(false);
      }
    } catch (err) {
      console.error('Error generating AI report:', err);
    } finally {
      setAiLoading(false);
    }
  };

  // Download AI Travel Digest as clean text (.txt)
  const handleDownloadAIArchive = () => {
    if (!aiData) return;
    const dest = activeTrip ? activeTrip.destination : 'My_Travel_Journey';

    const content = `TRIPMATE AI - TRAVEL MEMORIES DIGEST
Destination: ${dest.toUpperCase()}
Generated on: ${new Date().toLocaleDateString()}

=========================================
1. AI TRIP SUMMARY
=========================================
${aiData.summary}

=========================================
2. CHERISHED TRIP HIGHLIGHTS
=========================================
${aiData.highlights.map((h, i) => `${i + 1}. ${h}`).join('\n')}

=========================================
3. JOURNEY TIMELINE MILESTONES
=========================================
${aiData.timeline.map((t) => `• [${t.timestamp}] - ${t.title} (${t.mood})\n  ${t.description}`).join('\n\n')}

=========================================
4. AI TRAVEL REEL STORYBOARD
=========================================
Reel Title: ${aiData.reel.title}
Music Track Suggestions: ${aiData.reel.bgMusicGenre}
Aesthetic Vibe: ${aiData.reel.vibe}

Scenes:
${aiData.reel.scenes.map((s, i) => `Scene ${i + 1} (${s.duration}s):
  - Shot: ${s.description}
  - Subtitle: "${s.overlayText}"`).join('\n\n')}

-----------------------------------------
Saved with TripMate AI - Journey & Memories Archiver
`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${dest.replace(/[^a-zA-Z0-9_-]/g, '_')}_AI_Travel_Summary.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Share Story with Web Share API and Media
  const handleShareAIArchive = async (videoBlob?: Blob) => {
    const dest = activeTrip ? activeTrip.destination : 'My Travels';
    const summaryExcerpt = aiData ? aiData.summary.substring(0, 180) + '...' : `Cherished memories from ${dest}`;
    const shareTitle = `🌟 Travel Memories: ${dest} - TripMate AI`;
    const shareText = `Check out my travel memories from ${dest} on TripMate AI!\n\n"${summaryExcerpt}"`;

    // 1. Try Native Web Share API with media file if videoBlob is provided
    if (videoBlob && typeof navigator !== 'undefined' && 'canShare' in navigator) {
      try {
        const file = new File(
          [videoBlob], 
          `${dest.replace(/[^a-zA-Z0-9_-]/g, '_')}_Travel_Reel.webm`, 
          { type: videoBlob.type || 'video/webm' }
        );
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: shareTitle,
            text: shareText
          });
          return;
        }
      } catch (err) {
        console.warn('Native media share cancelled or unavailable:', err);
      }
    }

    // 2. Try native text share if supported
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: window.location.href
        });
        return;
      } catch (err) {
        console.warn('Native text share cancelled:', err);
      }
    }

    // 3. Fallback: Open enhanced Share modal
    setShowShareModal(true);
  };

  // Master Back Navigation (Requirement 1: Return exactly 1 step in history)
  const handleMasterBack = () => {
    if (lightboxMedia) {
      setLightboxMedia(null);
      return;
    }
    if (showShareModal) {
      setShowShareModal(false);
      return;
    }
    if (viewMode === 'album') {
      setViewMode('workspace');
      return;
    }
    if (isAddingMemory) {
      setIsAddingMemory(false);
      return;
    }
    if (onBack) {
      onBack();
    }
  };

  // Bind Escape key to back navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxMedia) {
          setLightboxMedia(null);
        } else if (showShareModal) {
          setShowShareModal(false);
        } else if (viewMode === 'album') {
          setViewMode('workspace');
        } else if (isAddingMemory) {
          setIsAddingMemory(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxMedia, showShareModal, viewMode, isAddingMemory]);

  // Source of memories for current view context
  const sourceMemories = selectedTripId ? memories : allMemories;

  // Real user saved memories mapped to cinematic reel scenes (Requirement 2 & 5)
  const reelScenes: ReelSceneItem[] = React.useMemo(() => {
    const mediaMems = sourceMemories.filter(m => m.mediaUrl || m.notes || m.title);

    // Prioritize best memory as centerpiece climax
    const best = mediaMems.find(m => m.isBestMemory);
    const rest = mediaMems.filter(m => !m.isBestMemory);
    const sorted = best ? [best, ...rest] : mediaMems;

    return sorted.map(m => ({
      id: m.id,
      title: m.title,
      location: m.location,
      date: m.date || (m.createdAt ? m.createdAt.split('T')[0] : ''),
      mediaUrl: m.mediaUrl || '',
      type: m.type === 'video' ? 'video' : 'photo',
      isBestMemory: !!m.isBestMemory,
      notes: m.notes
    }));
  }, [sourceMemories]);

  // Compiled Statistics
  const totalPhotos = sourceMemories.filter(m => m.type === 'photo').length;
  const totalVideos = sourceMemories.filter(m => m.type === 'video').length;
  const totalFavorites = sourceMemories.filter(m => m.isFavorite).length;
  const totalMemoriesCount = sourceMemories.length;

  // Sorted reverse chronological (newest first by travel date or creation date)
  const sortedMemories = [...sourceMemories].sort((a, b) => {
    const timeA = new Date(a.date || a.createdAt).getTime();
    const timeB = new Date(b.date || b.createdAt).getTime();
    return timeB - timeA;
  });

  // Search, Type and Fav Filter Pipeline
  const filteredMemories = sortedMemories.filter(m => {
    const matchesSearch = 
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.notes.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.location || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.tags || []).some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesType = filterType === 'all' || m.type === filterType;
    const matchesFav = !onlyFavorites || m.isFavorite;

    return matchesSearch && matchesType && matchesFav;
  });

  // Anniversary Reminders calculation ("On this day, X years ago...")
  const anniversaryMemories = React.useMemo(() => {
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentDate = today.getDate();
    const currentYear = today.getFullYear();

    return allMemories.map(mem => {
      const memDateStr = mem.date || (mem.createdAt ? mem.createdAt.split('T')[0] : '');
      if (!memDateStr) return null;
      const memDate = new Date(memDateStr);
      if (isNaN(memDate.getTime())) return null;

      if (memDate.getMonth() === currentMonth && memDate.getDate() === currentDate) {
        const yearsAgo = currentYear - memDate.getFullYear();
        if (yearsAgo > 0) {
          return { memory: mem, yearsAgo };
        }
      }
      return null;
    }).filter((item): item is { memory: Memory; yearsAgo: number } => item !== null);
  }, [allMemories]);

  // Grouped by travel date for Timeline View
  const groupedMemoriesByDate = React.useMemo(() => {
    const groups: { [dateKey: string]: Memory[] } = {};
    filteredMemories.forEach(mem => {
      const d = mem.date || (mem.createdAt ? mem.createdAt.split('T')[0] : 'Undated');
      if (!groups[d]) groups[d] = [];
      groups[d].push(mem);
    });
    return groups;
  }, [filteredMemories]);

  const activeTrip = trips.find(t => t.id === selectedTripId);

  return (
    <div className="relative w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8 overflow-x-hidden min-w-0">
      
      {/* Lightbox Overlay for Photo/Video view */}
      <AnimatePresence>
        {lightboxMedia && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/95 backdrop-blur-md z-50 flex flex-col items-center justify-center p-4"
          >
            <button
              onClick={() => setLightboxMedia(null)}
              className="absolute top-6 right-6 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="max-w-4xl w-full flex flex-col items-center gap-4">
              {lightboxMedia.type === 'video' ? (
                <video 
                  src={lightboxMedia.url} 
                  controls 
                  autoPlay 
                  loop 
                  className="rounded-3xl max-h-[70vh] w-auto max-w-full shadow-2xl border border-white/10"
                />
              ) : (
                <img 
                  src={lightboxMedia.url} 
                  alt={lightboxMedia.title}
                  className="rounded-3xl max-h-[70vh] object-contain w-auto max-w-full shadow-2xl border border-white/10"
                />
              )}
              <h4 className="text-xl font-bold text-white text-center mt-2 tracking-tight">
                {lightboxMedia.title}
              </h4>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Back Button */}
      <div>
        <button
          onClick={handleMasterBack}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold transition-all cursor-pointer shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{viewMode === 'album' ? 'Back to Workspace' : 'Back'}</span>
        </button>
      </div>

      {/* Header and selection */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 min-w-0">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 mb-2">
            <Camera className="w-3.5 h-3.5 shrink-0" /> Module 8: Journey & Memories
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight break-words">
            Travel Journey & Memories
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            Capture, relive, and synthetically augment your travel adventures. Generate AI digests, video reels, and full timelines.
          </p>
        </div>

        {/* Trip Selector */}
        <div className="flex items-center gap-3 bg-white dark:bg-slate-900 px-4 py-2.5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 shrink-0 w-full md:w-auto min-w-0">
          <span className="text-xs font-semibold text-slate-400 whitespace-nowrap shrink-0">Select Journey:</span>
          <select
            value={selectedTripId}
            onChange={(e) => setSelectedTripId(e.target.value)}
            className="text-xs sm:text-sm font-bold text-slate-700 dark:text-white bg-transparent border-none outline-none cursor-pointer focus:ring-0 w-full sm:max-w-xs truncate"
          >
            <option value="">🌟 All Journeys & Moments ({allMemories.length})</option>
            {trips.length > 0 && trips.map(trip => (
              <option key={trip.id} value={trip.id}>
                📍 {trip.destination} ({trip.title})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* View Mode Toggle Tabs */}
      <div className="flex border-b border-slate-100 dark:border-slate-800 pb-px overflow-x-auto no-scrollbar scrollbar-none min-w-0">
        <button
          onClick={() => setViewMode('workspace')}
          className={`px-4 sm:px-6 py-3 text-xs sm:text-sm font-extrabold transition relative cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
            viewMode === 'workspace' 
              ? 'text-purple-600 dark:text-purple-400 border-b-2 border-purple-600 dark:border-purple-400' 
              : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
          }`}
        >
          <Compass className="w-4 h-4 shrink-0" />
          Journaling Workspace
        </button>
        <button
          onClick={() => {
            setViewMode('album');
            fetchAllMemories();
          }}
          className={`px-4 sm:px-6 py-3 text-xs sm:text-sm font-extrabold transition relative cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
            viewMode === 'album' 
              ? 'text-purple-600 dark:text-purple-400 border-b-2 border-purple-600 dark:border-purple-400' 
              : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          Memory Scrapbook Album
        </button>
      </div>

      {viewMode === 'workspace' && (
        <>
          {/* Statistics Banner Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 min-w-0">
        {[
          { label: 'Total Photos', count: totalPhotos, icon: <Camera className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-500" />, bg: 'bg-indigo-50/50 dark:bg-indigo-950/10' },
          { label: 'Total Videos', count: totalVideos, icon: <Video className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-500" />, bg: 'bg-emerald-50/50 dark:bg-emerald-950/10' },
          { label: 'Total Memories', count: totalMemoriesCount, icon: <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-purple-500" />, bg: 'bg-purple-50/50 dark:bg-purple-950/10' },
          { label: 'Favorite Moments', count: totalFavorites, icon: <Heart className="w-4 h-4 sm:w-5 sm:h-5 text-rose-500" fill={totalFavorites > 0 ? "currentColor" : "none"} />, bg: 'bg-rose-50/50 dark:bg-rose-950/10' },
        ].map((stat, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            className={`p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 ${stat.bg} shadow-sm flex items-center gap-3 sm:gap-4 min-w-0`}
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900 shadow-sm border border-slate-100 dark:border-slate-800 flex items-center justify-center shrink-0">
              {stat.icon}
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider truncate">{stat.label}</span>
              <span className="text-lg sm:text-2xl font-extrabold text-slate-800 dark:text-white leading-none mt-1 block">
                {stat.count}
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Main split grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: Add Memory + Memory Album Grid */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Add Memory Form Card */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-purple-500" />
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">Log Travel Memory</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddingMemory(!isAddingMemory)}
                className="px-4 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/40 dark:hover:bg-purple-900 text-purple-600 dark:text-purple-400 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                {isAddingMemory ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {isAddingMemory ? 'Cancel' : 'Add Memory'}
              </button>
            </div>

            <AnimatePresence initial={false}>
              {isAddingMemory && (
                <motion.form
                  noValidate
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  onSubmit={handleCreateMemory}
                  className="space-y-4 overflow-hidden pt-4 border-t border-slate-50 dark:border-slate-800/60"
                >
                  {/* Associated Journey if trips available */}
                  {trips.length > 0 && (
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Associated Journey</label>
                      <select
                        value={formTripId}
                        onChange={(e) => setFormTripId(e.target.value)}
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-2xl text-xs outline-none focus:border-purple-500 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-white font-medium cursor-pointer"
                      >
                        {trips.map(t => (
                          <option key={t.id} value={t.id}>
                            📍 {t.destination} ({t.title})
                          </option>
                        ))}
                        <option value="general">✨ General / Unassigned Moment</option>
                      </select>
                    </div>
                  )}

                  {/* Selector of Type */}
                  <div className="flex gap-2 p-1 bg-slate-50 dark:bg-slate-800/60 rounded-2xl">
                    {[
                      { key: 'photo', label: 'Photo Upload', icon: <Camera className="w-4 h-4" /> },
                      { key: 'video', label: 'Video Clip', icon: <Video className="w-4 h-4" /> },
                      { key: 'note', label: 'Travel Note', icon: <FileText className="w-4 h-4" /> },
                    ].map(tab => (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => {
                          setType(tab.key as any);
                        }}
                        className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${
                          type === tab.key
                            ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm border border-slate-100 dark:border-slate-800'
                            : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        {tab.icon} {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Title & Location */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Memory Title *</label>
                      <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g., Stunning Sunset hike"
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-2xl text-xs outline-none focus:border-purple-500 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Travel Date *</label>
                      <input
                        type="date"
                        required
                        value={travelDate}
                        onChange={(e) => setTravelDate(e.target.value)}
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-2xl text-xs outline-none focus:border-purple-500 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Location */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Geotag Location</label>
                    <div className="relative">
                      <MapPin className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="e.g., Fushimi Inari, Kyoto"
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-2xl text-xs outline-none focus:border-purple-500 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Media upload section */}
                  {type !== 'note' && (
                    <div className="bg-slate-50 dark:bg-slate-800/40 rounded-2xl p-4 border border-dashed border-slate-200 dark:border-slate-700">
                      <div className="flex flex-col gap-1 mb-3">
                        <span className="block text-xs font-bold text-slate-800 dark:text-white">
                          Select Media File (Image or Video)
                        </span>
                        <span className="block text-[10px] text-slate-400">
                          Supports .jpg, .jpeg, .png, .webp, .gif, .mp4, .mov, .avi, .mkv, .webm
                        </span>
                      </div>

                      {/* Direct File Picker Input */}
                      <div className="relative flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-purple-500 dark:hover:border-purple-400 rounded-xl bg-white dark:bg-slate-900 transition cursor-pointer text-center">
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp,.gif,.mp4,.mov,.avi,.mkv,.webm,image/*,video/*"
                          onChange={handleMemoryFileChange}
                          disabled={uploadingMemoryFile}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        />
                        <div className="flex flex-col items-center gap-1.5 py-2">
                          <div className="p-3 bg-purple-50 dark:bg-purple-950/60 rounded-full text-purple-600 dark:text-purple-300">
                            {type === 'video' ? <Film className="w-5 h-5" /> : <Camera className="w-5 h-5" />}
                          </div>
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                            {uploadingMemoryFile ? 'Uploading file...' : 'Click to select image or video from device'}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            Upload directly from computer or mobile
                          </p>
                        </div>
                      </div>

                      {/* File name indicator */}
                      {uploadedFileName && (
                        <div className="mt-2.5 p-2 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-xl text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center justify-between">
                          <div className="flex items-center gap-2 truncate">
                            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span className="truncate">File: {uploadedFileName}</span>
                          </div>
                        </div>
                      )}

                      {/* Friendly error message if unsupported format */}
                      {fileError && (
                        <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 rounded-xl text-red-600 dark:text-red-300 text-xs flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{fileError}</span>
                        </div>
                      )}

                      {/* Image or Playable Video Preview */}
                      {(mediaUrl || webUrl) && (
                        <div className="mt-3 relative rounded-xl overflow-hidden aspect-video border border-slate-200 dark:border-slate-700 max-h-56 bg-slate-950 flex items-center justify-center group">
                          {type === 'video' ? (
                            <video
                              src={mediaUrl || webUrl}
                              controls
                              autoPlay
                              muted
                              loop
                              className="w-full h-full object-contain max-h-56"
                            />
                          ) : (
                            <img
                              src={mediaUrl || webUrl}
                              alt="Uploaded Preview"
                              className="w-full h-full object-contain max-h-56"
                            />
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setMediaUrl('');
                              setWebUrl('');
                              setUploadedFileName('');
                              setFileError('');
                            }}
                            className="absolute top-2 right-2 p-1.5 bg-black/70 hover:bg-black text-white rounded-lg text-xs font-bold transition z-20 flex items-center gap-1 cursor-pointer"
                            title="Remove file"
                          >
                            <X className="w-4 h-4" />
                            <span>Remove</span>
                          </button>
                        </div>
                      )}

                      {/* Optional URL input toggle */}
                      <details className="mt-3 text-[11px] text-slate-400">
                        <summary className="cursor-pointer font-medium hover:text-slate-600 dark:hover:text-slate-300 transition">
                          Or paste web link instead (optional)
                        </summary>
                        <input
                          type="text"
                          value={webUrl}
                          onChange={(e) => {
                            setWebUrl(e.target.value);
                            setMediaUrl(e.target.value);
                            setUploadedFileName('');
                            setFileError('');
                          }}
                          placeholder="https://example.com/media.jpg"
                          className="mt-2 w-full px-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none text-slate-800 dark:text-white"
                        />
                      </details>
                    </div>
                  )}

                  {/* Notes */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Journal Notes & Thoughts</label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Write your story, cultural learning, fun stories or thoughts here..."
                      rows={3}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-2xl text-xs outline-none focus:border-purple-500 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-white resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!title.trim() || uploadingMemoryFile}
                    className="w-full py-3 bg-purple-600 hover:bg-purple-700 active:scale-98 transition rounded-2xl text-white font-bold text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{uploadingMemoryFile ? 'Uploading Media...' : 'Save Memory Entry'}</span>
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          {/* Filter, Search & Album Section */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800 space-y-6">
            
            {/* Memory Anniversary Reminders Banner */}
            {anniversaryMemories.length > 0 && (
              <div className="p-5 bg-gradient-to-r from-purple-900/10 via-indigo-900/10 to-purple-900/10 border border-purple-500/30 rounded-3xl space-y-3">
                <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-extrabold text-sm">
                  <Sparkles className="w-5 h-5 text-amber-400 animate-spin" />
                  <span>On This Day Reminders</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {anniversaryMemories.map(({ memory, yearsAgo }) => (
                    <div key={memory.id} className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-purple-200 dark:border-purple-800 space-y-2">
                      <span className="text-[10px] font-extrabold text-purple-600 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/80 px-2 py-0.5 rounded-md inline-block">
                        On this day, {yearsAgo} {yearsAgo === 1 ? 'year' : 'years'} ago...
                      </span>
                      <h4 className="font-bold text-slate-800 dark:text-white text-xs">{memory.title}</h4>
                      {memory.mediaUrl && (
                        <div className="aspect-video rounded-xl overflow-hidden bg-slate-950 max-h-36">
                          {memory.type === 'video' ? (
                            <video src={memory.mediaUrl} controls className="w-full h-full object-cover" />
                          ) : (
                            <img src={memory.mediaUrl} alt={memory.title} className="w-full h-full object-cover" />
                          )}
                        </div>
                      )}
                      {memory.notes && <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">{memory.notes}</p>}
                      <div className="flex items-center justify-between text-[9px] text-slate-400 font-medium pt-1 border-t border-slate-100 dark:border-slate-800">
                        <span>{memory.location || 'Memory Location'}</span>
                        <span>{memory.date || new Date(memory.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Search, Filter Toolbar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-4 border-b border-slate-50 dark:border-slate-800/60 min-w-0">
              <div className="relative flex-1 min-w-0 max-w-full sm:max-w-xs">
                <Search className="absolute left-3 top-2.5 w-4.5 h-4.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search memory text, tags..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl text-xs outline-none focus:border-purple-500 text-slate-800 dark:text-white"
                />
              </div>

              {/* Filtering Type Buttons & Layout Toggle */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0 min-w-0">
                <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg mr-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setScrapbookLayout('grid')}
                    className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition cursor-pointer ${
                      scrapbookLayout === 'grid' ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    Grid
                  </button>
                  <button
                    type="button"
                    onClick={() => setScrapbookLayout('timeline')}
                    className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition cursor-pointer ${
                      scrapbookLayout === 'timeline' ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    Timeline
                  </button>
                </div>

                {[
                  { key: 'all', label: 'All' },
                  { key: 'photo', label: 'Photos' },
                  { key: 'video', label: 'Videos' },
                  { key: 'note', label: 'Notes' },
                ].map(tab => (
                  <button
                    key={tab.key}
                    onClick={() => setFilterType(tab.key as any)}
                    className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] font-bold transition whitespace-nowrap shrink-0 cursor-pointer ${
                      filterType === tab.key
                        ? 'bg-slate-900 dark:bg-slate-800 text-white'
                        : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}

                {/* Heart Filter Toggle */}
                <button
                  onClick={() => setOnlyFavorites(!onlyFavorites)}
                  className={`p-1.5 rounded-lg transition border shrink-0 cursor-pointer ${
                    onlyFavorites 
                      ? 'bg-rose-500 text-white border-rose-500' 
                      : 'border-slate-100 dark:border-slate-800 text-slate-400 hover:text-rose-500'
                  }`}
                  title="Only show favorites"
                >
                  <Heart className="w-4 h-4" fill={onlyFavorites ? "currentColor" : "none"} />
                </button>
              </div>
            </div>

            {/* Memories Grid Scrapbook Album */}
            {loading ? (
              <div className="text-center py-12 space-y-3">
                <RefreshCw className="w-8 h-8 text-purple-500 animate-spin mx-auto" />
                <p className="text-xs text-slate-400">Loading scrapbook memories...</p>
              </div>
            ) : filteredMemories.length === 0 ? (
              <div className="text-center py-16 bg-slate-50/50 dark:bg-slate-900/40 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 p-6 space-y-4">
                <div className="relative w-32 h-24 mx-auto mb-2 flex items-center justify-center">
                  <div className="absolute w-16 h-20 bg-white dark:bg-slate-800 rounded-lg shadow-md border border-slate-150 dark:border-slate-700 p-1.5 -rotate-12 translate-x-4 translate-y-1">
                    <div className="w-full h-12 bg-slate-100 dark:bg-slate-900 rounded-md overflow-hidden flex items-center justify-center">
                      <Camera className="w-5 h-5 text-purple-300 dark:text-purple-600" />
                    </div>
                  </div>
                  <div className="absolute w-16 h-20 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-150 dark:border-slate-700 p-1.5 rotate-6 -translate-x-4 -translate-y-1 z-10">
                    <div className="w-full h-12 bg-slate-100 dark:bg-slate-900 rounded-md overflow-hidden flex items-center justify-center">
                      <LayoutGrid className="w-5 h-5 text-purple-400" />
                    </div>
                  </div>
                </div>
                <div className="max-w-xs mx-auto space-y-1">
                  <p className="text-sm font-black text-slate-700 dark:text-white">
                    {allMemories.length === 0 ? "No memories yet. Start your travel journal." : "No matching memories found"}
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {allMemories.length === 0 
                      ? "Log your first adventure moment, write travel journals, or upload photos to start building your album." 
                      : "Try adjusting your search terms or filter buttons."}
                  </p>
                </div>
              </div>
            ) : scrapbookLayout === 'timeline' ? (
              <div className="relative pl-6 sm:pl-8 border-l-2 border-purple-200 dark:border-purple-900/60 space-y-6">
                {filteredMemories.map((mem) => {
                  const isEditing = editingMemoryId === mem.id;
                  return (
                    <motion.div
                      key={mem.id}
                      layout
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      className="relative group"
                    >
                      {/* Timeline dot */}
                      <div className="absolute -left-[31px] sm:-left-[39px] top-4 w-4 h-4 rounded-full bg-purple-600 border-4 border-white dark:border-slate-900 shadow-sm" />
                      
                      <div className={`rounded-3xl border overflow-hidden shadow-sm hover:shadow-md transition duration-300 relative ${
                        mem.isBestMemory 
                          ? 'ring-2 ring-amber-400 dark:ring-amber-500 bg-amber-50/10 dark:bg-amber-950/5 border-amber-300/50' 
                          : 'bg-slate-50 dark:bg-slate-800/30 border-slate-100 dark:border-slate-800/60'
                      }`}>
                        {/* Best Memory Glittering Badge */}
                        {mem.isBestMemory && (
                          <div className="absolute top-3 left-3 bg-gradient-to-r from-amber-500 to-yellow-500 text-white font-extrabold text-[8px] uppercase tracking-wider px-2 py-0.5 rounded-lg shadow-md z-20 flex items-center gap-1 border border-amber-300/40">
                            <Award className="w-3 h-3 text-white fill-amber-100" />
                            Best of Trip
                          </div>
                        )}

                        {mem.type !== 'note' && mem.mediaUrl && (
                          <div className="aspect-video sm:aspect-21/9 w-full bg-slate-900 relative overflow-hidden group">
                            {mem.type === 'video' ? (
                              <video src={mem.mediaUrl} controls className="w-full h-full object-contain" />
                            ) : (
                              <img src={mem.mediaUrl} alt={mem.title} className="w-full h-full object-cover" />
                            )}
                            <button
                              type="button"
                              onClick={() => setLightboxMedia({ url: mem.mediaUrl!, type: mem.type, title: mem.title })}
                              className="absolute top-3 right-3 p-2 bg-black/60 hover:bg-black/80 rounded-xl text-white opacity-0 group-hover:opacity-100 transition duration-200 cursor-pointer"
                              title="Expand view"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        <div className="p-4 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h4 className="font-bold text-slate-800 dark:text-white text-sm">
                                {mem.title}
                              </h4>
                              <div className="flex flex-wrap items-center gap-2 mt-1">
                                {mem.date && (
                                  <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 flex items-center gap-1">
                                    <Calendar className="w-3 h-3" /> {new Date(mem.date).toLocaleDateString()}
                                  </span>
                                )}
                                {mem.location && (
                                  <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                                    <MapPin className="w-3 h-3 text-purple-500" /> {mem.location}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleRecreateMemory(mem)}
                                disabled={recreatingMemoryId === mem.id}
                                className={`p-1.5 rounded-lg transition duration-200 cursor-pointer ${
                                  recreatingMemoryId === mem.id
                                    ? 'text-purple-500 bg-purple-50 dark:bg-purple-950/30'
                                    : 'text-slate-300 hover:text-purple-600 dark:hover:text-purple-400'
                                }`}
                                title={mem.type === 'video' ? 'Check Video Recreation Status' : 'Recreate Photo with AI'}
                              >
                                {recreatingMemoryId === mem.id ? (
                                  <RefreshCw className="w-4 h-4 animate-spin text-purple-600" />
                                ) : (
                                  <Sparkles className="w-4 h-4" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleBestMemory(mem)}
                                className={`p-1.5 rounded-lg transition duration-200 cursor-pointer ${
                                  mem.isBestMemory ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/20' : 'text-slate-300 hover:text-amber-500'
                                }`}
                                title={mem.isBestMemory ? 'Clear Best Memory Of Trip' : 'Mark as Best Memory of Trip'}
                              >
                                <Award className="w-4 h-4" fill={mem.isBestMemory ? "currentColor" : "none"} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleFavorite(mem)}
                                className={`p-1.5 rounded-lg transition duration-200 cursor-pointer ${
                                  mem.isFavorite ? 'text-rose-500 bg-rose-50 dark:bg-rose-950/20' : 'text-slate-300 hover:text-rose-500'
                                }`}
                                title={mem.isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
                              >
                                <Heart className="w-4 h-4" fill={mem.isFavorite ? "currentColor" : "none"} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteMemory(mem.id)}
                                className="p-1.5 text-slate-300 hover:text-rose-500 rounded-lg transition cursor-pointer"
                                title="Delete entry"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                          {mem.notes && (
                            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                              {mem.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredMemories.map((mem) => {
                  const isEditing = editingMemoryId === mem.id;

                  return (
                    <motion.div
                      key={mem.id}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className={`rounded-3xl border overflow-hidden shadow-sm hover:shadow-md transition duration-300 relative group ${
                        mem.isBestMemory 
                          ? 'ring-2 ring-amber-400 dark:ring-amber-500 shadow-md shadow-amber-500/5 bg-amber-50/10 dark:bg-amber-950/5 border-amber-300/50' 
                          : 'bg-slate-50 dark:bg-slate-800/30 border-slate-100 dark:border-slate-800/60'
                      }`}
                    >
                      {/* Best Memory Glittering Badge */}
                      {mem.isBestMemory && (
                        <div className="absolute top-3 left-3 bg-gradient-to-r from-amber-500 to-yellow-500 text-white font-extrabold text-[8px] uppercase tracking-wider px-2 py-0.5 rounded-lg shadow-md z-20 flex items-center gap-1 border border-amber-300/40">
                          <Award className="w-3 h-3 text-white fill-amber-100" />
                          Best of Trip
                        </div>
                      )}

                      {/* Media container */}
                      {mem.type !== 'note' && mem.mediaUrl && (
                        <div className="aspect-video w-full bg-slate-900 relative overflow-hidden group">
                          {mem.type === 'video' ? (
                            <>
                              <video src={mem.mediaUrl} className="w-full h-full object-cover" muted playsInline />
                              <div className="absolute inset-0 bg-slate-950/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition duration-300 pointer-events-none">
                                <Play className="w-8 h-8 text-white fill-white scale-90 group-hover:scale-100 transition duration-300" />
                              </div>
                            </>
                          ) : (
                            <img src={mem.mediaUrl} alt={mem.title} className="w-full h-full object-cover hover:scale-105 transition duration-500" />
                          )}

                          <button
                            onClick={() => setLightboxMedia({ url: mem.mediaUrl!, type: mem.type, title: mem.title })}
                            className="absolute top-3 right-3 p-2 bg-black/60 hover:bg-black/80 rounded-xl text-white opacity-0 group-hover:opacity-100 transition duration-200"
                            title="Expand view"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <span className="absolute bottom-3 left-3 px-2 py-1 rounded-lg bg-black/60 text-white font-bold text-[9px] uppercase tracking-wider">
                            {mem.type}
                          </span>
                        </div>
                      )}

                      {/* Content text */}
                      <div className="p-4 space-y-2">
                        {isEditing ? (
                          <div className="space-y-3">
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-800 dark:text-white"
                            />
                            <input
                              type="text"
                              value={editLocation}
                              onChange={(e) => setEditLocation(e.target.value)}
                              className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-white"
                            />
                            <textarea
                              value={editNotes}
                              onChange={(e) => setEditNotes(e.target.value)}
                              className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-white resize-none"
                              rows={2}
                            />
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleSaveEdit(mem.id)}
                                className="flex-1 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-[11px] rounded-lg transition"
                              >
                                Save
                              </button>
                              <button
                                onClick={() => setEditingMemoryId(null)}
                                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-400 font-bold text-[11px] rounded-lg transition"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h4 className="font-bold text-slate-800 dark:text-white text-sm tracking-tight leading-snug">
                                  {mem.title}
                                </h4>
                                {mem.location && (
                                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 dark:text-slate-500 font-bold mt-1">
                                    <MapPin className="w-3 h-3 text-purple-500" /> {mem.location}
                                  </span>
                                )}
                              </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleRecreateMemory(mem)}
                                disabled={recreatingMemoryId === mem.id}
                                className={`p-1.5 rounded-lg transition duration-200 cursor-pointer ${
                                  recreatingMemoryId === mem.id
                                    ? 'text-purple-500 bg-purple-50 dark:bg-purple-950/30'
                                    : 'text-slate-300 hover:text-purple-600 dark:hover:text-purple-400'
                                }`}
                                title={mem.type === 'video' ? 'Check Video Recreation Status' : 'Recreate Photo with AI'}
                              >
                                {recreatingMemoryId === mem.id ? (
                                  <RefreshCw className="w-4 h-4 animate-spin text-purple-600" />
                                ) : (
                                  <Sparkles className="w-4 h-4" />
                                )}
                              </button>

                              <button
                                onClick={() => handleToggleBestMemory(mem)}
                                className={`p-1.5 rounded-lg transition duration-200 cursor-pointer ${
                                  mem.isBestMemory 
                                    ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/20' 
                                    : 'text-slate-300 hover:text-amber-500'
                                }`}
                                title={mem.isBestMemory ? 'Clear Best Memory Of Trip' : 'Mark as Best Memory of Trip'}
                              >
                                <Award className="w-4 h-4" fill={mem.isBestMemory ? "currentColor" : "none"} />
                              </button>

                              <button
                                onClick={() => handleToggleFavorite(mem)}
                                className={`p-1.5 rounded-lg transition duration-200 cursor-pointer ${
                                  mem.isFavorite 
                                    ? 'text-rose-500 bg-rose-50 dark:bg-rose-950/20' 
                                    : 'text-slate-300 hover:text-rose-500'
                                }`}
                                title={mem.isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
                              >
                                <Heart className="w-4 h-4" fill={mem.isFavorite ? "currentColor" : "none"} />
                              </button>
                            </div>
                          </div>

                            {mem.notes && (
                              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-medium line-clamp-3">
                                {mem.notes}
                              </p>
                            )}

                            {/* Footer card details */}
                            <div className="flex items-center justify-between pt-3 border-t border-slate-50 dark:border-slate-850">
                              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" /> {new Date(mem.createdAt).toLocaleDateString()} at {new Date(mem.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>

                              <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition duration-200">
                                <button
                                  onClick={() => startEditing(mem)}
                                  className="p-1 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 rounded-lg transition"
                                  title="Edit entry details"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteMemory(mem.id)}
                                  className="p-1 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg transition"
                                  title="Delete entry"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: AI Journey Analyzer & Memory Synthesizer */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800 relative overflow-hidden">
            <div className="absolute right-0 top-0 w-48 h-48 bg-purple-50 dark:bg-purple-950/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="relative flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500 animate-pulse" />
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">AI Memories Suite</h3>
              </div>
              <button
                onClick={handleGenerateAIReport}
                disabled={aiLoading || memories.length === 0}
                className="px-4 py-2 bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white font-bold rounded-xl text-xs transition duration-200 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {aiLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Generate AI Archive
                  </>
                )}
              </button>
            </div>

            {/* Music Soundtrack Language / Style Preference */}
            <div className="mb-5 p-3 bg-purple-50/70 dark:bg-purple-950/30 rounded-2xl border border-purple-100 dark:border-purple-900/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Music className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                <div>
                  <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">Reel Music Soundtrack</span>
                  <span className="block text-[10px] text-slate-400">Synchronized melody & scales</span>
                </div>
              </div>
              <select
                value={selectedMusicLanguage}
                onChange={(e) => setSelectedMusicLanguage(e.target.value as any)}
                className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-purple-200 dark:border-purple-800 rounded-xl text-xs font-bold text-purple-700 dark:text-purple-300 outline-none cursor-pointer"
              >
                <option value="auto">✨ Auto Match (Destination)</option>
                <option value="tamil">🪈 Tamil (Mohanam / Flute)</option>
                <option value="malayalam">🌴 Malayalam (Backwater Serenade)</option>
                <option value="hindi">🪕 Hindi (Pahadi Acoustic Folk)</option>
                <option value="english">🎸 English (Indie Lo-Fi Acoustic)</option>
              </select>
            </div>

            {memories.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-sm bg-slate-50/50 dark:bg-slate-900/40 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 p-6 space-y-3">
                <Layers className="w-8 h-8 mx-auto opacity-30 text-purple-500 animate-pulse" />
                <p className="text-xs font-medium text-slate-500 max-w-xs mx-auto">
                  Capture at least 1 memory in your journal to trigger full AI synthesizers (reels, highlights, and timelines).
                </p>
              </div>
            ) : !aiData ? (
              <div className="text-center py-8 space-y-4">
                <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto">
                  Analyze your logged adventure stories with Gemini to generate custom **poetic trip summaries**, structured **milestone timelines**, highly cinematic **Travel Reel storyboard guides**, and core **Trip Highlights**.
                </p>
                <button
                  onClick={handleGenerateAIReport}
                  className="px-5 py-2.5 bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/40 dark:hover:bg-purple-900 text-purple-600 dark:text-purple-400 font-extrabold text-xs rounded-xl transition inline-flex items-center gap-2 shadow-sm"
                >
                  <Sparkles className="w-4 h-4 text-purple-500" />
                  Analyze Journeys with Gemini
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                
                {/* 1. Poetic Trip Summary */}
                <div className="bg-slate-50 dark:bg-slate-800/40 rounded-3xl p-5 border border-slate-100 dark:border-slate-800 relative">
                  <span className="absolute -top-3 left-4 px-3 py-0.5 bg-purple-100 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-900 text-[10px] font-extrabold text-purple-600 dark:text-purple-400 uppercase tracking-wider rounded-full">
                    AI Journey Summary
                  </span>
                  <div className="pt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed space-y-3 font-medium">
                    <p>{aiData.summary}</p>
                  </div>
                </div>

                {/* 2. AI Travel Highlights Bento */}
                <div className="space-y-2.5">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Trip Highlights</span>
                  <div className="grid grid-cols-1 gap-2">
                    {aiData.highlights.map((high, index) => (
                      <div 
                        key={index} 
                        className="p-3.5 bg-emerald-50/40 dark:bg-emerald-950/10 rounded-2xl border border-emerald-100/50 dark:border-emerald-900/20 flex items-start gap-3 text-xs text-slate-700 dark:text-slate-300 font-semibold"
                      >
                        <span className="w-6 h-6 rounded-lg bg-emerald-500/15 text-emerald-600 flex items-center justify-center shrink-0">
                          👑
                        </span>
                        <span>{high}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. Real AI Travel Reel Player (Interactive & Playable Video with Music) */}
                <div className="space-y-2.5">
                  <span className="text-xs font-bold text-purple-400 uppercase tracking-wider block">
                    🎬 AI Memory Shoot & Cinematic Reel
                  </span>
                  <AIMemoryReelPlayer
                    scenes={reelScenes}
                    destinationName={activeTrip?.destination || 'My Travel Journey'}
                    aiReelData={aiData.reel}
                    onShareStory={handleShareAIArchive}
                    onDownloadText={handleDownloadAIArchive}
                  />
                </div>

              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )}

      {/* 2. BEAUTIFUL MASTER SCRAPBOOK ALBUM VIEW */}
      {viewMode === 'album' && (
        <div className="space-y-6 sm:space-y-8 min-w-0">
          <div>
            <button
              onClick={() => setViewMode('workspace')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/40 dark:hover:bg-purple-900 text-purple-600 dark:text-purple-400 text-xs font-extrabold transition-all cursor-pointer shadow-sm border border-purple-200/50 dark:border-purple-900/30"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Memories Workspace</span>
            </button>
          </div>

          {/* Master Album Statistics Header */}
          <div className="bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 rounded-3xl p-4 sm:p-6 border border-indigo-100/50 dark:border-indigo-950/20 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 sm:gap-6 min-w-0">
            <div className="space-y-1.5 min-w-0">
              <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2 break-words">
                <BookOpen className="w-5 h-5 sm:w-5.5 sm:h-5.5 text-purple-600 dark:text-purple-400 shrink-0" />
                The Master Memory Scrapbook Album
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl leading-relaxed">
                Every polaroid snapshot, loop video, and journal log you record is beautifully chronologized and segmented below by trip and calendar date.
              </p>
            </div>

            <div className="grid grid-cols-3 sm:flex gap-2 sm:gap-4 shrink-0 min-w-0">
              <div className="bg-white dark:bg-slate-900 px-3 sm:px-4 py-2.5 sm:py-3 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm text-center min-w-0 sm:min-w-[100px]">
                <span className="block text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate">Total Snaps</span>
                <span className="text-base sm:text-xl font-black text-slate-800 dark:text-white mt-0.5 block">{allMemories.length}</span>
              </div>
              <div className="bg-white dark:bg-slate-900 px-3 sm:px-4 py-2.5 sm:py-3 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm text-center min-w-0 sm:min-w-[100px]">
                <span className="block text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate">Best Moments</span>
                <span className="text-base sm:text-xl font-black text-amber-500 mt-0.5 block">
                  {allMemories.filter(m => m.isBestMemory).length}
                </span>
              </div>
              <div className="bg-white dark:bg-slate-900 px-3 sm:px-4 py-2.5 sm:py-3 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm text-center min-w-0 sm:min-w-[100px]">
                <span className="block text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate">Loves</span>
                <span className="text-base sm:text-xl font-black text-rose-500 mt-0.5 block">
                  {allMemories.filter(m => m.isFavorite).length}
                </span>
              </div>
            </div>
          </div>

          {/* Album content listing */}
          {allMemories.length === 0 ? (
            <div className="text-center py-20 bg-slate-50/50 dark:bg-slate-900/40 rounded-3xl border border-dashed border-slate-250 dark:border-slate-800 space-y-4">
              <div className="relative w-32 h-24 mx-auto mb-2 flex items-center justify-center">
                <div className="absolute w-16 h-20 bg-white dark:bg-slate-800 rounded-lg shadow-md border border-slate-150 dark:border-slate-700 p-1.5 -rotate-12 translate-x-4 translate-y-1">
                  <div className="w-full h-12 bg-slate-100 dark:bg-slate-900 rounded-md overflow-hidden flex items-center justify-center">
                    <Camera className="w-5 h-5 text-purple-300 dark:text-purple-600" />
                  </div>
                </div>
                <div className="absolute w-16 h-20 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-150 dark:border-slate-700 p-1.5 rotate-6 -translate-x-4 -translate-y-1 z-10">
                  <div className="w-full h-12 bg-slate-100 dark:bg-slate-900 rounded-md overflow-hidden flex items-center justify-center">
                    <LayoutGrid className="w-5 h-5 text-purple-400" />
                  </div>
                </div>
              </div>
              <div className="space-y-1 max-w-sm mx-auto">
                <h4 className="text-base font-extrabold text-slate-800 dark:text-white">Your Scrapbook Album is Empty</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Head back to the **Journaling Workspace** to record your very first photo, video, or note memory for your journeys!
                </p>
              </div>
              <button
                onClick={() => setViewMode('workspace')}
                className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl transition duration-200 cursor-pointer shadow-sm shadow-purple-500/10"
              >
                Go to Workspace
              </button>
            </div>
          ) : (
            <div className="space-y-12">
              {Object.entries(
                (() => {
                  const grouped: {
                    [tripId: string]: {
                      trip: Trip | undefined;
                      memoriesByDate: {
                        [dateKey: string]: Memory[];
                      };
                      totalCount: number;
                    };
                  } = {};

                  allMemories.forEach(mem => {
                    const tId = mem.tripId || 'unsorted';
                    if (!grouped[tId]) {
                      const trip = trips.find(t => t.id === tId);
                      grouped[tId] = {
                        trip,
                        memoriesByDate: {},
                        totalCount: 0
                      };
                    }

                    let dateKey = 'Unsorted Date';
                    if (mem.createdAt) {
                      try {
                        const d = new Date(mem.createdAt);
                        if (!isNaN(d.getTime())) {
                          dateKey = d.toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          });
                        }
                      } catch (e) {}
                    }

                    if (!grouped[tId].memoriesByDate[dateKey]) {
                      grouped[tId].memoriesByDate[dateKey] = [];
                    }
                    grouped[tId].memoriesByDate[dateKey].push(mem);
                    grouped[tId].totalCount += 1;
                  });

                  return grouped;
                })()
              ).map(([tripId, data]) => {
                const tripName = data.trip ? data.trip.destination : 'Unsorted Journeys';
                const tripTitle = data.trip ? data.trip.title : 'Miscellaneous logs';
                const dates = Object.entries(data.memoriesByDate);

                return (
                  <div key={tripId} className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800/80 shadow-sm space-y-8 relative overflow-hidden">
                    <div className="absolute right-0 top-0 w-64 h-64 bg-slate-50 dark:bg-slate-950/40 rounded-full blur-3xl pointer-events-none" />

                    {/* Trip Album Header Banner */}
                    <div className="border-b border-slate-100 dark:border-slate-850 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div className="space-y-1 relative">
                        <span className="text-[10px] font-black text-purple-600 dark:text-purple-400 uppercase tracking-widest block font-mono">JOURNEY ALBUM</span>
                        <h4 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                          📍 {tripName} <span className="text-slate-400 font-normal">({tripTitle})</span>
                        </h4>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1 bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 rounded-full text-[10px] font-extrabold uppercase tracking-wider font-mono">
                          {data.totalCount} {data.totalCount === 1 ? 'Moment' : 'Moments'} Organised
                        </span>
                      </div>
                    </div>

                    {/* Grouped Dates under this trip */}
                    <div className="space-y-10">
                      {dates.map(([dateStr, list]) => (
                        <div key={dateStr} className="space-y-4">
                          <div className="flex items-center gap-2">
                            <span className="w-1.5 h-4 bg-purple-500 rounded-full" />
                            <h5 className="text-xs font-black text-slate-800 dark:text-slate-300 uppercase tracking-widest font-mono">
                              {dateStr}
                            </h5>
                          </div>

                          {/* Memories list on this specific day */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                            {list.map((mem) => {
                              const isNote = mem.type === 'note';
                              return (
                                <motion.div
                                  key={mem.id}
                                  initial={{ opacity: 0, scale: 0.95 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  className={`relative rounded-3xl overflow-hidden transition duration-300 ${
                                    isNote 
                                      ? 'bg-amber-50/50 dark:bg-amber-950/15 border border-amber-200/50 dark:border-amber-900/30 p-5 rotate-1 hover:rotate-0 shadow-sm' 
                                      : `bg-white dark:bg-slate-850 border p-4 shadow-sm hover:shadow-md ${
                                          mem.isBestMemory 
                                            ? 'ring-2 ring-amber-400 dark:ring-amber-500 shadow-md shadow-amber-500/5' 
                                            : 'border-slate-100 dark:border-slate-800'
                                        }`
                                  }`}
                                >
                                  {/* Scrapbook pin/tape decoration */}
                                  {isNote ? (
                                    <div className="absolute top-2 left-1/2 -translate-x-1/2 -translate-y-1.5 w-3 h-3 bg-rose-500 rounded-full border border-rose-600 shadow-sm z-10 animate-bounce" />
                                  ) : (
                                    <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 w-12 h-3.5 bg-slate-200/40 dark:bg-slate-700/30 rotate-1 border-x border-dashed border-white/20 pointer-events-none z-10" />
                                  )}

                                  {/* Best Memory Badge */}
                                  {mem.isBestMemory && (
                                    <div className="absolute top-2.5 right-2.5 bg-gradient-to-r from-amber-500 to-yellow-500 text-white font-extrabold text-[8px] uppercase tracking-wider px-2 py-0.5 rounded-md shadow-md z-20 flex items-center gap-1 border border-amber-400/20">
                                      <Award className="w-2.5 h-2.5" fill="currentColor" />
                                      Best Moment
                                    </div>
                                  )}

                                  {/* Photo or Video media for photo albums */}
                                  {!isNote && mem.mediaUrl && (
                                    <div className="aspect-square w-full rounded-2xl bg-slate-150 dark:bg-slate-900 relative overflow-hidden group">
                                      {mem.type === 'video' ? (
                                        <video src={mem.mediaUrl} className="w-full h-full object-cover" muted playsInline />
                                      ) : (
                                        <img src={mem.mediaUrl} alt={mem.title} className="w-full h-full object-cover" />
                                      )}

                                      <button
                                        onClick={() => setLightboxMedia({ url: mem.mediaUrl!, type: mem.type, title: mem.title })}
                                        className="absolute inset-0 bg-slate-950/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition duration-300 cursor-pointer"
                                      >
                                        <Eye className="w-8 h-8 text-white scale-75 group-hover:scale-100 transition duration-300" />
                                      </button>
                                    </div>
                                  )}

                                  {/* Scrapbook Card Title and Notes details */}
                                  <div className={isNote ? "space-y-3 pt-2" : "space-y-2 mt-4"}>
                                    <div className="flex items-start justify-between gap-2">
                                      <div>
                                        <h6 className="text-xs font-black text-slate-800 dark:text-white leading-tight">
                                          {mem.title}
                                        </h6>
                                        {mem.location && (
                                          <span className="inline-flex items-center gap-1 text-[9px] text-slate-400 dark:text-slate-500 font-bold mt-1">
                                            <MapPin className="w-2.5 h-2.5 text-purple-500" /> {mem.location}
                                          </span>
                                        )}
                                      </div>

                                      {/* Star / Heart Quick Toggles */}
                                      <div className="flex items-center gap-1">
                                        <button
                                          onClick={() => handleToggleBestMemory(mem)}
                                          className={`p-1 rounded-md transition duration-200 cursor-pointer ${
                                            mem.isBestMemory 
                                              ? 'text-amber-500 bg-amber-50/50 dark:bg-amber-950/30' 
                                              : 'text-slate-300 hover:text-amber-500'
                                          }`}
                                          title={mem.isBestMemory ? 'Clear Best Memory' : 'Set as Best Memory'}
                                        >
                                          <Award className="w-3.5 h-3.5" fill={mem.isBestMemory ? "currentColor" : "none"} />
                                        </button>
                                        <button
                                          onClick={() => handleToggleFavorite(mem)}
                                          className={`p-1 rounded-md transition duration-200 cursor-pointer ${
                                            mem.isFavorite 
                                              ? 'text-rose-500 bg-rose-50/50 dark:bg-rose-950/30' 
                                              : 'text-slate-300 hover:text-rose-500'
                                          }`}
                                          title={mem.isFavorite ? 'Unfavorite' : 'Favorite'}
                                        >
                                          <Heart className="w-3.5 h-3.5" fill={mem.isFavorite ? "currentColor" : "none"} />
                                        </button>
                                      </div>
                                    </div>

                                    {mem.notes && (
                                      <p className={`text-xs leading-relaxed font-semibold ${isNote ? 'text-amber-950 dark:text-amber-200 font-serif italic' : 'text-slate-500 dark:text-slate-400 line-clamp-3'}`}>
                                        {mem.notes}
                                      </p>
                                    )}

                                    {/* Small delete link */}
                                    <div className="flex items-center justify-between pt-2 border-t border-dashed border-slate-100 dark:border-slate-800 text-[9px] font-bold text-slate-400">
                                      <span>{new Date(mem.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                      <button 
                                        onClick={() => handleDeleteMemory(mem.id)}
                                        className="text-rose-500/60 hover:text-rose-600 transition cursor-pointer"
                                      >
                                        Remove Snap
                                      </button>
                                    </div>
                                  </div>
                                </motion.div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SHARE MODAL OVERLAY */}
      {showShareModal && aiData && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-lg w-full border border-slate-100 dark:border-slate-800 shadow-2xl relative space-y-6"
          >
            <button
              onClick={() => {
                setShowShareModal(false);
                setCopiedShareText(false);
              }}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-full transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1.5">
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Share AI Travel Reel & Digest</h3>
              <p className="text-xs text-slate-400">Share your poetic travel story and cinematic reel script storyboard with others.</p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-100 dark:border-slate-850 max-h-60 overflow-y-auto space-y-4 text-xs">
              <div>
                <span className="font-bold text-purple-600 dark:text-purple-400 block uppercase tracking-wider text-[10px]">Title</span>
                <p className="text-slate-800 dark:text-slate-200 font-bold text-sm mt-0.5">🌟 Echoes of {activeTrip?.destination || 'My Travel Journey'} - AI Travel Digest</p>
              </div>
              <div>
                <span className="font-bold text-purple-600 dark:text-purple-400 block uppercase tracking-wider text-[10px]">Trip Summary</span>
                <p className="text-slate-600 dark:text-slate-300 italic mt-0.5 leading-relaxed">"{aiData.summary}"</p>
              </div>
              <div>
                <span className="font-bold text-purple-600 dark:text-purple-400 block uppercase tracking-wider text-[10px]">Cinematic Reel Storyboard</span>
                <p className="text-slate-700 dark:text-slate-300 mt-1 font-semibold">🎬 Reel: "{aiData.reel.title}"</p>
                <p className="text-slate-500 dark:text-slate-400 text-[10px] mt-0.5">🎵 Vibe: {aiData.reel.vibe} | Music: {aiData.reel.bgMusicGenre}</p>
                <div className="space-y-2 mt-2">
                  {aiData.reel.scenes.map((s: any, i: number) => (
                    <div key={i} className="pl-3 border-l-2 border-purple-500/30">
                      <span className="font-bold text-[10px] text-slate-400">Scene {i + 1} ({s.duration}s):</span>
                      <p className="text-slate-600 dark:text-slate-300 font-medium text-[11px] leading-relaxed">"{s.description}"</p>
                      <p className="text-purple-500 font-bold text-[10px]">Overlay: "{s.overlayText}"</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                onClick={() => {
                  const destName = activeTrip?.destination || 'My Travel Journey';
                  const shareText = `🌟 Journey Digest: ${destName} 🌟\n\nAI Trip Summary:\n"${aiData.summary}"\n\n🎬 Custom Travel Reel: "${aiData.reel.title}"\n- Aesthetic Vibe: ${aiData.reel.vibe}\n- Background Music: ${aiData.reel.bgMusicGenre}\n\nRead more details in my interactive travel journal!`;
                  navigator.clipboard.writeText(shareText);
                  setCopiedShareText(true);
                  setTimeout(() => setCopiedShareText(false), 3000);
                }}
                className="flex-1 py-3 bg-purple-600 hover:bg-purple-700 active:scale-98 text-white font-bold text-xs rounded-2xl transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {copiedShareText ? (
                  <>
                    <Check className="w-4 h-4 animate-ping" />
                    Copied to Clipboard!
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4" />
                    Copy Full Share Text
                  </>
                )}
              </button>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Check out my AI Travel Digest for ${activeTrip?.destination || 'My Travels'}!\n\n"${aiData.summary.substring(0, 150)}..."\n\nCreated with Travel Scrapbook App!`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-2xl transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                Share on WhatsApp
              </a>
            </div>
          </motion.div>
        </div>
      )}

      {/* RECREATE MEDIA RESULT / NOTICE MODAL */}
      {recreateModalInfo && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-slate-100 dark:border-slate-800 shadow-2xl relative space-y-4"
          >
            <button
              onClick={() => setRecreateModalInfo(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-full transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                recreateModalInfo.supported
                  ? 'bg-purple-100 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400'
                  : 'bg-amber-100 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400'
              }`}>
                {recreateModalInfo.supported ? <Sparkles className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {recreateModalInfo.title}
                </h3>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  AI Media Remaster
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
              {recreateModalInfo.message}
            </p>

            {recreateModalInfo.newUrl && (
              <div className="rounded-2xl overflow-hidden border border-purple-200 dark:border-purple-800/60 aspect-video bg-slate-900">
                <img src={recreateModalInfo.newUrl} alt="Recreated Artwork" className="w-full h-full object-cover" />
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setRecreateModalInfo(null)}
                className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Understood
              </button>
            </div>
          </motion.div>
        </div>
      )}

    </div>
  );
}
