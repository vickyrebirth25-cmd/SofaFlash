import { useEffect, useState } from 'react';
import { Moon, Sun, X } from 'lucide-react';
import { SPORT_CATEGORIES } from '../data/sportsCatalog';
import { signInWithGooglePopup } from '../services/auth';
import { createUserProfile, getUserProfile } from '../services/userStore';
import { ThemeMode, UserProfile } from '../types/auth';
import { SofaFlashLogo } from './SofaFlashLogo';

interface AuthModalProps {
  isOpen: boolean;
  initialTab: 'login' | 'signup';
  currentTheme: ThemeMode;
  variant?: 'modal' | 'gate';
  onChangeTheme?: (theme: ThemeMode) => void;
  onClose: () => void;
  onAuthenticated: (profile: UserProfile) => void;
}

export function AuthModal({
  isOpen,
  initialTab,
  currentTheme,
  variant = 'modal',
  onChangeTheme,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [tab, setTab] = useState<'login' | 'signup'>(initialTab);
  const [displayName, setDisplayName] = useState('');
  const [selectedSports, setSelectedSports] = useState<string[]>(['football', 'basketball']);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setErrorMessage(null);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const isGate = variant === 'gate';

  const toggleSport = (sportId: string) => {
    setSelectedSports((prev) => {
      if (prev.includes(sportId)) {
        return prev.filter((id) => id !== sportId);
      }
      if (prev.length >= 10) return prev;
      return [...prev, sportId];
    });
  };

  const handleGoogleAuth = async () => {
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const firebaseUser = await signInWithGooglePopup();
      const existing = await getUserProfile(firebaseUser.uid);

      if (existing) {
        onAuthenticated({
          ...existing,
          email: firebaseUser.email,
          photoURL: firebaseUser.photoURL,
        });
        if (!isGate) onClose();
        return;
      }

      // New user onboarding profile creation
      const chosenName =
        displayName.trim() || firebaseUser.displayName || 'Sports Fan';
      const newProfile = await createUserProfile(firebaseUser.uid, {
        displayName: chosenName,
        theme: currentTheme,
        favoriteSports: selectedSports.length > 0 ? selectedSports : ['football'],
      });

      onAuthenticated({
        ...newProfile,
        email: firebaseUser.email,
        photoURL: firebaseUser.photoURL,
      });
      if (!isGate) onClose();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to sign in right now.';
      if (message.includes('popup-closed-by-user')) {
        setErrorMessage('Sign-in window was closed before completing. Please try again.');
      } else {
        setErrorMessage(message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const sportChoices = SPORT_CATEGORIES.filter((s) => s.id !== 'all');

  const authCard = (
    <div className="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
      {/* Prominent Brand Logo Header (always shown on Sign Up & Log In) */}
      <div className="relative px-6 pt-6 pb-5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 text-center">
        {!isGate && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account dialog"
            className="absolute right-3 top-3 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        <div className="flex flex-col items-center gap-2.5">
          <div className="p-2 rounded-2xl bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <SofaFlashLogo size={52} />
          </div>
          <div className="space-y-0.5">
            <div className="font-display text-xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
              Sofa<span className="text-emerald-600 dark:text-emerald-400">Flash</span>
            </div>
            <h2
              id="auth-modal-title"
              className="font-display text-base font-bold text-zinc-900 dark:text-zinc-100"
            >
              {tab === 'signup'
                ? 'Create your SofaFlash account'
                : 'Log in to open SofaFlash'}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {tab === 'signup'
                ? 'Sign up to access live scores across all sports and countries'
                : 'Sign in with your account to view live scores and alerts'}
            </p>
          </div>
        </div>
      </div>

      {/* Log in / Sign up Switch */}
      <div className="px-6 pt-5">
        <div className="grid grid-cols-2 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setErrorMessage(null);
            }}
            className={`py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              tab === 'login'
                ? 'bg-white dark:bg-black text-zinc-900 dark:text-white shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('signup');
              setErrorMessage(null);
            }}
            className={`py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              tab === 'signup'
                ? 'bg-white dark:bg-black text-zinc-900 dark:text-white shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            Sign up
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-6 space-y-5">
        {tab === 'signup' ? (
          <>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              New to SofaFlash? Enter a display name, pick your favorite sports, and connect your Google account to get started.
            </p>

            <div className="space-y-2">
              <label
                htmlFor="signup-display-name"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                Display name
              </label>
              <input
                id="signup-display-name"
                type="text"
                maxLength={60}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Alex"
                className="w-full h-11 px-3.5 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-black text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Favorite sports (pick up to 10)
              </span>
              <div className="flex flex-wrap gap-2">
                {sportChoices.map((sport) => {
                  const active = selectedSports.includes(sport.id);
                  return (
                    <button
                      key={sport.id}
                      type="button"
                      onClick={() => toggleSport(sport.id)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white dark:bg-black text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900'
                      }`}
                    >
                      {sport.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Sign in with Google to open the live scoreboard, restore your saved games, and keep your white or black theme synced.
          </p>
        )}

        {errorMessage && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
            {errorMessage}
          </div>
        )}

        <button
          type="button"
          disabled={isSubmitting}
          onClick={handleGoogleAuth}
          className="w-full h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
        >
          <span>
            {isSubmitting
              ? 'Connecting...'
              : tab === 'signup'
              ? 'Sign up with Google'
              : 'Log in with Google'}
          </span>
        </button>

        <p className="text-xs text-center text-zinc-500 dark:text-zinc-400">
          {tab === 'login' ? (
            <>
              New user?{' '}
              <button
                type="button"
                onClick={() => setTab('signup')}
                className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Switch to Sign up
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => setTab('login')}
                className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Switch to Log in
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );

  if (isGate) {
    return (
      <div className="min-h-screen bg-white dark:bg-black text-zinc-900 dark:text-zinc-100 flex flex-col transition-colors duration-150">
        {/* Minimal Gate Header with Logo + White/Black Toggle */}
        <header className="border-b border-zinc-200 dark:border-zinc-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2.5 font-display text-xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
              <SofaFlashLogo size={28} />
              <span>
                Sofa<span className="text-emerald-600 dark:text-emerald-400">Flash</span>
              </span>
            </div>

            {onChangeTheme && (
              <div
                role="group"
                aria-label="Background color mode"
                className="inline-flex items-center p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900"
              >
                <button
                  type="button"
                  onClick={() => onChangeTheme('white')}
                  aria-pressed={currentTheme === 'white'}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    currentTheme === 'white'
                      ? 'bg-white text-zinc-900 shadow-sm'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>White</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeTheme('black')}
                  aria-pressed={currentTheme === 'black'}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    currentTheme === 'black'
                      ? 'bg-black text-white shadow-sm border border-zinc-700'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Black</span>
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Balanced Split-Viewport Login / Sign up Gate */}
        <main
          role="region"
          aria-labelledby="auth-modal-title"
          className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-10"
        >
          <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Showcase Panel (Desktop) */}
            <section className="hidden lg:flex lg:col-span-6 flex-col justify-between rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-8 xl:p-10">
              <div className="space-y-6">
                <div className="inline-flex items-center gap-3">
                  <div className="p-2 rounded-2xl bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 shadow-sm">
                    <SofaFlashLogo size={48} />
                  </div>
                  <div>
                    <div className="font-display text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
                      Sofa<span className="text-emerald-600 dark:text-emerald-400">Flash</span>
                    </div>
                    <div className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                      Real-Time Multi-Sport Scoreboard
                    </div>
                  </div>
                </div>

                <h1 className="font-display text-3xl xl:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white leading-tight text-balance">
                  Every live score, lineup, and goal alert in one place.
                </h1>

                <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 max-w-md">
                  Follow live games across every major sport and country worldwide with instant score flashes, full formations, and player profiles.
                </p>
              </div>

              <div className="divide-y divide-zinc-200 dark:divide-zinc-800 border-t border-zinc-200 dark:border-zinc-800 mt-8">
                <div className="py-3.5 space-y-0.5">
                  <div className="text-sm font-bold text-zinc-900 dark:text-white">
                    All Sports &amp; Countries
                  </div>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400">
                    Football, Basketball, Tennis, Cricket, NFL, MLB, NHL, and Formula 1 across global leagues.
                  </div>
                </div>
                <div className="py-3.5 space-y-0.5">
                  <div className="text-sm font-bold text-zinc-900 dark:text-white">
                    Lineups, Formations &amp; Player Profiles
                  </div>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400">
                    See who scored, who assisted, missed chances, starting XIs, and head-to-head history.
                  </div>
                </div>
                <div className="pt-3.5 space-y-0.5">
                  <div className="text-sm font-bold text-zinc-900 dark:text-white">
                    Instant Goal Beeps &amp; Saved Favorites
                  </div>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400">
                    Hear live goal chimes, browse tomorrow&apos;s featured matches, and sync your pinned games.
                  </div>
                </div>
              </div>
            </section>

            {/* Right Auth Card */}
            <div className="lg:col-span-6 flex items-center justify-center">
              {authCard}
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
    >
      {authCard}
    </div>
  );
}
