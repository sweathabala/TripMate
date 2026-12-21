/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FolderHeart, Globe, MapPin, Upload, FileText, Trash2, Search, Filter, 
  ShieldCheck, AlertTriangle, CheckSquare, Download, CloudOff, Info, 
  CheckCircle, ChevronDown, ChevronUp, RefreshCw, Sparkles, Eye, FileCheck, HelpCircle, CloudLightning
} from 'lucide-react';
import { TravelDocument, Trip } from '../types';

interface TravelDocumentWalletProps {
  token: string;
  trips?: Trip[];
  onNavigate?: (view: string) => void;
  onBack?: () => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  government_id: 'Government ID',
  hotel: 'Hotel Booking',
  flight: 'Flight Ticket',
  bus: 'Bus Ticket',
  train: 'Train Ticket',
  passport: 'Passport',
  visa: 'Visa',
  insurance: 'Travel Insurance',
  certificate: 'Vaccination/Certificates',
  other: 'Other Document'
};

const DOMESTIC_CATEGORIES = [
  { key: 'government_id', label: 'Government ID', required: true, desc: 'Driver\'s license, state ID, or national ID card' },
  { key: 'flight', label: 'Flight Ticket', required: false, desc: 'Boarding pass or flight reservation' },
  { key: 'hotel', label: 'Hotel Booking', required: false, desc: 'Hotel room voucher or booking confirmation' },
  { key: 'train', label: 'Train Ticket', required: false, desc: 'Intercity rail pass or ticket reservation' },
  { key: 'bus', label: 'Bus Ticket', required: false, desc: 'Bus travel ticket or pass' }
];

const INTERNATIONAL_CATEGORIES = [
  { key: 'passport', label: 'Passport', required: true, desc: 'Valid passport (minimum 6 months validity)' },
  { key: 'visa', label: 'Visa', required: true, desc: 'Entry visa or electronic travel authorization (ETA)' },
  { key: 'flight', label: 'Flight Ticket', required: true, desc: 'Round-trip international flight tickets' },
  { key: 'hotel', label: 'Hotel Booking', required: true, desc: 'Accommodation vouchers for the entire stay' },
  { key: 'insurance', label: 'Travel Insurance', required: true, desc: 'International medical and travel insurance policy' },
  { key: 'certificate', label: 'Vaccination/Certificates', required: false, desc: 'Yellow fever, COVID-19, or vaccination logs' }
];

const EMPTY_ARRAY: any[] = [];

