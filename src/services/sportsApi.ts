import {
  DateFilter,
  MatchItem,
  PlayerProfile,
  PlayerSearchResult,
  TeamScheduleResponse,
  TeamSearchResult,
} from '../types/sports';

export interface ScoresResponse {
  date: DateFilter;
  updatedAt: string;
  matches: MatchItem[];
}

function getLocalTodayYYYYMMDD(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

export async function fetchLiveScores(date: DateFilter): Promise<ScoresResponse> {
  const clientToday = getLocalTodayYYYYMMDD();
  const res = await fetch(
    `/api/scores?date=${encodeURIComponent(date)}&sport=all&clientToday=${encodeURIComponent(
      clientToday
    )}`
  );
  if (!res.ok) {
    throw new Error('Could not load live sports scores.');
  }
  return res.json();
}

export async function fetchMatchDetails(match: MatchItem): Promise<Partial<MatchItem>> {
  const res = await fetch(
    `/api/match/${encodeURIComponent(match.espnSport)}/${encodeURIComponent(
      match.espnLeague
    )}/${encodeURIComponent(match.espnEventId)}`
  );
  if (!res.ok) {
    throw new Error('Could not load match details.');
  }
  return res.json();
}

export async function searchRealTeams(
  query: string,
  signal?: AbortSignal
): Promise<TeamSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const res = await fetch(
    `/api/teams/search?q=${encodeURIComponent(trimmed)}`,
    { signal }
  );
  if (!res.ok) {
    throw new Error('Could not search teams.');
  }
  const data = await res.json();
  return Array.isArray(data.teams) ? data.teams : [];
}

export async function fetchTeamSchedule(
  team: Pick<TeamSearchResult, 'espnSport' | 'espnLeague' | 'id'>
): Promise<TeamScheduleResponse> {
  const res = await fetch(
    `/api/teams/${encodeURIComponent(team.espnSport)}/${encodeURIComponent(
      team.espnLeague
    )}/${encodeURIComponent(team.id)}/schedule`
  );
  if (!res.ok) {
    throw new Error('Could not load team schedule.');
  }
  return res.json();
}

export async function searchRealPlayers(
  query: string,
  signal?: AbortSignal
): Promise<PlayerSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const res = await fetch(
    `/api/players/search?q=${encodeURIComponent(trimmed)}`,
    { signal }
  );
  if (!res.ok) {
    throw new Error('Could not search players.');
  }
  const data = await res.json();
  return Array.isArray(data.players) ? data.players : [];
}

export async function fetchPlayerProfile(
  espnSport: string,
  espnLeague: string,
  playerId: string
): Promise<PlayerProfile> {
  const res = await fetch(
    `/api/players/${encodeURIComponent(espnSport)}/${encodeURIComponent(
      espnLeague
    )}/${encodeURIComponent(playerId)}`
  );
  if (!res.ok) {
    throw new Error('Could not load player profile.');
  }
  return res.json();
}
