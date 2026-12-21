/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, Pause, Volume2, VolumeX, Maximize2, Download, Share2, 
  Music, Film, Sparkles, RefreshCw, ChevronLeft, ChevronRight, 
  MapPin, Calendar, Award, AlertCircle, Check
} from 'lucide-react';
import { 
  ReelSceneItem, 
  MusicLanguage, 
  REEL_MUSIC_OPTIONS, 
  TravelAudioSynth, 
  generateReelVideoBlob 
} from '../utils/travelReelGenerator';

interface AIMemoryReelPlayerProps {
  scenes: ReelSceneItem[];
  destinationName: string;
  aiReelData?: {
    title: string;
    bgMusicGenre: string;
    vibe: string;
    scenes: { description: string; overlayText: string; duration: number }[];
  };
  onShareStory: (videoBlob?: Blob) => void;
  onDownloadText: () => void;
}

export default function AIMemoryReelPlayer({
  scenes,
  destinationName,
  aiReelData,
  onShareStory,
  onDownloadText
}: AIMemoryReelPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSceneIdx, setCurrentSceneIdx] = useState(0);
  const [musicLanguage, setMusicLanguage] = useState<MusicLanguage>('auto');
  const [isMuted, setIsMuted] = useState(false);
  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStatusText, setExportStatusText] = useState('');
  const [renderedVideoBlob, setRenderedVideoBlob] = useState<Blob | null>(null);
  const [renderedVideoUrl, setRenderedVideoUrl] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const synthRef = useRef<TravelAudioSynth | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const sceneStartTimeRef = useRef<number>(0);
  const preloadedImagesRef = useRef<Map<string, HTMLImageElement>>(new Map());

  const SCENE_DURATION_MS = 3800; // 3.8 seconds per scene

  // Initialize and preload images
  useEffect(() => {
    scenes.forEach(scene => {
      if (scene.mediaUrl && !preloadedImagesRef.current.has(scene.mediaUrl)) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = scene.mediaUrl;
        preloadedImagesRef.current.set(scene.mediaUrl, img);
      }
    });
  }, [scenes]);

  // Manage Audio Synthesizer
  useEffect(() => {
    synthRef.current = new TravelAudioSynth();
    return () => {
      if (synthRef.current) {
        synthRef.current.stop();
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  // Update volume when muted state changes
  useEffect(() => {
    if (synthRef.current) {
      synthRef.current.setVolume(isMuted ? 0 : 0.35);
    }
  }, [isMuted]);

  // Switch music language dynamically
  useEffect(() => {
    if (isPlaying && synthRef.current) {
      synthRef.current.stop();
      synthRef.current.start(musicLanguage, 96);
    }
  }, [musicLanguage, isPlaying]);

  // Main Canvas Rendering & Ken Burns Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || scenes.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let isMounted = true;
    sceneStartTimeRef.current = performance.now();

    const drawFrame = (now: number) => {
      if (!isMounted) return;

      const elapsed = now - sceneStartTimeRef.current;
      const progress = Math.min(1, elapsed / SCENE_DURATION_MS);

      if (progress >= 1 && isPlaying) {
        setCurrentSceneIdx(prev => (prev + 1) % scenes.length);
        sceneStartTimeRef.current = now;
      }

      const scene = scenes[currentSceneIdx] || scenes[0];
      const img = scene.mediaUrl ? preloadedImagesRef.current.get(scene.mediaUrl) : null;

      const width = canvas.width;
      const height = canvas.height;

      // 1. Clear Canvas & Draw Blurred Ambient Background
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, width, height);

      if (img && img.complete && img.naturalWidth > 0) {
        ctx.save();
        ctx.filter = 'blur(32px) brightness(0.35)';
        ctx.drawImage(img, -width * 0.2, -height * 0.2, width * 1.4, height * 1.4);
        ctx.restore();

        // 2. Ken Burns Zoom & Subtle Pan on Main Photo
        const zoom = 1.0 + (isPlaying ? progress * 0.08 : 0.04);
        const cardW = width * 0.92;
        const cardH = height * 0.62;
        const cardX = (width - cardW) / 2;
        const cardY = height * 0.16;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(cardX, cardY, cardW, cardH, 24);
        ctx.clip();

        const drawW = cardW * zoom;
        const drawH = cardH * zoom;
        const drawX = cardX + (cardW - drawW) / 2;
        const drawY = cardY + (cardH - drawH) / 2;

        ctx.drawImage(img, drawX, drawY, drawW, drawH);

        // Soft Gradient Overlay on bottom of card
        const grad = ctx.createLinearGradient(0, cardY + cardH * 0.5, 0, cardY + cardH);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.65)');
        ctx.fillStyle = grad;
        ctx.fillRect(cardX, cardY + cardH * 0.5, cardW, cardH * 0.5);

        ctx.restore();
      } else {
        // Fallback card if image not yet loaded or is a note
        ctx.fillStyle = '#1e1b4b';
        ctx.beginPath();
        ctx.roundRect(width * 0.05, height * 0.16, width * 0.9, height * 0.62, 24);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 24px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(scene.title, width / 2, height * 0.45);
      }

      // 3. Top Header Bar & Progress Indicators
      const headerGrad = ctx.createLinearGradient(0, 0, 0, height * 0.15);
      headerGrad.addColorStop(0, 'rgba(9,13,22,0.9)');
      headerGrad.addColorStop(1, 'rgba(9,13,22,0)');
      ctx.fillStyle = headerGrad;
      ctx.fillRect(0, 0, width, height * 0.15);

      // Story-like segment bars at top
      const segmentCount = scenes.length;
      const barPadding = 4;
      const totalBarWidth = width - 40;
      const singleBarWidth = (totalBarWidth - (segmentCount - 1) * barPadding) / segmentCount;

      for (let i = 0; i < segmentCount; i++) {
        const bx = 20 + i * (singleBarWidth + barPadding);
        const by = 20;

        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.beginPath();
        ctx.roundRect(bx, by, singleBarWidth, 4, 2);
        ctx.fill();

        if (i < currentSceneIdx) {
          ctx.fillStyle = '#a855f7';
          ctx.beginPath();
          ctx.roundRect(bx, by, singleBarWidth, 4, 2);
          ctx.fill();
        } else if (i === currentSceneIdx) {
          ctx.fillStyle = '#c084fc';
          ctx.beginPath();
          ctx.roundRect(bx, by, singleBarWidth * (isPlaying ? progress : 1), 4, 2);
          ctx.fill();
        }
      }

      // Destination pill
      ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.beginPath();
      ctx.roundRect(20, 36, width - 40, 44, 14);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`📍 ${destinationName.toUpperCase()}`, 34, 64);

      ctx.fillStyle = '#c084fc';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`AI REEL • ${currentSceneIdx + 1}/${scenes.length}`, width - 34, 64);

      // 4. Centerpiece Climax Badge if Best Memory
      if (scene.isBestMemory) {
        ctx.save();
        const badgeY = height * 0.18;
        const bGrad = ctx.createLinearGradient(width / 2 - 120, 0, width / 2 + 120, 0);
        bGrad.addColorStop(0, '#f59e0b');
        bGrad.addColorStop(1, '#eab308');
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.roundRect(width / 2 - 120, badgeY, 240, 32, 16);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = '900 12px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🌟 BEST OF THE JOURNEY 🌟', width / 2, badgeY + 21);
        ctx.restore();
      }

      // 5. Bottom Subtitle & Story Card
      const bottomGrad = ctx.createLinearGradient(0, height * 0.72, 0, height);
      bottomGrad.addColorStop(0, 'rgba(9,13,22,0)');
      bottomGrad.addColorStop(0.35, 'rgba(9,13,22,0.95)');
      bottomGrad.addColorStop(1, 'rgba(9,13,22,1)');
      ctx.fillStyle = bottomGrad;
      ctx.fillRect(0, height * 0.72, width, height * 0.28);

      // Card Container
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.roundRect(20, height * 0.79, width - 40, 160, 20);
      ctx.fill();

      // Title
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'left';
      const cleanTitle = scene.title.length > 30 ? scene.title.substring(0, 30) + '...' : scene.title;
      ctx.fillText(cleanTitle, 36, height * 0.79 + 40);

      // Location
      ctx.fillStyle = '#a855f7';
      ctx.font = 'bold 15px sans-serif';
      const loc = scene.location ? `📍 ${scene.location}` : `✨ Memory #${currentSceneIdx + 1}`;
      ctx.fillText(loc, 36, height * 0.79 + 72);

      // Date
      if (scene.date) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '13px sans-serif';
        ctx.fillText(`🗓️ ${new Date(scene.date).toLocaleDateString()}`, 36, height * 0.79 + 100);
      }

      // Notes
      if (scene.notes) {
        ctx.fillStyle = '#cbd5e1';
        ctx.font = 'italic 13px sans-serif';
        const cleanNotes = scene.notes.length > 40 ? `"${scene.notes.substring(0, 40)}..."` : `"${scene.notes}"`;
        ctx.fillText(cleanNotes, 36, height * 0.79 + 130);
      }

      // Watermark
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TRIPMATE AI • CINEMATIC MEMORY REEL', width / 2, height - 16);

      animationFrameRef.current = requestAnimationFrame(drawFrame);
    };

    animationFrameRef.current = requestAnimationFrame(drawFrame);

    return () => {
      isMounted = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [scenes, currentSceneIdx, isPlaying, destinationName]);

  // Toggle Live Playback & Audio
  const handleTogglePlay = () => {
    if (!isPlaying) {
      setIsPlaying(true);
      sceneStartTimeRef.current = performance.now();
      if (synthRef.current) {
        synthRef.current.start(musicLanguage, 96);
      }
    } else {
      setIsPlaying(false);
      if (synthRef.current) {
        synthRef.current.stop();
      }
    }
  };

  const handleNextScene = () => {
    setCurrentSceneIdx(prev => (prev + 1) % scenes.length);
    sceneStartTimeRef.current = performance.now();
  };

  const handlePrevScene = () => {
    setCurrentSceneIdx(prev => (prev - 1 + scenes.length) % scenes.length);
    sceneStartTimeRef.current = performance.now();
  };

  // Fullscreen Canvas
  const handleFullscreen = () => {
    if (canvasRef.current) {
      if (canvasRef.current.requestFullscreen) {
        canvasRef.current.requestFullscreen();
      } else if ((canvasRef.current as any).webkitRequestFullscreen) {
        (canvasRef.current as any).webkitRequestFullscreen();
      }
    }
  };

  // Export & Download Real MP4/WebM Video
  const handleExportAndDownload = async () => {
    if (scenes.length === 0 || isExportingVideo) return;

    try {
      setIsExportingVideo(true);
      setExportProgress(5);
      setExportStatusText('Initializing video renderer...');

      // Stop live preview audio during recording to prevent echo
      if (synthRef.current) synthRef.current.stop();
      setIsPlaying(false);

      const result = await generateReelVideoBlob(
        scenes,
        destinationName,
        musicLanguage,
        (progress, status) => {
          setExportProgress(progress);
          setExportStatusText(status);
        }
      );

      setRenderedVideoBlob(result.blob);
      setRenderedVideoUrl(result.url);
      setExportSuccess(true);

      // Trigger automatic direct browser download
      const cleanDest = (destinationName || 'Travel').replace(/[^a-zA-Z0-9_-]/g, '_');
      const filename = `${cleanDest}_AI_Travel_Reel.webm`;

      const link = document.createElement('a');
      link.href = result.url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setTimeout(() => setExportSuccess(false), 5000);
    } catch (err) {
      console.error('Failed to export reel video:', err);
      alert('Video export could not be completed. Please try again.');
    } finally {
      setIsExportingVideo(false);
    }
  };

  if (scenes.length === 0) {
    return (
      <div className="bg-slate-900 rounded-3xl p-8 border border-slate-800 text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-purple-400 mx-auto opacity-70" />
        <div className="space-y-1 max-w-sm mx-auto">
          <h4 className="text-base font-extrabold text-white">No Media for AI Reel</h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            Please add at least 1 photo or video to your journey memories to generate a real, playable AI Travel Video Reel!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={onDownloadText}
          className="flex-1 py-2.5 px-3 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[11px] rounded-xl transition flex items-center justify-center gap-1.5 border border-slate-200 dark:border-slate-700 cursor-pointer shadow-sm"
        >
          <Download className="w-3.5 h-3.5 text-slate-500" />
          Download Text (.txt)
        </button>

        <button
          onClick={handleExportAndDownload}
          disabled={isExportingVideo}
          className="flex-1 py-2.5 px-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-[11px] rounded-xl transition flex items-center justify-center gap-1.5 shadow-md shadow-purple-500/20 cursor-pointer disabled:opacity-50"
        >
          {isExportingVideo ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              Rendering ({exportProgress}%)
            </>
          ) : exportSuccess ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-300" />
              Reel Downloaded!
            </>
          ) : (
            <>
              <Film className="w-3.5 h-3.5" />
              Download Reel Video
            </>
          )}
        </button>

        <button
          onClick={() => onShareStory(renderedVideoBlob || undefined)}
          className="flex-1 py-2.5 px-3 bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/40 dark:hover:bg-purple-900 text-purple-600 dark:text-purple-400 font-bold text-[11px] rounded-xl transition flex items-center justify-center gap-1.5 border border-purple-200 dark:border-purple-900 cursor-pointer shadow-sm"
        >
          <Share2 className="w-3.5 h-3.5" />
          Share Story & Media
        </button>
      </div>

      {/* Progress modal if exporting */}
      {isExportingVideo && (
        <div className="bg-purple-950/30 border border-purple-800/40 p-4 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-xs text-purple-300 font-bold">
            <span className="flex items-center gap-1.5">
              <Film className="w-4 h-4 text-purple-400 animate-pulse" />
              {exportStatusText}
            </span>
            <span>{exportProgress}%</span>
          </div>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-gradient-to-r from-purple-500 to-indigo-500 h-full transition-all duration-300 rounded-full"
              style={{ width: `${exportProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* REAL PLAYABLE VIDEO REEL SCREEN */}
      <div className="bg-slate-950 rounded-3xl border border-slate-800 overflow-hidden shadow-2xl relative">
        {/* Header Controls */}
        <div className="p-3.5 bg-slate-900/90 backdrop-blur-md flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <Film className="w-4 h-4 text-purple-400 shrink-0" />
            <div className="min-w-0">
              <span className="block text-xs font-black text-white tracking-tight truncate">
                {aiReelData?.title || `Cinematic Reel of ${destinationName}`}
              </span>
              <span className="block text-[9px] text-purple-400 font-medium truncate">
                {scenes.length} Real Saved Memories • 100% Synced Audio
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setIsMuted(!isMuted)}
              className="p-2 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition cursor-pointer"
              title={isMuted ? 'Unmute soundtrack' : 'Mute soundtrack'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
            </button>

            <button
              onClick={handleFullscreen}
              className="p-2 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition cursor-pointer"
              title="Fullscreen view"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 9:16 Responsive Canvas Display Area */}
        <div className="relative aspect-[9/16] max-h-[580px] w-full flex items-center justify-center bg-slate-950 overflow-hidden select-none">
          <canvas
            ref={canvasRef}
            width={720}
            height={1280}
            className="w-full h-full object-contain cursor-pointer"
            onClick={handleTogglePlay}
          />

          {/* Big Center Play/Pause Overlay Button when paused */}
          {!isPlaying && (
            <button
              onClick={handleTogglePlay}
              className="absolute inset-0 m-auto w-16 h-16 bg-purple-600/90 hover:bg-purple-600 text-white rounded-full flex items-center justify-center shadow-2xl backdrop-blur-sm transition-transform active:scale-95 cursor-pointer z-10"
            >
              <Play className="w-8 h-8 fill-white translate-x-0.5" />
            </button>
          )}

          {/* Left/Right Fast Step Buttons */}
          <button
            onClick={handlePrevScene}
            className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 bg-black/40 hover:bg-black/70 text-white rounded-full transition cursor-pointer z-10 backdrop-blur-sm"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={handleNextScene}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 bg-black/40 hover:bg-black/70 text-white rounded-full transition cursor-pointer z-10 backdrop-blur-sm"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Bottom Soundtrack & Playback Control Bar */}
        <div className="p-4 bg-slate-900/95 border-t border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={handleTogglePlay}
              className="px-4 py-2 bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white font-extrabold text-xs rounded-xl flex items-center gap-2 shadow-md shadow-purple-500/20 transition cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5 fill-white" /> : <Play className="w-3.5 h-3.5 fill-white" />}
              {isPlaying ? 'Pause Playback' : 'Play Live Reel'}
            </button>

            {/* Soundtrack Language / Style Selector */}
            <div className="flex items-center gap-1.5 bg-slate-800/80 px-2.5 py-1.5 rounded-xl border border-slate-700/50">
              <Music className="w-3.5 h-3.5 text-purple-400 shrink-0" />
              <select
                value={musicLanguage}
                onChange={(e) => setMusicLanguage(e.target.value as MusicLanguage)}
                className="bg-transparent text-[11px] font-bold text-slate-200 outline-none cursor-pointer focus:ring-0"
              >
                {REEL_MUSIC_OPTIONS.map(opt => (
                  <option key={opt.id} value={opt.id} className="bg-slate-900 text-white">
                    {opt.flagEmoji} {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Music track subtitle info */}
          <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium pt-1">
            <span className="truncate">
              🎵 Soundtrack: <strong className="text-purple-300">{REEL_MUSIC_OPTIONS.find(o => o.id === musicLanguage)?.scaleName}</strong>
            </span>
            <span className="text-slate-500 shrink-0">100% Royalty-Free & Legal</span>
          </div>
        </div>
      </div>
    </div>
  );
}
