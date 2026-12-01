import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface CacheEntry<T> {
  expiresAt: number;
  data: T;
}

const scoreCache = new Map<string, CacheEntry<unknown>>();
const summaryCache = new Map<string, CacheEntry<unknown>>();
const teamSearchCache = new Map<string, CacheEntry<unknown>>();
const teamScheduleCache = new Map<string, CacheEntry<unknown>>();
const playerSearchCache = new Map<string, CacheEntry<unknown>>();
const playerProfileCache = new Map<string, CacheEntry<unknown>>();

const SCORE_TTL_MS = 20_000;
const SUMMARY_TTL_MS = 25_000;
const TEAM_SEARCH_TTL_MS = 60_000;
const TEAM_SCHEDULE_TTL_MS = 30_000;
const PLAYER_SEARCH_TTL_MS = 60_000;
const PLAYER_PROFILE_TTL_MS = 60_000;

interface FeedDescriptor {
  sport: string;
  espnSport: string;
  espnLeague: string;
  league: string;
  country: string;
}

const LEAGUE_FEEDS: FeedDescriptor[] = [
  // Primary European & Continental Competitions (complementing global soccer/scorepanel)
  { sport: 'football', espnSport: 'soccer', espnLeague: 'eng.1', league: 'Premier League', country: 'England' },
  { sport: 'football', espnSport: 'soccer', espnLeague: 'esp.1', league: 'La Liga', country: 'Spain' },
  { sport: 'football', espnSport: 'soccer', espnLeague: 'uefa.champions', league: 'UEFA Champions League', country: 'Europe' },
  { sport: 'football', espnSport: 'soccer', espnLeague: 'uefa.europa', league: 'UEFA Europa League', country: 'Europe' },
  { sport: 'football', espnSport: 'soccer', espnLeague: 'uefa.europa.conf', league: 'UEFA Conference League', country: 'Europe' },
  { sport: 'football', espnSport: 'soccer', espnLeague: 'ita.1', league: 'Serie A', country: 'Italy' },
  { sport: 'football', espnSport: 'soccer', espnLeague: 'ger.1', league: 'Bundesliga', country: 'Germany' },
  { sport: 'football', espnSport: 'soccer', espnLeague: 'fra.1', league: 'Ligue 1', country: 'France' },
  { sport: 'football', espnSport: 'soccer', espnLeague: 'mex.1', league: 'Liga MX', country: 'Mexico' },
  { sport: 'football', espnSport: 'soccer', espnLeague: 'arg.1', league: 'Liga Profesional', country: 'Argentina' },
  { sport: 'football', espnSport: 'soccer', espnLeague: 'jpn.1', league: 'J1 League', country: 'Japan' },
  { sport: 'football', espnSport: 'soccer', espnLeague: 'conmebol.libertadores', league: 'Copa Libertadores', country: 'South America' },
  { sport: 'football', espnSport: 'soccer', espnLeague: 'caf.champions', league: 'CAF Champions League', country: 'Africa' },
  { sport: 'football', espnSport: 'soccer', espnLeague: 'afc.champions', league: 'AFC Champions League', country: 'Asia' },
  // Basketball (USA + International)
  { sport: 'basketball', espnSport: 'basketball', espnLeague: 'nba', league: 'NBA', country: 'USA' },
  { sport: 'basketball', espnSport: 'basketball', espnLeague: 'wnba', league: 'WNBA', country: 'USA' },
  { sport: 'basketball', espnSport: 'basketball', espnLeague: 'mens-college-basketball', league: 'NCAA Basketball', country: 'USA' },
  { sport: 'basketball', espnSport: 'basketball', espnLeague: 'nbl', league: 'NBL Australia', country: 'Australia' },
  { sport: 'basketball', espnSport: 'basketball', espnLeague: 'fiba', league: 'FIBA International', country: 'International' },
  // American / Gridiron Football
  { sport: 'american_football', espnSport: 'football', espnLeague: 'nfl', league: 'NFL', country: 'USA' },
  { sport: 'american_football', espnSport: 'football', espnLeague: 'college-football', league: 'NCAA Football', country: 'USA' },
  { sport: 'american_football', espnSport: 'football', espnLeague: 'cfl', league: 'CFL', country: 'Canada' },
  // Hockey, Baseball, Tennis, Motorsport
  { sport: 'hockey', espnSport: 'hockey', espnLeague: 'nhl', league: 'NHL', country: 'North America' },
  { sport: 'baseball', espnSport: 'baseball', espnLeague: 'mlb', league: 'MLB', country: 'USA' },
  { sport: 'tennis', espnSport: 'tennis', espnLeague: 'atp', league: 'ATP Tour', country: 'International' },
  { sport: 'tennis', espnSport: 'tennis', espnLeague: 'wta', league: 'WTA Tour', country: 'International' },
  { sport: 'motorsport', espnSport: 'racing', espnLeague: 'f1', league: 'Formula 1', country: 'International' },
];

const FRIENDLY_LEAGUE_NAMES: Record<string, string> = {
  'eng.1': 'Premier League',
  'eng.2': 'EFL Championship',
  'eng.3': 'League One',
  'eng.4': 'League Two',
  'eng.5': 'National League',
  'eng.fa': 'FA Cup',
  'eng.league_cup': 'EFL Cup',
  'esp.1': 'La Liga',
  'esp.2': 'La Liga 2',
  'esp.copa_del_rey': 'Copa del Rey',
  'ita.1': 'Serie A',
  'ita.2': 'Serie B',
  'ita.coppa_italia': 'Coppa Italia',
  'ger.1': 'Bundesliga',
  'ger.2': '2. Bundesliga',
  'ger.dfb_pokal': 'DFB-Pokal',
  'fra.1': 'Ligue 1',
  'fra.2': 'Ligue 2',
  'fra.coupe_de_france': 'Coupe de France',
  'usa.1': 'MLS',
  'usa.nwsl': 'NWSL',
  'usa.usl.1': 'USL Championship',
  'mex.1': 'Liga MX',
  'ned.1': 'Eredivisie',
  'ned.2': 'Eerste Divisie',
  'por.1': 'Primeira Liga',
  'sco.1': 'Scottish Premiership',
  'sco.tennents': 'Scottish Cup',
  'tur.1': 'Süper Lig',
  'bel.1': 'Belgian Pro League',
  'aut.1': 'Austrian Bundesliga',
  'sui.1': 'Swiss Super League',
  'den.1': 'Danish Superliga',
  'swe.1': 'Allsvenskan',
  'nor.1': 'Eliteserien',
  'gre.1': 'Greek Super League',
  'rus.1': 'Russian Premier League',
  'ksa.1': 'Saudi Pro League',
  'jpn.1': 'J1 League',
  'kor.1': 'K League 1',
  'chn.1': 'Chinese Super League',
  'ind.1': 'Indian Super League',
  'aus.1': 'A-League Men',
  'bra.1': 'Brasileirão Série A',
  'bra.2': 'Brasileirão Série B',
  'arg.1': 'Liga Profesional',
  'arg.2': 'Primera Nacional',
  'col.1': 'Colombian Primera A',
  'uru.1': 'Liga AUF Uruguaya',
  'chi.1': 'Chilean Primera División',
  'ecu.1': 'LigaPro Ecuador',
  'par.1': 'Paraguayan Primera División',
  'per.1': 'Liga 1 Peru',
  'bol.1': 'Bolivian Liga Profesional',
  'crc.1': 'Costa Rican Primera',
  'rsa.1': 'South African Premiership',
  'nga.1': 'NPFL Nigeria',
  'egy.1': 'Egyptian Premier League',
  'mar.1': 'Botola Pro',
  'uefa.champions': 'UEFA Champions League',
  'uefa.europa': 'UEFA Europa League',
  'uefa.europa.conf': 'UEFA Conference League',
  'uefa.nations': 'UEFA Nations League',
  'conmebol.libertadores': 'Copa Libertadores',
  'conmebol.sudamericana': 'Copa Sudamericana',
  'caf.champions': 'CAF Champions League',
  'caf.confed': 'CAF Confederation Cup',
  'afc.champions': 'AFC Champions League',
  'concacaf.champions': 'CONCACAF Champions Cup',
  'nba': 'NBA',
  'wnba': 'WNBA',
  'mens-college-basketball': "NCAA Men's Basketball",
  'womens-college-basketball': "NCAA Women's Basketball",
  'nbl': 'NBL Australia',
  'fiba': 'FIBA International',
  'nfl': 'NFL',
  'college-football': 'NCAA Football',
  'cfl': 'CFL',
  'nhl': 'NHL',
  'mlb': 'MLB',
};

