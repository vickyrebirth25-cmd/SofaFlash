import { ChevronRight, Star } from 'lucide-react';
import { MatchItem } from '../types/sports';

interface MatchRowProps {
  match: MatchItem;
  isSelected: boolean;
  isPinned: boolean;
  isFlashing: boolean;
  onSelect: (match: MatchItem) => void;
  onTogglePin: (match: MatchItem) => void;
}

export function MatchRow({
  match,
  isSelected,
  isPinned,
  isFlashing,
  onSelect,
  onTogglePin,
}: MatchRowProps) {
  const isLive = match.status === 'live';
  const homeNum = Number(match.homeScore);
  const awayNum = Number(match.awayScore);
  const hasNumericScores =
    match.status !== 'upcoming' &&
    !Number.isNaN(homeNum) &&
    !Number.isNaN(awayNum);
  const homeLeading = hasNumericScores && homeNum > awayNum;
  const awayLeading = hasNumericScores && awayNum > homeNum;

  return (
    <div
      className={`group flex items-center justify-between gap-3 px-4 py-3.5 transition-colors border-b border-zinc-200 dark:border-zinc-800 last:border-b-0 ${
        isFlashing ? 'animate-score-flash' : ''
      } ${
        isSelected
          ? 'bg-emerald-50/80 dark:bg-emerald-950/35'
          : 'bg-white dark:bg-black hover:bg-zinc-50 dark:hover:bg-zinc-950'
      }`}
    >
      {/* Clickable Main Row Area */}
      <button
        type="button"
        onClick={() => onSelect(match)}
        className="flex-1 min-w-0 flex items-center gap-3.5 sm:gap-4 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-600 rounded"
      >
        {/* Clock / Status Column */}
        <div className="w-16 sm:w-20 shrink-0">
          {isLive ? (
            <div className="space-y-0.5">
              <div className="text-[11px] font-bold tracking-wide text-red-600 dark:text-red-400">
                LIVE
              </div>
              <div className="font-score text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                {match.clock}
              </div>
            </div>
          ) : (
            <div className="font-score text-xs font-semibold text-zinc-500 dark:text-zinc-400 truncate">
              {match.clock}
            </div>
          )}
        </div>

        {/* Teams / Contenders with Crisp Monogram Shields */}
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-6 rounded-md border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/40 font-score text-[10px] font-bold text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0">
              {match.homeShort.slice(0, 3)}
            </span>
            <span
              className={`text-sm font-bold truncate ${
                awayLeading
                  ? 'text-zinc-600 dark:text-zinc-400'
                  : 'text-zinc-900 dark:text-zinc-100'
              }`}
            >
              {match.homeName}
            </span>
          </div>
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-6 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 font-score text-[10px] font-bold text-zinc-700 dark:text-zinc-300 flex items-center justify-center shrink-0">
              {match.awayShort.slice(0, 3)}
            </span>
            <span
              className={`text-sm font-bold truncate ${
                homeLeading
                  ? 'text-zinc-600 dark:text-zinc-400'
                  : 'text-zinc-800 dark:text-zinc-200'
              }`}
            >
              {match.awayName}
            </span>
          </div>
          {match.subScoreNote && (
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate pl-9.5">
              {match.subScoreNote}
            </div>
          )}
        </div>

        {/* Scores */}
        <div className="shrink-0 text-right space-y-1.5 min-w-[44px] max-w-[150px]">
          <div
            className={`font-score font-bold truncate leading-6 ${
              String(match.homeScore).length > 6 ? 'text-xs sm:text-sm' : 'text-base'
            } ${
              awayLeading
                ? 'text-zinc-400 dark:text-zinc-500'
                : isLive
                ? 'text-zinc-950 dark:text-white'
                : 'text-zinc-900 dark:text-zinc-100'
            }`}
          >
            {match.homeScore}
          </div>
          <div
            className={`font-score font-bold truncate leading-6 ${
              String(match.awayScore).length > 6 ? 'text-xs sm:text-sm' : 'text-base'
            } ${
              homeLeading
                ? 'text-zinc-400 dark:text-zinc-500'
                : isLive
                ? 'text-zinc-950 dark:text-white'
                : 'text-zinc-900 dark:text-zinc-100'
            }`}
          >
            {match.awayScore}
          </div>
        </div>
      </button>

      {/* Star / Pin Favorite Action + Disclosure */}
      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          onClick={() => onTogglePin(match)}
          aria-label={
            isPinned
              ? `Remove ${match.homeName} vs ${match.awayName} from favorites`
              : `Save ${match.homeName} vs ${match.awayName} to favorites`
          }
          aria-pressed={isPinned}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-amber-500 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
        >
          <Star
            className={`w-4 h-4 ${
              isPinned
                ? 'fill-amber-400 text-amber-500'
                : 'text-zinc-400 dark:text-zinc-500'
            }`}
          />
        </button>
        <button
          type="button"
          onClick={() => onSelect(match)}
          aria-label={`View details for ${match.homeName} vs ${match.awayName}`}
          className="hidden sm:flex min-h-[44px] min-w-[32px] items-center justify-center rounded-lg text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-700 dark:group-hover:text-zinc-300 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
