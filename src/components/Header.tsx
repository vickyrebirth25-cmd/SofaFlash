import { UserProfile } from '../types/auth';
import { SofaFlashLogo } from './SofaFlashLogo';

export type NavSection = 'scores' | 'live' | 'sports' | 'favorites';

interface HeaderProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  userProfile: UserProfile | null;
  favoritesCount: number;
  liveCount: number;
  onOpenAuth: (initialTab: 'login' | 'signup') => void;
  onOpenAccount: () => void;
}

export function Header({
  activeSection,
  onSelectSection,
  userProfile,
  favoritesCount,
  liveCount,
  onOpenAuth,
  onOpenAccount,
}: HeaderProps) {
  const navItems: { id: NavSection; label: string }[] = [
    { id: 'scores', label: 'Scores' },
    { id: 'live', label: `Live (${liveCount})` },
    { id: 'sports', label: 'All Sports' },
    { id: 'favorites', label: `Favorites (${favoritesCount})` },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-black/95 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark + flash emblem */}
        <button
          type="button"
          onClick={() => onSelectSection('scores')}
          className="inline-flex items-center gap-2.5 font-display text-xl font-extrabold tracking-tight text-zinc-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-600 rounded"
        >
          <SofaFlashLogo size={28} />
          <span>
            Sofa<span className="text-emerald-600 dark:text-emerald-400">Flash</span>
          </span>
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                  isActive
                    ? 'border-emerald-600 text-zinc-900 dark:text-white font-semibold'
                    : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          {userProfile ? (
            <button
              type="button"
              onClick={onOpenAccount}
              className="px-4 py-2 text-sm font-semibold rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              {userProfile.displayName}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              Log in / Sign up
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
