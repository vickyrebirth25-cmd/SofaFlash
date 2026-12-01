import { useEffect } from 'react';
import { Award, Calendar, Loader2, MapPin, Shield, User, X } from 'lucide-react';
import { PlayerProfile } from '../types/sports';

export interface PlayerMatchContext {
  playerName: string;
  teamName: string;
  jersey?: string | number;
  position?: string;
  statPrimary?: string;
  statSecondary?: string;
}

interface PlayerProfileModalProps {
  isOpen: boolean;
  isLoading: boolean;
  error: string | null;
  profile: PlayerProfile | null;
  matchContext: PlayerMatchContext | null;
  onClose: () => void;
}

export function PlayerProfileModal({
  isOpen,
  isLoading,
  error,
  profile,
  matchContext,
  onClose,
}: PlayerProfileModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const displayName = profile?.name || matchContext?.playerName || 'Player Profile';
  const displayJersey =
    (profile?.jersey && profile.jersey !== '-' ? profile.jersey : matchContext?.jersey) ||
    '#';
  const displayTeam = profile?.teamName || matchContext?.teamName || '';
  const displayPosition = profile?.position || matchContext?.position || '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Player profile for ${displayName}`}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 shadow-2xl">
        {/* Top Modal Header */}
        <div className="sticky top-0 z-10 px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-sm flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white font-score text-lg font-bold flex items-center justify-center shrink-0">
              {displayJersey}
            </div>
            <div className="min-w-0 space-y-0.5">
              <h2 className="font-display text-lg sm:text-xl font-bold text-zinc-900 dark:text-white truncate">
                {displayName}
              </h2>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                {displayTeam && (
                  <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                    {displayTeam}
                  </span>
                )}
                {profile?.leagueName && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{profile.leagueName}</span>
                  </>
                )}
                {displayPosition && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{displayPosition}</span>
                  </>
                )}
                {profile?.citizenship && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{profile.citizenship}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close player profile"
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-6">
          {/* Match Performance Context (when opened from a match) */}
          {matchContext && (matchContext.statPrimary || matchContext.statSecondary) && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-50/60 dark:bg-emerald-950/25 p-3.5 flex items-center justify-between gap-3">
              <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                In this match
              </div>
              <div className="font-score text-xs font-bold text-zinc-900 dark:text-white text-right">
                {[matchContext.statPrimary, matchContext.statSecondary]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            </div>
          )}

          {isLoading ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2.5 text-sm text-zinc-500 dark:text-zinc-400">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
              <span>Loading real-life player stats &amp; bio...</span>
            </div>
          ) : error ? (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-5 text-center space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
              <p>{error}</p>
            </div>
          ) : profile ? (
            <>
              {/* Bio Grid */}
              {(profile.age ||
                profile.height ||
                profile.weight ||
                profile.birthPlace ||
                profile.dateOfBirth) && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {profile.age !== undefined && (
                    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 bg-zinc-50/70 dark:bg-zinc-900/50">
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                        <User className="w-3 h-3" aria-hidden="true" />
                        <span>Age</span>
                      </div>
                      <div className="font-score text-sm font-bold text-zinc-900 dark:text-white mt-0.5">
                        {profile.age} yrs
                      </div>
                      {profile.dateOfBirth && (
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {profile.dateOfBirth}
                        </div>
                      )}
                    </div>
                  )}

                  {profile.height && (
                    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 bg-zinc-50/70 dark:bg-zinc-900/50">
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Height
                      </div>
                      <div className="font-score text-sm font-bold text-zinc-900 dark:text-white mt-0.5">
                        {profile.height}
                      </div>
                    </div>
                  )}

                  {profile.weight && (
                    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 bg-zinc-50/70 dark:bg-zinc-900/50">
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Weight
                      </div>
                      <div className="font-score text-sm font-bold text-zinc-900 dark:text-white mt-0.5">
                        {profile.weight}
                      </div>
                    </div>
                  )}

                  {profile.birthPlace && (
                    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 bg-zinc-50/70 dark:bg-zinc-900/50">
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                        <MapPin className="w-3 h-3" aria-hidden="true" />
                        <span>Birthplace</span>
                      </div>
                      <div className="text-xs font-semibold text-zinc-900 dark:text-white mt-0.5 truncate">
                        {profile.birthPlace}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Season Summary Stats */}
              {profile.seasonStats.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>{profile.seasonTitle}</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {profile.seasonStats.slice(0, 8).map((st) => (
                      <div
                        key={st.label}
                        className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 text-center bg-white dark:bg-black"
                      >
                        <div className="font-score text-lg font-bold text-zinc-900 dark:text-white">
                          {st.value}
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                          {st.shortLabel || st.label}
                        </div>
                        {st.rank && (
                          <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                            Rank: {st.rank}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Competition Splits */}
              {profile.competitionSplits.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Competition Breakdown</span>
                  </div>
                  <div className="space-y-2">
                    {profile.competitionSplits.map((split) => (
                      <div
                        key={split.competition}
                        className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 space-y-2"
                      >
                        <div className="text-xs font-semibold text-zinc-900 dark:text-white">
                          {split.competition}
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                          {split.stats.map((s) => (
                            <div key={s.label} className="flex items-center gap-1">
                              <span className="text-zinc-500 dark:text-zinc-400">
                                {s.label}:
                              </span>
                              <span className="font-score font-bold text-zinc-900 dark:text-white">
                                {s.value}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Match Log */}
              {profile.recentGames.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Recent Appearances</span>
                  </div>
                  <ul className="divide-y divide-zinc-100 dark:divide-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
                    {profile.recentGames.map((g) => (
                      <li
                        key={g.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="font-semibold text-zinc-900 dark:text-white truncate">
                            {g.date} · {g.atVs} {g.opponent}
                          </div>
                          {g.statSummary && (
                            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                              {g.statSummary}
                            </div>
                          )}
                        </div>
                        <div className="font-score font-bold text-zinc-900 dark:text-white shrink-0">
                          {g.result ? `${g.result} ` : ''}
                          {g.score}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
