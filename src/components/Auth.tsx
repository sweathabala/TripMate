/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Lock, User as UserIcon, ArrowRight, ArrowLeft, Shield, AlertCircle, CheckCircle, Eye, EyeOff, Compass, Sparkles, Check, Info } from 'lucide-react';
import { User } from '../types';

interface AuthProps {
  onAuthSuccess: (token: string, user: User) => void;
  onOpenPrivacyPolicy?: () => void;
}

type AuthScreen = 'login' | 'register' | 'forgot-password' | 'verify-email' | 'reset-password' | 'create-password';

export default function Auth({ onAuthSuccess, onOpenPrivacyPolicy }: AuthProps) {
  // Navigation screen state
  const [screen, setScreen] = useState<AuthScreen>('login');

  // Input states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // Pending Google Auth State
  const [pendingGoogleToken, setPendingGoogleToken] = useState<string | null>(null);
  const [pendingGoogleUser, setPendingGoogleUser] = useState<User | null>(null);

  // UI interaction states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [googleNotice, setGoogleNotice] = useState<string | null>(null);

  // Simulation support toast
  const [testCodeNotification, setTestCodeNotification] = useState<string | null>(null);

  // Clear states when toggling screens
  const handleScreenChange = (target: AuthScreen) => {
    setError(null);
    setSuccessMsg(null);
    setTestCodeNotification(null);
    setGoogleNotice(null);
    setScreen(target);
  };

  // Google OAuth Listener
  React.useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'GOOGLE_AUTH_SUCCESS') {
        const { token, user, needsPasswordSetup } = event.data;
        setLoading(false);
        setError(null);
        setGoogleNotice(null);

        if (needsPasswordSetup) {
          // First-time Google user or user without password
          setPendingGoogleToken(token);
          setPendingGoogleUser(user);
          setSuccessMsg('Google account connected! Please create a password to enable Email & Password logins.');
          setScreen('create-password');
        } else {
          localStorage.setItem('tripmate_token', token);
          localStorage.setItem('tripmate_user', JSON.stringify(user));
          setSuccessMsg('Google sign-in successful! Welcome to TripMate AI...');
          setTimeout(() => {
            onAuthSuccess(token, user);
          }, 500);
        }
      } else if (event.data?.type === 'GOOGLE_AUTH_ERROR') {
        setError(event.data.error || 'Google Authentication failed.');
        setLoading(false);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onAuthSuccess]);

  // Handle direct URL redirects from Google OAuth (e.g. mobile standalone tabs or popup redirects)
  React.useEffect(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const isGoogleSetup = urlParams.get('google_setup');
      const queryToken = urlParams.get('token');
      const queryUserStr = urlParams.get('user');

      if (isGoogleSetup && queryToken && queryUserStr) {
        const parsedUser = JSON.parse(decodeURIComponent(queryUserStr));
        setPendingGoogleToken(queryToken);
        setPendingGoogleUser(parsedUser);
        setSuccessMsg('Google account connected! Please create a password to enable Email & Password logins.');
        setScreen('create-password');
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    } catch (e) {
      console.error('Error parsing google_setup URL parameters:', e);
    }
  }, []);

  const isMobileBrowser = () => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || navigator.vendor || (window as any).opera || '';
    const mobileRegex = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini|mobile|samsungbrowser|edga|edgios|crios|fxios/i;
    const isTouchSmall = window.innerWidth <= 820 && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    return mobileRegex.test(ua) || isTouchSmall;
  };

  const handleGoogleClick = async () => {
    setError(null);
    setGoogleNotice(null);
    setLoading(true);

    try {
      const origin = window.location.origin && window.location.origin !== 'null' ? window.location.origin : '';
      const response = await fetch(`/api/auth/google/url?origin=${encodeURIComponent(origin)}`);
      const data = await response.json();

      if (!response.ok || data.error) {
        if (data.error === 'GOOGLE_CLIENT_NOT_CONFIGURED') {
          setGoogleNotice(
            'Google OAuth setup required: Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Google Cloud Console & environment variables.'
          );
        } else {
          setError(data.message || data.error || 'Failed to start Google Sign-In.');
        }
        setLoading(false);
        return;
      }

      if (data.url) {
        if (isMobileBrowser()) {
          // Full-page redirect on mobile browsers (Android Chrome, Samsung Internet, Edge, Safari)
          window.location.href = data.url;
          return;
        }

        const width = 500;
        const height = 600;
        const left = window.screenX + (window.innerWidth - width) / 2;
        const top = window.screenY + (window.innerHeight - height) / 2;

        const authWindow = window.open(
          data.url,
          'google_oauth_popup',
          `width=${width},height=${height},top=${top},left=${left},scrollbars=yes,status=yes`
        );

        if (!authWindow) {
          // If popup is blocked on desktop, fallback to redirect
          window.location.href = data.url;
        } else {
          const timer = setInterval(() => {
            // Check if token was set in localStorage by callback or tab
            const savedToken = localStorage.getItem('tripmate_token');
            const savedUserStr = localStorage.getItem('tripmate_user');
            if (savedToken && savedUserStr) {
              try {
                const savedUser = JSON.parse(savedUserStr);
                clearInterval(timer);
                if (authWindow && !authWindow.closed) {
                  try { authWindow.close(); } catch {}
                }
                setLoading(false);
                onAuthSuccess(savedToken, savedUser);
                return;
              } catch {}
            }

            if (authWindow && authWindow.closed) {
              clearInterval(timer);
              setLoading(false);
            }
          }, 800);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Unable to connect to Google authentication service.');
      setLoading(false);
    }
  };

  // 1. LOGIN SUBMIT
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all required fields.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to authenticate');
      }

      // Success
      localStorage.setItem('tripmate_token', data.token);
      localStorage.setItem('tripmate_user', JSON.stringify(data.user));
      onAuthSuccess(data.token, data.user);
    } catch (err: any) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  // 2. REGISTER SUBMIT
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setError('Please fill in all required fields.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to register');
      }

      // Auto login in memory
      localStorage.setItem('tripmate_token', data.token);
      localStorage.setItem('tripmate_user', JSON.stringify(data.user));

      // Show code to verify
      setSuccessMsg(data.message || 'Account created successfully!');
      if (data.verificationCode) {
        setTestCodeNotification(`Registration Code: ${data.verificationCode}`);
      }
      
      // Delay to transition to verification
      setTimeout(() => {
        setScreen('verify-email');
        setSuccessMsg(null);
      }, 1500);

    } catch (err: any) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  // 3. FORGOT PASSWORD SUBMIT
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Please provide your email address.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to request reset');
      }

      setSuccessMsg('A reset code has been generated and sent.');
      if (data.verificationCode) {
        setTestCodeNotification(`Reset Code: ${data.verificationCode}`);
      }

      setTimeout(() => {
        setScreen('reset-password');
        setSuccessMsg(null);
      }, 1500);

    } catch (err: any) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  // 4. RESET PASSWORD WITH CODE
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !verificationCode || !newPassword) {
      setError('All fields are required.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: verificationCode, newPassword }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Password reset failed');
      }

      setSuccessMsg('Password updated successfully! Redirecting to login...');
      setTestCodeNotification(null);

      setTimeout(() => {
        setScreen('login');
        setSuccessMsg(null);
        setPassword('');
      }, 2000);

    } catch (err: any) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  // 5. EMAIL VERIFICATION
  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verificationCode) {
      setError('Please enter the 4-digit code.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: verificationCode }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Invalid verification code');
      }

      setSuccessMsg('Email verified successfully! Preparing your account...');
      setTestCodeNotification(null);

      setTimeout(() => {
        const storedToken = localStorage.getItem('tripmate_token') || '';
        const storedUser = JSON.parse(localStorage.getItem('tripmate_user') || '{}');
        onAuthSuccess(storedToken, storedUser);
      }, 1500);

    } catch (err: any) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  // 6. CREATE PASSWORD FOR FIRST-TIME GOOGLE USER
  const handleCreatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setError('Please enter a password.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please check and try again.');
      return;
    }

    if (!pendingGoogleToken) {
      setError('Authentication session expired. Please sign in again.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/set-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${pendingGoogleToken}`,
        },
        body: JSON.stringify({ password }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to set password.');
      }

      const finalUser = data.user || pendingGoogleUser;
      localStorage.setItem('tripmate_token', pendingGoogleToken);
      localStorage.setItem('tripmate_user', JSON.stringify(finalUser));

      setSuccessMsg('Password created successfully! Welcome to TripMate AI...');
      setTimeout(() => {
        onAuthSuccess(pendingGoogleToken, finalUser);
      }, 800);
    } catch (err: any) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#faf8f5] dark:bg-[#090d16] text-neutral-900 dark:text-neutral-100 flex flex-col justify-center items-center p-4 sm:p-6 lg:p-8 relative overflow-hidden transition-colors duration-300 font-sans selection:bg-brand-500 selection:text-white">
      {/* Subtle Background Glows */}
      <div className="absolute top-1/4 -left-20 w-80 h-80 sm:w-96 sm:h-96 bg-brand-500/10 dark:bg-brand-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-80 h-80 sm:w-96 sm:h-96 bg-accent-teal/15 dark:bg-accent-teal/10 rounded-full blur-3xl pointer-events-none" />
      
      {/* Background Grid Accent */}
      <div className="absolute inset-0 bg-[radial-gradient(#e5e1da_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] opacity-40 dark:opacity-20 pointer-events-none" />

      {/* Main Container */}
      <div className="w-full max-w-[440px] z-10 my-auto">
        
        {/* Brand Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-8"
        >
          {/* Logo Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/80 dark:bg-neutral-900/80 border border-neutral-200/80 dark:border-neutral-800 shadow-xs backdrop-blur-md mb-4">
            <div className="w-5 h-5 rounded-full bg-brand-500 flex items-center justify-center text-white">
              <Compass className="w-3.5 h-3.5 animate-spin-slow" />
            </div>
            <span className="text-xs font-semibold tracking-wide text-neutral-700 dark:text-neutral-300">
              TripMate <span className="text-brand-500 font-bold">AI</span>
            </span>
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white heading-display">
            {screen === 'login' && 'Welcome back'}
            {screen === 'register' && 'Start your journey'}
            {screen === 'forgot-password' && 'Reset your password'}
            {screen === 'verify-email' && 'Verify your email'}
            {screen === 'reset-password' && 'Set new password'}
            {screen === 'create-password' && 'Create account password'}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1.5 max-w-sm mx-auto font-normal">
            {screen === 'login' && 'Sign in to access your intelligent itineraries and travel tools.'}
            {screen === 'register' && 'Join thousands of travelers crafting bespoke AI adventures.'}
            {screen === 'forgot-password' && 'Enter your email to receive a secure recovery code.'}
            {screen === 'verify-email' && 'Enter the verification code sent to your email.'}
            {screen === 'reset-password' && 'Choose a strong password to secure your account.'}
            {screen === 'create-password' && 'Set a password so you can sign in with Email & Password in the future.'}
          </p>
        </motion.div>

        {/* Dynamic Simulated OTP Notification */}
        {testCodeNotification && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-4 bg-brand-50/90 dark:bg-brand-950/70 border border-brand-200 dark:border-brand-900/80 p-3.5 rounded-2xl flex items-center justify-between gap-3 text-brand-800 dark:text-brand-200 shadow-xs backdrop-blur-md"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Shield className="w-4.5 h-4.5 flex-shrink-0 text-brand-500" />
              <div className="text-xs truncate">
                <span className="font-mono font-bold tracking-wider text-[10px] uppercase text-brand-600 dark:text-brand-400 block">System Security Code</span>
                <span className="text-neutral-700 dark:text-neutral-300 font-medium">OTP Code: </span>
                <strong className="text-neutral-900 dark:text-white font-mono bg-brand-200/80 dark:bg-brand-900 px-2 py-0.5 rounded-md text-xs font-bold">{testCodeNotification.split(': ')[1]}</strong>
              </div>
            </div>
          </motion.div>
        )}

        {/* Google Notice Banner */}
        <AnimatePresence>
          {googleNotice && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-4 bg-blue-50/90 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900/60 text-blue-800 dark:text-blue-200 p-3.5 rounded-2xl flex items-center gap-2.5 text-xs font-medium shadow-xs"
            >
              <Info className="w-4 h-4 text-blue-500 flex-shrink-0" />
              <span>{googleNotice}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Global Error & Success Notifications */}
        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="bg-rose-50/90 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 p-3.5 rounded-2xl flex items-start gap-2.5 mb-4 text-xs font-medium shadow-xs"
            >
              <AlertCircle className="w-4.5 h-4.5 text-rose-500 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </motion.div>
          )}

          {successMsg && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="bg-emerald-50/90 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-300 p-3.5 rounded-2xl flex items-start gap-2.5 mb-4 text-xs font-medium shadow-xs"
            >
              <CheckCircle className="w-4.5 h-4.5 text-emerald-500 flex-shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Glassmorphic Auth Card */}
        <motion.div
          layout
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="bg-white/90 dark:bg-neutral-900/90 backdrop-blur-xl rounded-3xl p-6 sm:p-8 shadow-xl shadow-neutral-200/50 dark:shadow-none border border-neutral-200/80 dark:border-neutral-800/80"
        >
          {/* Segmented Switcher Pill for Login & Register */}
          {(screen === 'login' || screen === 'register') && (
            <div className="relative p-1 bg-neutral-100 dark:bg-neutral-800/80 rounded-2xl flex items-center mb-6 border border-neutral-200/50 dark:border-neutral-700/50">
              <button
                type="button"
                onClick={() => handleScreenChange('login')}
                className={`relative flex-1 py-2.5 text-xs font-bold rounded-xl transition-colors duration-200 cursor-pointer z-10 ${
                  screen === 'login'
                    ? 'text-neutral-900 dark:text-white'
                    : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
                }`}
              >
                Sign In
                {screen === 'login' && (
                  <motion.div
                    layoutId="authTabIndicator"
                    className="absolute inset-0 bg-white dark:bg-neutral-900 rounded-xl shadow-xs border border-neutral-200/60 dark:border-neutral-700/60 -z-10"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleScreenChange('register')}
                className={`relative flex-1 py-2.5 text-xs font-bold rounded-xl transition-colors duration-200 cursor-pointer z-10 ${
                  screen === 'register'
                    ? 'text-neutral-900 dark:text-white'
                    : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
                }`}
              >
                Create Account
                {screen === 'register' && (
                  <motion.div
                    layoutId="authTabIndicator"
                    className="absolute inset-0 bg-white dark:bg-neutral-900 rounded-xl shadow-xs border border-neutral-200/60 dark:border-neutral-700/60 -z-10"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
              </button>
            </div>
          )}

          <AnimatePresence mode="wait">
            
            {/* SCREEN 1: LOGIN */}
            {screen === 'login' && (
              <motion.div
                key="login"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.25 }}
              >
                {/* Continue with Google Button */}
                <button
                  type="button"
                  onClick={handleGoogleClick}
                  className="w-full bg-white dark:bg-neutral-800/90 hover:bg-neutral-50 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-700/80 text-neutral-700 dark:text-neutral-200 font-semibold py-3 px-4 rounded-2xl flex items-center justify-center gap-3 shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer group"
                >
                  <svg className="w-4.5 h-4.5 flex-shrink-0 transition-transform group-hover:scale-105" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span className="text-xs sm:text-sm">Continue with Google</span>
                </button>

                {/* Divider Line */}
                <div className="relative my-5 flex items-center justify-center">
                  <div className="w-full border-t border-neutral-200/80 dark:border-neutral-800" />
                  <span className="absolute bg-white dark:bg-neutral-900 px-3 text-[10px] font-mono tracking-widest text-neutral-400 dark:text-neutral-500 uppercase">
                    OR
                  </span>
                </div>

                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider mb-1.5">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                      <input
                        type="email"
                        required
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-neutral-50/80 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700/80 text-neutral-900 dark:text-white rounded-2xl pl-10 pr-4 py-2.5 text-xs sm:text-sm focus:outline-hidden focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:bg-white dark:focus:bg-neutral-800 transition-all duration-200 placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-[11px] font-bold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => handleScreenChange('forgot-password')}
                        className="text-xs font-semibold text-brand-500 hover:text-brand-600 dark:text-brand-400 dark:hover:text-brand-300 hover:underline cursor-pointer"
                      >
                        Forgot?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-neutral-50/80 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700/80 text-neutral-900 dark:text-white rounded-2xl pl-10 pr-10 py-2.5 text-xs sm:text-sm focus:outline-hidden focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:bg-white dark:focus:bg-neutral-800 transition-all duration-200 placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-3.5 text-neutral-400 dark:text-neutral-500 hover:text-neutral-600 dark:hover:text-neutral-300 cursor-pointer"
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Remember Me Checkbox */}
                  <div className="flex items-center justify-between pt-1">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <div 
                        onClick={() => setRememberMe(!rememberMe)}
                        className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all duration-150 ${
                          rememberMe 
                            ? 'bg-brand-500 border-brand-500 text-white' 
                            : 'border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800'
                        }`}
                      >
                        {rememberMe && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                      <span className="text-xs text-neutral-600 dark:text-neutral-400 font-medium">Keep me signed in</span>
                    </label>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-neutral-900 hover:bg-neutral-800 dark:bg-brand-500 dark:hover:bg-brand-600 text-white font-bold py-3 px-4 rounded-2xl flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-[0.99] transition-all duration-200 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed mt-4 text-xs sm:text-sm"
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Signing in...
                      </span>
                    ) : (
                      <>
                        Sign In
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>

                {/* Footer Switcher */}
                <div className="mt-6 pt-5 border-t border-neutral-100 dark:border-neutral-800 text-center text-xs">
                  <span className="text-neutral-500 dark:text-neutral-400">Don't have an account? </span>
                  <button
                    onClick={() => handleScreenChange('register')}
                    className="font-bold text-brand-500 dark:text-brand-400 hover:text-brand-600 dark:hover:text-brand-300 hover:underline cursor-pointer ml-1"
                  >
                    Create Account
                  </button>
                </div>
              </motion.div>
            )}

            {/* SCREEN 2: REGISTER */}
            {screen === 'register' && (
              <motion.div
                key="register"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.25 }}
              >
                {/* Continue with Google Button */}
                <button
                  type="button"
                  onClick={handleGoogleClick}
                  className="w-full bg-white dark:bg-neutral-800/90 hover:bg-neutral-50 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-700/80 text-neutral-700 dark:text-neutral-200 font-semibold py-3 px-4 rounded-2xl flex items-center justify-center gap-3 shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer group"
                >
                  <svg className="w-4.5 h-4.5 flex-shrink-0 transition-transform group-hover:scale-105" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span className="text-xs sm:text-sm">Sign Up with Google</span>
                </button>

                {/* Divider Line */}
                <div className="relative my-5 flex items-center justify-center">
                  <div className="w-full border-t border-neutral-200/80 dark:border-neutral-800" />
                  <span className="absolute bg-white dark:bg-neutral-900 px-3 text-[10px] font-mono tracking-widest text-neutral-400 dark:text-neutral-500 uppercase">
                    OR
                  </span>
                </div>

                <form onSubmit={handleRegister} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider mb-1.5">
                      Full Name
                    </label>
                    <div className="relative">
                      <UserIcon className="absolute left-3.5 top-3.5 w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                      <input
                        type="text"
                        required
                        placeholder="Alex Morgan"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full bg-neutral-50/80 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700/80 text-neutral-900 dark:text-white rounded-2xl pl-10 pr-4 py-2.5 text-xs sm:text-sm focus:outline-hidden focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:bg-white dark:focus:bg-neutral-800 transition-all duration-200 placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider mb-1.5">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                      <input
                        type="email"
                        required
                        placeholder="alex@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-neutral-50/80 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700/80 text-neutral-900 dark:text-white rounded-2xl pl-10 pr-4 py-2.5 text-xs sm:text-sm focus:outline-hidden focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:bg-white dark:focus:bg-neutral-800 transition-all duration-200 placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-neutral-50/80 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700/80 text-neutral-900 dark:text-white rounded-2xl pl-10 pr-10 py-2.5 text-xs sm:text-sm focus:outline-hidden focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:bg-white dark:focus:bg-neutral-800 transition-all duration-200 placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-3.5 text-neutral-400 dark:text-neutral-500 hover:text-neutral-600 dark:hover:text-neutral-300 cursor-pointer"
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-brand-500 hover:bg-brand-600 active:bg-brand-700 text-white font-bold py-3 px-4 rounded-2xl flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-[0.99] transition-all duration-200 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed mt-4 text-xs sm:text-sm"
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Creating account...
                      </span>
                    ) : (
                      <>
                        Create Free Account
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>

                {/* Footer Switcher */}
                <div className="mt-6 pt-5 border-t border-neutral-100 dark:border-neutral-800 text-center text-xs">
                  <span className="text-neutral-500 dark:text-neutral-400">Already registered? </span>
                  <button
                    onClick={() => handleScreenChange('login')}
                    className="font-bold text-brand-500 dark:text-brand-400 hover:text-brand-600 dark:hover:text-brand-300 hover:underline cursor-pointer ml-1"
                  >
                    Sign In
                  </button>
                </div>
              </motion.div>
            )}

            {/* SCREEN 3: FORGOT PASSWORD */}
            {screen === 'forgot-password' && (
              <motion.div
                key="forgot"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.25 }}
              >
                <div className="flex items-center gap-2 mb-4">
                  <button
                    onClick={() => handleScreenChange('login')}
                    className="p-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 cursor-pointer transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Back to login</span>
                </div>

                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider mb-1.5">
                      Account Email
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                      <input
                        type="email"
                        required
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-neutral-50/80 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700/80 text-neutral-900 dark:text-white rounded-2xl pl-10 pr-4 py-2.5 text-xs sm:text-sm focus:outline-hidden focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:bg-white dark:focus:bg-neutral-800 transition-all duration-200 placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-brand-500 hover:bg-brand-600 text-white font-bold py-3 px-4 rounded-2xl flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-[0.99] transition-all duration-200 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed text-xs sm:text-sm mt-4"
                  >
                    {loading ? 'Dispatching code...' : 'Send Reset Code'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </motion.div>
            )}

            {/* SCREEN 4: EMAIL VERIFICATION */}
            {screen === 'verify-email' && (
              <motion.div
                key="verify"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.25 }}
              >
                <form onSubmit={handleVerifyEmail} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider mb-1.5 text-center">
                      4-Digit Verification Code
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={4}
                      placeholder="••••"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                      className="w-full bg-neutral-50/80 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700/80 text-neutral-900 dark:text-white rounded-2xl px-4 py-3 text-center text-2xl font-bold tracking-widest font-mono focus:outline-hidden focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:bg-white dark:focus:bg-neutral-800 transition-all duration-200 placeholder:text-neutral-300 dark:placeholder:text-neutral-600"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-brand-500 hover:bg-brand-600 text-white font-bold py-3 px-4 rounded-2xl flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-[0.99] transition-all duration-200 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed text-xs sm:text-sm mt-4"
                  >
                    {loading ? 'Confirming code...' : 'Verify Code'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </motion.div>
            )}

            {/* SCREEN 5: RESET PASSWORD */}
            {screen === 'reset-password' && (
              <motion.div
                key="reset"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.25 }}
              >
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider mb-1.5">
                      4-Digit Recovery Code
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={4}
                      placeholder="1234"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                      className="w-full bg-neutral-50/80 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700/80 text-neutral-900 dark:text-white rounded-2xl px-4 py-2.5 text-center text-lg font-bold tracking-widest font-mono focus:outline-hidden focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:bg-white dark:focus:bg-neutral-800 transition-all duration-200 placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider mb-1.5">
                      New Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="••••••••"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full bg-neutral-50/80 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700/80 text-neutral-900 dark:text-white rounded-2xl pl-10 pr-10 py-2.5 text-xs sm:text-sm focus:outline-hidden focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:bg-white dark:focus:bg-neutral-800 transition-all duration-200 placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-3.5 text-neutral-400 dark:text-neutral-500 hover:text-neutral-600 dark:hover:text-neutral-300 cursor-pointer"
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-brand-500 hover:bg-brand-600 text-white font-bold py-3 px-4 rounded-2xl flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-[0.99] transition-all duration-200 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed text-xs sm:text-sm mt-4"
                  >
                    {loading ? 'Updating password...' : 'Update Password'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </motion.div>
            )}

            {/* SCREEN 6: CREATE PASSWORD (FIRST-TIME GOOGLE USER) */}
            {screen === 'create-password' && (
              <motion.div
                key="create-password"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.25 }}
              >
                {/* Google User Profile Badge */}
                {pendingGoogleUser && (
                  <div className="bg-brand-50/80 dark:bg-brand-950/50 border border-brand-200 dark:border-brand-900/60 p-3.5 rounded-2xl flex items-center gap-3 mb-5">
                    {pendingGoogleUser.profilePhoto ? (
                      <img src={pendingGoogleUser.profilePhoto} alt={pendingGoogleUser.name} className="w-9 h-9 rounded-full object-cover border border-brand-300 dark:border-brand-700" />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-brand-500 text-white font-bold flex items-center justify-center text-sm">
                        {pendingGoogleUser.name?.[0]?.toUpperCase() || 'U'}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-neutral-900 dark:text-white truncate">{pendingGoogleUser.name}</p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">{pendingGoogleUser.email}</p>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800 shrink-0">
                      Google Connected
                    </span>
                  </div>
                )}

                <form onSubmit={handleCreatePassword} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider mb-1.5">
                      Create Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="At least 6 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-neutral-50/80 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700/80 text-neutral-900 dark:text-white rounded-2xl pl-10 pr-10 py-2.5 text-xs sm:text-sm focus:outline-hidden focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:bg-white dark:focus:bg-neutral-800 transition-all duration-200 placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-3.5 text-neutral-400 dark:text-neutral-500 hover:text-neutral-600 dark:hover:text-neutral-300 cursor-pointer"
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider mb-1.5">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        placeholder="Repeat password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full bg-neutral-50/80 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700/80 text-neutral-900 dark:text-white rounded-2xl pl-10 pr-10 py-2.5 text-xs sm:text-sm focus:outline-hidden focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:bg-white dark:focus:bg-neutral-800 transition-all duration-200 placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3.5 top-3.5 text-neutral-400 dark:text-neutral-500 hover:text-neutral-600 dark:hover:text-neutral-300 cursor-pointer"
                        title={showConfirmPassword ? 'Hide password' : 'Show password'}
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-brand-500 hover:bg-brand-600 text-white font-bold py-3 px-4 rounded-2xl flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-[0.99] transition-all duration-200 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed text-xs sm:text-sm mt-4"
                  >
                    {loading ? 'Saving password...' : 'Save Password & Continue'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </motion.div>
            )}

          </AnimatePresence>
        </motion.div>

        {/* Bottom Trust Badge & Privacy Policy Link */}
        <div className="text-center mt-6 space-y-2">
          <div className="text-[11px] text-neutral-400 dark:text-neutral-500 font-medium flex items-center justify-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-emerald-500" />
            <span>Encrypted with 256-bit SSL Security</span>
          </div>
          {onOpenPrivacyPolicy && (
            <div>
              <button
                type="button"
                onClick={onOpenPrivacyPolicy}
                className="text-[11px] text-neutral-500 hover:text-brand-500 dark:text-neutral-400 dark:hover:text-brand-400 underline transition-colors cursor-pointer"
              >
                Privacy Policy
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
