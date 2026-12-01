import { useEffect, useState } from 'react';
import { LogOut, X } from 'lucide-react';
import { SPORT_CATEGORIES } from '../data/sportsCatalog';
import { signOutCurrentUser } from '../services/auth';
import { updateUserPreferences } from '../services/userStore';
import { ThemeMode, UserProfile } from '../types/auth';

interface AccountModalProps {
  isOpen: boolean;
  profile: UserProfile | null;
  currentTheme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  onProfileUpdated: (updated: UserProfile) => void;
  onSignedOut: () => void;
  onClose: () => void;
}

export function AccountModal({
  isOpen,
  profile,
  currentTheme,
  onChangeTheme,
  onProfileUpdated,
  onSignedOut,
  onClose,
}: AccountModalProps) {
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [favoriteSports, setFavoriteSports] = useState<string[]>(
    profile?.favoriteSports ?? []
  );
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen && profile) {
      setDisplayName(profile.displayName);
      setFavoriteSports(profile.favoriteSports);
    }
  }, [isOpen, profile]);

  if (!isOpen || !profile) return null;

  const sportChoices = SPORT_CATEGORIES.filter((s) => s.id !== 'all');

  const toggleSport = (sportId: string) => {
    setFavoriteSports((prev) => {
      if (prev.includes(sportId)) return prev.filter((id) => id !== sportId);
      if (prev.length >= 10) return prev;
      return [...prev, sportId];
    });
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const cleanName = displayName.trim() || profile.displayName;
      await updateUserPreferences(profile.uid, {
        displayName: cleanName,
        favoriteSports,
        theme: currentTheme,
      });
      onProfileUpdated({
        ...profile,
        displayName: cleanName,
        favoriteSports,
        theme: currentTheme,
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    await signOutCurrentUser();
    onSignedOut();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h2 id="account-modal-title" className="font-display text-lg font-bold text-zinc-900 dark:text-white">
            Your Account
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account settings"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="space-y-1">
            <label
              htmlFor="account-display-name"
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
            >
              Display name
            </label>
            <input
              id="account-display-name"
              type="text"
              maxLength={60}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full h-11 px-3.5 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-black text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            {profile.email && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{profile.email}</p>
            )}
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Background color
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeTheme('white')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                  currentTheme === 'white'
                    ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-black dark:border-white'
                    : 'bg-white dark:bg-black text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800'
                }`}
              >
                White (Default)
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme('black')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                  currentTheme === 'black'
                    ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-black dark:border-white'
                    : 'bg-white dark:bg-black text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800'
                }`}
              >
                Black
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Favorite sports
            </span>
            <div className="flex flex-wrap gap-2">
              {sportChoices.map((sport) => {
                const active = favoriteSports.includes(sport.id);
                return (
                  <button
                    key={sport.id}
                    type="button"
                    onClick={() => toggleSport(sport.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white dark:bg-black text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    {sport.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg border border-zinc-200 dark:border-zinc-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Log out</span>
            </button>

            <button
              type="button"
              disabled={isSaving}
              onClick={handleSave}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSaving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
