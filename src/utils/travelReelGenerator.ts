/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type MusicLanguage = 'auto' | 'tamil' | 'english' | 'malayalam' | 'hindi';

export interface ReelSceneItem {
  id: string;
  title: string;
  location?: string;
  date?: string;
  mediaUrl: string;
  type: 'photo' | 'video';
  isBestMemory?: boolean;
  notes?: string;
}

export interface ReelMusicOption {
  id: MusicLanguage;
  label: string;
  description: string;
  flagEmoji: string;
  scaleName: string;
}

export const REEL_MUSIC_OPTIONS: ReelMusicOption[] = [
  {
    id: 'auto',
    label: 'AI Smart Match',
    description: 'Auto-adapts to destination culture & travel mood',
    flagEmoji: '✨',
    scaleName: 'Harmonic Travel Blend'
  },
  {
    id: 'tamil',
    label: 'Tamil Travel Melody',
    description: 'Acoustic guitar with sweet flute & Mohanam melodic cadence',
    flagEmoji: '🪈',
    scaleName: 'Raga Mohanam / Acoustic'
  },
  {
    id: 'english',
    label: 'English Cinematic Lo-Fi',
    description: 'Warm acoustic indie pop chords with chill cinematic groove',
    flagEmoji: '🎸',
    scaleName: 'Indie Acoustic Major'
  },
  {
    id: 'malayalam',
    label: 'Malayalam Scenic Serenade',
    description: 'Serene backwater flute, lush rain bells & acoustic warmth',
    flagEmoji: '🌴',
    scaleName: 'Harikambhoji / Scenic'
  },
  {
    id: 'hindi',
    label: 'Hindi Acoustic Folk',
    description: 'Pahadi melody, sitar-styled acoustic resonance & gentle rhythm',
    flagEmoji: '🪕',
    scaleName: 'Raga Pahadi / Folk'
  }
];

/**
 * Web Audio API Synthesizer for 100% legal, royalty-free, synchronized background music.
 */
export class TravelAudioSynth {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private timer: any = null;
  private destNode: MediaStreamAudioDestinationNode | null = null;
  private masterGain: GainNode | null = null;
  private currentStep = 0;

  public init(destinationStream = false) {
    if (this.ctx && this.ctx.state !== 'closed') return;
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.35, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    if (destinationStream) {
      this.destNode = this.ctx.createMediaStreamDestination();
      this.masterGain.connect(this.destNode);
    }
  }

  public getAudioStreamDestination(): MediaStreamAudioDestinationNode | null {
    return this.destNode;
  }

