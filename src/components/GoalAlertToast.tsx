import { AlertCircle, X, Zap } from 'lucide-react';
import { GoalAlert, MatchItem } from '../types/sports';

interface GoalAlertToastProps {
  alerts: GoalAlert[];
  onDismiss: (id: string) => void;
  onSelectMatch: (match: MatchItem) => void;
}

export function GoalAlertToast({
  alerts,
  onDismiss,
  onSelectMatch,
}: GoalAlertToastProps) {
  if (alerts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Live score and chance notifications"
      className="fixed bottom-16 md:bottom-5 right-4 z-40 w-[calc(100vw-2rem)] max-w-sm space-y-2.5 pointer-events-none"
    >
      {alerts.slice(0, 2).map((alert) => {
        const isGoal = alert.kind === 'goal';
        return (
          <div
            key={alert.id}
            className={`pointer-events-auto rounded-xl border p-3.5 shadow-lg bg-white dark:bg-zinc-950 transition-all ${
              isGoal
                ? 'border-emerald-500/80 dark:border-emerald-600'
                : 'border-amber-500/70 dark:border-amber-600'
            }`}
          >
            <div className="flex items-start justify-between gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onSelectMatch(alert.match);
                  onDismiss(alert.id);
                }}
                className="flex-1 min-w-0 flex items-start gap-2.5 text-left cursor-pointer"
              >
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                    isGoal
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {isGoal ? (
                    <Zap className="w-4 h-4 fill-current" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>

                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide">
                    <span
                      className={
                        isGoal
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }
                    >
                      {isGoal ? 'Goal / Score' : 'Missed Chance'}
                    </span>
                    {alert.timeLabel && (
                      <>
                        <span className="text-zinc-400" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-score text-zinc-500 dark:text-zinc-400">
                          {alert.timeLabel}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="text-sm font-bold text-zinc-900 dark:text-white truncate">
                    {alert.title}
                  </div>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2">
                    {alert.subtitle}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onDismiss(alert.id)}
                aria-label="Dismiss notification"
                className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
