export type SportId =
  | 'all'
  | 'football'
  | 'basketball'
  | 'tennis'
  | 'cricket'
  | 'american_football'
  | 'baseball'
  | 'hockey'
  | 'motorsport';

export type MatchStatus = 'live' | 'upcoming' | 'finished';

export type DateFilter = 'yesterday' | 'today' | 'tomorrow';

export interface SportCategory {
  id: SportId;
  label: string;
  shortLabel: string;
  scoreHint: string;
}

export interface MatchEvent {
  id: string;
  time: string;
  team: 'home' | 'away' | 'neutral';
  kind: 'score' | 'missed_chance' | 'highlight' | 'warning' | 'info';
  text: string;
  scorer?: string;
  assist?: string;
  chanceLabel?: string;
}

export interface GoalAlert {
  id: string;
  matchId: string;
  kind: 'goal' | 'missed_chance';
  title: string;
  subtitle: string;
  timeLabel: string;
  match: MatchItem;
  createdAt: number;
}

export interface MatchStat {
  label: string;
  homeValue: number | string;
  awayValue: number | string;
  homePercent?: number;
}

export interface PeriodScore {
  label: string;
  home: string | number;
  away: string | number;
}

export interface PlayerLineupEntry {
  athleteId?: string;
  number: string | number;
  name: string;
  position: string;
  starter?: boolean;
  statPrimary?: string;
  statSecondary?: string;
  rating?: string;
  row?: number;
  col?: number;
}

export interface TeamFormation {
  formationName: string;
  coach?: string;
  players: PlayerLineupEntry[];
}

export interface PreviousMeeting {
  id: string;
  date: string;
  competition: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: string | number;
  awayScore: string | number;
  resultTag?: string;
}

export interface MatchItem {
  id: string;
  sport: Exclude<SportId, 'all'>;
  espnSport: string;
  espnLeague: string;
  espnEventId: string;
  league: string;
  country: string;
  status: MatchStatus;
  clock: string;
  minuteNumeric?: number;
  dateKey: DateFilter;
  homeName: string;
  homeShort: string;
  awayName: string;
  awayShort: string;
  homeScore: string | number;
  awayScore: string | number;
  subScoreNote?: string;
  venue: string;
  periods: PeriodScore[];
  events: MatchEvent[];
  stats: MatchStat[];
  homeLineup: TeamFormation;
  awayLineup: TeamFormation;
  previousMeetings: PreviousMeeting[];
  homeRecentGames?: PreviousMeeting[];
  awayRecentGames?: PreviousMeeting[];
  summaryLoaded?: boolean;
  beginnerGuide: string;
}

export interface TeamSearchResult {
  id: string;
  name: string;
  shortName: string;
  sport: Exclude<SportId, 'all'>;
  espnSport: string;
  espnLeague: string;
  leagueName: string;
  label: string;
}

export interface TeamProfileSummary {
  id: string;
  name: string;
  shortName: string;
  sport: Exclude<SportId, 'all'>;
  espnSport: string;
  espnLeague: string;
  leagueName: string;
  recordSummary: string;
  standingSummary: string;
}

export interface TeamScheduleResponse {
  team: TeamProfileSummary;
  matches: MatchItem[];
}

export interface PlayerSearchResult {
  id: string;
  name: string;
  shortName: string;
  sport: Exclude<SportId, 'all'>;
  espnSport: string;
  espnLeague: string;
  leagueName: string;
  teamName: string;
  label: string;
}

export interface PlayerSeasonStat {
  label: string;
  shortLabel: string;
  value: string;
  rank?: string;
}

export interface PlayerCompetitionSplit {
  competition: string;
  stats: { label: string; value: string }[];
}

export interface PlayerRecentGame {
  id: string;
  date: string;
  opponent: string;
  atVs: string;
  score: string;
  result?: string;
  competition: string;
  statSummary: string;
}

export interface PlayerProfile {
  id: string;
  name: string;
  shortName: string;
  jersey: string;
  position: string;
  teamName: string;
  leagueName: string;
  sport: Exclude<SportId, 'all'>;
  espnSport: string;
  espnLeague: string;
  age?: number;
  dateOfBirth?: string;
  height?: string;
  weight?: string;
  citizenship?: string;
  birthPlace?: string;
  seasonTitle: string;
  seasonStats: PlayerSeasonStat[];
  competitionSplits: PlayerCompetitionSplit[];
  recentGames: PlayerRecentGame[];
}