const SLUG_COUNTRY_MAP: Record<string, string> = {
  eng: 'England',
  esp: 'Spain',
  ita: 'Italy',
  ger: 'Germany',
  fra: 'France',
  ned: 'Netherlands',
  por: 'Portugal',
  sco: 'Scotland',
  tur: 'Turkey',
  bel: 'Belgium',
  aut: 'Austria',
  sui: 'Switzerland',
  den: 'Denmark',
  swe: 'Sweden',
  nor: 'Norway',
  gre: 'Greece',
  rus: 'Russia',
  ukr: 'Ukraine',
  pol: 'Poland',
  cze: 'Czechia',
  cro: 'Croatia',
  srb: 'Serbia',
  rou: 'Romania',
  hun: 'Hungary',
  irl: 'Ireland',
  wal: 'Wales',
  nir: 'Northern Ireland',
  usa: 'USA',
  can: 'Canada',
  mex: 'Mexico',
  bra: 'Brazil',
  arg: 'Argentina',
  col: 'Colombia',
  uru: 'Uruguay',
  chi: 'Chile',
  per: 'Peru',
  par: 'Paraguay',
  ecu: 'Ecuador',
  bol: 'Bolivia',
  ven: 'Venezuela',
  crc: 'Costa Rica',
  jam: 'Jamaica',
  ksa: 'Saudi Arabia',
  jpn: 'Japan',
  kor: 'South Korea',
  chn: 'China',
  ind: 'India',
  aus: 'Australia',
  nzl: 'New Zealand',
  uae: 'UAE',
  qat: 'Qatar',
  irn: 'Iran',
  tha: 'Thailand',
  mas: 'Malaysia',
  idn: 'Indonesia',
  vie: 'Vietnam',
  rsa: 'South Africa',
  nga: 'Nigeria',
  egy: 'Egypt',
  mar: 'Morocco',
  alg: 'Algeria',
  tun: 'Tunisia',
  gha: 'Ghana',
  sen: 'Senegal',
  ken: 'Kenya',
  uefa: 'Europe',
  conmebol: 'South America',
  concacaf: 'North & Central America',
  caf: 'Africa',
  afc: 'Asia',
  ofc: 'Oceania',
  fifa: 'International',
  club: 'International',
};

function inferCountryFromLeague(slug: string, leagueName: string, ev?: any): string {
  const cleanSlug = String(slug || '').toLowerCase();
  const prefix = cleanSlug.split('.')[0];
  if (prefix && SLUG_COUNTRY_MAP[prefix]) {
    return SLUG_COUNTRY_MAP[prefix];
  }
  const venueCountry = ev?.competitions?.[0]?.venue?.address?.country;
  if (venueCountry && typeof venueCountry === 'string' && venueCountry.trim()) {
    return venueCountry.trim();
  }
  const lowerName = String(leagueName || '').toLowerCase();
  if (lowerName.includes('english')) return 'England';
  if (lowerName.includes('spanish')) return 'Spain';
  if (lowerName.includes('german')) return 'Germany';
  if (lowerName.includes('italian')) return 'Italy';
  if (lowerName.includes('french')) return 'France';
  if (lowerName.includes('dutch')) return 'Netherlands';
  if (lowerName.includes('portuguese')) return 'Portugal';
  if (lowerName.includes('brazilian')) return 'Brazil';
  if (lowerName.includes('argentine')) return 'Argentina';
  if (lowerName.includes('saudi')) return 'Saudi Arabia';
  if (lowerName.includes('australian')) return 'Australia';
  if (lowerName.includes('indian')) return 'India';
  if (lowerName.includes('south african')) return 'South Africa';
  if (lowerName.includes('turkish')) return 'Turkey';
  if (lowerName.includes('belgian')) return 'Belgium';
  if (lowerName.includes('scottish')) return 'Scotland';
  if (lowerName.includes('mexican')) return 'Mexico';
  if (lowerName.includes('japanese')) return 'Japan';
  return 'International';
}

const PRIORITY_LEAGUES = new Set([
  'eng.1',
  'esp.1',
  'uefa.champions',
  'ita.1',
  'ger.1',
  'fra.1',
  'usa.1',
  'nba',
  'nfl',
  'nhl',
  'mlb',
]);

function mapEspnSportToSportId(espnSport: string) {
  switch (espnSport) {
    case 'soccer':
      return 'football';
    case 'basketball':
      return 'basketball';
    case 'football':
      return 'american_football';
    case 'hockey':
      return 'hockey';
    case 'baseball':
      return 'baseball';
    case 'tennis':
      return 'tennis';
    case 'cricket':
      return 'cricket';
    case 'racing':
      return 'motorsport';
    default:
      return null;
  }
}

function getFriendlyLeagueName(slug: string, fallback?: string): string {
  if (FRIENDLY_LEAGUE_NAMES[slug]) return FRIENDLY_LEAGUE_NAMES[slug];
  if (fallback && fallback.trim()) return fallback.trim();
  return slug.toUpperCase();
}

function extractScore(rawScore: any): string {
  if (rawScore === null || rawScore === undefined) return '0';
  if (typeof rawScore === 'object') {
    const val = rawScore.displayValue ?? rawScore.value;
    return val !== null && val !== undefined ? String(val) : '0';
  }
  return String(rawScore);
}

