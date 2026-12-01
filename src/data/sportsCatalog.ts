import { SportCategory } from '../types/sports';

export const SPORT_CATEGORIES: SportCategory[] = [
  { id: 'all', label: 'All Sports', shortLabel: 'All', scoreHint: 'Every live & scheduled game' },
  { id: 'football', label: 'Football', shortLabel: 'Football', scoreHint: 'Goals · 90 min' },
  { id: 'basketball', label: 'Basketball', shortLabel: 'Basketball', scoreHint: 'Points · 4 Quarters' },
  { id: 'tennis', label: 'Tennis', shortLabel: 'Tennis', scoreHint: 'Sets & Games' },
  { id: 'cricket', label: 'Cricket', shortLabel: 'Cricket', scoreHint: 'Runs/Wickets · Overs' },
  { id: 'american_football', label: 'American Football', shortLabel: 'NFL', scoreHint: 'Points · 4 Quarters' },
  { id: 'baseball', label: 'Baseball', shortLabel: 'Baseball', scoreHint: 'Runs · 9 Innings' },
  { id: 'hockey', label: 'Ice Hockey', shortLabel: 'Hockey', scoreHint: 'Goals · 3 Periods' },
  { id: 'motorsport', label: 'Motorsport', shortLabel: 'F1', scoreHint: 'Laps & Gap' },
];