  public setVolume(vol: number) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(Math.max(0, Math.min(1, vol)), this.ctx.currentTime);
    }
  }

  public start(language: MusicLanguage = 'auto', bpm = 96) {
    if (this.isPlaying) return;
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.isPlaying = true;
    this.currentStep = 0;

    const intervalMs = (60 / bpm / 2) * 1000; // Eighth notes
    this.playStep(language);
    this.timer = setInterval(() => {
      this.currentStep = (this.currentStep + 1) % 32;
      this.playStep(language);
    }, intervalMs);
  }

  public stop() {
    this.isPlaying = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx && this.ctx.state !== 'closed') {
      try {
        this.ctx.suspend();
      } catch (e) {}
    }
  }

  private playTone(freq: number, type: OscillatorType, duration: number, gainVal: number, pan = 0) {
    if (!this.ctx || !this.masterGain) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;

      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      gain.gain.setValueAtTime(0.001, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(gainVal, this.ctx.currentTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

      osc.connect(gain);
      if (panner) {
        panner.pan.setValueAtTime(pan, this.ctx.currentTime);
        gain.connect(panner);
        panner.connect(this.masterGain);
      } else {
        gain.connect(this.masterGain);
      }

      osc.start();
      osc.stop(this.ctx.currentTime + duration + 0.05);
    } catch (e) {}
  }

  private playStep(language: MusicLanguage) {
    if (!this.ctx || !this.isPlaying) return;

    // Frequencies (Hz)
    const C3 = 130.81, D3 = 146.83, E3 = 164.81, F3 = 174.61, G3 = 196.00, A3 = 220.00, B3 = 246.94;
    const C4 = 261.63, D4 = 293.66, E4 = 329.63, F4 = 349.23, G4 = 392.00, A4 = 440.00, B4 = 493.88;
    const C5 = 523.25, D5 = 587.33, E5 = 659.25, F5 = 698.46, G5 = 783.99, A5 = 880.00;

    const step = this.currentStep;

    // Bass / Root notes progression
    if (step % 8 === 0) {
      const bar = Math.floor(step / 8);
      let bassFreq = C3;
      if (language === 'tamil') {
        bassFreq = [C3, G3, A3, F3][bar] || C3;
      } else if (language === 'english') {
        bassFreq = [D3, A3, B3, G3][bar] || D3;
      } else if (language === 'malayalam') {
        bassFreq = [F3, C3, D3, A3][bar] || F3;
      } else if (language === 'hindi') {
        bassFreq = [G3, D3, E3, C3][bar] || G3;
      } else {
        bassFreq = [C3, A3, F3, G3][bar] || C3;
      }
      this.playTone(bassFreq, 'triangle', 0.8, 0.22, -0.1);
    }

    // Soft percussion rhythmic pulse
    if (step % 4 === 0) {
      this.playTone(60, 'sine', 0.12, 0.2, 0); // Gentle bass kick
    }
    if (step % 4 === 2) {
      this.playTone(420, 'triangle', 0.08, 0.06, 0.2); // Soft shaker tap
    }

    // Melodic Leads and Flute/Acoustic notes
    if (language === 'tamil') {
      // Mohanam Scale: C, D, E, G, A
      const mohanam = [C4, D4, E4, G4, A4, C5, D5, E5];
      const melodyPattern = [0, 2, 4, 3, 2, 4, 5, 4, 2, 1, 0, 3, 4, 5, 6, 7];
      if (step % 2 === 0) {
        const noteIdx = melodyPattern[(step / 2) % melodyPattern.length];
        const freq = mohanam[noteIdx % mohanam.length];
        this.playTone(freq, 'sine', 0.35, 0.14, 0.15);
      }
    } else if (language === 'malayalam') {
      // Lush scenic melodic arpeggios
      const raga = [F4, A4, C5, D5, F5, G5, A5];
      const note = raga[(step * 2) % raga.length];
      if (step % 2 === 0) {
        this.playTone(note, 'sine', 0.45, 0.12, -0.2);
        this.playTone(note / 2, 'triangle', 0.4, 0.08, 0.2);
      }
    } else if (language === 'hindi') {
      // Pahadi / Folk melodic cadence
      const pahadi = [G4, A4, B4, D5, E5, G5];
      const note = pahadi[(step * 3) % pahadi.length];
      if (step % 2 === 0) {
        this.playTone(note, 'sawtooth', 0.28, 0.06, 0.1);
        this.playTone(note * 0.5, 'sine', 0.35, 0.12, -0.1);
      }
    } else {
      // English Cinematic Lo-Fi Acoustic
      const chords = [D4, F4, A4, C5, E5, G5];
      const note = chords[step % chords.length];
      if (step % 2 === 0) {
        this.playTone(note, 'triangle', 0.38, 0.12, 0);
      }
    }
  }
}

/**
 * Helper to preload an image into an HTMLImageElement
 */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      // Fallback: resolve a blank placeholder if image fails to load
      const fallback = new Image();
      resolve(fallback);
    };
    img.src = src;
  });
}

/**
 * Real Video Generation & Recording using HTML5 Canvas & MediaRecorder.
 * Outputs a real, playable Blob (.mp4 or .webm) containing user memories + transitions + music.
 */