function formatDateParam(dateKey: string, clientToday?: string): string | null {
  if (dateKey === 'today') {
    return null;
  }
  let base = new Date();
  if (clientToday && /^\d{8}$/.test(clientToday)) {
    const y = Number(clientToday.slice(0, 4));
    const m = Number(clientToday.slice(4, 6)) - 1;
    const d = Number(clientToday.slice(6, 8));
    base = new Date(y, m, d);
  }
  if (dateKey === 'yesterday') base.setDate(base.getDate() - 1);
  if (dateKey === 'tomorrow') base.setDate(base.getDate() + 1);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const day = String(base.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

function mapStatus(state?: string): 'live' | 'upcoming' | 'finished' {
  if (state === 'in') return 'live';
  if (state === 'post') return 'finished';
  return 'upcoming';
}

function formatClock(statusObj: any, status: 'live' | 'upcoming' | 'finished', isoDate?: string): string {
  const shortDetail = statusObj?.type?.shortDetail || statusObj?.type?.detail || '';
  if (status === 'live') {
    return statusObj?.displayClock || shortDetail || 'LIVE';
  }
  if (status === 'finished') {
    return shortDetail || 'FT';
  }
  if (isoDate) {
    const dt = new Date(isoDate);
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    }
  }
  return shortDetail || 'Scheduled';
}

function mapPositionToRow(posAbbr: string, index: number): number {
  const p = posAbbr.toUpperCase();
  if (p === 'G' || p === 'GK') return 1;
  if (p.includes('B') || p.startsWith('CD') || p === 'D' || p === 'DF') return 2;
  if (p === 'CDM' || p === 'DM' || p === 'CM' || p === 'LM' || p === 'RM' || p === 'M' || p === 'MF') return 3;
  if (p.startsWith('AM') || p === 'CAM' || p === 'LW' || p === 'RW') return 4;
  if (p === 'F' || p === 'ST' || p.startsWith('CF')) return 5;
  return index === 0 ? 1 : 3;
}

function parseAssistFromText(text: string): string | undefined {
  const assistedBy = text.match(/assisted by\s+([A-Za-zÀ-ÿ0-9 .'-]+?)(?:\.|,|with|\)|$)/i);
  if (assistedBy?.[1]) return assistedBy[1].trim();
  const assistParens = text.match(/assist:\s*([A-Za-zÀ-ÿ0-9 .'-]+?)(?:\)|$|,)/i);
  if (assistParens?.[1]) return assistParens[1].trim();
  return undefined;
}

function normalizeTeamCompetitors(comp: any) {
  const competitors = comp?.competitors || [];
  const home = competitors.find((c: any) => c.homeAway === 'home') || competitors[0];
  const away = competitors.find((c: any) => c.homeAway === 'away') || competitors[1];
  return { home, away };
}

function buildPeriods(home: any, away: any, sport: string) {
  const homeLines = home?.linescores || [];
  const awayLines = away?.linescores || [];
  const len = Math.max(homeLines.length, awayLines.length);
  if (len === 0) return [];
  const periods = [];
  for (let i = 0; i < len; i += 1) {
    const label =
      sport === 'football'
        ? i === 0
          ? '1st Half'
          : i === 1
          ? '2nd Half'
          : `ET ${i - 1}`
        : sport === 'tennis'
        ? `Set ${i + 1}`
        : sport === 'hockey'
        ? `P${i + 1}`
        : sport === 'baseball'
        ? `${i + 1}`
        : `Q${i + 1}`;
    const hVal = homeLines[i]?.displayValue ?? homeLines[i]?.value ?? '-';
    const aVal = awayLines[i]?.displayValue ?? awayLines[i]?.value ?? '-';
    periods.push({ label, home: hVal, away: aVal });
  }
  return periods;
}

function normalizeStandardEvent(
  ev: any,
  feed: FeedDescriptor,
  dateKey: string
) {
  const comp = ev.competitions?.[0];
  if (!comp) return null;
  const { home, away } = normalizeTeamCompetitors(comp);
  if (!home || !away) return null;

  const statusObj = comp.status || ev.status;
  const status = mapStatus(statusObj?.type?.state);
  const clock = formatClock(statusObj, status, comp.date || ev.date);

  const homeName = home.team?.displayName || home.team?.name || 'Home';
  const awayName = away.team?.displayName || away.team?.name || 'Away';
  const homeShort = home.team?.abbreviation || homeName.slice(0, 3).toUpperCase();
  const awayShort = away.team?.abbreviation || awayName.slice(0, 3).toUpperCase();

  const homeScore = status === 'upcoming' ? '-' : extractScore(home.score);
  const awayScore = status === 'upcoming' ? '-' : extractScore(away.score);

  const events: any[] = [];
  const details = comp.details || [];
  for (const d of details) {
    const teamId = d.team?.id;
    const teamSide =
      teamId && teamId === home.team?.id
        ? 'home'
        : teamId && teamId === away.team?.id
        ? 'away'
        : 'neutral';
    const p0 = d.athletesInvolved?.[0]?.shortName || d.athletesInvolved?.[0]?.displayName;
    const p1 = d.athletesInvolved?.[1]?.shortName || d.athletesInvolved?.[1]?.displayName;
    if (d.scoringPlay) {
      events.push({
        id: `d_${events.length}_${d.clock?.displayValue || ''}`,
        time: d.clock?.displayValue || '',
        team: teamSide,
        kind: 'score',
        text: d.penaltyKick
          ? `Goal (Pen) — ${p0 || 'Goal'}`
          : d.ownGoal
          ? `Own Goal — ${p0 || 'Goal'}`
          : `Goal — ${p0 || 'Goal'}`,
        scorer: p0,
        assist: p1,
      });
    } else if (d.redCard || d.yellowCard) {
      events.push({
        id: `d_${events.length}_${d.clock?.displayValue || ''}`,
        time: d.clock?.displayValue || '',
        team: teamSide,
        kind: 'warning',
        text: `${d.redCard ? 'Red Card' : 'Yellow Card'} — ${p0 || 'Booking'}`,
      });
    }
  }

  return {
    id: `${feed.espnSport}_${feed.espnLeague}_${ev.id}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
    sport: feed.sport,
    espnSport: feed.espnSport,
    espnLeague: feed.espnLeague,
    espnEventId: String(ev.id),
    league: feed.league,
    country: feed.country,
    status,
    clock,
    dateKey,
    homeName,
    homeShort,
    awayName,
    awayShort,
    homeScore,
    awayScore,
    subScoreNote: statusObj?.type?.detail || undefined,
    venue: comp.venue?.fullName
      ? `${comp.venue.fullName}${comp.venue.address?.city ? `, ${comp.venue.address.city}` : ''}`
      : 'Venue TBA',
    periods: buildPeriods(home, away, feed.sport),
    events: events.reverse(),
    stats: [],
    homeLineup: { formationName: 'Lineup', players: [] },
    awayLineup: { formationName: 'Lineup', players: [] },
    previousMeetings: [],
    summaryLoaded: false,
    beginnerGuide:
      feed.sport === 'football'
        ? 'Tap Players, Formation, or Previous tabs above to inspect real lineups, scorers, assists, and recent form.'
        : 'Live scores and player box scores update directly from official match feeds.',
  };
}

function normalizeTennisEvents(
  data: any,
  feed: (typeof LEAGUE_FEEDS)[number],
  dateKey: string
) {
  const items: any[] = [];
  for (const ev of data.events || []) {
    const tournamentName = ev.name || feed.league;
    for (const grp of ev.groupings || []) {
      for (const comp of grp.competitions || []) {
        const { home, away } = normalizeTeamCompetitors(comp);
        if (!home || !away) continue;
        const status = mapStatus(comp.status?.type?.state);
        const clock = formatClock(comp.status, status, comp.date);

        const homeName =
          home.athlete?.displayName || home.roster?.displayName || 'Player 1';
        const awayName =
          away.athlete?.displayName || away.roster?.displayName || 'Player 2';
        const homeShort = homeName.split(' ').slice(-1)[0].slice(0, 4).toUpperCase();
        const awayShort = awayName.split(' ').slice(-1)[0].slice(0, 4).toUpperCase();

        const homeSets = (home.linescores || []).filter((l: any) => l.winner).length;
        const awaySets = (away.linescores || []).filter((l: any) => l.winner).length;

        const setScores = (home.linescores || [])
          .map((l: any, idx: number) => `${l.value ?? '-'}-${away.linescores?.[idx]?.value ?? '-'}`)
          .join(', ');

        const homeAthletes = home.roster?.athletes || (home.athlete ? [home.athlete] : []);
        const awayAthletes = away.roster?.athletes || (away.athlete ? [away.athlete] : []);

        items.push({
          id: `tennis_${feed.espnLeague}_${comp.id}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
          sport: 'tennis',
          espnSport: 'tennis',
          espnLeague: feed.espnLeague,
          espnEventId: String(comp.id),
          league: grp.grouping?.displayName
            ? `${tournamentName} · ${grp.grouping.displayName}`
            : tournamentName,
          country: ev.venue?.address?.country || 'International',
          status,
          clock,
          dateKey,
          homeName,
          homeShort,
          awayName,
          awayShort,
          homeScore: status === 'upcoming' ? '-' : homeSets,
          awayScore: status === 'upcoming' ? '-' : awaySets,
          subScoreNote: setScores || comp.status?.type?.detail,
          venue: ev.venue?.fullName || tournamentName,
          periods: buildPeriods(home, away, 'tennis'),
          events: [],
          stats: [],
          homeLineup: {
            formationName: homeAthletes.length > 1 ? 'Doubles' : 'Singles',
            players: homeAthletes.map((a: any, i: number) => ({
              number: home.curatedRank?.current || i + 1,
              name: a.displayName || homeName,
              position: a.flag?.alt || 'Player',
              rating: home.winner ? 'Winner' : undefined,
            })),
          },
          awayLineup: {
            formationName: awayAthletes.length > 1 ? 'Doubles' : 'Singles',
            players: awayAthletes.map((a: any, i: number) => ({
              number: away.curatedRank?.current || i + 1,
              name: a.displayName || awayName,
              position: a.flag?.alt || 'Player',
              rating: away.winner ? 'Winner' : undefined,
            })),
          },
          previousMeetings: [],
          summaryLoaded: true,
          beginnerGuide: 'Main score shows sets won; each set score is broken down below.',
        });
      }
    }
  }
  return items.slice(0, 12);
}

function normalizeF1Events(
  data: any,
  feed: (typeof LEAGUE_FEEDS)[number],
  dateKey: string
) {
  const items: any[] = [];
  for (const ev of data.events || []) {
    const comp = ev.competitions?.[0];
    if (!comp) continue;
    const status = mapStatus(comp.status?.type?.state || ev.status?.type?.state);
    const clock = formatClock(comp.status || ev.status, status, comp.date || ev.date);
    const competitors = (comp.competitors || [])
      .slice()
      .sort((a: any, b: any) => (a.order ?? 99) - (b.order ?? 99));

    const p1 = competitors[0];
    const p2 = competitors[1];
    const homeName = p1?.athlete?.displayName
      ? `P1 · ${p1.athlete.displayName}`
      : ev.name || 'Formula 1 Grand Prix';
    const awayName = p2?.athlete?.displayName
      ? `P2 · ${p2.athlete.displayName}`
      : comp.type?.text || 'Race Session';

    items.push({
      id: `racing_f1_${ev.id}_${comp.id || 'main'}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
      sport: 'motorsport',
      espnSport: 'racing',
      espnLeague: 'f1',
      espnEventId: String(ev.id),
      league: ev.name || 'Formula 1',
      country: ev.circuit?.address?.country || 'Grand Prix',
      status,
      clock,
      dateKey,
      homeName,
      homeShort: p1?.athlete?.shortName || 'P1',
      awayName,
      awayShort: p2?.athlete?.shortName || 'P2',
      homeScore: status === 'upcoming' ? '-' : 'P1',
      awayScore: status === 'upcoming' ? '-' : 'P2',
      subScoreNote: comp.status?.type?.detail || ev.status?.type?.detail,
      venue: ev.circuit?.fullName || 'F1 Circuit',
      periods: [],
      events: [],
      stats: [],
      homeLineup: {
        formationName: 'Top Grid',
        players: competitors.slice(0, 10).map((c: any, idx: number) => ({
          number: c.order || idx + 1,
          name: c.athlete?.displayName || `Driver ${idx + 1}`,
          position: c.vehicle?.manufacturer || 'Constructor',
          statPrimary: `P${c.order || idx + 1}`,
        })),
      },
      awayLineup: {
        formationName: 'Field',
        players: competitors.slice(10, 20).map((c: any, idx: number) => ({
          number: c.order || idx + 11,
          name: c.athlete?.displayName || `Driver ${idx + 11}`,
          position: c.vehicle?.manufacturer || 'Constructor',
          statPrimary: `P${c.order || idx + 11}`,
        })),
      },
      previousMeetings: [],
      summaryLoaded: true,
      beginnerGuide: 'Formula 1 race sessions list drivers in live track position order.',
    });
  }
  return items;
}

function normalizeCricketScorepanel(data: any, dateKey: string) {
  const items: any[] = [];
  for (const group of data.scores || []) {
    const leagueName = group.leagues?.[0]?.name || 'International Cricket';
    for (const ev of group.events || []) {
      const comp = ev.competitions?.[0];
      if (!comp) continue;
      const competitors = comp.competitors || [];
      const home = competitors[0];
      const away = competitors[1];
      if (!home || !away) continue;

      const status = mapStatus(ev.status?.type?.state || comp.status?.type?.state);
      const clock = formatClock(ev.status || comp.status, status, ev.date);

      items.push({
        id: `cricket_intl_${ev.id}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
        sport: 'cricket',
        espnSport: 'cricket',
        espnLeague: 'intl',
        espnEventId: String(ev.id),
        league: leagueName,
        country: comp.venue?.address?.country || 'International',
        status,
        clock,
        dateKey,
        homeName: home.team?.displayName || home.name || 'Team 1',
        homeShort: home.team?.abbreviation || home.short || 'T1',
        awayName: away.team?.displayName || away.name || 'Team 2',
        awayShort: away.team?.abbreviation || away.short || 'T2',
        homeScore: home.score || '-',
        awayScore: away.score || '-',
        subScoreNote: ev.status?.type?.detail || comp.status?.type?.detail,
        venue: comp.venue?.fullName || leagueName,
        periods: [],
        events: [],
        stats: [],
        homeLineup: { formationName: 'Innings', players: [] },
        awayLineup: { formationName: 'Innings', players: [] },
        previousMeetings: [],
        summaryLoaded: true,
        beginnerGuide: 'Cricket scores show Runs/Wickets and overs bowled.',
      });
    }
  }
  return items.slice(0, 12);
}

async function fetchJsonWithTimeout(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function getLiveScores(dateKey: string, sportFilter: string, clientToday?: string) {
  const cacheKey = `${dateKey}__${sportFilter}__${clientToday || 'srv'}`;
  const cached = scoreCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const dateParam = formatDateParam(dateKey, clientToday);
  const feeds =
    sportFilter && sportFilter !== 'all'
      ? LEAGUE_FEEDS.filter((f) => f.sport === sportFilter)
      : LEAGUE_FEEDS;

  const tasks: Promise<any[]>[] = feeds.map(async (feed) => {
    try {
      const useDateParam =
        Boolean(dateParam) && feed.sport !== 'tennis' && feed.sport !== 'motorsport';
      const url = `https://site.api.espn.com/apis/site/v2/sports/${feed.espnSport}/${feed.espnLeague}/scoreboard${
        useDateParam ? `?dates=${dateParam}` : ''
      }`;
      const data = await fetchJsonWithTimeout(url);

      if (feed.sport === 'tennis') {
        return dateKey === 'today' ? normalizeTennisEvents(data, feed, dateKey) : [];
      }
      if (feed.sport === 'motorsport') {
        return dateKey === 'today' ? normalizeF1Events(data, feed, dateKey) : [];
      }

      const list: any[] = [];
      for (const ev of data.events || []) {
        const normalized = normalizeStandardEvent(ev, feed, dateKey);
        if (normalized) list.push(normalized);
      }
      return list;
    } catch {
      return [];
    }
  });

  if ((sportFilter === 'all' || sportFilter === 'football')) {
    const scorepanelUrl = `https://site.api.espn.com/apis/site/v2/sports/soccer/scorepanel${
      dateParam ? `?dates=${dateParam}` : ''
    }`;
    tasks.push(
      fetchJsonWithTimeout(scorepanelUrl)
        .then((d) => {
          const items: any[] = [];
          for (const group of d.scores || []) {
            const leagueMeta = group.leagues?.[0];
            const slug = String(leagueMeta?.slug || '');
            if (!slug) continue;
            const leagueName = getFriendlyLeagueName(slug, leagueMeta?.name);
            for (const ev of group.events || []) {
              const country = inferCountryFromLeague(slug, leagueName, ev);
              const normalized = normalizeStandardEvent(
                ev,
                {
                  sport: 'football',
                  espnSport: 'soccer',
                  espnLeague: slug,
                  league: leagueName,
                  country,
                },
                dateKey
              );
              if (normalized) items.push(normalized);
            }
          }
          return items;
        })
        .catch(() => [])
    );
  }

  if ((sportFilter === 'all' || sportFilter === 'cricket') && dateKey === 'today') {
    tasks.push(
      fetchJsonWithTimeout(
        'https://site.web.api.espn.com/apis/site/v2/sports/cricket/scorepanel'
      )
        .then((d) => normalizeCricketScorepanel(d, dateKey))
        .catch(() => [])
    );
  }

  const settled = await Promise.all(tasks);
  const rawCombined = settled.flat();

  // Deduplicate matches by ID (keeping earlier primary LEAGUE_FEEDS entries first)
  const seenIds = new Set<string>();
  const combined: any[] = [];
  for (const m of rawCombined) {
    if (!m?.id || seenIds.has(m.id)) continue;
    seenIds.add(m.id);
    combined.push(m);
  }

  // Sort live matches first, then upcoming, then finished; priority leagues first inside each status
  const order = { live: 0, upcoming: 1, finished: 2 };
  combined.sort((a, b) => {
    const statusDiff =
      order[a.status as keyof typeof order] - order[b.status as keyof typeof order];
    if (statusDiff !== 0) return statusDiff;
    const aPri = PRIORITY_LEAGUES.has(a.espnLeague) ? 0 : 1;
    const bPri = PRIORITY_LEAGUES.has(b.espnLeague) ? 0 : 1;
    return aPri - bPri;
  });

  scoreCache.set(cacheKey, {
    expiresAt: Date.now() + SCORE_TTL_MS,
    data: combined,
  });

  return combined;
}

function parseLastFiveToMeetings(teamBlock: any) {
  const teamName = teamBlock?.team?.displayName || 'Team';
  return (teamBlock?.events || []).map((ev: any, idx: number) => {
    const dt = ev.gameDate ? new Date(ev.gameDate) : null;
    const dateStr =
      dt && !Number.isNaN(dt.getTime())
        ? dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
        : 'Recent';
    const oppName = ev.opponent?.displayName || 'Opponent';
    const isHome = ev.atVs === 'vs';
    return {
      id: `l5_${ev.id || idx}_${teamName}`,
      date: dateStr,
      competition: ev.leagueAbbreviation || ev.leagueName || 'Match',
      homeTeam: isHome ? teamName : oppName,
      awayTeam: isHome ? oppName : teamName,
      homeScore: ev.homeTeamScore ?? '-',
      awayScore: ev.awayTeamScore ?? '-',
      resultTag: ev.gameResult,
    };
  });
}

async function getMatchSummary(espnSport: string, espnLeague: string, eventId: string) {
  const cacheKey = `${espnSport}_${espnLeague}_${eventId}`;
  const cached = summaryCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const url = `https://site.api.espn.com/apis/site/v2/sports/${encodeURIComponent(
    espnSport
  )}/${encodeURIComponent(espnLeague)}/summary?event=${encodeURIComponent(eventId)}`;

  const sum = await fetchJsonWithTimeout(url);

  const headerComp = sum.header?.competitions?.[0];
  const { home: hdrHome, away: hdrAway } = normalizeTeamCompetitors(headerComp);
  const homeTeamId = hdrHome?.team?.id || hdrHome?.id;
  const awayTeamId = hdrAway?.team?.id || hdrAway?.id;
  const homeTeamName = hdrHome?.team?.displayName || 'Home';
  const awayTeamName = hdrAway?.team?.displayName || 'Away';

  const resolveTeamSide = (
    teamObj: any,
    textStr: string
  ): 'home' | 'away' | 'neutral' => {
    const tId = teamObj?.id ? String(teamObj.id) : '';
    if (tId && homeTeamId && tId === String(homeTeamId)) return 'home';
    if (tId && awayTeamId && tId === String(awayTeamId)) return 'away';

    const tName = String(teamObj?.displayName || teamObj?.name || '').toLowerCase();
    const hLower = homeTeamName.toLowerCase();
    const aLower = awayTeamName.toLowerCase();
    if (tName && hLower && (tName === hLower || hLower.includes(tName))) return 'home';
    if (tName && aLower && (tName === aLower || aLower.includes(tName))) return 'away';

    const txtLower = textStr.toLowerCase();
    if (hLower && txtLower.includes(`(${hLower})`)) return 'home';
    if (aLower && txtLower.includes(`(${aLower})`)) return 'away';
    return 'neutral';
  };

  // 1. Events / Scorers / Assists / Missed Chances
  const events: any[] = [];
  const rawEvents =
    (Array.isArray(sum.keyEvents) && sum.keyEvents.length > 0 && sum.keyEvents) ||
    (Array.isArray(headerComp?.details) && headerComp.details.length > 0 && headerComp.details) ||
    (Array.isArray(sum.scoringPlays) && sum.scoringPlays.length > 0 && sum.scoringPlays) ||
    (Array.isArray(sum.plays)
      ? sum.plays.filter((p: any) => p.scoringPlay).slice(-12)
      : []);

  for (const ev of rawEvents) {
    const typeText = ev.type?.text || '';
    const isGoalOrScore =
      Boolean(ev.scoringPlay) ||
      typeText.toLowerCase().includes('goal') ||
      typeText.toLowerCase().includes('score');
    const isCard =
      typeText.toLowerCase().includes('card') || Boolean(ev.redCard) || Boolean(ev.yellowCard);

    if (!isGoalOrScore && !isCard) continue;

    const text = ev.text || ev.shortText || typeText || 'Play';
    const teamSide = resolveTeamSide(ev.team, text);

    const participants = ev.participants || ev.athletesInvolved || [];
    const p0 = participants[0]?.athlete?.shortName || participants[0]?.athlete?.displayName;
    const p1 = participants[1]?.athlete?.shortName || participants[1]?.athlete?.displayName;
    const cleanShortScorer = ev.shortText
      ? String(ev.shortText).replace(/\s+(Goal|Penalty|Own Goal)$/i, '').trim()
      : undefined;
    const assistFromText = !p1 ? parseAssistFromText(text) : undefined;

    events.push({
      id: `sum_${ev.id || events.length}_${ev.clock?.displayValue || ''}`,
      time: ev.clock?.displayValue || (ev.period?.number ? `P${ev.period.number}` : ''),
      team: teamSide,
      kind: isGoalOrScore ? 'score' : 'warning',
      text,
      scorer: isGoalOrScore ? p0 || cleanShortScorer : undefined,
      assist: isGoalOrScore ? p1 || assistFromText : undefined,
      _seq: Number(ev.sequence ?? ev.clock?.value ?? events.length),
    });
  }

  // Extract real missed chances / woodwork / saved attempts from ESPN commentary (soccer)
  const missedChances: any[] = [];
  if (Array.isArray(sum.commentary) && sum.commentary.length > 0) {
    for (const c of sum.commentary) {
      const play = c.play || {};
      const pType = String(play.type?.text || '');
      const text = String(c.text || play.text || '');
      const isWoodwork = /woodwork|post|crossbar/i.test(pType) || /hits the (left|right) post|crossbar/i.test(text);
      const isMissed =
        /shot off target|penalty missed/i.test(pType) ||
        /attempt missed|misses to the|too high|wide/i.test(text);
      const isSaved = /shot saved/i.test(pType) || /saved in the/i.test(text);

      if (!isWoodwork && !isMissed && !isSaved) continue;

      const chanceLabel = isWoodwork
        ? 'Hit Woodwork'
        : isSaved
        ? 'Shot Saved'
        : 'Missed Chance';

      const parts = play.participants || [];
      const player =
        parts[0]?.athlete?.shortName ||
        parts[0]?.athlete?.displayName ||
        (play.shortText
          ? String(play.shortText).replace(/\s+(Shot Off Target|Shot Hit Woodwork|Shot Saved)$/i, '').trim()
          : undefined);
      const creator =
        parts[1]?.athlete?.shortName ||
        parts[1]?.athlete?.displayName ||
        parseAssistFromText(text);

      missedChances.push({
        id: `mc_${play.id || c.sequence || missedChances.length}`,
        time: c.time?.displayValue || play.clock?.displayValue || '',
        team: resolveTeamSide(play.team, text),
        kind: 'missed_chance',
        chanceLabel,
        text,
        scorer: player,
        assist: creator,
        _seq: Number(c.sequence ?? c.time?.value ?? missedChances.length),
      });
    }
  } else if (Array.isArray(sum.plays) && sum.plays.length > 0) {
    // Non-soccer (NBA/NHL/NFL) recent missed shots / close plays
    const missedPlays = sum.plays
      .filter(
        (p: any) =>
          (p.shootingPlay && !p.scoringPlay) ||
          /misses|missed|blocked|saved/i.test(String(p.type?.text || p.text || ''))
      )
      .slice(-8);

    for (const p of missedPlays) {
      const text = String(p.text || p.shortText || p.type?.text || 'Missed shot');
      const parts = p.participants || [];
      const player = parts[0]?.athlete?.shortName || parts[0]?.athlete?.displayName;
      missedChances.push({
        id: `mp_${p.id || missedChances.length}`,
        time: p.clock?.displayValue || (p.period?.number ? `P${p.period.number}` : ''),
        team: resolveTeamSide(p.team, text),
        kind: 'missed_chance',
        chanceLabel: /save/i.test(text) ? 'Saved' : 'Missed Chance',
        text,
        scorer: player,
        _seq: Number(p.sequenceNumber ?? missedChances.length),
      });
    }
  }

  // Merge scoring/cards + latest 12 missed chances, sorted latest-first
  const combinedEvents = [...events, ...missedChances.slice(-12)]
    .sort((a, b) => (b._seq ?? 0) - (a._seq ?? 0))
    .map(({ _seq, ...rest }) => rest);


  // 2. Match Stats
  const stats: any[] = [];
  const bxTeams = sum.boxscore?.teams || [];
  if (bxTeams.length >= 2) {
    const t0Stats = bxTeams[0]?.statistics || [];
    const t1Stats = bxTeams[1]?.statistics || [];
    const t0IsHome = bxTeams[0]?.team?.id === homeTeamId;
    const homeStats = t0IsHome ? t0Stats : t1Stats;
    const awayStats = t0IsHome ? t1Stats : t0Stats;

    for (const s of homeStats.slice(0, 6)) {
      const matchAway = awayStats.find((a: any) => a.name === s.name || a.label === s.label);
      if (!matchAway) continue;
      const hNum = parseFloat(String(s.displayValue));
      const aNum = parseFloat(String(matchAway.displayValue));
      const total = !Number.isNaN(hNum) && !Number.isNaN(aNum) ? hNum + aNum : 0;
      stats.push({
        label: s.label || s.name,
        homeValue: s.displayValue ?? '-',
        awayValue: matchAway.displayValue ?? '-',
        homePercent: total > 0 ? Math.round((hNum / total) * 100) : 50,
      });
    }
  }

  // 3. Players & Formations
  let homeLineup: any = { formationName: 'Lineup', players: [] };
  let awayLineup: any = { formationName: 'Lineup', players: [] };

  if (Array.isArray(sum.rosters) && sum.rosters.length > 0) {
    for (const r of sum.rosters) {
      const isHome = r.team?.id === homeTeamId || r.homeAway === 'home';
      const mappedPlayers = (r.roster || []).map((p: any, idx: number) => {
        const pos = p.position?.abbreviation || 'P';
        const goals = p.stats?.find((st: any) => st.name === 'totalGoals')?.displayValue;
        const assists = p.stats?.find((st: any) => st.name === 'goalAssists')?.displayValue;
        const saves = p.stats?.find((st: any) => st.name === 'saves')?.displayValue;
        const primary =
          goals && Number(goals) > 0
            ? `${goals} Goal${Number(goals) > 1 ? 's' : ''}`
            : saves && Number(saves) > 0
            ? `${saves} Saves`
            : undefined;
        const secondary =
          assists && Number(assists) > 0
            ? `${assists} Assist${Number(assists) > 1 ? 's' : ''}`
            : undefined;
        const row = p.starter ? mapPositionToRow(pos, idx) : undefined;

        return {
          athleteId: p.athlete?.id ? String(p.athlete.id) : undefined,
          number: p.jersey || '-',
          name: p.athlete?.shortName || p.athlete?.displayName || 'Player',
          position: p.starter ? pos : `${pos} (Sub)`,
          starter: Boolean(p.starter),
          statPrimary: primary,
          statSecondary: secondary,
          row,
          col: p.formationPlace ? Number(p.formationPlace) : idx + 1,
        };
      });

      const target = {
        formationName: r.formation || 'Starting XI',
        players: mappedPlayers,
      };
      if (isHome) homeLineup = target;
      else awayLineup = target;
    }
  } else if (Array.isArray(sum.boxscore?.players) && sum.boxscore.players.length > 0) {
    for (const bp of sum.boxscore.players) {
      const isHome = bp.team?.id === homeTeamId;
      const statBlock = bp.statistics?.[0];
      const keys: string[] = statBlock?.keys || [];
      const ptsIdx = keys.findIndex((k) => k === 'points' || k === 'goals' || k === 'runs');
      const astIdx = keys.findIndex((k) => k === 'assists');
      const rebIdx = keys.findIndex((k) => k === 'rebounds');

      const mappedPlayers = (statBlock?.athletes || [])
        .filter((a: any) => !a.didNotPlay)
        .slice(0, 12)
        .map((a: any, idx: number) => {
          const ptsVal = ptsIdx >= 0 ? a.stats?.[ptsIdx] : undefined;
          const astVal = astIdx >= 0 ? a.stats?.[astIdx] : undefined;
          const rebVal = rebIdx >= 0 ? a.stats?.[rebIdx] : undefined;
          const isStarter = Boolean(a.starter);
          return {
            athleteId: a.athlete?.id ? String(a.athlete.id) : undefined,
            number: a.athlete?.jersey || '-',
            name: a.athlete?.shortName || a.athlete?.displayName || 'Player',
            position: a.athlete?.position?.abbreviation || 'P',
            starter: isStarter,
            statPrimary: ptsVal !== undefined ? `${ptsVal} PTS` : undefined,
            statSecondary:
              astVal !== undefined
                ? `${astVal} AST${rebVal !== undefined ? ` · ${rebVal} REB` : ''}`
                : undefined,
            row: isStarter && espnSport === 'basketball' ? (idx < 2 ? 1 : idx < 4 ? 2 : 3) : undefined,
            col: idx + 1,
          };
        });

      const target = {
        formationName: espnSport === 'basketball' ? 'Starting 5' : 'Active Roster',
        players: mappedPlayers,
      };
      if (isHome) homeLineup = target;
      else awayLineup = target;
    }
  }

  // 4. Previous Meetings & Recent Form
  const previousMeetings: any[] = [];
  if (Array.isArray(sum.headToHeadGames)) {
    for (const h2h of sum.headToHeadGames) {
      for (const ev of h2h.events || []) {
        previousMeetings.push({
          id: `h2h_${ev.id || previousMeetings.length}`,
          date: ev.gameDate
            ? new Date(ev.gameDate).toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })
            : 'Previous',
          competition: ev.leagueName || 'Head-to-Head',
          homeTeam: ev.homeTeam?.displayName || homeTeamName,
          awayTeam: ev.awayTeam?.displayName || awayTeamName,
          homeScore: ev.homeTeamScore ?? '-',
          awayScore: ev.awayTeamScore ?? '-',
        });
      }
    }
  }

  if (Array.isArray(sum.seasonseries)) {
    for (const series of sum.seasonseries) {
      for (const ev of series.events || []) {
        if (String(ev.id) === String(eventId)) continue;
        const { home: sHome, away: sAway } = normalizeTeamCompetitors(ev);
        if (!sHome || !sAway) continue;
        previousMeetings.push({
          id: `ss_${ev.id || previousMeetings.length}`,
          date: ev.date
            ? new Date(ev.date).toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })
            : 'Series',
          competition: series.title || 'Season Series',
          homeTeam: sHome.team?.displayName || homeTeamName,
          awayTeam: sAway.team?.displayName || awayTeamName,
          homeScore: sHome.score ?? '-',
          awayScore: sAway.score ?? '-',
        });
      }
    }
  }

  let homeRecentGames: any[] = [];
  let awayRecentGames: any[] = [];
  if (Array.isArray(sum.lastFiveGames)) {
    for (const l5 of sum.lastFiveGames) {
      const parsed = parseLastFiveToMeetings(l5);
      if (l5.team?.id === homeTeamId) {
        homeRecentGames = parsed;
      } else if (l5.team?.id === awayTeamId) {
        awayRecentGames = parsed;
      }
      // Also promote direct H2H found in lastFiveGames
      for (const g of l5.events || []) {
        if (g.opponent?.id === awayTeamId || g.opponent?.id === homeTeamId) {
          const exists = previousMeetings.some((p) => p.id.includes(String(g.id)));
          if (!exists) {
            const isHome = g.atVs === 'vs';
            const teamNm = l5.team?.displayName || '';
            const oppNm = g.opponent?.displayName || '';
            previousMeetings.push({
              id: `l5h2h_${g.id}`,
              date: g.gameDate
                ? new Date(g.gameDate).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })
                : 'Recent',
              competition: g.leagueAbbreviation || g.leagueName || 'Match',
              homeTeam: isHome ? teamNm : oppNm,
              awayTeam: isHome ? oppNm : teamNm,
              homeScore: g.homeTeamScore ?? '-',
              awayScore: g.awayTeamScore ?? '-',
            });
          }
        }
      }
    }
  }

  const payload = {
    events: combinedEvents,
    stats,
    homeLineup,
    awayLineup,
    previousMeetings,
    homeRecentGames,
    awayRecentGames,
    summaryLoaded: true,
  };

  summaryCache.set(cacheKey, {
    expiresAt: Date.now() + SUMMARY_TTL_MS,
    data: payload,
  });

  return payload;
}

