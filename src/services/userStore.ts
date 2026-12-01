import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { ThemeMode, UserProfile } from '../types/auth';
import { MatchItem } from '../types/sports';

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function sanitizeDisplayName(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'Sports Fan';
  return trimmed.slice(0, 60);
}

function sanitizeSportsList(sports: string[]): string[] {
  const unique = Array.from(
    new Set(
      sports
        .map((s) => s.trim().slice(0, 32))
        .filter((s) => s.length > 0)
    )
  );
  return unique.slice(0, 10);
}

function assertValidId(id: string, label: string) {
  if (!id || id.length > 128 || !SAFE_ID_REGEX.test(id)) {
    throw new Error(`Invalid ${label} identifier.`);
  }
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  assertValidId(uid, 'userId');
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid ?? uid),
      displayName: String(data.displayName ?? 'Sports Fan'),
      theme: data.theme === 'black' ? 'black' : 'white',
      favoriteSports: Array.isArray(data.favoriteSports)
        ? data.favoriteSports.map(String)
        : [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createUserProfile(
  uid: string,
  input: {
    displayName: string;
    theme: ThemeMode;
    favoriteSports: string[];
  }
): Promise<UserProfile> {
  assertValidId(uid, 'userId');
  const path = `users/${uid}`;
  const cleanName = sanitizeDisplayName(input.displayName);
  const cleanSports = sanitizeSportsList(input.favoriteSports);
  const cleanTheme: ThemeMode = input.theme === 'black' ? 'black' : 'white';

  try {
    await setDoc(doc(db, 'users', uid), {
      uid,
      displayName: cleanName,
      theme: cleanTheme,
      favoriteSports: cleanSports,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      uid,
      displayName: cleanName,
      theme: cleanTheme,
      favoriteSports: cleanSports,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
  updates: Partial<{
    displayName: string;
    theme: ThemeMode;
    favoriteSports: string[];
  }>
): Promise<void> {
  assertValidId(uid, 'userId');
  const path = `users/${uid}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (typeof updates.displayName === 'string') {
    payload.displayName = sanitizeDisplayName(updates.displayName);
  }
  if (updates.theme === 'white' || updates.theme === 'black') {
    payload.theme = updates.theme;
  }
  if (Array.isArray(updates.favoriteSports)) {
    payload.favoriteSports = sanitizeSportsList(updates.favoriteSports);
  }

  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeFavoriteMatches(
  uid: string,
  onUpdate: (matchIds: string[]) => void
): Unsubscribe {
  assertValidId(uid, 'userId');
  const path = `users/${uid}/favorites`;
  const q = query(
    collection(db, 'users', uid, 'favorites'),
    where('userId', '==', uid)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const ids = snapshot.docs.map((d) => d.id);
      onUpdate(ids);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function pinFavoriteMatch(
  uid: string,
  match: MatchItem
): Promise<void> {
  assertValidId(uid, 'userId');
  assertValidId(match.id, 'matchId');
  const path = `users/${uid}/favorites/${match.id}`;
  const label = `${match.homeName} vs ${match.awayName}`.slice(0, 120);
  const sport = match.sport.slice(0, 32);

  try {
    await setDoc(doc(db, 'users', uid, 'favorites', match.id), {
      userId: uid,
      matchId: match.id,
      sport,
      label,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function unpinFavoriteMatch(
  uid: string,
  matchId: string
): Promise<void> {
  assertValidId(uid, 'userId');
  assertValidId(matchId, 'matchId');
  const path = `users/${uid}/favorites/${matchId}`;

  try {
    await deleteDoc(doc(db, 'users', uid, 'favorites', matchId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
