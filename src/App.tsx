import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  ArrowLeft,
  Bell,
  Calendar,
  ChevronRight,
  Flame,
  RefreshCw,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { auth } from './lib/firebase';
import { SPORT_CATEGORIES } from './data/sportsCatalog';
import {
  fetchLiveScores,
  fetchMatchDetails,
  fetchPlayerProfile,
  fetchTeamSchedule,
  searchRealPlayers,
} from './services/sportsApi';
import { playChanceBeep, playGoalBeep, unlockAudio } from './services/sound';
import {
  createUserProfile,
  getUserProfile,
  pinFavoriteMatch,
  subscribeFavoriteMatches,
  unpinFavoriteMatch,
  updateUserPreferences,
} from './services/userStore';
import { ThemeMode, UserProfile } from './types/auth';
import {
  DateFilter,
  GoalAlert,
  MatchItem,
  MatchStatus,
  PlayerProfile,
  PlayerSearchResult,
  SportId,
  TeamProfileSummary,
  TeamSearchResult,
} from './types/sports';
import { Header, NavSection } from './components/Header';
import { WorkspaceToolbar } from './components/WorkspaceToolbar';
import { MatchRow } from './components/MatchRow';
import {
  MatchDetailPanel,
  SelectedPlayerRequest,
} from './components/MatchDetailPanel';
import {
  PlayerMatchContext,
  PlayerProfileModal,
} from './components/PlayerProfileModal';
import { GoalAlertToast } from './components/GoalAlertToast';
import { AuthModal } from './components/AuthModal';
import { AccountModal } from './components/AccountModal';
import { SofaFlashLogo } from './components/SofaFlashLogo';

interface ActiveTeamState {
  team: TeamProfileSummary;
  matches: MatchItem[];
  isLoading: boolean;
  error: string | null;
}

const LOCAL_THEME_KEY = 'sofaflash_theme_v1';
const LOCAL_FAVS_KEY = 'sofaflash_guest_favs_v1';
const LOCAL_SOUND_KEY = 'sofaflash_sound_v1';

function getInitialSoundEnabled(): boolean {
  try {
    return localStorage.getItem(LOCAL_SOUND_KEY) !== 'false';
  } catch {
    return true;
  }
}

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(LOCAL_THEME_KEY);
    return saved === 'black' ? 'black' : 'white';
  } catch {
    return 'white';
  }
}

