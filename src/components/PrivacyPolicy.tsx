import React from 'react';
import { Shield, ArrowLeft, Compass, Lock, Database, Eye, Globe, UserCheck, Mail, FileText, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';

interface PrivacyPolicyProps {
  onBack?: () => void;
}

export default function PrivacyPolicy({ onBack }: PrivacyPolicyProps) {
  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      window.history.pushState({}, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-b from-[#fdfbf7] via-[#faf6f0] to-[#f5efe4] dark:from-[#0b0f19] dark:via-[#111827] dark:to-[#0b0f19] text-neutral-900 dark:text-neutral-100 flex flex-col justify-between relative transition-colors duration-200">
      <div className="absolute inset-0 opacity-[0.02] dark:opacity-[0.05] pointer-events-none bg-[radial-gradient(#f26419_1.5px,transparent_1.5px)] [background-size:24px_24px]" />

      {/* Top Header */}
      <header className="w-full bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md sticky top-0 border-b border-neutral-200/50 dark:border-neutral-800 z-30 shadow-xs">
        <div className="max-w-4xl mx-auto flex items-center justify-between py-3.5 px-4 sm:px-6">
          <div className="flex items-center gap-2 cursor-pointer" onClick={handleBack}>
            <div className="w-9 h-9 bg-brand-500 rounded-xl flex items-center justify-center text-white shadow-xs">
              <Compass className="w-5 h-5 stroke-[1.8]" />
            </div>
            <span className="text-xl font-extrabold text-neutral-900 dark:text-white heading-display">
              TripMate<span className="text-brand-500 font-light">AI</span>
            </span>
          </div>

          <button
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-neutral-700 dark:text-neutral-200 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to App</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12 z-10 flex-1">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md rounded-3xl p-6 sm:p-10 border border-neutral-200/70 dark:border-neutral-800 shadow-xl shadow-neutral-100/70 dark:shadow-none space-y-8"
        >
          {/* Header section */}
          <div className="border-b border-neutral-200/60 dark:border-neutral-800 pb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400 border border-brand-200/60 dark:border-brand-900/50 mb-3">
              <Shield className="w-3.5 h-3.5" />
              <span>Privacy & Transparency</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-white tracking-tight mb-2">
              Privacy Policy
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
              Last updated: August 2026 • Effective immediately for all TripMate AI users
            </p>
          </div>

          {/* Policy Overview Summary */}
          <div className="p-4 sm:p-5 bg-neutral-50 dark:bg-neutral-800/60 rounded-2xl border border-neutral-200/60 dark:border-neutral-700/60 text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
            Welcome to <strong>TripMate AI</strong>. We value your privacy and are committed to safeguarding the personal information and travel data you entrust to us. This Privacy Policy explains clearly how we collect, store, process, and protect your information across our web platform and services.
          </div>

          {/* Section 1: Information We Collect */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-xs">
                1
              </div>
              <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white">
                Information We Collect
              </h2>
            </div>
            <div className="pl-9 space-y-3 text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              <p>We collect information you provide directly when interacting with TripMate AI, including:</p>
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span><strong>Account Information:</strong> Your full name, email address, hashed password credentials, and optional profile pictures.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span><strong>Trip & Itinerary Data:</strong> Destinations, start and end dates, budgets, companion details, travel pace preferences, daily activity schedules, voting records, and expense entries.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span><strong>Packing & Checklist Items:</strong> Individualized packing items, categories, quantities, checked states, and luggage reminders.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span><strong>Memories & Uploaded Documents:</strong> Travel journal entries, notes, photos uploaded for memories, and securely stored digital travel documents (such as passports, visas, tickets, and bookings).</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span><strong>Savings Goals & Contributions:</strong> Dream destination targets, target dates, monthly contribution records, and deposit tracking.</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Section 2: Google Sign-In & Authentication */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-xs">
                2
              </div>
              <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white">
                Google Sign-In & Third-Party Authentication
              </h2>
            </div>
            <div className="pl-9 space-y-2 text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              <p>
                When you choose to authenticate via <strong>Google Sign-In</strong>, we access only the basic profile data you authorize via standard OpenID scopes (<code className="bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded text-neutral-800 dark:text-neutral-200">openid</code>, <code className="bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded text-neutral-800 dark:text-neutral-200">email</code>, and <code className="bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded text-neutral-800 dark:text-neutral-200">profile</code>).
              </p>
              <p>
                We do NOT request or access private Google Drive files, Google Contacts, Gmail messages, or external third-party accounts without your explicit permission.
              </p>
            </div>
          </div>

          {/* Section 3: How We Use Your Information */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-xs">
                3
              </div>
              <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white">
                How We Use Your Information
              </h2>
            </div>
            <div className="pl-9 space-y-2 text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              <p>Your information is used strictly to deliver and enhance the core TripMate AI experience:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Generating customized day-by-day itineraries, attraction recommendations, and local travel tips based on your entered destination and travel preferences.</li>
                <li>Facilitating group trip collaboration, including private invitation-code joining, destination democracy voting, and member expense tracking.</li>
                <li>Maintaining personal, isolated packing checklists and travel document vaults accessible across your sessions.</li>
                <li>Calculating savings progress, daily budgets, and trip currency conversions.</li>
                <li>Authenticating your account sessions and securing access to your trips and documents.</li>
              </ul>
            </div>
          </div>

          {/* Section 4: Database Storage & Data Security */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-xs">
                4
              </div>
              <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white">
                Database Storage & Data Security
              </h2>
            </div>
            <div className="pl-9 space-y-2 text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              <p>
                All account data, trip plans, documents, and packing lists are persistently stored in our managed MongoDB databases. 
              </p>
              <p>
                We apply industry-standard security safeguards, including TLS/SSL encryption in transit, strict authentication tokens (JWT), salted bcrypt password hashing, and user-scoped data access controls. Individual packing lists and private documents are scoped strictly to the authenticated user.
              </p>
            </div>
          </div>

          {/* Section 5: Data Sharing & Third Parties */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-xs">
                5
              </div>
              <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white">
                Data Sharing & Third-Party Disclosure
              </h2>
            </div>
            <div className="pl-9 space-y-2 text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              <p>
                <strong>We never sell, rent, or monetize your personal data or travel plans to third parties or advertisers.</strong>
              </p>
              <p>
                Data is shared only in the following necessary contexts:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Group Trip Members:</strong> When you join a shared group trip, other verified trip members can view shared trip details (e.g., itinerary, shared expenses, group destination votes), while your private packing list and document wallet remain strictly personal.</li>
                <li><strong>AI Services:</strong> Travel prompts (such as destination, duration, pace) are sent to secure AI inference endpoints to generate itineraries. No sensitive passwords or identity documents are shared with AI providers.</li>
                <li><strong>Legal Compliance:</strong> Only if required by law or a valid legal process.</li>
              </ul>
            </div>
          </div>

          {/* Section 6: User Rights & Data Deletion */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-xs">
                6
              </div>
              <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white">
                Your Rights & Data Control
              </h2>
            </div>
            <div className="pl-9 space-y-2 text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              <p>You have full ownership and control over your data within TripMate AI:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Edit or Update:</strong> You can update your profile name, password, preferences, trips, and memories anytime from the Settings and Dashboard.</li>
                <li><strong>Delete Items:</strong> You can delete individual trips, memories, documents, packing items, and savings goals at any time.</li>
                <li><strong>Account Deletion:</strong> You can request full account and data removal by contacting us or using in-app settings.</li>
              </ul>
            </div>
          </div>

          {/* Section 7: Contact Us */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-xs">
                7
              </div>
              <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white">
                Contact Information
              </h2>
            </div>
            <div className="pl-9 space-y-2 text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              <p>
                If you have questions, concerns, or requests regarding this Privacy Policy or your data, please contact our privacy and support team at:
              </p>
              <div className="p-3.5 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200/60 dark:border-neutral-700/60 flex items-center gap-3">
                <Mail className="w-4 h-4 text-brand-500 shrink-0" />
                <span className="font-mono text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                  privacy@tripmate-ai.app
                </span>
              </div>
            </div>
          </div>

          {/* Return Button at bottom */}
          <div className="pt-4 border-t border-neutral-200/60 dark:border-neutral-800 flex justify-end">
            <button
              onClick={handleBack}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold text-white bg-brand-500 hover:bg-brand-600 transition-all shadow-xs cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to TripMate AI</span>
            </button>
          </div>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="w-full text-center text-xs text-neutral-400 dark:text-neutral-500 font-mono py-6 border-t border-neutral-200/20 dark:border-neutral-800/30 z-10 bg-white/30 dark:bg-neutral-900/30">
        TRIPMATE AI PLATFORM • PRIVACY & TRANSPARENCY
      </footer>
    </div>
  );
}
