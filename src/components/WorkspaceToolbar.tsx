import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronRight, Globe, Loader2, Moon, Search, Sun, User, X } from 'lucide-react';
import { SPORT_CATEGORIES } from '../data/sportsCatalog';
import { searchRealPlayers, searchRealTeams } from '../services/sportsApi';
import { ThemeMode } from '../types/auth';
import {
  DateFilter,
  MatchStatus,
  PlayerSearchResult,
  SportId,
  TeamSearchResult,
} from '../types/sports';

export interface CountryOption {
  name: string;
  count: number;
}

interface WorkspaceToolbarProps {
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  selectedSport: SportId;
  onSelectSport: (sport: SportId) => void;
  selectedStatus: 'all' | MatchStatus;
  onSelectStatus: (status: 'all' | MatchStatus) => void;
  selectedDate: DateFilter;
  onSelectDate: (date: DateFilter) => void;
  selectedCountry: string;
  onSelectCountry: (country: string) => void;
  countryOptions: CountryOption[];
  searchQuery: string;
  onChangeSearch: (query: string) => void;
  sportCounts: Record<string, number>;
  activeTeamName?: string | null;
  onSelectTeam: (team: TeamSearchResult) => void;
  onSelectPlayer: (player: PlayerSearchResult) => void;
  onClearTeam: () => void;
}