async function searchTeams(query: string) {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const cacheKey = trimmed.toLowerCase();
  const cached = teamSearchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const url = `https://site.web.api.espn.com/apis/common/v3/search?query=${encodeURIComponent(
    trimmed
  )}&limit=16&type=team`;
  const data = await fetchJsonWithTimeout(url);

  const seen = new Set<string>();
  const results: any[] = [];

  for (const item of data.items || []) {
    const espnSport = String(item.sport || '');
    const espnLeague = String(item.league || item.defaultLeagueSlug || '');
    const teamId = String(item.id || '');
    const mappedSport = mapEspnSportToSportId(espnSport);

    if (!mappedSport || !espnLeague || !teamId) continue;

    const dedupeKey = `${espnSport}_${espnLeague}_${teamId}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const name = String(item.displayName || item.name || item.location || 'Team');
    const shortName = String(
      item.abbreviation || name.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase() || 'TM'
    );
    const leagueName = getFriendlyLeagueName(espnLeague, item.label);

    results.push({
      id: teamId,
      name,
      shortName,
      sport: mappedSport,
      espnSport,
      espnLeague,
      leagueName,
      label: String(item.label || leagueName),
      _priority: PRIORITY_LEAGUES.has(espnLeague) ? 0 : 1,
    });
  }

  results.sort((a, b) => a._priority - b._priority);
  const cleaned = results.slice(0, 10).map(({ _priority, ...rest }) => rest);

  teamSearchCache.set(cacheKey, {
    expiresAt: Date.now() + TEAM_SEARCH_TTL_MS,
    data: cleaned,
  });

  return cleaned;
}

function formatScheduleDateLabel(isoDate?: string): string {
  if (!isoDate) return 'TBA';
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return 'TBA';
  return dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

function formatScheduleTimeLabel(isoDate?: string): string {
  if (!isoDate) return '';
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

async function getTeamSchedule(espnSport: string, espnLeague: string, teamId: string) {
  const cacheKey = `${espnSport}_${espnLeague}_${teamId}`;
  const cached = teamScheduleCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const mappedSport = mapEspnSportToSportId(espnSport) || 'football';
  const baseUrl = `https://site.api.espn.com/apis/site/v2/sports/${encodeURIComponent(
    espnSport
  )}/${encodeURIComponent(espnLeague)}/teams/${encodeURIComponent(teamId)}/schedule`;

  const [mainSchedule, fixturesSchedule] = await Promise.all([
    fetchJsonWithTimeout(baseUrl),
    espnSport === 'soccer'
      ? fetchJsonWithTimeout(`${baseUrl}?fixture=true`).catch(() => ({ events: [] }))
      : Promise.resolve({ events: [] }),
  ]);

  const teamInfo = mainSchedule.team || fixturesSchedule.team || {};
  const defaultLeagueName = getFriendlyLeagueName(
    espnLeague,
    mainSchedule.league?.shortName || mainSchedule.league?.name
  );

  const combinedRawEvents = [
    ...(Array.isArray(mainSchedule.events) ? mainSchedule.events : []),
    ...(Array.isArray(fixturesSchedule.events) ? fixturesSchedule.events : []),
  ];

  const eventMap = new Map<string, any>();
  for (const ev of combinedRawEvents) {
    if (ev?.id && !eventMap.has(String(ev.id))) {
      eventMap.set(String(ev.id), ev);
    }
  }

  const liveMatches: any[] = [];
  const upcomingMatches: { ts: number; item: any }[] = [];
  const finishedMatches: { ts: number; item: any }[] = [];

  for (const ev of eventMap.values()) {
    const comp = ev.competitions?.[0];
    if (!comp) continue;

    const eventLeagueSlug = String(ev.league?.slug || espnLeague);
    const eventLeagueName = getFriendlyLeagueName(
      eventLeagueSlug,
      ev.league?.shortName || ev.league?.name || defaultLeagueName
    );

    const syntheticFeed = {
      sport: mappedSport as any,
      espnSport,
      espnLeague: eventLeagueSlug,
      league: eventLeagueName,
      country: defaultLeagueName,
    } as (typeof LEAGUE_FEEDS)[number];

    const normalized = normalizeStandardEvent(ev, syntheticFeed, 'today');
    if (!normalized) continue;

    const isoDate = comp.date || ev.date;
    const ts = isoDate ? new Date(isoDate).getTime() : 0;

    if (normalized.status === 'upcoming') {
      const dLabel = formatScheduleDateLabel(isoDate);
      const tLabel = formatScheduleTimeLabel(isoDate);
      normalized.clock = dLabel;
      normalized.subScoreNote = tLabel ? `${tLabel} · ${normalized.league}` : normalized.league;
      upcomingMatches.push({ ts, item: normalized });
    } else if (normalized.status === 'finished') {
      const dLabel = formatScheduleDateLabel(isoDate);
      const statusDetail = comp.status?.type?.shortDetail || 'FT';
      normalized.clock = dLabel;
      normalized.subScoreNote = `${statusDetail} · ${normalized.league}`;
      finishedMatches.push({ ts, item: normalized });
    } else {
      liveMatches.push(normalized);
    }
  }

  upcomingMatches.sort((a, b) => a.ts - b.ts);
  finishedMatches.sort((a, b) => b.ts - a.ts);

  const payload = {
    team: {
      id: String(teamInfo.id || teamId),
      name: String(teamInfo.displayName || teamInfo.name || 'Team'),
      shortName: String(teamInfo.abbreviation || 'TEAM'),
      sport: mappedSport,
      espnSport,
      espnLeague,
      leagueName: defaultLeagueName,
      recordSummary: String(teamInfo.recordSummary || ''),
      standingSummary: String(teamInfo.standingSummary || ''),
    },
    matches: [
      ...liveMatches,
      ...upcomingMatches.slice(0, 6).map((x) => x.item),
      ...finishedMatches.slice(0, 8).map((x) => x.item),
    ],
  };

  teamScheduleCache.set(cacheKey, {
    expiresAt: Date.now() + TEAM_SCHEDULE_TTL_MS,
    data: payload,
  });

  return payload;
}

async function searchPlayers(query: string) {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const cacheKey = trimmed.toLowerCase();
  const cached = playerSearchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const url = `https://site.web.api.espn.com/apis/common/v3/search?query=${encodeURIComponent(
    trimmed
  )}&limit=12&type=player`;
  const data = await fetchJsonWithTimeout(url);

  const seen = new Set<string>();
  const results: any[] = [];

  for (const item of data.items || []) {
    const espnSport = String(item.sport || '');
    const espnLeague = String(item.league || item.defaultLeagueSlug || '');
    const id = String(item.id || '');
    const mappedSport = mapEspnSportToSportId(espnSport);

    if (!mappedSport || !espnLeague || !id) continue;

    const dedupeKey = `${espnSport}_${espnLeague}_${id}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const name = String(item.displayName || item.name || 'Player');
    const shortName = String(
      item.shortName ||
        name
          .split(' ')
          .map((part: string) => part[0])
          .join('')
          .slice(0, 3)
          .toUpperCase() ||
        'PL'
    );
    const labelStr = String(item.label || '');
    const teamFromLabel = labelStr.includes(' - ')
      ? labelStr.split(' - ').slice(1).join(' - ')
      : '';
    const leagueName = getFriendlyLeagueName(espnLeague, labelStr);

    results.push({
      id,
      name,
      shortName,
      sport: mappedSport,
      espnSport,
      espnLeague,
      leagueName,
      teamName: String(item.team?.displayName || teamFromLabel || leagueName),
      label: labelStr || leagueName,
      _priority: PRIORITY_LEAGUES.has(espnLeague) ? 0 : 1,
    });
  }

  results.sort((a, b) => a._priority - b._priority);
  const cleaned = results.slice(0, 8).map(({ _priority, ...rest }) => rest);

  playerSearchCache.set(cacheKey, {
    expiresAt: Date.now() + PLAYER_SEARCH_TTL_MS,
    data: cleaned,
  });

  return cleaned;
}

