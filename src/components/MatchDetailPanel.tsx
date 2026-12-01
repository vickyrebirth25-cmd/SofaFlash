import { useState } from 'react';
import { ChevronRight, History, Info, LayoutGrid, MapPin, Star, Users, X } from 'lucide-react';
import { SPORT_CATEGORIES } from '../data/sportsCatalog';
import { MatchItem, PlayerLineupEntry, TeamFormation } from '../types/sports';

type DetailTab = 'overview' | 'players' | 'formation' | 'previous';

export interface SelectedPlayerRequest {
  athleteId?: string;
  name: string;
  teamName: string;
  espnSport: string;
  espnLeague: string;
  jersey?: string | number;
  position?: string;
  statPrimary?: string;
  statSecondary?: string;
}

interface MatchDetailPanelProps {
  match: MatchItem | null;
  isPinned: boolean;
  isLoadingDetails?: boolean;
  onTogglePin: (match: MatchItem) => void;
  onSelectPlayer?: (player: SelectedPlayerRequest) => void;
  onCloseMobile?: () => void;
}

function FormationPitchSide({
  teamName,
  shortName,
  lineup,
  variant,
  onPickPlayer,
}: {
  teamName: string;
  shortName: string;
  lineup: TeamFormation;
  variant: 'home' | 'away';
  onPickPlayer?: (player: PlayerLineupEntry) => void;
}) {
  const starters = lineup.players.filter((p) => p.starter !== false);
  const hasRows = starters.some((p) => typeof p.row === 'number');

  const rowsMap = new Map<number, typeof starters>();
  if (hasRows) {
    starters.forEach((p) => {
      const r = p.row ?? 1;
      const list = rowsMap.get(r) ?? [];
      list.push(p);
      rowsMap.set(r, list);
    });
  }

  const sortedRowKeys = Array.from(rowsMap.keys()).sort((a, b) =>
    variant === 'home' ? a - b : b - a
  );

  return (
    <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-zinc-50 dark:bg-zinc-900/60">
      <div className="px-3.5 py-2.5 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex items-center justify-between gap-2 text-xs">
        <div className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
          {teamName} ({shortName})
        </div>
        <div className="font-score font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
          {lineup.formationName}
        </div>
      </div>

      {starters.length === 0 ? (
        <div className="p-4 text-xs text-zinc-500 dark:text-zinc-400">
          Formation not yet announced for this match.
        </div>
      ) : hasRows ? (
        <div className="relative p-3.5 space-y-3 bg-emerald-50/70 dark:bg-emerald-950/25 overflow-hidden">
          <div className="pointer-events-none absolute inset-x-4 top-1/2 border-t border-dashed border-emerald-400/50 dark:border-emerald-700/50" />
          <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full border border-emerald-400/40 dark:border-emerald-700/40" />
          <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 w-24 h-7 border-x border-b border-emerald-400/40 dark:border-emerald-700/40 rounded-b-md" />
          <div className="pointer-events-none absolute left-1/2 bottom-0 -translate-x-1/2 w-24 h-7 border-x border-t border-emerald-400/40 dark:border-emerald-700/40 rounded-t-md" />
          {sortedRowKeys.map((rowKey) => {
            const rowPlayers = (rowsMap.get(rowKey) ?? []).slice().sort(
              (a, b) => (a.col ?? 0) - (b.col ?? 0)
            );
            return (
              <div
                key={rowKey}
                className="relative z-10 flex items-center justify-around gap-1.5"
              >
                {rowPlayers.map((player) => {
                  const lastName = player.name.split(' ').slice(-1)[0];
                  return (
                    <button
                      key={`${player.number}_${player.name}`}
                      type="button"
                      onClick={() => onPickPlayer?.(player)}
                      className="flex flex-col items-center gap-1 min-w-0 max-w-[74px] group cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-600 rounded"
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center font-score text-xs font-bold border shadow-sm transition-transform group-hover:scale-110 ${
                          variant === 'home'
                            ? 'bg-emerald-600 text-white border-emerald-700'
                            : 'bg-zinc-900 text-white border-zinc-700 dark:bg-white dark:text-black dark:border-zinc-300'
                        }`}
                      >
                        {player.number}
                      </div>
                      <span className="text-[11px] font-semibold text-zinc-900 dark:text-zinc-100 truncate max-w-full text-center group-hover:underline">
                        {lastName}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {starters.map((player) => (
            <button
              key={`${player.number}_${player.name}`}
              type="button"
              onClick={() => onPickPlayer?.(player)}
              className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 hover:border-emerald-500 text-xs text-left cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-score font-bold text-zinc-500 dark:text-zinc-400 w-5 shrink-0">
                  {player.number}
                </span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {player.name}
                </span>
              </div>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 shrink-0">
                {player.position}
              </span>
            </button>
          ))}
        </div>
      )}

      {lineup.coach && (
        <div className="px-3.5 py-2 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-[11px] text-zinc-500 dark:text-zinc-400">
          Coach: <span className="font-semibold text-zinc-800 dark:text-zinc-200">{lineup.coach}</span>
        </div>
      )}
    </div>
  );
}

export function MatchDetailPanel({
  match,
  isPinned,
  isLoadingDetails,
  onTogglePin,
  onSelectPlayer,
  onCloseMobile,
}: MatchDetailPanelProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [playerTeamSide, setPlayerTeamSide] = useState<'home' | 'away'>('home');

  if (!match) {
    return (
      <div className="border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 bg-zinc-50 dark:bg-zinc-950 text-center space-y-2">
        <p className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
          Select any match
        </p>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Click a game from the scoreboard to view scorers, assists, players, formation, and previous meetings.
        </p>
      </div>
    );
  }

  const sportLabel =
    SPORT_CATEGORIES.find((s) => s.id === match.sport)?.label || match.sport;
  const isLive = match.status === 'live';

  const scoringEvents = match.events.filter((ev) => ev.kind === 'score');
  const missedChanceEvents = match.events.filter((ev) => ev.kind === 'missed_chance');
  const homeScoringEvents = scoringEvents.filter((ev) => ev.team === 'home');
  const awayScoringEvents = scoringEvents.filter((ev) => ev.team === 'away');

  const tabs: { id: DetailTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'players', label: 'Players' },
    { id: 'formation', label: 'Formation' },
    { id: 'previous', label: 'Previous' },
  ];

  const activePlayersLineup =
    playerTeamSide === 'home' ? match.homeLineup : match.awayLineup;

  const h2hSummary = match.previousMeetings.reduce(
    (acc, pm) => {
      const parseScore = (val: string | number) => {
        if (typeof val === 'number') return val;
        if (typeof val === 'string' && val.includes('/')) {
          return Number(val.split('/')[0]);
        }
        return Number(val);
      };
      const h = parseScore(pm.homeScore);
      const a = parseScore(pm.awayScore);
      if (Number.isNaN(h) || Number.isNaN(a)) return acc;
      const homeWasCurrentHome = pm.homeTeam
        .toLowerCase()
        .includes(match.homeName.split(' ')[0].toLowerCase());
      if (h === a) {
        acc.draws += 1;
      } else if ((h > a && homeWasCurrentHome) || (a > h && !homeWasCurrentHome)) {
        acc.homeWins += 1;
      } else {
        acc.awayWins += 1;
      }
      return acc;
    },
    { homeWins: 0, draws: 0, awayWins: 0 }
  );
  const hasH2HSummary =
    h2hSummary.homeWins + h2hSummary.draws + h2hSummary.awayWins > 0;

  return (
    <div className="border border-zinc-200 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-950 overflow-hidden">
      {/* Top Meta Bar */}
      <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400 min-w-0 truncate">
          <span className="font-semibold text-zinc-900 dark:text-zinc-100">{sportLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{match.league}</span>
          <span aria-hidden="true">·</span>
          <span>{match.country}</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onTogglePin(match)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 text-zinc-800 dark:text-zinc-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Star
              className={`w-3.5 h-3.5 ${
                isPinned ? 'fill-amber-400 text-amber-500' : 'text-zinc-400'
              }`}
            />
            <span>{isPinned ? 'Saved' : 'Save'}</span>
          </button>

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close match details"
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Scoreboard Header */}
      <div className="p-5 sm:p-6 pb-4 space-y-4">
        <div className="grid grid-cols-3 items-center gap-3 text-center">
          <div className="flex flex-col items-center gap-2">
            <div className="w-12 h-11 rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/40 font-score text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center justify-center">
              {match.homeShort.slice(0, 4)}
            </div>
            <div className="font-display text-sm sm:text-base font-bold text-zinc-900 dark:text-white leading-snug text-balance">
              {match.homeName}
            </div>
          </div>

          <div className="space-y-1">
            {isLive ? (
              <div className="text-xs font-bold text-red-600 dark:text-red-400">
                LIVE · {match.clock}
              </div>
            ) : (
              <div className="font-score text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                {match.clock}
              </div>
            )}
            <div className="font-score text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
              {match.homeScore} <span className="text-zinc-400 dark:text-zinc-600">-</span>{' '}
              {match.awayScore}
            </div>
            {match.subScoreNote && (
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                {match.subScoreNote}
              </div>
            )}
          </div>

          <div className="flex flex-col items-center gap-2">
            <div className="w-12 h-11 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 font-score text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center justify-center">
              {match.awayShort.slice(0, 4)}
            </div>
            <div className="font-display text-sm sm:text-base font-bold text-zinc-900 dark:text-white leading-snug text-balance">
              {match.awayName}
            </div>
          </div>
        </div>

        {/* Venue */}
        <div className="flex items-center justify-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
          <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{match.venue}</span>
        </div>

        {/* Section Tabs */}
        <div
          role="tablist"
          aria-label="Match detail sections"
          className="grid grid-cols-4 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-black text-zinc-900 dark:text-white shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Loading Indicator for Deep Summary */}
      {isLoadingDetails && (
        <div className="px-5 sm:px-6 pb-3 text-xs text-zinc-500 dark:text-zinc-400">
          Loading live match stats, players, and lineups...
        </div>
      )}

      {/* Tab Body */}
      <div className="px-5 sm:px-6 pb-6 space-y-5">
        {activeTab === 'overview' && (
          <>
            {/* Who Scored & Who Assisted */}
            <div className="space-y-2.5">
              <h3 className="font-display text-sm font-bold text-zinc-900 dark:text-white">
                Scorers &amp; Assists
              </h3>
              {scoringEvents.length === 0 ? (
                <p className="text-xs text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3.5 py-3">
                  {match.status === 'upcoming'
                    ? 'Match has not started yet. Live scorers and assists will appear here.'
                    : 'Detailed scorer & assist log is not available for this fixture.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 space-y-2 bg-zinc-50/70 dark:bg-zinc-900/40">
                    <div className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                      {match.homeShort}
                    </div>
                    {homeScoringEvents.length === 0 ? (
                      <div className="text-xs text-zinc-500 dark:text-zinc-400">None yet</div>
                    ) : (
                      <ul className="space-y-1.5">
                        {homeScoringEvents.map((ev) => (
                          <li key={ev.id} className="text-xs space-y-0.5">
                            <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                              <span className="font-score text-emerald-700 dark:text-emerald-400 mr-1.5">
                                {ev.time}
                              </span>
                              {ev.scorer && onSelectPlayer ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const found = match.homeLineup.players.find(
                                      (p) =>
                                        p.name.toLowerCase() === ev.scorer?.toLowerCase() ||
                                        ev.scorer?.toLowerCase().includes(p.name.split(' ').slice(-1)[0].toLowerCase())
                                    );
                                    onSelectPlayer({
                                      athleteId: found?.athleteId,
                                      name: ev.scorer || '',
                                      teamName: match.homeName,
                                      espnSport: match.espnSport,
                                      espnLeague: match.espnLeague,
                                      jersey: found?.number,
                                      position: found?.position,
                                      statPrimary: found?.statPrimary,
                                      statSecondary: found?.statSecondary,
                                    });
                                  }}
                                  className="hover:underline text-left cursor-pointer"
                                >
                                  {ev.scorer}
                                </button>
                              ) : (
                                ev.scorer || ev.text
                              )}
                            </div>
                            {ev.assist && (
                              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                Assist: {ev.assist}
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 space-y-2 bg-zinc-50/70 dark:bg-zinc-900/40">
                    <div className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                      {match.awayShort}
                    </div>
                    {awayScoringEvents.length === 0 ? (
                      <div className="text-xs text-zinc-500 dark:text-zinc-400">None yet</div>
                    ) : (
                      <ul className="space-y-1.5">
                        {awayScoringEvents.map((ev) => (
                          <li key={ev.id} className="text-xs space-y-0.5">
                            <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                              <span className="font-score text-emerald-700 dark:text-emerald-400 mr-1.5">
                                {ev.time}
                              </span>
                              {ev.scorer && onSelectPlayer ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const found = match.awayLineup.players.find(
                                      (p) =>
                                        p.name.toLowerCase() === ev.scorer?.toLowerCase() ||
                                        ev.scorer?.toLowerCase().includes(p.name.split(' ').slice(-1)[0].toLowerCase())
                                    );
                                    onSelectPlayer({
                                      athleteId: found?.athleteId,
                                      name: ev.scorer || '',
                                      teamName: match.awayName,
                                      espnSport: match.espnSport,
                                      espnLeague: match.espnLeague,
                                      jersey: found?.number,
                                      position: found?.position,
                                      statPrimary: found?.statPrimary,
                                      statSecondary: found?.statSecondary,
                                    });
                                  }}
                                  className="hover:underline text-left cursor-pointer"
                                >
                                  {ev.scorer}
                                </button>
                              ) : (
                                ev.scorer || ev.text
                              )}
                            </div>
                            {ev.assist && (
                              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                Assist: {ev.assist}
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Period / Set / Quarter Breakdown */}
            {match.periods.length > 0 && (
              <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400">
                      <th className="text-left font-medium px-3 py-2">Team</th>
                      {match.periods.map((p) => (
                        <th key={p.label} className="text-center font-medium px-2 py-2">
                          {p.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="font-score">
                    <tr className="border-b border-zinc-100 dark:border-zinc-900">
                      <td className="px-3 py-2 font-sans font-semibold text-zinc-900 dark:text-zinc-100">
                        {match.homeShort}
                      </td>
                      {match.periods.map((p) => (
                        <td
                          key={`${p.label}_h`}
                          className="text-center px-2 py-2 text-zinc-800 dark:text-zinc-200"
                        >
                          {p.home}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-sans font-semibold text-zinc-900 dark:text-zinc-100">
                        {match.awayShort}
                      </td>
                      {match.periods.map((p) => (
                        <td
                          key={`${p.label}_a`}
                          className="text-center px-2 py-2 text-zinc-800 dark:text-zinc-200"
                        >
                          {p.away}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* Match Stats */}
            {match.stats.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-display text-sm font-bold text-zinc-900 dark:text-white">
                  Match Stats
                </h3>
                <div className="space-y-3">
                  {match.stats.map((stat) => {
                    const pct = stat.homePercent ?? 50;
                    return (
                      <div key={stat.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-score font-semibold text-zinc-900 dark:text-zinc-100">
                            {stat.homeValue}
                          </span>
                          <span className="text-zinc-500 dark:text-zinc-400">{stat.label}</span>
                          <span className="font-score font-semibold text-zinc-900 dark:text-zinc-100">
                            {stat.awayValue}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden flex">
                          <div
                            className="h-full bg-emerald-600 dark:bg-emerald-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Missed Chances & Close Calls */}
            {(missedChanceEvents.length > 0 || match.status !== 'upcoming') && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-zinc-900 dark:text-white">
                    Missed Chances &amp; Saves
                  </h3>
                  {missedChanceEvents.length > 0 && (
                    <span className="font-score text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                      {missedChanceEvents.length} {missedChanceEvents.length === 1 ? 'chance' : 'chances'}
                    </span>
                  )}
                </div>
                {missedChanceEvents.length === 0 ? (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3.5 py-3">
                    No missed shots or close-call chances recorded in the live feed yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-zinc-100 dark:divide-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-zinc-50/40 dark:bg-zinc-900/30">
                    {missedChanceEvents.slice(0, 6).map((ev) => {
                      const sideLabel =
                        ev.team === 'home'
                          ? match.homeShort
                          : ev.team === 'away'
                          ? match.awayShort
                          : '';
                      return (
                        <li key={ev.id} className="px-3.5 py-2.5 flex items-start gap-3 text-xs">
                          <span className="font-score font-semibold text-amber-700 dark:text-amber-400 shrink-0 w-14">
                            {ev.time || '-'}
                          </span>
                          <div className="min-w-0 space-y-0.5 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
                              <span className="text-amber-700 dark:text-amber-400">
                                {ev.chanceLabel || 'Missed Chance'}
                              </span>
                              {sideLabel && (
                                <>
                                  <span className="text-zinc-400" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="font-score">{sideLabel}</span>
                                </>
                              )}
                              {ev.scorer && (
                                <>
                                  <span className="text-zinc-400" aria-hidden="true">
                                    ·
                                  </span>
                                  <span>{ev.scorer}</span>
                                </>
                              )}
                            </div>
                            <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                              {ev.text}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}

            {/* Key Plays & Events */}
            <div className="space-y-3">
              <h3 className="font-display text-sm font-bold text-zinc-900 dark:text-white">
                Key Plays
              </h3>
              {match.events.length === 0 ? (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Key plays will appear here once the match begins.
                </p>
              ) : (
                <ul className="divide-y divide-zinc-100 dark:divide-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
                  {match.events.map((ev) => {
                    const isGoal = ev.kind === 'score';
                    const isMissed = ev.kind === 'missed_chance';
                    const kindLabel = isGoal
                      ? 'Goal'
                      : isMissed
                      ? ev.chanceLabel || 'Missed Chance'
                      : 'Card';
                    return (
                      <li key={ev.id} className="px-3.5 py-2.5 flex items-start gap-3 text-xs">
                        <span
                          className={`font-score font-semibold shrink-0 w-16 ${
                            isGoal
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : isMissed
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-zinc-500 dark:text-zinc-400'
                          }`}
                        >
                          {ev.time}
                        </span>
                        <div className="space-y-0.5 min-w-0">
                          <div
                            className={`text-[11px] font-bold uppercase tracking-wide ${
                              isGoal
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : isMissed
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-zinc-500 dark:text-zinc-400'
                            }`}
                          >
                            {kindLabel}
                          </div>
                          <div className="text-zinc-800 dark:text-zinc-200 leading-relaxed">
                            {ev.text}
                          </div>
                          {(ev.scorer || ev.assist) && (
                            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                              {ev.scorer && (
                                <span>
                                  {isGoal ? 'Scorer' : 'Player'}: {ev.scorer}
                                </span>
                              )}
                              {ev.scorer && ev.assist && <span className="mx-1.5">·</span>}
                              {ev.assist && <span>Assist: {ev.assist}</span>}
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Simple Beginner Guide */}
            <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-start gap-2.5 text-xs text-zinc-600 dark:text-zinc-400">
              <Info className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">{match.beginnerGuide}</p>
            </div>
          </>
        )}

        {activeTab === 'players' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Squad &amp; Player Stats</span>
              </div>

              <div className="inline-flex p-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setPlayerTeamSide('home')}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    playerTeamSide === 'home'
                      ? 'bg-white dark:bg-black text-zinc-900 dark:text-white shadow-sm'
                      : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {match.homeShort}
                </button>
                <button
                  type="button"
                  onClick={() => setPlayerTeamSide('away')}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    playerTeamSide === 'away'
                      ? 'bg-white dark:bg-black text-zinc-900 dark:text-white shadow-sm'
                      : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {match.awayShort}
                </button>
              </div>
            </div>

            <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
              <div className="px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs">
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {playerTeamSide === 'home' ? match.homeName : match.awayName}
                </span>
                <span className="text-zinc-500 dark:text-zinc-400">
                  {activePlayersLineup.formationName}
                </span>
              </div>

              {activePlayersLineup.players.length === 0 ? (
                <div className="p-4 text-xs text-zinc-500 dark:text-zinc-400">
                  Player lineups are announced shortly before kickoff or when official box scores open.
                </div>
              ) : (
                <div className="divide-y divide-zinc-100 dark:divide-zinc-900">
                  {activePlayersLineup.players.map((player) => (
                    <button
                      key={`${player.number}_${player.name}`}
                      type="button"
                      onClick={() =>
                        onSelectPlayer?.({
                          athleteId: player.athleteId,
                          name: player.name,
                          teamName:
                            playerTeamSide === 'home' ? match.homeName : match.awayName,
                          espnSport: match.espnSport,
                          espnLeague: match.espnLeague,
                          jersey: player.number,
                          position: player.position,
                          statPrimary: player.statPrimary,
                          statSecondary: player.statSecondary,
                        })
                      }
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-left hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-score w-6 text-center font-bold text-zinc-500 dark:text-zinc-400 shrink-0">
                          {player.number}
                        </span>
                        <div className="min-w-0">
                          <div className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                            {player.name}
                          </div>
                          <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            {player.position}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0 text-right">
                        {(player.statPrimary || player.statSecondary) && (
                          <div className="text-[11px] text-zinc-700 dark:text-zinc-300 space-y-0.5">
                            {player.statPrimary && (
                              <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                                {player.statPrimary}
                              </div>
                            )}
                            {player.statSecondary && (
                              <div className="text-zinc-500 dark:text-zinc-400">
                                {player.statSecondary}
                              </div>
                            )}
                          </div>
                        )}
                        {player.rating && (
                          <span className="font-score font-bold px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100">
                            {player.rating}
                          </span>
                        )}
                        <ChevronRight
                          className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500"
                          aria-hidden="true"
                        />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'formation' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
              <div className="flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Team Formations &amp; Lineups</span>
              </div>
              <span className="font-score font-semibold text-zinc-900 dark:text-zinc-100">
                {match.homeLineup.formationName} vs {match.awayLineup.formationName}
              </span>
            </div>

            <FormationPitchSide
              teamName={match.homeName}
              shortName={match.homeShort}
              lineup={match.homeLineup}
              variant="home"
              onPickPlayer={(p) =>
                onSelectPlayer?.({
                  athleteId: p.athleteId,
                  name: p.name,
                  teamName: match.homeName,
                  espnSport: match.espnSport,
                  espnLeague: match.espnLeague,
                  jersey: p.number,
                  position: p.position,
                  statPrimary: p.statPrimary,
                  statSecondary: p.statSecondary,
                })
              }
            />

            <FormationPitchSide
              teamName={match.awayName}
              shortName={match.awayShort}
              lineup={match.awayLineup}
              variant="away"
              onPickPlayer={(p) =>
                onSelectPlayer?.({
                  athleteId: p.athleteId,
                  name: p.name,
                  teamName: match.awayName,
                  espnSport: match.espnSport,
                  espnLeague: match.espnLeague,
                  jersey: p.number,
                  position: p.position,
                  statPrimary: p.statPrimary,
                  statSecondary: p.statSecondary,
                })
              }
            />
          </div>
        )}

        {activeTab === 'previous' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
              <History className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Previous Meetings &amp; Recent Form</span>
            </div>

            {hasH2HSummary && (
              <div className="grid grid-cols-3 gap-2 text-center border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 bg-zinc-50 dark:bg-zinc-900/50">
                <div>
                  <div className="font-score text-lg font-bold text-zinc-900 dark:text-white">
                    {h2hSummary.homeWins}
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                    {match.homeShort} Wins
                  </div>
                </div>
                <div>
                  <div className="font-score text-lg font-bold text-zinc-900 dark:text-white">
                    {h2hSummary.draws}
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">Draws</div>
                </div>
                <div>
                  <div className="font-score text-lg font-bold text-zinc-900 dark:text-white">
                    {h2hSummary.awayWins}
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                    {match.awayShort} Wins
                  </div>
                </div>
              </div>
            )}

            {/* Direct Previous Meetings */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Head-to-Head Meetings
              </h4>
              {match.previousMeetings.length === 0 ? (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  No recent head-to-head meetings recorded in this season series.
                </p>
              ) : (
                <ul className="divide-y divide-zinc-100 dark:divide-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
                  {match.previousMeetings.map((pm) => (
                    <li
                      key={pm.id}
                      className="px-3.5 py-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {pm.date} · {pm.competition}
                        </div>
                        <div className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                          {pm.homeTeam} vs {pm.awayTeam}
                        </div>
                      </div>
                      <div className="font-score text-sm font-bold text-zinc-900 dark:text-white shrink-0">
                        {pm.homeScore} - {pm.awayScore}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Recent Form (Last 5 Games for each team) */}
            {(match.homeRecentGames?.length || match.awayRecentGames?.length) ? (
              <div className="space-y-3 pt-1">
                {match.homeRecentGames && match.homeRecentGames.length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                      {match.homeName} · Recent Matches
                    </h4>
                    <ul className="divide-y divide-zinc-100 dark:divide-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
                      {match.homeRecentGames.slice(0, 5).map((g) => (
                        <li
                          key={g.id}
                          className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0 truncate">
                            <span className="text-zinc-500 dark:text-zinc-400 mr-2">
                              {g.date}
                            </span>
                            <span className="font-medium text-zinc-900 dark:text-zinc-100">
                              {g.homeTeam} vs {g.awayTeam}
                            </span>
                          </div>
                          <div className="font-score font-bold text-zinc-900 dark:text-white shrink-0">
                            {g.homeScore}-{g.awayScore}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {match.awayRecentGames && match.awayRecentGames.length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                      {match.awayName} · Recent Matches
                    </h4>
                    <ul className="divide-y divide-zinc-100 dark:divide-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
                      {match.awayRecentGames.slice(0, 5).map((g) => (
                        <li
                          key={g.id}
                          className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0 truncate">
                            <span className="text-zinc-500 dark:text-zinc-400 mr-2">
                              {g.date}
                            </span>
                            <span className="font-medium text-zinc-900 dark:text-zinc-100">
                              {g.homeTeam} vs {g.awayTeam}
                            </span>
                          </div>
                          <div className="font-score font-bold text-zinc-900 dark:text-white shrink-0">
                            {g.homeScore}-{g.awayScore}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