export function WorkspaceToolbar({
  theme,
  onChangeTheme,
  selectedSport,
  onSelectSport,
  selectedStatus,
  onSelectStatus,
  selectedDate,
  onSelectDate,
  selectedCountry,
  onSelectCountry,
  countryOptions,
  searchQuery,
  onChangeSearch,
  sportCounts,
  activeTeamName,
  onSelectTeam,
  onSelectPlayer,
  onClearTeam,
}: WorkspaceToolbarProps) {
  const [teamResults, setTeamResults] = useState<TeamSearchResult[]>([]);
  const [playerResults, setPlayerResults] = useState<PlayerSearchResult[]>([]);
  const [isSearchingTeams, setIsSearchingTeams] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(0);
  const searchWrapperRef = useRef<HTMLDivElement>(null);

  const statusOptions: { id: 'all' | MatchStatus; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'live', label: 'Live' },
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'finished', label: 'Finished' },
  ];

  const dateOptions: { id: DateFilter; label: string }[] = [
    { id: 'yesterday', label: 'Yesterday' },
    { id: 'today', label: 'Today' },
    { id: 'tomorrow', label: 'Tomorrow' },
  ];

  // Close team/player dropdown on outside click
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (
        searchWrapperRef.current &&
        !searchWrapperRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  // Debounced live team & player search across real-world leagues
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setTeamResults([]);
      setPlayerResults([]);
      setIsSearchingTeams(false);
      setDropdownOpen(false);
      return;
    }

    const controller = new AbortController();
    setIsSearchingTeams(true);

    const timer = setTimeout(() => {
      Promise.all([
        searchRealTeams(trimmed, controller.signal).catch(() => []),
        searchRealPlayers(trimmed, controller.signal).catch(() => []),
      ])
        .then(([teams, players]) => {
          if (controller.signal.aborted) return;
          setTeamResults(teams);
          setPlayerResults(players);
          setHighlightIndex(0);
          setDropdownOpen(true);
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setIsSearchingTeams(false);
          }
        });
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const pickTeam = (team: TeamSearchResult) => {
    setDropdownOpen(false);
    onSelectTeam(team);
  };

  const pickPlayer = (player: PlayerSearchResult) => {
    setDropdownOpen(false);
    onSelectPlayer(player);
  };

  const totalDropdownCount = teamResults.length + playerResults.length;

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!dropdownOpen || totalDropdownCount === 0) {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIndex((prev) => (prev + 1) % totalDropdownCount);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex((prev) => (prev - 1 + totalDropdownCount) % totalDropdownCount);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightIndex < teamResults.length) {
        const t = teamResults[highlightIndex];
        if (t) pickTeam(t);
      } else {
        const p = playerResults[highlightIndex - teamResults.length];
        if (p) pickPlayer(p);
      }
    } else if (e.key === 'Escape') {
      setDropdownOpen(false);
    }
  };

  return (
    <section className="space-y-5 border-b border-zinc-200 dark:border-zinc-800 pb-5">
      {/* Title + Prominent White/Black Theme Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-white text-balance">
            Live Sports Scoreboard
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Search any team worldwide, check real-time scores, and tap any match for scorers, assists, and formations.
          </p>
        </div>

        {/* White / Black Background Switch */}
        <div
          role="group"
          aria-label="Background color mode"
          className="inline-flex items-center p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 self-start sm:self-auto shrink-0"
        >
          <button
            type="button"
            onClick={() => onChangeTheme('white')}
            aria-pressed={theme === 'white'}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] ${
              theme === 'white'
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
            aria-pressed={theme === 'black'}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] ${
              theme === 'black'
                ? 'bg-black text-white shadow-sm border border-zinc-700'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            <Moon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Black</span>
          </button>
        </div>
      </div>

      {/* Sport Selector Strip */}
      <div
        role="tablist"
        aria-label="Filter by sport"
        className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
      >
        {SPORT_CATEGORIES.map((sport) => {
          const isActive = !activeTeamName && selectedSport === sport.id;
          const count = sportCounts[sport.id] ?? 0;
          return (
            <button
              key={sport.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                if (activeTeamName) onClearTeam();
                onSelectSport(sport.id);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] flex items-center gap-1.5 ${
                isActive
                  ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-black dark:border-white'
                  : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50 dark:bg-zinc-950 dark:text-zinc-300 dark:border-zinc-800 dark:hover:bg-zinc-900'
              }`}
            >
              <span>{sport.label}</span>
              <span
                className={`font-score text-[11px] ${
                  isActive
                    ? 'text-zinc-300 dark:text-zinc-600'
                    : 'text-zinc-400 dark:text-zinc-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Global Team Search + Status + Date Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Search Box with Live Real-Life Team Dropdown */}
        <div ref={searchWrapperRef} className="relative flex-1 max-w-lg">
          <Search
            className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onFocus={() => {
              if (searchQuery.trim().length >= 2) {
                setDropdownOpen(true);
              }
            }}
            onChange={(e) => {
              onChangeSearch(e.target.value);
              if (e.target.value.trim().length >= 2) {
                setDropdownOpen(true);
              }
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search any team or player (e.g. Arsenal, Saka, LeBron)..."
            aria-label="Search any real team, player, or match"
            aria-expanded={dropdownOpen}
            aria-autocomplete="list"
            className="w-full h-10 pl-10 pr-10 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
          {isSearchingTeams ? (
            <Loader2
              className="w-4 h-4 text-emerald-600 dark:text-emerald-400 animate-spin absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
          ) : (
            (searchQuery || activeTeamName) && (
              <button
                type="button"
                onClick={() => {
                  onChangeSearch('');
                  setTeamResults([]);
                  setPlayerResults([]);
                  setDropdownOpen(false);
                  if (activeTeamName) onClearTeam();
                }}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )
          )}

          {/* Global Real-Life Teams & Players Suggestions Dropdown */}
          {dropdownOpen && searchQuery.trim().length >= 2 && (
            <div
              role="listbox"
              aria-label="Matching real-life teams and players"
              className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-xl overflow-hidden"
            >
              <div className="px-3.5 py-2 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 flex items-center justify-between text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                <span>Teams &amp; Players worldwide</span>
                <span>Tap to view matches or profile</span>
              </div>

              {isSearchingTeams && totalDropdownCount === 0 ? (
                <div className="px-4 py-4 text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                  <span>Searching teams &amp; players for &ldquo;{searchQuery.trim()}&rdquo;...</span>
                </div>
              ) : totalDropdownCount === 0 ? (
                <div className="px-4 py-4 text-xs text-zinc-500 dark:text-zinc-400">
                  No teams or players found matching &ldquo;{searchQuery.trim()}&rdquo;. Filtering today&apos;s scoreboard below.
                </div>
              ) : (
                <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-900">
                  {teamResults.length > 0 && (
                    <div className="px-3.5 py-1.5 bg-zinc-50/70 dark:bg-zinc-900/40 text-[11px] font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                      Teams
                    </div>
                  )}
                  {teamResults.map((team, idx) => {
                    const sportLabel =
                      SPORT_CATEGORIES.find((s) => s.id === team.sport)?.shortLabel ||
                      team.sport;
                    const isHighlighted = idx === highlightIndex;
                    return (
                      <button
                        key={`t_${team.espnSport}_${team.espnLeague}_${team.id}`}
                        type="button"
                        role="option"
                        aria-selected={isHighlighted}
                        onMouseEnter={() => setHighlightIndex(idx)}
                        onClick={() => pickTeam(team)}
                        className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                          isHighlighted
                            ? 'bg-emerald-50/80 dark:bg-emerald-950/40'
                            : 'hover:bg-zinc-50 dark:hover:bg-zinc-900'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-10 h-7 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 font-score text-[11px] font-bold text-zinc-700 dark:text-zinc-200 flex items-center justify-center shrink-0">
                            {team.shortName}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-zinc-900 dark:text-white truncate">
                              {team.name}
                            </div>
                            <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                              {sportLabel} · {team.leagueName}
                            </div>
                          </div>
                        </div>
                        <ChevronRight
                          className="w-4 h-4 text-zinc-400 dark:text-zinc-500 shrink-0"
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}

                  {playerResults.length > 0 && (
                    <div className="px-3.5 py-1.5 bg-zinc-50/70 dark:bg-zinc-900/40 text-[11px] font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                      Players
                    </div>
                  )}
                  {playerResults.map((player, pIdx) => {
                    const globalIdx = teamResults.length + pIdx;
                    const isHighlighted = globalIdx === highlightIndex;
                    return (
                      <button
                        key={`p_${player.espnSport}_${player.espnLeague}_${player.id}`}
                        type="button"
                        role="option"
                        aria-selected={isHighlighted}
                        onMouseEnter={() => setHighlightIndex(globalIdx)}
                        onClick={() => pickPlayer(player)}
                        className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                          isHighlighted
                            ? 'bg-emerald-50/80 dark:bg-emerald-950/40'
                            : 'hover:bg-zinc-50 dark:hover:bg-zinc-900'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-10 h-7 rounded-md border border-emerald-500/30 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                            <User className="w-3.5 h-3.5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-zinc-900 dark:text-white truncate">
                              {player.name}
                            </div>
                            <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                              {player.teamName} · {player.leagueName}
                            </div>
                          </div>
                        </div>
                        <ChevronRight
                          className="w-4 h-4 text-zinc-400 dark:text-zinc-500 shrink-0"
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Country Filter */}
          {!activeTeamName && (
            <div className="relative flex items-center">
              <Globe
                className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <select
                value={selectedCountry}
                onChange={(e) => onSelectCountry(e.target.value)}
                aria-label="Filter matches by country"
                className="h-9 pl-8 pr-7 text-xs font-semibold rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
              >
                <option value="all">
                  All Countries ({countryOptions.reduce((sum, c) => sum + c.count, 0)})
                </option>
                {countryOptions.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.count})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Status Filter */}
          <div
            role="group"
            aria-label="Match status filter"
            className="inline-flex items-center p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
          >
            {statusOptions.map((opt) => {
              const isActive = selectedStatus === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectStatus(opt.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-white dark:bg-black text-zinc-900 dark:text-white shadow-sm'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Date Selector */}
          <div
            role="group"
            aria-label="Match date filter"
            className="inline-flex items-center p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
          >
            {dateOptions.map((opt) => {
              const isActive = !activeTeamName && selectedDate === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    if (activeTeamName) onClearTeam();
                    onSelectDate(opt.id);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-white dark:bg-black text-zinc-900 dark:text-white shadow-sm'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