async function getPlayerProfile(
  espnSport: string,
  espnLeague: string,
  playerId: string
) {
  const cacheKey = `${espnSport}_${espnLeague}_${playerId}`;
  const cached = playerProfileCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const baseUrl = `https://site.web.api.espn.com/apis/common/v3/sports/${encodeURIComponent(
    espnSport
  )}/${encodeURIComponent(espnLeague)}/athletes/${encodeURIComponent(playerId)}`;

  const [mainData, overviewData] = await Promise.all([
    fetchJsonWithTimeout(baseUrl),
    fetchJsonWithTimeout(`${baseUrl}/overview`).catch(() => ({})),
  ]);

  const a = mainData.athlete || {};
  const mappedSport = mapEspnSportToSportId(espnSport) || 'football';
  const leagueName = getFriendlyLeagueName(
    espnLeague,
    mainData.league?.shortName || mainData.league?.name
  );

  const seasonStats = (a.statsSummary?.statistics || []).map((st: any) => ({
    label: String(st.displayName || st.name || 'Stat'),
    shortLabel: String(st.shortDisplayName || st.abbreviation || st.name || ''),
    value: String(st.displayValue ?? st.value ?? '-'),
    rank: st.rankDisplayValue ? String(st.rankDisplayValue) : undefined,
  }));

  const statLabels: string[] = overviewData.statistics?.labels || [];
  const competitionSplits = (overviewData.statistics?.splits || [])
    .slice(0, 4)
    .map((sp: any) => ({
      competition: String(sp.displayName || leagueName),
      stats: statLabels
        .map((lbl, idx) => ({
          label: lbl,
          value: String(sp.stats?.[idx] ?? '-'),
        }))
        .slice(0, 8),
    }));

  const gameLogEventsMap = overviewData.gameLog?.events || {};
  const gameLogBlock = overviewData.gameLog?.statistics?.[0];
  const gameLogLabels: string[] =
    gameLogBlock?.labels || overviewData.gameLog?.labels || [];
  const recentGames = (gameLogBlock?.events || [])
    .slice(0, 6)
    .map((entry: any, idx: number) => {
      const evMeta = gameLogEventsMap[entry.eventId] || {};
      const dt = evMeta.gameDate ? new Date(evMeta.gameDate) : null;
      const dateLabel =
        dt && !Number.isNaN(dt.getTime())
          ? dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
          : 'Recent';
      const statPairs = (entry.stats || [])
        .map((val: any, sIdx: number) => {
          const lbl = gameLogLabels[sIdx];
          return lbl ? `${lbl}: ${val}` : String(val);
        })
        .slice(0, 5);

      return {
        id: String(entry.eventId || idx),
        date: dateLabel,
        opponent: String(evMeta.opponent?.displayName || 'Opponent'),
        atVs: String(evMeta.atVs || 'vs'),
        score: String(evMeta.score || '-'),
        result: evMeta.gameResult ? String(evMeta.gameResult) : undefined,
        competition: String(evMeta.leagueAbbreviation || leagueName),
        statSummary: statPairs.join(' · '),
      };
    });

  const birthParts = [a.birthPlace?.city, a.birthPlace?.country].filter(Boolean);

  const payload = {
    id: String(a.id || playerId),
    name: String(a.displayName || a.fullName || 'Player'),
    shortName: String(a.shortName || a.displayName || 'Player'),
    jersey: String(a.jersey || '-'),
    position: String(a.position?.displayName || a.position?.abbreviation || 'Player'),
    teamName: String(a.team?.displayName || 'Club'),
    leagueName,
    sport: mappedSport,
    espnSport,
    espnLeague,
    age: a.age ? Number(a.age) : undefined,
    dateOfBirth: a.displayDOB ? String(a.displayDOB) : undefined,
    height: a.displayHeight ? String(a.displayHeight) : undefined,
    weight: a.displayWeight ? String(a.displayWeight) : undefined,
    citizenship: a.citizenship ? String(a.citizenship) : undefined,
    birthPlace: birthParts.length > 0 ? birthParts.join(', ') : undefined,
    seasonTitle: String(a.statsSummary?.displayName || `${leagueName} Season Stats`),
    seasonStats,
    competitionSplits,
    recentGames,
  };

  playerProfileCache.set(cacheKey, {
    expiresAt: Date.now() + PLAYER_PROFILE_TTL_MS,
    data: payload,
  });

  return payload;
}

