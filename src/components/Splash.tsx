/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Compass, Globe, Plane, Navigation, ArrowRight } from 'lucide-react';

interface SplashProps {
  onComplete: () => void;
}

export default function Splash({ onComplete }: SplashProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          setTimeout(() => {
            onComplete();
          }, 600);
          return 100;
        }
        return prev + 2.5;
      });
    }, 80);

    return () => clearInterval(timer);
  }, [onComplete]);

  return (
    <div className="min-h-screen bg-linear-to-b from-[#fdfbf7] via-[#faf6f0] to-[#f5efe4] dark:from-[#0b0f19] dark:via-[#111827] dark:to-[#0b0f19] text-neutral-900 dark:text-neutral-100 flex flex-col items-center justify-between p-6 relative overflow-hidden transition-colors duration-200">
      {/* Dynamic Background Grid Pattern */}
      <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.06] pointer-events-none bg-[radial-gradient(#f26419_1.5px,transparent_1.5px)] [background-size:24px_24px]" />

      {/* Top section: Ambient travel coordinates or design note */}
      <div className="w-full max-w-lg flex justify-between items-center text-[10px] font-mono tracking-widest text-neutral-400 dark:text-neutral-500 uppercase mt-4 z-10">
        <span>[ TRIPMATE SYSTEM V1.0 ]</span>
        <span>LAT 37.7749° N, LON 122.4194° W</span>
      </div>

      {/* Main Branding Section */}
      <div className="flex flex-col items-center text-center max-w-md my-auto z-10">
        {/* Animated Brand Logo Icon */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
          className="relative mb-8"
        >
          {/* Pulsing ring */}
          <div className="absolute -inset-4 bg-brand-100 dark:bg-brand-950/60 rounded-full blur-xl animate-pulse-slow opacity-80" />
          
          <div className="relative w-24 h-24 bg-brand-500 rounded-3xl flex items-center justify-center shadow-2xl shadow-brand-500/20 text-white">
            <Compass className="w-12 h-12 stroke-[1.5] animate-[spin_40s_linear_infinite]" />
            <motion.div
              initial={{ rotate: -45 }}
              animate={{ rotate: 15 }}
              transition={{ repeat: Infinity, repeatType: 'reverse', duration: 3, ease: 'easeInOut' }}
              className="absolute text-brand-100 top-5 right-5"
            >
              <Plane className="w-5 h-5 fill-current" />
            </motion.div>
          </div>
        </motion.div>

        {/* Brand Name */}
        <motion.h1
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.8 }}
          className="text-4xl sm:text-5xl font-extrabold tracking-tight text-neutral-900 dark:text-white heading-display mb-3"
        >
          TripMate<span className="text-brand-500 font-light">AI</span>
        </motion.h1>

        {/* Tagline */}
        <motion.p
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.8 }}
          className="text-neutral-600 dark:text-neutral-300 text-sm sm:text-base font-medium max-w-xs leading-relaxed"
        >
          From Dream Savings to Lifelong Memories.
        </motion.p>

        {/* Animated flight trace */}
        <div className="h-16 w-full flex items-center justify-center relative mt-4">
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 140, opacity: 0.4 }}
            transition={{ delay: 0.7, duration: 1 }}
            className="h-[1px] bg-dashed bg-brand-500 relative"
          >
            <motion.div
              animate={{ x: [0, 140], opacity: [0, 1, 1, 0] }}
              transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut' }}
              className="absolute -top-1.5"
            >
              <Navigation className="w-3.5 h-3.5 fill-brand-500 text-brand-500 rotate-90" />
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Bottom Section: Progress bar and manual skip */}
      <div className="w-full max-w-xs flex flex-col items-center gap-4 mb-8 z-10">
        {/* Loading progress bar */}
        <div className="w-full h-1 bg-neutral-200/60 dark:bg-neutral-800 rounded-full overflow-hidden">
          <motion.div 
            className="h-full bg-brand-500" 
            style={{ width: `${progress}%` }} 
          />
        </div>

        <div className="flex items-center justify-between w-full text-xs text-neutral-400 dark:text-neutral-500 font-mono">
          <span>INITIALIZING CORE</span>
          <span>{Math.round(progress)}%</span>
        </div>

        {/* Dynamic loading text */}
        <AnimatePresence mode="wait">
          <motion.p
            key={Math.floor(progress / 25)}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="text-[11px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400 font-medium"
          >
            {progress < 25 && 'Curating global vectors...'}
            {progress >= 25 && progress < 50 && 'Mapping dream routes...'}
            {progress >= 50 && progress < 75 && 'Preparing travel wallet...'}
            {progress >= 75 && 'Securing your passport...'}
          </motion.p>
        </AnimatePresence>

        {/* Skip button for seamless testing */}
        <button
          onClick={onComplete}
          className="mt-2 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 flex items-center gap-1 transition-all group py-2 px-4 rounded-full hover:bg-brand-50 dark:hover:bg-brand-950/40 cursor-pointer"
        >
          Enter Platform
          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
        </button>
      </div>

      {/* Beautiful ambient visual circles */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-brand-100 dark:bg-brand-950/30 rounded-full blur-3xl opacity-30 pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-accent-teal dark:bg-accent-teal/20 rounded-full blur-3xl opacity-20 pointer-events-none" />
    </div>
  );
}