export async function generateReelVideoBlob(
  scenes: ReelSceneItem[],
  destinationName: string,
  musicLang: MusicLanguage = 'auto',
  onProgress?: (percent: number, statusText: string) => void
): Promise<{ blob: Blob; url: string; durationSec: number }> {
  if (!scenes || scenes.length === 0) {
    throw new Error('No photos or videos provided to generate reel');
  }

  onProgress?.(10, 'Preparing travel memories and cinematic visuals...');

  // Setup Canvas (9:16 vertical 720x1280 reel format)
  const width = 720;
  const height = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context not available');

  // Preload all scene images
  onProgress?.(25, 'Loading and optimizing travel snapshots...');
  const loadedImages: HTMLImageElement[] = [];
  for (const scene of scenes) {
    if (scene.mediaUrl) {
      try {
        const img = await loadImage(scene.mediaUrl);
        loadedImages.push(img);
      } catch {
        loadedImages.push(new Image());
      }
    } else {
      loadedImages.push(new Image());
    }
  }

  // Setup Audio Synthesizer and Stream Destination
  onProgress?.(40, `Composing synchronized ${musicLang.toUpperCase()} soundtrack...`);
  const synth = new TravelAudioSynth();
  synth.init(true);
  const audioDest = synth.getAudioStreamDestination();

  // Combine Canvas Video Stream + Audio Stream
  const canvasStream = canvas.captureStream(30);
  const combinedStream = new MediaStream();
  canvasStream.getVideoTracks().forEach(t => combinedStream.addTrack(t));
  if (audioDest && audioDest.stream.getAudioTracks().length > 0) {
    audioDest.stream.getAudioTracks().forEach(t => combinedStream.addTrack(t));
  }

  // Supported MediaRecorder mime types
  let mimeType = 'video/webm;codecs=vp9,opus';
  if (!MediaRecorder.isTypeSupported(mimeType)) {
    if (MediaRecorder.isTypeSupported('video/webm')) {
      mimeType = 'video/webm';
    } else if (MediaRecorder.isTypeSupported('video/mp4')) {
      mimeType = 'video/mp4';
    } else {
      mimeType = '';
    }
  }

  const recordedChunks: Blob[] = [];
  const recorder = new MediaRecorder(combinedStream, mimeType ? { mimeType } : undefined);

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      recordedChunks.push(e.data);
    }
  };

  const recordingPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      const finalBlob = new Blob(recordedChunks, { type: mimeType || 'video/webm' });
      resolve(finalBlob);
    };
    recorder.onerror = (err) => reject(err);
  });

  // Start recording & music
  recorder.start();
  synth.start(musicLang, 100);

  const sceneDurationMs = 3200; // 3.2s per memory slide
  const totalScenes = scenes.length;
  const totalDurationMs = totalScenes * sceneDurationMs;
  const fps = 30;
  const frameIntervalMs = 1000 / fps;
  let elapsedMs = 0;

  const renderFrame = (time: number) => {
    const currentSceneIndex = Math.min(Math.floor(time / sceneDurationMs), totalScenes - 1);
    const scene = scenes[currentSceneIndex];
    const img = loadedImages[currentSceneIndex];
    const sceneTime = time % sceneDurationMs;
    const progressInScene = sceneTime / sceneDurationMs; // 0 to 1

    // 1. Draw blurred ambient background to prevent black letterboxing
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, width, height);

    if (img && img.width > 0 && img.height > 0) {
      ctx.save();
      ctx.filter = 'blur(28px) brightness(0.4)';
      ctx.drawImage(img, -width * 0.2, -height * 0.2, width * 1.4, height * 1.4);
      ctx.restore();

      // 2. Draw Main Photo with Ken Burns subtle Zoom
      const scale = 1.0 + progressInScene * 0.08;
      const drawW = width * 0.94 * scale;
      const drawH = height * 0.62 * scale;
      const drawX = (width - drawW) / 2;
      const drawY = height * 0.16 + (height * 0.62 - drawH) / 2;

      ctx.save();
      // Rounded card clip
      ctx.beginPath();
      const r = 28;
      ctx.roundRect(width * 0.03, height * 0.16, width * 0.94, height * 0.62, r);
      ctx.clip();

      ctx.drawImage(img, drawX, drawY, drawW, drawH);

      // Subtle gloss gradient
      const gloss = ctx.createLinearGradient(0, height * 0.16, 0, height * 0.78);
      gloss.addColorStop(0, 'rgba(255,255,255,0.08)');
      gloss.addColorStop(0.5, 'rgba(0,0,0,0)');
      gloss.addColorStop(1, 'rgba(0,0,0,0.6)');
      ctx.fillStyle = gloss;
      ctx.fillRect(width * 0.03, height * 0.16, width * 0.94, height * 0.62);

      ctx.restore();
    } else {
      // Note / Text fallback scene
      ctx.fillStyle = '#1e1b4b';
      ctx.roundRect(width * 0.05, height * 0.16, width * 0.9, height * 0.62, 28);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 36px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(scene.title, width / 2, height * 0.45);
    }

    // 3. Top Header Bar (Destination & Progress Indicators)
    const headerGrad = ctx.createLinearGradient(0, 0, 0, height * 0.14);
    headerGrad.addColorStop(0, 'rgba(0,0,0,0.85)');
    headerGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = headerGrad;
    ctx.fillRect(0, 0, width, height * 0.14);

    // Timeline segments at top
    const barWidth = (width - 40 - (totalScenes - 1) * 6) / totalScenes;
    for (let i = 0; i < totalScenes; i++) {
      const bx = 20 + i * (barWidth + 6);
      const by = 24;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.roundRect(bx, by, barWidth, 4, 2);
      ctx.fill();

      if (i < currentSceneIndex) {
        ctx.fillStyle = '#a855f7';
        ctx.roundRect(bx, by, barWidth, 4, 2);
        ctx.fill();
      } else if (i === currentSceneIndex) {
        ctx.fillStyle = '#c084fc';
        ctx.roundRect(bx, by, barWidth * progressInScene, 4, 2);
        ctx.fill();
      }
    }

    // Destination Pill
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.roundRect(24, 42, width - 48, 48, 16);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`📍 ${destinationName.toUpperCase()}`, 40, 73);

    ctx.fillStyle = '#c084fc';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`AI REEL • ${currentSceneIndex + 1}/${totalScenes}`, width - 40, 73);

    // 4. Centerpiece Climax Badge if Best Memory
    if (scene.isBestMemory) {
      ctx.save();
      const badgeY = height * 0.18;
      const bGrad = ctx.createLinearGradient(width / 2 - 140, 0, width / 2 + 140, 0);
      bGrad.addColorStop(0, '#f59e0b');
      bGrad.addColorStop(1, '#eab308');
      ctx.fillStyle = bGrad;
      ctx.roundRect(width / 2 - 130, badgeY, 260, 36, 18);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 14px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⭐ BEST OF THE JOURNEY ⭐', width / 2, badgeY + 23);
      ctx.restore();
    }

    // 5. Bottom Subtitle & Story Card
    const bottomGrad = ctx.createLinearGradient(0, height * 0.75, 0, height);
    bottomGrad.addColorStop(0, 'rgba(0,0,0,0)');
    bottomGrad.addColorStop(0.3, 'rgba(9,13,22,0.92)');
    bottomGrad.addColorStop(1, 'rgba(9,13,22,0.98)');
    ctx.fillStyle = bottomGrad;
    ctx.fillRect(0, height * 0.75, width, height * 0.25);

    // Glass Card Container
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.roundRect(24, height * 0.8, width - 48, 180, 24);
    ctx.fill();

    // Scene Title
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'left';
    const cleanTitle = scene.title.length > 32 ? scene.title.substring(0, 32) + '...' : scene.title;
    ctx.fillText(cleanTitle, 48, height * 0.8 + 48);

    // Location & Date
    ctx.fillStyle = '#a855f7';
    ctx.font = 'bold 18px sans-serif';
    const locText = scene.location ? `📍 ${scene.location}` : `✨ Memory #${currentSceneIndex + 1}`;
    ctx.fillText(locText, 48, height * 0.8 + 84);

    if (scene.date) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px sans-serif';
      ctx.fillText(`🗓️ ${new Date(scene.date).toLocaleDateString()}`, 48, height * 0.8 + 114);
    }

    // Notes snippet
    if (scene.notes) {
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'italic 16px sans-serif';
      const cleanNotes = scene.notes.length > 45 ? `"${scene.notes.substring(0, 45)}..."` : `"${scene.notes}"`;
      ctx.fillText(cleanNotes, 48, height * 0.8 + 148);
    }

    // Watermark
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TRIPMATE AI • CINEMATIC TRAVEL REEL', width / 2, height - 20);
  };

  // Render loop synchronized with recording
  await new Promise<void>((resolve) => {
    const interval = setInterval(() => {
      elapsedMs += frameIntervalMs;
      renderFrame(elapsedMs);

      const percent = Math.min(95, Math.floor(40 + (elapsedMs / totalDurationMs) * 55));
      onProgress?.(percent, `Rendering video scene ${Math.min(totalScenes, Math.floor(elapsedMs / sceneDurationMs) + 1)} of ${totalScenes}...`);

      if (elapsedMs >= totalDurationMs) {
        clearInterval(interval);
        synth.stop();
        recorder.stop();
        resolve();
      }
    }, frameIntervalMs);
  });

  onProgress?.(98, 'Finalizing video compression and audio sync...');
  const finalBlob = await recordingPromise;
  const videoUrl = URL.createObjectURL(finalBlob);

  onProgress?.(100, 'Reel ready!');
  return {
    blob: finalBlob,
    url: videoUrl,
    durationSec: Math.round(totalDurationMs / 1000)
  };
}