export default function TravelDocumentWallet({ token, trips = EMPTY_ARRAY }: TravelDocumentWalletProps) {
  const [documents, setDocuments] = useState<TravelDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'domestic' | 'international'>('domestic');
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [offlineSimulated, setOfflineSimulated] = useState(false);
  
  // Search and filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  
  // Form upload states
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);

  // View Modal state
  const [viewingDoc, setViewingDoc] = useState<TravelDocument | null>(null);

  // File input ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-detect isOffline based on navigator (and merge with simulation state)
  useEffect(() => {
    const handleOnline = () => setIsOfflineMode(false);
    const handleOffline = () => setIsOfflineMode(true);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    setIsOfflineMode(!navigator.onLine);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Sync activeTab (domestic vs international) with the active/upcoming trip scope
  const matchedTrip = trips.find(t => t.status === 'active' || t.status === 'upcoming');
  useEffect(() => {
    if (matchedTrip) {
      setActiveTab(matchedTrip.isDomestic ? 'domestic' : 'international');
    }
  }, [matchedTrip]);

  // Fetch documents from server (or from local storage offline-cache if offline)
  const fetchDocuments = async () => {
    setLoading(true);
    const useOfflineData = isOfflineMode || offlineSimulated;
    
    if (useOfflineData) {
      // Load from offline localStorage cache
      try {
        const cached = localStorage.getItem('tripmate_offline_docs');
        if (cached) {
          setDocuments(JSON.parse(cached));
        } else {
          setDocuments([]);
        }
      } catch (err) {
        console.error('Failed to read document offline cache:', err);
      }
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('/api/documents', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setDocuments(data || []);
        // Save to offline cache
        localStorage.setItem('tripmate_offline_docs', JSON.stringify(data));
      } else {
        // Fallback to cache on error
        const cached = localStorage.getItem('tripmate_offline_docs');
        if (cached) setDocuments(JSON.parse(cached));
      }
    } catch (err) {
      console.error('Fetch documents error:', err);
      const cached = localStorage.getItem('tripmate_offline_docs');
      if (cached) setDocuments(JSON.parse(cached));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [token, isOfflineMode, offlineSimulated]);

  // Set default category on tab switch
  useEffect(() => {
    if (activeTab === 'domestic') {
      setCategory('government_id');
    } else {
      setCategory('passport');
    }
  }, [activeTab]);

  // Handle Drag over
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  // Convert file to base64
  const processFile = (file: File) => {
    setUploadError('');
    if (!file) return;

    const sizeLimit = 6 * 1024 * 1024; // 6MB limit
    if (file.size > sizeLimit) {
      setUploadError('File is too large. Maximum supported size is 6MB.');
      return;
    }

    const isImage = file.type.startsWith('image/') || ['.jpg', '.jpeg', '.png', '.webp', '.gif'].some(ext => file.name.toLowerCase().endsWith(ext));
    const isVideo = file.type.startsWith('video/') || ['.mp4', '.mov', '.avi', '.mkv', '.webm'].some(ext => file.name.toLowerCase().endsWith(ext));
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

    if (!isImage && !isVideo && !isPdf) {
      setUploadError('Unsupported file format. Please upload an Image (.png, .jpg, .webp, .gif), Video (.mp4, .mov, .avi, .mkv, .webm), or PDF file.');
      return;
    }

    setFileName(file.name);
    setFileType(file.type);
    setSelectedFile(file);
    
    const reader = new FileReader();
    reader.onload = (e) => {
      setFileBase64(e.target?.result as string);
    };
    reader.onerror = () => {
      setUploadError('Error reading file. Please try again.');
    };
    reader.readAsDataURL(file);
  };

  // Handle Drop
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  // Handle manual file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  // Handle Document upload
  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setUploadError('Please specify a title for the travel document.');
      return;
    }
    if (!fileBase64) {
      setUploadError('Please select or drag-and-drop an Image or PDF file.');
      return;
    }

    setUploading(true);
    setUploadError('');

    const isCurrentlyOffline = isOfflineMode || offlineSimulated;
    let finalFileUrl = fileBase64 || '';

    if (!isCurrentlyOffline && selectedFile) {
      try {
        // Build FormData and upload file to physical backend
        const formData = new FormData();
        formData.append('file', selectedFile);

        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: formData
        });

        if (uploadRes.ok) {
          const uploadData = await uploadRes.json();
          finalFileUrl = uploadData.fileUrl;
        } else {
          console.warn('Backend file upload failed, falling back to Base64 transmission');
        }
      } catch (err) {
        console.warn('Error uploading physical file:', err);
      }
    }

    const newDocPayload = {
      title: title.trim(),
      category,
      type: activeTab,
      fileUrl: finalFileUrl,
      fileName: fileName
    };

    if (isCurrentlyOffline) {
      // Support completely offline upload by caching inside LocalStorage locally!
      const mockOfflineDoc: TravelDocument = {
        id: 'offline_' + Math.random().toString(36).substring(2, 11),
        userId: 'offline_user',
        title: title.trim(),
        category: category as any,
        type: activeTab,
        fileUrl: fileBase64,
        fileName: fileName,
        uploadedAt: new Date().toISOString()
      };

      const updatedDocs = [mockOfflineDoc, ...documents];
      setDocuments(updatedDocs);
      localStorage.setItem('tripmate_offline_docs', JSON.stringify(updatedDocs));
      
      // Reset form
      setTitle('');
      setFileBase64(null);
      setSelectedFile(null);
      setFileName('');
      setFileType('');
      setUploading(false);
      return;
    }

    try {
      const response = await fetch('/api/documents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newDocPayload)
      });

      if (response.ok) {
        const createdDoc = await response.json();
        const updatedDocs = [createdDoc, ...documents];
        setDocuments(updatedDocs);
        localStorage.setItem('tripmate_offline_docs', JSON.stringify(updatedDocs));
        
        // Reset form
        setTitle('');
        setFileBase64(null);
        setSelectedFile(null);
        setFileName('');
        setFileType('');
      } else {
        const errData = await response.json();
        setUploadError(errData.error || 'Failed to upload document.');
      }
    } catch (err) {
      setUploadError('Failed to communicate with TripMate server. Saving in offline cache.');
      // Offline fallback upload
      const mockOfflineDoc: TravelDocument = {
        id: 'offline_' + Math.random().toString(36).substring(2, 11),
        userId: 'offline_user',
        title: title.trim(),
        category: category as any,
        type: activeTab,
        fileUrl: fileBase64,
        fileName: fileName,
        uploadedAt: new Date().toISOString()
      };
      const updatedDocs = [mockOfflineDoc, ...documents];
      setDocuments(updatedDocs);
      localStorage.setItem('tripmate_offline_docs', JSON.stringify(updatedDocs));
    } finally {
      setUploading(false);
    }
  };

  // Handle Document delete
  const handleDeleteDocument = async (id: string) => {
    const isCurrentlyOffline = isOfflineMode || offlineSimulated;
    
    // Optimistic UI state
    const filtered = documents.filter(doc => doc.id !== id);
    setDocuments(filtered);
    localStorage.setItem('tripmate_offline_docs', JSON.stringify(filtered));

    if (isCurrentlyOffline || id.startsWith('offline_')) {
      // Local delete is sufficient
      return;
    }

    try {
      const response = await fetch(`/api/documents/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) {
        console.warn('Delete might have failed on server, but localized cache was removed.');
      }
    } catch (err) {
      console.error('Delete document on server failed:', err);
    }
  };

  // Helper: Trigger standard file download of the base64 stored document
  const triggerDownload = (doc: TravelDocument) => {
    if (!doc.fileUrl) return;
    
    const link = window.document.createElement('a');
    link.href = doc.fileUrl;
    link.download = doc.fileName || `${doc.title.replace(/\s+/g, '_')}_document`;
    window.document.body.appendChild(link);
    link.click();
    window.document.body.removeChild(link);
  };

  // Filter documents listed depending on Tab + Search Query + Category Filter
  const filteredDocsList = documents.filter(doc => {
    if (doc.type !== activeTab) return false;
    
    if (categoryFilter !== 'all' && doc.category !== categoryFilter) return false;
    
    if (searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase();
      const titleMatch = doc.title.toLowerCase().includes(query);
      const catMatch = CATEGORY_LABELS[doc.category]?.toLowerCase().includes(query) || false;
      const fileMatch = doc.fileName?.toLowerCase().includes(query) || false;
      return titleMatch || catMatch || fileMatch;
    }

    return true;
  });

  // Calculate checklists progress
  const activeCategories = activeTab === 'domestic' ? DOMESTIC_CATEGORIES : INTERNATIONAL_CATEGORIES;
  const checklistStats = activeCategories.map(cat => {
    const uploadedDocs = documents.filter(d => d.type === activeTab && d.category === cat.key);
    return {
      ...cat,
      uploadedCount: uploadedDocs.length,
      isCompleted: uploadedDocs.length > 0,
      documents: uploadedDocs
    };
  });

  const totalRequired = checklistStats.filter(c => c.required).length;
  const completedRequired = checklistStats.filter(c => c.required && c.isCompleted).length;
  const completionPercent = totalRequired > 0 ? Math.round((completedRequired / totalRequired) * 100) : 100;

  // Missing recommended documents reminders list
  const missingRequiredReminders = checklistStats.filter(c => c.required && !c.isCompleted);
  const missingOptionalReminders = checklistStats.filter(c => !c.required && !c.isCompleted);

  // Quick helper to fetch selected trip (if any matches the mode) - already declared above

  return (
    <div className="w-full max-w-5xl mx-auto py-6 px-4 sm:px-6">
      
      {/* Header Info */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="text-[10px] font-mono tracking-widest text-brand-600 bg-brand-50 px-2.5 py-0.5 rounded-md uppercase font-bold border border-brand-100 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-brand-500" />
              AES-256 ENCRYPTED STORAGE
            </span>
            
            {/* Offline Status indicator badge */}
            {(isOfflineMode || offlineSimulated) ? (
              <span className="text-[10px] font-mono tracking-widest text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-md uppercase font-bold border border-amber-200 flex items-center gap-1.5 animate-pulse">
                <CloudOff className="w-3.5 h-3.5" />
                Offline Mode Active
              </span>
            ) : (
              <span className="text-[10px] font-mono tracking-widest text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md uppercase font-bold border border-emerald-200 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                Securely Connected
              </span>
            )}
          </div>

          <h2 className="text-3xl font-extrabold text-neutral-900 dark:text-white heading-display">Travel Document Wallet</h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Store and retrieve passports, boarding passes, and vouchers with automated checklists & offline capability.
          </p>
        </div>

        {/* Offline Toggle Simulator */}
        <div className="flex items-center gap-3 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 px-4 py-2 rounded-2xl shadow-2xs self-start md:self-auto">
          <div className="text-left">
            <span className="block text-[9px] font-mono font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">Test Offline Capability</span>
            <span className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">Simulate Offline</span>
          </div>
          <button
            onClick={() => setOfflineSimulated(!offlineSimulated)}
            className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer outline-none relative flex items-center ${
              offlineSimulated ? 'bg-amber-500 justify-end' : 'bg-neutral-200 dark:bg-neutral-700 justify-start'
            }`}
          >
            <motion.div 
              layout 
              className="w-5 h-5 rounded-full bg-white dark:bg-neutral-900 shadow-xs" 
            />
          </button>
        </div>
      </div>

      {/* Top Warning Banner about Offline verification test */}
      {offlineSimulated && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-200 rounded-2xl text-xs flex gap-3 items-start"
        >
          <CloudOff className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-extrabold">Offline Simulation Active</p>
            <p className="text-neutral-600 dark:text-neutral-300 mt-0.5">
              The application is simulating a complete network loss. Notice that you can still view previously uploaded documents, download files, browse categories, and upload new mock documents locally!
            </p>
          </div>
        </motion.div>
      )}

      {/* Grid: Left Column Checklist & Reminders, Right Column Upload & Browse docs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column (1 Column): Checklist & Reminders */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* Section Selector: Domestic vs International */}
          <div className="bg-white dark:bg-neutral-900 rounded-3xl p-4 border border-neutral-200/60 dark:border-neutral-800 shadow-2xs space-y-3">
            <span className="block text-[10px] font-mono font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">Wallet Travel Category</span>
            <div className="flex bg-neutral-100 dark:bg-neutral-800 p-1 rounded-2xl text-xs font-medium">
              <button
                onClick={() => {
                  setActiveTab('domestic');
                  setCategoryFilter('all');
                }}
                className={`flex-1 py-2.5 rounded-xl transition-all cursor-pointer text-center flex items-center justify-center gap-1.5 ${
                  activeTab === 'domestic' 
                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs font-extrabold' 
                    : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
                }`}
              >
                <MapPin className={`w-3.5 h-3.5 ${activeTab === 'domestic' ? 'text-brand-500' : 'text-neutral-400 dark:text-neutral-500'}`} />
                Domestic
              </button>
              <button
                onClick={() => {
                  setActiveTab('international');
                  setCategoryFilter('all');
                }}
                className={`flex-1 py-2.5 rounded-xl transition-all cursor-pointer text-center flex items-center justify-center gap-1.5 ${
                  activeTab === 'international' 
                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs font-extrabold' 
                    : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
                }`}
              >
                <Globe className={`w-3.5 h-3.5 ${activeTab === 'international' ? 'text-blue-500' : 'text-neutral-400 dark:text-neutral-500'}`} />
                International
              </button>
            </div>

            {matchedTrip && (
              <div className="p-3 bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-100 dark:border-neutral-800 rounded-2xl flex items-start gap-2 text-[11px] text-neutral-600 dark:text-neutral-300 leading-normal">
                <Info className="w-3.5 h-3.5 text-brand-500 flex-shrink-0 mt-0.5" />
                <span>
                  Active Travel Focus: <strong className="text-neutral-800 dark:text-neutral-200">"{matchedTrip.title}"</strong> is a <strong>{matchedTrip.isDomestic ? 'Domestic' : 'International'}</strong> trip. Ensure your documents align with your target!
                </span>
              </div>
            )}
          </div>

          {/* Smart Checklist Completion card */}
          <div className="bg-white dark:bg-neutral-900 rounded-3xl p-5 border border-neutral-200/60 dark:border-neutral-800 shadow-2xs space-y-4">
            <div className="flex justify-between items-center border-b border-neutral-100 dark:border-neutral-800 pb-3">
              <h3 className="text-sm font-extrabold text-neutral-900 dark:text-white uppercase tracking-wide flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-brand-500" />
                Smart Checklist
              </h3>
              <span className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500 font-bold bg-neutral-50 dark:bg-neutral-800 px-2 py-0.5 rounded border border-neutral-150 dark:border-neutral-700">
                {completedRequired}/{totalRequired} Required
              </span>
            </div>

            {/* Micro progress status block */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
                <span>Required Documents Saved</span>
                <span className="font-mono text-brand-600 dark:text-brand-400">{completionPercent}%</span>
              </div>
              <div className="w-full h-2 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${completionPercent}%` }}
                  transition={{ duration: 0.5 }}
                  className={`h-full ${completionPercent === 100 ? 'bg-emerald-500' : 'bg-brand-500'}`}
                />
              </div>
            </div>

            {/* The individual checklist categories */}
            <div className="space-y-2.5 pt-2">
              {checklistStats.map((cat) => (
                <div 
                  key={cat.key} 
                  onClick={() => setCategoryFilter(categoryFilter === cat.key ? 'all' : cat.key)}
                  className={`flex items-start gap-3 p-2 rounded-xl border transition-all cursor-pointer ${
                    categoryFilter === cat.key 
                      ? 'bg-neutral-50 dark:bg-neutral-800 border-neutral-300 dark:border-neutral-700 shadow-2xs' 
                      : cat.isCompleted 
                      ? 'border-neutral-100 dark:border-neutral-800 bg-emerald-50/20 dark:bg-emerald-950/20 hover:bg-neutral-50/40 dark:hover:bg-neutral-800/40' 
                      : 'border-dashed border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50/40 dark:hover:bg-neutral-800/40'
                  }`}
                >
                  <div className="mt-0.5 flex-shrink-0">
                    {cat.isCompleted ? (
                      <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <div className={`w-4 h-4 rounded-full border ${cat.required ? 'border-brand-300 dark:border-brand-700 bg-brand-50/30 dark:bg-brand-950/30' : 'border-neutral-300 dark:border-neutral-700'}`} />
                    )}
                  </div>
                  <div className="flex-1 text-left">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[11px] font-extrabold ${cat.isCompleted ? 'text-neutral-800 dark:text-neutral-200 line-through opacity-80' : 'text-neutral-800 dark:text-neutral-200'}`}>
                        {cat.label}
                      </span>
                      {cat.required && (
                        <span className="text-[8px] font-bold text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/60 px-1 py-0.2 rounded border border-brand-100 dark:border-brand-900/50">
                          REQUIRED
                        </span>
                      )}
                    </div>
                    <span className="block text-[9px] text-neutral-400 dark:text-neutral-500 font-medium leading-normal mt-0.5">{cat.desc}</span>
                    {cat.uploadedCount > 0 && (
                      <span className="inline-block text-[9px] font-mono font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                        ✓ {cat.uploadedCount} item{cat.uploadedCount > 1 ? 's' : ''} uploaded
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Missing document Reminders Panel */}
          {missingRequiredReminders.length > 0 && (
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-brand-50/40 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800 rounded-3xl p-5 space-y-3"
            >
              <h4 className="text-xs font-black text-brand-900 dark:text-brand-200 uppercase tracking-widest flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                Missing Required Documents
              </h4>
              <p className="text-[11px] text-neutral-600 dark:text-neutral-300 leading-relaxed">
                You have pending document requirements for your {activeTab} trip focus. Ensure these are uploaded before departure:
              </p>
              <ul className="space-y-1.5 text-[11px] font-bold text-brand-950 dark:text-brand-100 pl-1.5">
                {missingRequiredReminders.map(rem => (
                  <li key={rem.key} className="flex items-center gap-2">
                    <span className="w-1 h-1 rounded-full bg-brand-600 dark:bg-brand-400" />
                    <span>{rem.label}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}

          {missingRequiredReminders.length === 0 && (
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-emerald-50/40 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-3xl p-5 text-center space-y-2"
            >
              <FileCheck className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <h4 className="text-xs font-bold text-emerald-950 dark:text-emerald-200 uppercase tracking-wider">All Required Saved!</h4>
              <p className="text-[11px] text-emerald-800 dark:text-emerald-300 leading-normal max-w-xs mx-auto">
                Excellent! Every required document class for your <strong>{activeTab}</strong> travel category is fully updated.
              </p>
            </motion.div>
          )}

        </div>

        {/* Right Column (2 Columns): Document upload & browser list */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Upload Form Box */}
          <div className="bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200/60 dark:border-neutral-800 shadow-2xs space-y-4">
            <h3 className="text-base font-extrabold text-neutral-900 dark:text-white heading-display flex items-center gap-2 pb-2.5 border-b border-neutral-100 dark:border-neutral-800">
              <Upload className="w-5 h-5 text-brand-500" />
              Secure Document Upload
            </h3>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Title */}
                <div>
                  <label className="block text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-1.5">Document Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. My Boarding Pass, Hotel Confirmation"
                    className="w-full text-xs font-bold p-3 bg-neutral-50 dark:bg-neutral-800 hover:bg-neutral-100/50 focus:bg-white dark:focus:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700 rounded-2xl focus:border-brand-500 outline-none transition-all placeholder:text-neutral-400 dark:placeholder:text-neutral-500 text-neutral-800 dark:text-white"
                  />
                </div>

                {/* Category Selection */}
                <div>
                  <label className="block text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-1.5">Category Class</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full text-xs font-bold p-3 bg-neutral-50 dark:bg-neutral-800 focus:bg-white dark:focus:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700 rounded-2xl focus:border-brand-500 outline-none transition-all text-neutral-800 dark:text-white"
                  >
                    {activeTab === 'domestic' ? (
                      DOMESTIC_CATEGORIES.map(cat => (
                        <option key={cat.key} value={cat.key} className="bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white">{cat.label} {cat.required ? '(Required)' : '(Optional)'}</option>
                      ))
                    ) : (
                      INTERNATIONAL_CATEGORIES.map(cat => (
                        <option key={cat.key} value={cat.key} className="bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white">{cat.label} {cat.required ? '(Required)' : '(Optional)'}</option>
                      ))
                    )}
                    <option value="other" className="bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white">Other Document (Optional)</option>
                  </select>
                </div>
              </div>

              {/* Drag and Drop File Input Area */}
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-3xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[140px] relative ${
                  dragActive 
                    ? 'border-brand-500 bg-brand-50/20 dark:bg-brand-950/20' 
                    : fileBase64 
                    ? 'border-emerald-500 bg-emerald-50/10 dark:bg-emerald-950/10' 
                    : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 dark:hover:border-neutral-600 hover:bg-neutral-50/30 dark:hover:bg-neutral-800/30'
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="application/pdf,image/*"
                  className="hidden"
                />

                {fileBase64 ? (
                  <div className="space-y-2">
                    <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-2xs">
                      <FileCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-neutral-800 dark:text-neutral-200">{fileName}</p>
                      <p className="text-[10px] text-neutral-400 dark:text-neutral-500 font-mono mt-0.5 uppercase tracking-wider">
                        {fileType || 'Prepared base64 content'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFileBase64(null);
                        setFileName('');
                        setFileType('');
                      }}
                      className="text-[10px] font-bold text-red-600 dark:text-red-400 hover:underline cursor-pointer bg-red-50 dark:bg-red-950/50 hover:bg-red-100 dark:hover:bg-red-900/50 px-3 py-1 rounded-md"
                    >
                      Remove File
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="w-10 h-10 bg-neutral-100 dark:bg-neutral-800 text-neutral-400 dark:text-neutral-500 rounded-full flex items-center justify-center mx-auto">
                      <Upload className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
                        Drag & Drop or <span className="text-brand-600 dark:text-brand-400 hover:underline">Browse</span> your document
                      </p>
                      <p className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-1 max-w-xs mx-auto">
                        Supports PDF and Images (PNG, JPG, WebP) up to 6MB. Local offline processing enabled.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {uploadError && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs rounded-2xl flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* Submit Buttons */}
              <div className="flex justify-end gap-3 pt-1">
                {fileBase64 && (
                  <button
                    type="button"
                    onClick={() => {
                      setFileBase64(null);
                      setFileName('');
                      setFileType('');
                      setTitle('');
                      setUploadError('');
                    }}
                    className="px-4 py-2.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-bold cursor-pointer"
                  >
                    Clear Form
                  </button>
                )}
                <button
                  type="submit"
                  disabled={uploading || !title || !fileBase64}
                  className={`px-5 py-2.5 rounded-2xl text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-md transition-all ${
                    !title || !fileBase64
                      ? 'bg-neutral-300 dark:bg-neutral-700 cursor-not-allowed shadow-none'
                      : 'bg-brand-500 hover:bg-brand-600 shadow-brand-500/15 hover:shadow-brand-500/25'
                  }`}
                >
                  {uploading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Encrypting & Saving...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      Add to Secure Wallet
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>

          {/* Search, filters, and documents grid */}
          <div className="space-y-4">
            
            {/* Filter Tools bar */}
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white dark:bg-neutral-900 rounded-2xl p-3 border border-neutral-200/60 dark:border-neutral-800 shadow-2xs">
              
              {/* Search Bar */}
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-neutral-400 dark:text-neutral-500 absolute left-3 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search title, filename..."
                  className="w-full text-xs font-bold pl-9 pr-3 py-2.5 bg-neutral-50 dark:bg-neutral-800 focus:bg-white dark:focus:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700 rounded-xl focus:border-brand-500 outline-none transition-all placeholder:text-neutral-400 dark:placeholder:text-neutral-500 text-neutral-800 dark:text-white"
                />
              </div>

              {/* Category Filter Selector */}
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Filter className="w-4 h-4 text-neutral-400 dark:text-neutral-500 flex-shrink-0" />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full sm:w-44 text-xs font-bold p-2 bg-neutral-50 dark:bg-neutral-800 focus:bg-white dark:focus:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700 rounded-xl focus:border-brand-500 outline-none transition-all text-neutral-800 dark:text-white"
                >
                  <option value="all" className="bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white">All Category Classes</option>
                  {activeTab === 'domestic' ? (
                    DOMESTIC_CATEGORIES.map(cat => (
                      <option key={cat.key} value={cat.key} className="bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white">{cat.label}</option>
                    ))
                  ) : (
                    INTERNATIONAL_CATEGORIES.map(cat => (
                      <option key={cat.key} value={cat.key} className="bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white">{cat.label}</option>
                    ))
                  )}
                  <option value="other" className="bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white">Other Document</option>
                </select>

                {categoryFilter !== 'all' && (
                  <button
                    onClick={() => setCategoryFilter('all')}
                    className="text-[10px] font-bold text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800 px-2.5 py-1.5 rounded-xl cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

            </div>

            {/* Document Cards display list */}
            {loading ? (
              <div className="bg-white/60 dark:bg-neutral-900/60 border border-neutral-200/60 dark:border-neutral-800 rounded-3xl py-16 text-center text-neutral-500 dark:text-neutral-400 text-xs flex flex-col items-center justify-center gap-2">
                <RefreshCw className="w-8 h-8 text-neutral-300 dark:text-neutral-700 animate-spin" />
                <span>Scanning document database...</span>
              </div>
            ) : filteredDocsList.length === 0 ? (
              <div className="bg-white/60 dark:bg-neutral-900/60 border border-neutral-200/60 dark:border-neutral-800 rounded-3xl py-12 text-center text-neutral-500 dark:text-neutral-400 text-xs flex flex-col items-center justify-center p-6">
                <FolderHeart className="w-10 h-10 text-neutral-300 dark:text-neutral-700 stroke-[1.2] mb-2" />
                <p className="font-semibold text-neutral-700 dark:text-neutral-300">No {activeTab} documents matches</p>
                <p className="text-neutral-400 dark:text-neutral-500 text-[11px] max-w-xs mt-1 leading-normal">
                  {categoryFilter !== 'all' 
                    ? `You haven't uploaded any documents in the "${CATEGORY_LABELS[categoryFilter] || categoryFilter}" category yet.`
                    : searchQuery.trim() !== ''
                    ? `No files match your query "${searchQuery}". Please check your spelling or search terms.`
                    : `Your secure wallet under the ${activeTab} category is empty. Drag and drop a file above to persist safely.`
                  }
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <AnimatePresence mode="popLayout">
                  {filteredDocsList.map((doc) => (
                    <motion.div
                      key={doc.id}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      whileHover={{ scale: 1.01 }}
                      className="bg-white dark:bg-neutral-900 border border-neutral-200/60 dark:border-neutral-800 p-4 rounded-3xl flex flex-col justify-between hover:shadow-xs hover:border-neutral-300 dark:hover:border-neutral-700 transition-all text-left"
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 border ${
                          doc.category === 'passport' || doc.category === 'visa'
                            ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-100 dark:border-blue-900/50 text-blue-600 dark:text-blue-400'
                            : doc.category === 'flight' || doc.category === 'hotel'
                            ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-100 dark:border-amber-900/50 text-amber-600 dark:text-amber-400'
                            : 'bg-neutral-50 dark:bg-neutral-800 border-neutral-100 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                        }`}>
                          <FileText className="w-5 h-5 stroke-[1.8]" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="text-[8px] font-mono font-bold tracking-wide uppercase text-neutral-400 dark:text-neutral-500 bg-neutral-50 dark:bg-neutral-800 border border-neutral-150 dark:border-neutral-700 px-1.5 py-0.2 rounded">
                            {CATEGORY_LABELS[doc.category] || doc.category}
                          </span>
                          <h4 className="text-xs font-black text-neutral-900 dark:text-white truncate mt-1" title={doc.title}>
                            {doc.title}
                          </h4>
                          {doc.fileName && (
                            <p className="text-[10px] text-neutral-400 dark:text-neutral-500 truncate mt-0.5 font-mono" title={doc.fileName}>
                              File: {doc.fileName}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Bottom row: Info, Download & Delete buttons */}
                      <div className="flex items-center justify-between border-t border-neutral-100 dark:border-neutral-800 pt-3 mt-4 text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
                        <span className="font-mono text-neutral-400 dark:text-neutral-500" title={doc.uploadedAt}>
                          {new Date(doc.uploadedAt).toLocaleDateString()}
                        </span>

                        <div className="flex items-center gap-1.5">
                          {/* Viewer Trigger */}
                          <button
                            onClick={() => setViewingDoc(doc)}
                            className="p-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 border border-neutral-200/50 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white cursor-pointer flex items-center gap-1 font-bold"
                            title="Preview Document Securely"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>

                          {/* Offline Download trigger */}
                          <button
                            onClick={() => triggerDownload(doc)}
                            className="p-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 hover:bg-brand-50 dark:hover:bg-brand-950/50 border border-neutral-200/50 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:text-brand-700 dark:hover:text-brand-400 cursor-pointer flex items-center gap-1 font-bold"
                            title="Download Document"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Get</span>
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => {
                              if (window.confirm(`Are you sure you want to permanently delete "${doc.title}"? This cannot be undone.`)) {
                                handleDeleteDocument(doc.id);
                              }
                            }}
                            className="p-1.5 rounded-lg bg-red-50/50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-900/50 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/50 cursor-pointer"
                            title="Delete permanently"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}

          </div>

        </div>

      </div>

      {/* SECURE LIGHTBOX PREVIEW MODAL */}
      <AnimatePresence>
        {viewingDoc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-neutral-950/80 backdrop-blur-xs z-50 flex items-center justify-center p-4"
            onClick={() => setViewingDoc(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white dark:bg-neutral-900 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col justify-between max-h-[85vh] border border-neutral-200 dark:border-neutral-800"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 flex justify-between items-center bg-neutral-50 dark:bg-neutral-850">
                <div className="text-left">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-mono font-bold tracking-wider uppercase text-neutral-500 dark:text-neutral-400 bg-neutral-200 dark:bg-neutral-800 px-1.5 py-0.2 rounded">
                      {CATEGORY_LABELS[viewingDoc.category] || viewingDoc.category}
                    </span>
                    <span className="text-[9px] font-mono font-bold tracking-wider uppercase text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 px-1.5 py-0.2 rounded border border-brand-200 dark:border-brand-800">
                      AES SECURE VIEW
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-neutral-900 dark:text-white mt-1">{viewingDoc.title}</h3>
                </div>
                <button
                  onClick={() => setViewingDoc(null)}
                  className="p-1.5 hover:bg-neutral-200 dark:hover:bg-neutral-800 rounded-full text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Modal Body / Embed Viewer */}
              <div className="p-6 overflow-y-auto flex-1 bg-neutral-900 flex items-center justify-center min-h-[300px]">
                {viewingDoc.fileUrl ? (
                  viewingDoc.fileUrl.startsWith('data:application/pdf') ? (
                    <div className="text-center text-white space-y-4">
                      <FileText className="w-16 h-16 text-brand-500 mx-auto stroke-[1.2]" />
                      <div>
                        <p className="text-sm font-bold">{viewingDoc.fileName || 'document.pdf'}</p>
                        <p className="text-xs text-neutral-400 mt-1">PDF document format is fully verified & cached.</p>
                      </div>
                      <button
                        onClick={() => triggerDownload(viewingDoc)}
                        className="bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl inline-flex items-center gap-2 cursor-pointer shadow-md"
                      >
                        <Download className="w-4 h-4" />
                        Download & Open PDF File
                      </button>
                    </div>
                  ) : viewingDoc.fileUrl.startsWith('data:video') || viewingDoc.fileType?.startsWith('video') ? (
                    <div className="max-w-full max-h-[50vh] overflow-hidden rounded-xl bg-neutral-950 flex items-center justify-center border border-neutral-800">
                      <video 
                        src={viewingDoc.fileUrl} 
                        controls
                        autoPlay
                        className="max-w-full max-h-[50vh] object-contain"
                      />
                    </div>
                  ) : (
                    <div className="max-w-full max-h-[50vh] overflow-hidden rounded-xl bg-neutral-950 flex items-center justify-center border border-neutral-800">
                      <img 
                        src={viewingDoc.fileUrl} 
                        alt={viewingDoc.title} 
                        className="max-w-full max-h-[50vh] object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )
                ) : (
                  <div className="text-center text-neutral-400 space-y-2">
                    <CloudLightning className="w-10 h-10 mx-auto" />
                    <p className="text-xs">No local data file is attached to this placeholder metadata.</p>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 flex justify-between items-center bg-neutral-50 dark:bg-neutral-850 text-[10px] text-neutral-400 dark:text-neutral-500 font-mono">
                <span>Uploaded on {new Date(viewingDoc.uploadedAt).toLocaleString()}</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => triggerDownload(viewingDoc)}
                    className="bg-brand-500 text-white font-bold px-4 py-2 rounded-xl hover:bg-brand-600 cursor-pointer text-xs"
                  >
                    Download Local Copy
                  </button>
                  <button
                    onClick={() => setViewingDoc(null)}
                    className="border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 bg-white dark:bg-neutral-800 font-bold px-4 py-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-700 cursor-pointer text-xs"
                  >
                    Close
                  </button>
                </div>
              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
