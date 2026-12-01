export type ThemeMode = 'white' | 'black';

export interface UserProfile {
  uid: string;
  displayName: string;
  theme: ThemeMode;
  favoriteSports: string[];
  email?: string | null;
  photoURL?: string | null;
}