function getInitialGuestFavorites(): string[] {
  try {
    const raw = localStorage.getItem(LOCAL_FAVS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [matchesByDate, setMatchesByDate] = useState<Record<DateFilter, MatchItem[]>>({
    yesterday: [],
    today: [],
    tomorrow: [],
  });
  const [isLoadingScores, setIsLoadingScores] = useState(true);
  const [scoresError, setScoresError] = useState<string | null>(null);
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState<string>('');
  const [flashingMatchIds, setFlashingMatchIds] = useState<Record<string, boolean>>({});
  const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null);
  const loadedDetailsRef = useRef<Record<string, Partial<MatchItem>>>({});

  // Navigation & Filters
  const [activeSection, setActiveSection] = useState<NavSection>('scores');
  const [selectedSport, setSelectedSport] = useState<SportId>('all');
  const [selectedStatus, setSelectedStatus] = useState<'all' | MatchStatus>('all');
  const [selectedDate, setSelectedDate] = useState<DateFilter>('today');
  const [selectedCountry, setSelectedCountry] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected Match for Detail Panel
  const [selectedMatchId, setSelectedMatchId] = useState<string>('');
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  // Global Real-Life Team View
  const [activeTeam, setActiveTeam] = useState<ActiveTeamState | null>(null);

  // Live Goal & Missed-Chance Alerts + Sound Beep
  const [soundEnabled, setSoundEnabled] = useState<boolean>(getInitialSoundEnabled);
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const [alerts, setAlerts] = useState<GoalAlert[]>([]);
  const [toastAlerts, setToastAlerts] = useState<GoalAlert[]>([]);
  const [alertsMenuOpen, setAlertsMenuOpen] = useState(false);
  const alertsMenuRef = useRef<HTMLDivElement>(null);
  const seenLiveEventsRef = useRef<Record<string, Set<string>>>({});

  // Player Profile Modal State
  const [playerModalOpen, setPlayerModalOpen] = useState(false);
  const [playerProfileLoading, setPlayerProfileLoading] = useState(false);
  const [playerProfileError, setPlayerProfileError] = useState<string | null>(null);
  const [playerProfileData, setPlayerProfileData] = useState<PlayerProfile | null>(null);
  const [playerMatchContext, setPlayerMatchContext] = useState<PlayerMatchContext | null>(null);

  // Auth & Firestore User State
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [pinnedMatchIds, setPinnedMatchIds] = useState<string[]>(getInitialGuestFavorites);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'signup'>('login');
  const [accountModalOpen, setAccountModalOpen] = useState(false);

  // Unlock browser Web Audio on first user interaction & dismiss alerts popover on outside click
  useEffect(() => {
    const handleFirstGesture = () => {
      void unlockAudio();
    };
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        alertsMenuRef.current &&
        !alertsMenuRef.current.contains(e.target as Node)
      ) {
        setAlertsMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleFirstGesture, { once: true });
    window.addEventListener('keydown', handleFirstGesture, { once: true });
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, []);

  const pushAlert = useCallback((alert: GoalAlert) => {
    setAlerts((prev) => [alert, ...prev].slice(0, 20));
    setToastAlerts((prev) => [alert, ...prev].slice(0, 3));
    if (soundEnabledRef.current) {
      if (alert.kind === 'goal') {
        void playGoalBeep();
      } else {
        void playChanceBeep();
      }
    }
    setTimeout(() => {
      setToastAlerts((prev) => prev.filter((a) => a.id !== alert.id));
    }, 8000);
  }, []);

  // Apply White (default) or Black class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'black') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(LOCAL_THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  // Listen to Firebase Auth state & sync Firestore profile + favorites
  useEffect(() => {
    let unsubFavorites: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubFavorites) {
        unsubFavorites();
        unsubFavorites = null;
      }

      if (!firebaseUser) {
        setUserProfile(null);
        setPinnedMatchIds(getInitialGuestFavorites());
        setAuthReady(true);
        return;
      }

      try {
        let profile = await getUserProfile(firebaseUser.uid);
        if (!profile) {
          profile = await createUserProfile(firebaseUser.uid, {
            displayName: firebaseUser.displayName || 'Sports Fan',
            theme,
            favoriteSports: ['football', 'basketball'],
          });
        }
        setUserProfile({
          ...profile,
          email: firebaseUser.email,
          photoURL: firebaseUser.photoURL,
        });
        if (profile.theme === 'black' || profile.theme === 'white') {
          setTheme(profile.theme);
        }

        unsubFavorites = subscribeFavoriteMatches(firebaseUser.uid, (ids) => {
          setPinnedMatchIds(ids);
        });
      } catch (err) {
        console.error('Failed to sync user profile:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return () => {
      unsubAuth();
      if (unsubFavorites) unsubFavorites();
    };
  }, []);

  // Load real live scores for active date
  const loadScores = useCallback(
    async (dateKey: DateFilter, showSpinner: boolean) => {
      if (showSpinner) {
        setIsLoadingScores(true);
      }
      setScoresError(null);
      try {
        const res = await fetchLiveScores(dateKey);
        const pendingScoreAlerts: GoalAlert[] = [];

        setMatchesByDate((prev) => {
          const prevList = prev[dateKey] || [];
          const flashMap: Record<string, boolean> = {};

          const merged = res.matches.map((m) => {
            const old = prevList.find((o) => o.id === m.id);
            const scoreChanged =
              old &&
              (String(old.homeScore) !== String(m.homeScore) ||
                String(old.awayScore) !== String(m.awayScore)) &&
              String(old.homeScore) !== '-' &&
              String(m.homeScore) !== '-';

            if (scoreChanged) {
              flashMap[m.id] = true;
              const homeScored = Number(m.homeScore) > Number(old.homeScore);
              const awayScored = Number(m.awayScore) > Number(old.awayScore);
              const scoringTeam = homeScored
                ? m.homeName
                : awayScored
                ? m.awayName
                : m.homeName;
              const latestGoalEvent = m.events.find((ev) => ev.kind === 'score');
              const scorerNote = latestGoalEvent?.scorer
                ? ` · ${latestGoalEvent.scorer}${
                    latestGoalEvent.assist ? ` (Assist: ${latestGoalEvent.assist})` : ''
                  }`
                : '';

              pendingScoreAlerts.push({
                id: `goal_${m.id}_${m.homeScore}_${m.awayScore}_${Date.now()}`,
                matchId: m.id,
                kind: 'goal',
                title: `${m.homeShort} ${m.homeScore} - ${m.awayScore} ${m.awayShort}`,
                subtitle: `${scoringTeam} scored${scorerNote}`,
                timeLabel: m.clock,
                match: m,
                createdAt: Date.now(),
              });
            }

            const cachedDetails = loadedDetailsRef.current[m.id];
            if (cachedDetails) {
              return {
                ...m,
                ...cachedDetails,
                events:
                  cachedDetails.events && cachedDetails.events.length > 0
                    ? cachedDetails.events
                    : m.events,
              };
            }
            return m;
          });

          if (Object.keys(flashMap).length > 0) {
            setFlashingMatchIds((p) => ({ ...p, ...flashMap }));
            setTimeout(() => {
              setFlashingMatchIds((p) => {
                const next = { ...p };
                Object.keys(flashMap).forEach((id) => delete next[id]);
                return next;
              });
            }, 1500);
          }

          return { ...prev, [dateKey]: merged };
        });

        pendingScoreAlerts.slice(0, 2).forEach((a) => pushAlert(a));

        setLastUpdatedLabel(
          new Date(res.updatedAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        );
      } catch (err) {
        setScoresError(
          err instanceof Error ? err.message : 'Unable to reach live scoreboard.'
        );
      } finally {
        setIsLoadingScores(false);
      }
    },
    [pushAlert]
  );

  // Initial & date-change load + 20s live polling (only when logged in)
  useEffect(() => {
    if (!authReady || !userProfile) return;
    const hasCached = (matchesByDate[selectedDate] || []).length > 0;
    void loadScores(selectedDate, !hasCached);

    const interval = setInterval(() => {
      void loadScores(selectedDate, false);
    }, 20_000);

    return () => clearInterval(interval);
  }, [authReady, userProfile, selectedDate, loadScores]);

  // Preload Tomorrow's real upcoming games once authenticated
  useEffect(() => {
    if (!authReady || !userProfile) return;
    fetchLiveScores('tomorrow')
      .then((res) => {
        setMatchesByDate((prev) =>
          prev.tomorrow.length > 0 ? prev : { ...prev, tomorrow: res.matches }
        );
      })
      .catch(() => {
        // Silent background preload fallback
      });
  }, [authReady, userProfile]);

  const currentMatches = matchesByDate[selectedDate] || [];

  // All loaded matches across dates (for Favorites & cross-date match selection)
  const allLoadedMatches = useMemo(() => {
    const map = new Map<string, MatchItem>();
    (['today', 'yesterday', 'tomorrow'] as DateFilter[]).forEach((dk) => {
      (matchesByDate[dk] || []).forEach((m) => map.set(m.id, m));
    });
    return Array.from(map.values());
  }, [matchesByDate]);

  // Fetch deep summary (scorers, assists, missed chances, players, formation, previous meetings)
  const activePool = activeTeam
    ? activeTeam.matches
    : activeSection === 'favorites'
    ? allLoadedMatches
    : currentMatches;
  const selectedMatch = useMemo(
    () =>
      activePool.find((m) => m.id === selectedMatchId) ||
      allLoadedMatches.find((m) => m.id === selectedMatchId) ||
      activePool[0] ||
      null,
    [activePool, allLoadedMatches, selectedMatchId]
  );

  useEffect(() => {
    if (!selectedMatch) return;
    if (selectedMatch.summaryLoaded && selectedMatch.status !== 'live') return;

    let cancelled = false;
    setLoadingDetailId(selectedMatch.id);

    fetchMatchDetails(selectedMatch)
      .then((details) => {
        if (cancelled) return;
        loadedDetailsRef.current[selectedMatch.id] = details;

        // Detect brand-new live goal or missed chance events on the watched live match
        if (selectedMatch.status === 'live' && Array.isArray(details.events)) {
          const existingSet = seenLiveEventsRef.current[selectedMatch.id];
          if (!existingSet) {
            seenLiveEventsRef.current[selectedMatch.id] = new Set(
              details.events.map((e) => e.id)
            );
          } else {
            const newEvents = details.events.filter((e) => !existingSet.has(e.id));
            newEvents.forEach((e) => existingSet.add(e.id));
            const notable = newEvents.find(
              (e) => e.kind === 'score' || e.kind === 'missed_chance'
            );
            if (notable) {
              pushAlert({
                id: `ev_${selectedMatch.id}_${notable.id}_${Date.now()}`,
                matchId: selectedMatch.id,
                kind: notable.kind === 'score' ? 'goal' : 'missed_chance',
                title: `${selectedMatch.homeShort} ${selectedMatch.homeScore} - ${selectedMatch.awayScore} ${selectedMatch.awayShort}`,
                subtitle: notable.scorer
                  ? `${notable.chanceLabel || 'Goal'} · ${notable.scorer}${
                      notable.assist ? ` (Assist: ${notable.assist})` : ''
                    }`
                  : notable.text,
                timeLabel: notable.time || selectedMatch.clock,
                match: selectedMatch,
                createdAt: Date.now(),
              });
            }
          }
        }

        const mergeIntoList = (list: MatchItem[]) =>
          list.map((m) => {
            if (m.id !== selectedMatch.id) return m;
            return {
              ...m,
              ...details,
              events:
                details.events && details.events.length > 0
                  ? details.events
                  : m.events,
              homeLineup:
                details.homeLineup && details.homeLineup.players.length > 0
                  ? details.homeLineup
                  : m.homeLineup,
              awayLineup:
                details.awayLineup && details.awayLineup.players.length > 0
                  ? details.awayLineup
                  : m.awayLineup,
              summaryLoaded: true,
            };
          });

        setMatchesByDate((prev) => ({
          ...prev,
          [selectedMatch.dateKey]: mergeIntoList(prev[selectedMatch.dateKey] || []),
        }));

        setActiveTeam((prev) =>
          prev
            ? {
                ...prev,
                matches: mergeIntoList(prev.matches),
              }
            : null
        );
      })
      .catch(() => {
        // Keep scoreboard data gracefully if summary endpoint unavailable
      })
      .finally(() => {
        if (!cancelled) setLoadingDetailId(null);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedMatch?.id, selectedMatch?.homeScore, selectedMatch?.awayScore]);

  const handleChangeTheme = (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    if (userProfile) {
      setUserProfile((prev) => (prev ? { ...prev, theme: nextTheme } : prev));
      void updateUserPreferences(userProfile.uid, { theme: nextTheme });
    }
  };

  const handleSelectNavSection = (section: NavSection) => {
    setActiveTeam(null);
    setActiveSection(section);
    if (section === 'live') {
      setSelectedStatus('live');
      setSelectedDate('today');
    } else if (section === 'scores') {
      setSelectedStatus('all');
    } else if (section === 'sports') {
      setSelectedSport('all');
      setSelectedStatus('all');
    }
  };

  const handleSelectTeam = async (teamResult: TeamSearchResult) => {
    setSearchQuery('');
    setSelectedStatus('all');
    setActiveTeam({
      team: {
        id: teamResult.id,
        name: teamResult.name,
        shortName: teamResult.shortName,
        sport: teamResult.sport,
        espnSport: teamResult.espnSport,
        espnLeague: teamResult.espnLeague,
        leagueName: teamResult.leagueName,
        recordSummary: '',
        standingSummary: '',
      },
      matches: [],
      isLoading: true,
      error: null,
    });

    try {
      const data = await fetchTeamSchedule(teamResult);
      const merged = data.matches.map((m) => {
        const cached = loadedDetailsRef.current[m.id];
        return cached
          ? {
              ...m,
              ...cached,
              events:
                cached.events && cached.events.length > 0 ? cached.events : m.events,
            }
          : m;
      });
      setActiveTeam({
        team: data.team,
        matches: merged,
        isLoading: false,
        error: null,
      });
      if (merged.length > 0) {
        setSelectedMatchId(merged[0].id);
      }
    } catch (err) {
      setActiveTeam((prev) =>
        prev
          ? {
              ...prev,
              isLoading: false,
              error:
                err instanceof Error
                  ? err.message
                  : 'Could not load matches for this team.',
            }
          : null
      );
    }
  };

  const handleClearTeam = () => {
    setActiveTeam(null);
    setSearchQuery('');
  };

  const handleTogglePin = async (match: MatchItem) => {
    const isCurrentlyPinned = pinnedMatchIds.includes(match.id);
    if (userProfile) {
      if (isCurrentlyPinned) {
        await unpinFavoriteMatch(userProfile.uid, match.id);
      } else {
        await pinFavoriteMatch(userProfile.uid, match);
      }
      return;
    }

    const next = isCurrentlyPinned
      ? pinnedMatchIds.filter((id) => id !== match.id)
      : [...pinnedMatchIds, match.id];
    setPinnedMatchIds(next);
    try {
      localStorage.setItem(LOCAL_FAVS_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const sportCounts = useMemo(() => {
    const counts: Record<string, number> = { all: 0 };
    const source = activeSection === 'favorites' ? allLoadedMatches : currentMatches;
    source.forEach((m) => {
      if (activeSection === 'favorites' && !pinnedMatchIds.includes(m.id)) return;
      if (selectedStatus !== 'all' && m.status !== selectedStatus) return;
      counts.all += 1;
      counts[m.sport] = (counts[m.sport] ?? 0) + 1;
    });
    return counts;
  }, [activeSection, allLoadedMatches, currentMatches, pinnedMatchIds, selectedStatus]);

  const liveCount = useMemo(
    () => (matchesByDate.today || []).filter((m) => m.status === 'live').length,
    [matchesByDate.today]
  );

  const countryOptions = useMemo(() => {
    const counts = new Map<string, number>();
    const source = activeSection === 'favorites' ? allLoadedMatches : currentMatches;
    source.forEach((m) => {
      if (activeSection === 'favorites' && !pinnedMatchIds.includes(m.id)) return;
      if (selectedSport !== 'all' && m.sport !== selectedSport) return;
      if (selectedStatus !== 'all' && m.status !== selectedStatus) return;
      const country = m.country || 'International';
      counts.set(country, (counts.get(country) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [activeSection, allLoadedMatches, currentMatches, pinnedMatchIds, selectedSport, selectedStatus]);

  useEffect(() => {
    if (
      selectedCountry !== 'all' &&
      countryOptions.length > 0 &&
      !countryOptions.some((c) => c.name === selectedCountry)
    ) {
      setSelectedCountry('all');
    }
  }, [countryOptions, selectedCountry]);

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const source = activeSection === 'favorites' ? allLoadedMatches : currentMatches;
    return source.filter((m) => {
      if (activeSection === 'favorites' && !pinnedMatchIds.includes(m.id)) {
        return false;
      }
      if (selectedSport !== 'all' && m.sport !== selectedSport) {
        return false;
      }
      if (selectedStatus !== 'all' && m.status !== selectedStatus) {
        return false;
      }
      if (selectedCountry !== 'all' && m.country !== selectedCountry) {
        return false;
      }
      if (q) {
        const sportLabel =
          SPORT_CATEGORIES.find((s) => s.id === m.sport)?.label.toLowerCase() ?? '';
        const haystack = `${m.homeName} ${m.awayName} ${m.league} ${m.country} ${sportLabel}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    activeSection,
    allLoadedMatches,
    currentMatches,
    pinnedMatchIds,
    selectedSport,
    selectedStatus,
    selectedCountry,
    searchQuery,
  ]);

  const groupedMatches = useMemo(() => {
    const groups: {
      key: string;
      sportLabel: string;
      league: string;
      country: string;
      items: MatchItem[];
    }[] = [];
    const map = new Map<string, number>();

    filteredMatches.forEach((m) => {
      const sportLabel =
        SPORT_CATEGORIES.find((s) => s.id === m.sport)?.label || m.sport;
      const key = `${m.sport}__${m.league}`;
      const existingIdx = map.get(key);
      if (existingIdx !== undefined) {
        groups[existingIdx].items.push(m);
      } else {
        map.set(key, groups.length);
        groups.push({
          key,
          sportLabel,
          league: m.league,
          country: m.country,
          items: [m],
        });
      }
    });

    return groups;
  }, [filteredMatches]);

  const groupedTeamMatches = useMemo(() => {
    if (!activeTeam) return [];
    const filtered = activeTeam.matches.filter(
      (m) => selectedStatus === 'all' || m.status === selectedStatus
    );
    const liveOrUpcoming = filtered.filter(
      (m) => m.status === 'live' || m.status === 'upcoming'
    );
    const finished = filtered.filter((m) => m.status === 'finished');

    const sections: { key: string; title: string; items: MatchItem[] }[] = [];
    if (liveOrUpcoming.length > 0) {
      sections.push({
        key: 'team_upcoming',
        title: 'Live & Upcoming Fixtures',
        items: liveOrUpcoming,
      });
    }
    if (finished.length > 0) {
      sections.push({
        key: 'team_finished',
        title: 'Recent Results',
        items: finished,
      });
    }
    return sections;
  }, [activeTeam, selectedStatus]);

  const featuredTomorrowMatches = useMemo(() => {
    const tomorrowList = matchesByDate.tomorrow || [];
    const bySport =
      selectedSport === 'all'
        ? tomorrowList
        : tomorrowList.filter((m) => m.sport === selectedSport);
    const marqueeLeagues = new Set([
      'Premier League',
      'UEFA Champions League',
      'La Liga',
      'NBA',
      'NFL',
      'NHL',
      'Serie A',
      'Bundesliga',
    ]);
    return [...bySport]
      .sort((a, b) => {
        const aTop = marqueeLeagues.has(a.league) ? 0 : 1;
        const bTop = marqueeLeagues.has(b.league) ? 0 : 1;
        return aTop - bTop;
      })
      .slice(0, 6);
  }, [matchesByDate.tomorrow, selectedSport]);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    try {
      localStorage.setItem(LOCAL_SOUND_KEY, String(next));
    } catch {
      // Ignore
    }
    if (next) {
      void playGoalBeep();
    }
  };

  const handleTriggerSampleGoalAlert = () => {
    const liveOrFirst =
      currentMatches.find((m) => m.status === 'live') ||
      currentMatches[0] ||
      allLoadedMatches[0];
    if (!liveOrFirst) return;
    const goalEv = liveOrFirst.events.find((e) => e.kind === 'score');
    pushAlert({
      id: `test_goal_${Date.now()}`,
      matchId: liveOrFirst.id,
      kind: 'goal',
      title: `${liveOrFirst.homeShort} ${liveOrFirst.homeScore} - ${liveOrFirst.awayScore} ${liveOrFirst.awayShort}`,
      subtitle: goalEv?.scorer
        ? `${liveOrFirst.homeName} goal · ${goalEv.scorer}${
            goalEv.assist ? ` (Assist: ${goalEv.assist})` : ''
          }`
        : `Goal alert active for ${liveOrFirst.homeName} vs ${liveOrFirst.awayName}`,
      timeLabel: liveOrFirst.clock,
      match: liveOrFirst,
      createdAt: Date.now(),
    });
  };

  const handleSelectPlayerFromSearch = async (player: PlayerSearchResult) => {
    setSearchQuery('');
    setPlayerModalOpen(true);
    setPlayerProfileLoading(true);
    setPlayerProfileError(null);
    setPlayerProfileData(null);
    setPlayerMatchContext({
      playerName: player.name,
      teamName: player.teamName,
    });

    try {
      const profile = await fetchPlayerProfile(
        player.espnSport,
        player.espnLeague,
        player.id
      );
      setPlayerProfileData(profile);
    } catch (err) {
      setPlayerProfileError(
        err instanceof Error ? err.message : 'Unable to load player profile.'
      );
    } finally {
      setPlayerProfileLoading(false);
    }
  };

  const handleSelectPlayerFromMatch = async (req: SelectedPlayerRequest) => {
    setPlayerModalOpen(true);
    setPlayerProfileLoading(true);
    setPlayerProfileError(null);
    setPlayerProfileData(null);
    setPlayerMatchContext({
      playerName: req.name,
      teamName: req.teamName,
      jersey: req.jersey,
      position: req.position,
      statPrimary: req.statPrimary,
      statSecondary: req.statSecondary,
    });

    try {
      let targetId = req.athleteId;
      let targetSport = req.espnSport;
      let targetLeague = req.espnLeague;

      if (!targetId && req.name) {
        const matches = await searchRealPlayers(req.name);
        const best =
          matches.find((m) => m.espnSport === req.espnSport) || matches[0];
        if (best) {
          targetId = best.id;
          targetSport = best.espnSport;
          targetLeague = best.espnLeague;
        }
      }

      if (!targetId) {
        setPlayerProfileError(
          `Detailed season profile is unavailable for ${req.name}.`
        );
        return;
      }

      const profile = await fetchPlayerProfile(
        targetSport,
        targetLeague,
        targetId
      );
      setPlayerProfileData(profile);
    } catch (err) {
      setPlayerProfileError(
        err instanceof Error ? err.message : 'Unable to load player profile.'
      );
    } finally {
      setPlayerProfileLoading(false);
    }
  };

  const handleSelectMatch = (match: MatchItem) => {
    setSelectedMatchId(match.id);
    if (window.innerWidth < 1024) {
      setMobileDetailOpen(true);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-white dark:bg-black text-zinc-900 dark:text-zinc-100 flex flex-col items-center justify-center p-6 gap-4 transition-colors duration-150">
        <div className="p-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 shadow-sm">
          <SofaFlashLogo size={52} />
        </div>
        <div className="font-display text-2xl font-extrabold tracking-tight">
          Sofa<span className="text-emerald-600 dark:text-emerald-400">Flash</span>
        </div>
        <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
          Checking your account session...
        </p>
      </div>
    );
  }

  if (!userProfile) {
    return (
      <AuthModal
        isOpen={true}
        variant="gate"
        initialTab={authModalTab}
        currentTheme={theme}
        onChangeTheme={handleChangeTheme}
        onClose={() => {}}
        onAuthenticated={(profile) => {
          setUserProfile(profile);
          if (profile.theme === 'black' || profile.theme === 'white') {
            setTheme(profile.theme);
          }
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-black text-zinc-900 dark:text-zinc-100 flex flex-col transition-colors duration-150">
      <Header
        activeSection={activeSection}
        onSelectSection={handleSelectNavSection}
        userProfile={userProfile}
        favoritesCount={pinnedMatchIds.length}
        liveCount={liveCount}
        onOpenAuth={(tab) => {
          setAuthModalTab(tab);
          setAuthModalOpen(true);
        }}
        onOpenAccount={() => setAccountModalOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-12 space-y-6">
        <WorkspaceToolbar
          theme={theme}
          onChangeTheme={handleChangeTheme}
          selectedSport={selectedSport}
          onSelectSport={setSelectedSport}
          selectedStatus={selectedStatus}
          onSelectStatus={setSelectedStatus}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          selectedCountry={selectedCountry}
          onSelectCountry={setSelectedCountry}
          countryOptions={countryOptions}
          searchQuery={searchQuery}
          onChangeSearch={setSearchQuery}
          sportCounts={sportCounts}
          activeTeamName={activeTeam?.team.name || null}
          onSelectTeam={handleSelectTeam}
          onSelectPlayer={handleSelectPlayerFromSearch}
          onClearTeam={handleClearTeam}
        />

        {/* Real-Time Sync Bar + Goal Beep & Alerts */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400">
          <div>
            {lastUpdatedLabel
              ? `Real-time scoreboard updated at ${lastUpdatedLabel}`
              : 'Connecting to live sports feeds...'}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Goal Sound Beep Toggle */}
            <button
              type="button"
              onClick={handleToggleSound}
              aria-pressed={soundEnabled}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                soundEnabled
                  ? 'border-emerald-600/40 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400'
                  : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-black text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{soundEnabled ? 'Goal Beep: On' : 'Goal Beep: Off'}</span>
            </button>

            {/* Alerts History & Test Beep Dropdown */}
            <div ref={alertsMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setAlertsMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 text-zinc-800 dark:text-zinc-200 font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Alerts ({alerts.length})</span>
              </button>

              {alertsMenuOpen && (
                <div className="absolute right-0 top-[calc(100%+6px)] z-30 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-xl overflow-hidden">
                  <div className="px-3.5 py-2.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 flex items-center justify-between gap-2">
                    <span className="font-semibold text-zinc-900 dark:text-white">
                      Goal &amp; Chance Alerts
                    </span>
                    <button
                      type="button"
                      onClick={handleTriggerSampleGoalAlert}
                      className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      Test goal beep
                    </button>
                  </div>
                  {alerts.length === 0 ? (
                    <div className="p-4 text-xs text-zinc-500 dark:text-zinc-400 space-y-2">
                      <p>
                        Whenever a live match score changes or a watched game records a goal or missed chance, SofaFlash beeps and notifies you here.
                      </p>
                    </div>
                  ) : (
                    <ul className="max-h-72 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-900">
                      {alerts.map((al) => (
                        <li key={al.id}>
                          <button
                            type="button"
                            onClick={() => {
                              handleSelectMatch(al.match);
                              setAlertsMenuOpen(false);
                            }}
                            className="w-full px-3.5 py-2.5 text-left hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors cursor-pointer space-y-0.5"
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                              <span
                                className={
                                  al.kind === 'goal'
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-amber-700 dark:text-amber-400'
                                }
                              >
                                {al.kind === 'goal' ? 'GOAL / SCORE' : 'MISSED CHANCE'}
                              </span>
                              <span className="font-score text-zinc-400">{al.timeLabel}</span>
                            </div>
                            <div className="text-xs font-semibold text-zinc-900 dark:text-white truncate">
                              {al.title}
                            </div>
                            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                              {al.subtitle}
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => void loadScores(selectedDate, true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 text-zinc-800 dark:text-zinc-200 font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoadingScores ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh scores</span>
            </button>
          </div>
        </div>

        {/* Featured Future / Tomorrow Matches Strip */}
        {!activeTeam &&
          activeSection !== 'favorites' &&
          selectedDate === 'today' &&
          featuredTomorrowMatches.length > 0 && (
            <section
              aria-label="Featured upcoming matches tomorrow"
              className="rounded-2xl p-4 sm:p-5 border border-sky-200/80 dark:border-sky-900/60 bg-sky-50/70 dark:bg-slate-950/80 space-y-3.5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Calendar
                    className="w-4 h-4 text-sky-700 dark:text-sky-400 shrink-0"
                    aria-hidden="true"
                  />
                  <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    Featured Matches · Tomorrow
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDate('tomorrow')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap"
                >
                  <span>
                    See all tomorrow ({(matchesByDate.tomorrow || []).length})
                  </span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {featuredTomorrowMatches.slice(0, 3).map((match) => {
                  const isSelected = selectedMatch?.id === match.id;
                  return (
                    <button
                      key={match.id}
                      type="button"
                      onClick={() => handleSelectMatch(match)}
                      className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer space-y-2 ${
                        isSelected
                          ? 'border-sky-600 dark:border-sky-500 bg-sky-100/80 dark:bg-sky-950/60'
                          : 'border-sky-200/90 dark:border-sky-900/70 bg-white/85 dark:bg-slate-900/75 hover:bg-white dark:hover:bg-slate-900 hover:border-sky-300 dark:hover:border-sky-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-300 truncate">
                          {match.league}
                        </span>
                        <span className="font-score font-semibold text-sky-700 dark:text-sky-300 shrink-0">
                          Tomorrow · {match.clock}
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-6 h-5 rounded border border-sky-200 dark:border-sky-800 bg-sky-100/70 dark:bg-sky-950/60 font-score text-[10px] font-bold text-sky-800 dark:text-sky-300 flex items-center justify-center shrink-0">
                            {match.homeShort.slice(0, 3)}
                          </span>
                          <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {match.homeName}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-6 h-5 rounded border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 font-score text-[10px] font-bold text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                            {match.awayShort.slice(0, 3)}
                          </span>
                          <span className="text-sm font-bold text-slate-700 dark:text-slate-300 truncate">
                            {match.awayName}
                          </span>
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {match.venue}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

        {/* Helpful Sign-up Prompt Banner when browsing Favorites as Guest */}
        {activeSection === 'favorites' && !userProfile && (
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-zinc-700 dark:text-zinc-300">
              Sign up or log in to keep your starred games and sport preferences saved across devices.
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setAuthModalTab('signup');
                  setAuthModalOpen(true);
                }}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                Sign up
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthModalTab('login');
                  setAuthModalOpen(true);
                }}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer whitespace-nowrap"
              >
                Log in
              </button>
            </div>
          </div>
        )}

        {scoresError && (
          <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 flex items-center justify-between gap-4 text-sm text-red-700 dark:text-red-300">
            <span>{scoresError}</span>
            <button
              type="button"
              onClick={() => void loadScores(selectedDate, true)}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* Two-Column Scoreboard + Match Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Team Schedule View OR Grouped Live Scoreboard */}
          <div className="lg:col-span-7 space-y-5">
            {activeTeam ? (
              <>
                {/* Active Team Overview Card */}
                <div className="border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 bg-white dark:bg-black flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 font-score text-sm font-bold text-zinc-900 dark:text-white flex items-center justify-center shrink-0">
                      {activeTeam.team.shortName}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <h2 className="font-display text-lg sm:text-xl font-bold text-zinc-900 dark:text-white truncate">
                        {activeTeam.team.name}
                      </h2>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">
                          {activeTeam.team.leagueName}
                        </span>
                        {activeTeam.team.recordSummary && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-score">
                              Record {activeTeam.team.recordSummary}
                            </span>
                          </>
                        )}
                        {activeTeam.team.standingSummary && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{activeTeam.team.standingSummary}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleClearTeam}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>All scores</span>
                  </button>
                </div>

                {activeTeam.isLoading ? (
                  <div className="border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 space-y-3 bg-white dark:bg-black">
                    <div className="h-12 rounded-lg bg-zinc-100 dark:bg-zinc-900 animate-pulse" />
                    <div className="h-12 rounded-lg bg-zinc-100 dark:bg-zinc-900 animate-pulse" />
                    <div className="h-12 rounded-lg bg-zinc-100 dark:bg-zinc-900 animate-pulse" />
                  </div>
                ) : activeTeam.error ? (
                  <div className="border border-red-200 dark:border-red-900 rounded-2xl p-6 text-center space-y-3 bg-red-50 dark:bg-red-950/30">
                    <p className="text-sm text-red-700 dark:text-red-300">
                      {activeTeam.error}
                    </p>
                    <button
                      type="button"
                      onClick={handleClearTeam}
                      className="px-4 py-2 text-xs font-semibold rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-black cursor-pointer"
                    >
                      Back to scoreboard
                    </button>
                  </div>
                ) : groupedTeamMatches.length === 0 ? (
                  <div className="border border-zinc-200 dark:border-zinc-800 rounded-2xl p-8 text-center space-y-3 bg-white dark:bg-black">
                    <p className="font-display text-base font-bold text-zinc-900 dark:text-white">
                      No matches for this filter
                    </p>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                      Switch the status filter to All to see {activeTeam.team.name}&apos;s upcoming fixtures and recent results.
                    </p>
                  </div>
                ) : (
                  groupedTeamMatches.map((section) => (
                    <section
                      key={section.key}
                      className="border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden bg-white dark:bg-black"
                    >
                      <div className="px-4 py-2.5 bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {section.title}
                        </span>
                        <span className="font-score text-[11px] text-zinc-500 dark:text-zinc-400">
                          {section.items.length} {section.items.length === 1 ? 'match' : 'matches'}
                        </span>
                      </div>
                      <div>
                        {section.items.map((match) => (
                          <MatchRow
                            key={match.id}
                            match={match}
                            isSelected={selectedMatch?.id === match.id}
                            isPinned={pinnedMatchIds.includes(match.id)}
                            isFlashing={Boolean(flashingMatchIds[match.id])}
                            onSelect={handleSelectMatch}
                            onTogglePin={handleTogglePin}
                          />
                        ))}
                      </div>
                    </section>
                  ))
                )}
              </>
            ) : isLoadingScores && currentMatches.length === 0 ? (
              <div className="space-y-4">
                {[1, 2, 3].map((k) => (
                  <div
                    key={k}
                    className="border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden bg-white dark:bg-black"
                  >
                    <div className="h-9 bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800" />
                    <div className="p-4 space-y-3">
                      <div className="h-12 rounded-lg bg-zinc-100 dark:bg-zinc-900 animate-pulse" />
                      <div className="h-12 rounded-lg bg-zinc-100 dark:bg-zinc-900 animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            ) : groupedMatches.length === 0 ? (
              <div className="border border-zinc-200 dark:border-zinc-800 rounded-2xl p-8 text-center space-y-3 bg-white dark:bg-black">
                <p className="font-display text-base font-bold text-zinc-900 dark:text-white">
                  {activeSection === 'favorites'
                    ? 'No saved matches yet'
                    : 'No matches match these filters'}
                </p>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-md mx-auto">
                  {activeSection === 'favorites'
                    ? 'Tap the star icon on any game to pin it here for quick score checking.'
                    : 'Try selecting a team from the search dropdown above, or reset filters to show today’s scoreboard.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('scores');
                    setSelectedSport('all');
                    setSelectedStatus('all');
                    setSelectedDate('today');
                    setSelectedCountry('all');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                >
                  Show today&apos;s scores
                </button>
              </div>
            ) : (
              groupedMatches.map((group) => (
                <section
                  key={group.key}
                  className="border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden bg-white dark:bg-black"
                >
                  <div className="px-4 py-2.5 bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400 truncate">
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {group.sportLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-zinc-800 dark:text-zinc-200">
                        {group.league}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{group.country}</span>
                    </div>
                    <span className="font-score text-[11px] text-zinc-500 dark:text-zinc-400 shrink-0">
                      {group.items.length} {group.items.length === 1 ? 'match' : 'matches'}
                    </span>
                  </div>

                  <div>
                    {group.items.map((match) => (
                      <MatchRow
                        key={match.id}
                        match={match}
                        isSelected={selectedMatch?.id === match.id}
                        isPinned={pinnedMatchIds.includes(match.id)}
                        isFlashing={Boolean(flashingMatchIds[match.id])}
                        onSelect={handleSelectMatch}
                        onTogglePin={handleTogglePin}
                      />
                    ))}
                  </div>
                </section>
              ))
            )}
          </div>

          {/* Right Column: Sticky Match Detail Panel (Desktop) */}
          <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-24">
            <MatchDetailPanel
              match={selectedMatch}
              isPinned={selectedMatch ? pinnedMatchIds.includes(selectedMatch.id) : false}
              isLoadingDetails={Boolean(selectedMatch && loadingDetailId === selectedMatch.id)}
              onTogglePin={handleTogglePin}
              onSelectPlayer={handleSelectPlayerFromMatch}
            />
          </aside>
        </div>
      </main>

      {/* Mobile Bottom Tab Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-white/95 dark:bg-black/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-4"
      >
        <button
          type="button"
          onClick={() => handleSelectNavSection('scores')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
            activeSection === 'scores'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          <Trophy className="w-4 h-4" aria-hidden="true" />
          <span>Scores</span>
        </button>
        <button
          type="button"
          onClick={() => handleSelectNavSection('live')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
            activeSection === 'live'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          <Flame className="w-4 h-4" aria-hidden="true" />
          <span>Live ({liveCount})</span>
        </button>
        <button
          type="button"
          onClick={() => handleSelectNavSection('sports')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
            activeSection === 'sports'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          <span className="font-score text-xs font-bold">8</span>
          <span>Sports</span>
        </button>
        <button
          type="button"
          onClick={() => handleSelectNavSection('favorites')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
            activeSection === 'favorites'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          <Star className="w-4 h-4" aria-hidden="true" />
          <span>Saved ({pinnedMatchIds.length})</span>
        </button>
      </nav>

      {/* Mobile Match Details Sheet */}
      {mobileDetailOpen && selectedMatch && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-zinc-950">
            <MatchDetailPanel
              match={selectedMatch}
              isPinned={pinnedMatchIds.includes(selectedMatch.id)}
              isLoadingDetails={loadingDetailId === selectedMatch.id}
              onTogglePin={handleTogglePin}
              onSelectPlayer={handleSelectPlayerFromMatch}
              onCloseMobile={() => setMobileDetailOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Quiet Footer */}
      <footer className="hidden md:block border-t border-zinc-200 dark:border-zinc-800 py-6 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-zinc-900 dark:text-zinc-100">
              SofaFlash
            </span>
            <span aria-hidden="true">·</span>
            <span>Real-Time Multi-Sport Live Scoreboard</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => handleChangeTheme(theme === 'white' ? 'black' : 'white')}
              className="hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Switch to {theme === 'white' ? 'Black' : 'White'} background
            </button>
          </div>
        </div>
      </footer>

      {/* Live Goal & Missed-Chance Notification Toast */}
      <GoalAlertToast
        alerts={toastAlerts}
        onDismiss={(id) =>
          setToastAlerts((prev) => prev.filter((a) => a.id !== id))
        }
        onSelectMatch={handleSelectMatch}
      />

      {/* Real-Life Player Profile Modal */}
      <PlayerProfileModal
        isOpen={playerModalOpen}
        isLoading={playerProfileLoading}
        error={playerProfileError}
        profile={playerProfileData}
        matchContext={playerMatchContext}
        onClose={() => setPlayerModalOpen(false)}
      />

      {/* Auth & Account Modals */}
      <AuthModal
        isOpen={authModalOpen}
        initialTab={authModalTab}
        currentTheme={theme}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(profile) => {
          setUserProfile(profile);
          if (profile.theme === 'black' || profile.theme === 'white') {
            setTheme(profile.theme);
          }
        }}
      />

      <AccountModal
        isOpen={accountModalOpen}
        profile={userProfile}
        currentTheme={theme}
        onChangeTheme={handleChangeTheme}
        onProfileUpdated={(updated) => setUserProfile(updated)}
        onSignedOut={() => {
          setUserProfile(null);
          setPinnedMatchIds(getInitialGuestFavorites());
        }}
        onClose={() => setAccountModalOpen(false)}
      />
    </div>
  );
}