async function startServer() {
  const app = express();

  app.get('/api/scores', async (req, res) => {
    try {
      const date = String(req.query.date || 'today');
      const sport = String(req.query.sport || 'all');
      const clientToday = req.query.clientToday ? String(req.query.clientToday) : undefined;
      const validDate =
        date === 'yesterday' || date === 'tomorrow' ? date : 'today';
      const matches = await getLiveScores(validDate, sport, clientToday);
      res.json({
        date: validDate,
        updatedAt: new Date().toISOString(),
        matches,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load scores';
      res.status(502).json({ error: msg, matches: [] });
    }
  });

  app.get('/api/teams/search', async (req, res) => {
    try {
      const q = String(req.query.q || '');
      const teams = await searchTeams(q);
      res.json({ teams });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to search teams';
      res.status(502).json({ error: msg, teams: [] });
    }
  });

  app.get('/api/teams/:espnSport/:espnLeague/:teamId/schedule', async (req, res) => {
    try {
      const { espnSport, espnLeague, teamId } = req.params;
      const schedule = await getTeamSchedule(espnSport, espnLeague, teamId);
      res.json(schedule);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load team schedule';
      res.status(502).json({ error: msg });
    }
  });

  app.get('/api/players/search', async (req, res) => {
    try {
      const q = String(req.query.q || '');
      const players = await searchPlayers(q);
      res.json({ players });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to search players';
      res.status(502).json({ error: msg, players: [] });
    }
  });

  app.get('/api/players/:espnSport/:espnLeague/:playerId', async (req, res) => {
    try {
      const { espnSport, espnLeague, playerId } = req.params;
      const profile = await getPlayerProfile(espnSport, espnLeague, playerId);
      res.json(profile);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load player profile';
      res.status(502).json({ error: msg });
    }
  });

  app.get('/api/match/:espnSport/:espnLeague/:eventId', async (req, res) => {
    try {
      const { espnSport, espnLeague, eventId } = req.params;
      if (espnSport === 'cricket' || espnSport === 'tennis' || espnSport === 'racing') {
        res.json({ summaryLoaded: true });
        return;
      }
      const summary = await getMatchSummary(espnSport, espnLeague, eventId);
      res.json(summary);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load match summary';
      res.status(502).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SofaFlash server listening on http://localhost:${PORT}`);
  });
}

void startServer();
