import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { OperationType, auth, db, googleProvider, handleFirestoreError } from '../firebase';
import {
  buildCloudUserFields,
  cloudFieldsToProgress,
  mergePlayerProgress,
} from '../game/cloudSync';
import { PlayerProgress } from '../game/types';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  authBusy: boolean;
  authError: string | null;
  syncStatus: SyncStatus;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  syncProgressToCloud: (progress: PlayerProgress, settingsOnly?: boolean) => Promise<void>;
  loadAndMergeCloudProgress: (local: PlayerProgress) => Promise<PlayerProgress | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');

  const userDocExistsRef = useRef<Record<string, boolean>>({});
  const lastPayloadRef = useRef<string>('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setSyncStatus('idle');
        lastPayloadRef.current = '';
      }
    });
    return unsubscribe;
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        // User dismissed popup cleanly — no error banner needed
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Pop-up blocked. Allow pop-ups for this site and try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError('This domain is not yet authorized for Google Sign-In.');
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError('Google Sign-In is not enabled in Firebase Authentication.');
      } else {
        setAuthError('Could not sign in with Google. Please try again.');
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signOut(auth);
      setSyncStatus('idle');
    } catch {
      setAuthError('Could not sign out. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const syncProgressToCloud = useCallback(
    async (progress: PlayerProgress, settingsOnly = false) => {
      const curr = auth.currentUser;
      if (!curr || !curr.email || !curr.emailVerified) return;

      const fields = buildCloudUserFields(
        {
          uid: curr.uid,
          email: curr.email,
          displayName: curr.displayName,
          photoURL: curr.photoURL,
        },
        progress
      );

      // Skip identical no-op writes to stay well within free-tier Firestore quota
      const payloadKey = JSON.stringify(fields);
      if (payloadKey === lastPayloadRef.current && userDocExistsRef.current[curr.uid]) {
        return;
      }

      const path = `users/${curr.uid}`;
      const ref = doc(db, 'users', curr.uid);
      setSyncStatus('syncing');

      try {
        if (userDocExistsRef.current[curr.uid]) {
          if (settingsOnly) {
            await updateDoc(ref, {
              muted: fields.muted,
              crtEnabled: fields.crtEnabled,
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(ref, {
              email: fields.email,
              displayName: fields.displayName,
              photoURL: fields.photoURL,
              winStreak: fields.winStreak,
              bestStreak: fields.bestStreak,
              highScore: fields.highScore,
              totalWins: fields.totalWins,
              totalMatches: fields.totalMatches,
              totalKOs: fields.totalKOs,
              tournamentsWon: fields.tournamentsWon,
              bestDeathWave: fields.bestDeathWave,
              careerTitlesWon: fields.careerTitlesWon,
              muted: fields.muted,
              crtEnabled: fields.crtEnabled,
              hasSavedCareer: fields.hasSavedCareer,
              savedCareerPlayerId: fields.savedCareerPlayerId,
              savedCareerBoutIndex: fields.savedCareerBoutIndex,
              savedCareerOpponents: fields.savedCareerOpponents,
              savedCareerCredits: fields.savedCareerCredits,
              savedCareerWins: fields.savedCareerWins,
              savedCareerLosses: fields.savedCareerLosses,
              savedCareerStrike: fields.savedCareerStrike,
              savedCareerVitality: fields.savedCareerVitality,
              savedCareerAgility: fields.savedCareerAgility,
              savedCareerChampion: fields.savedCareerChampion,
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          await setDoc(ref, {
            ...fields,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          userDocExistsRef.current[curr.uid] = true;
        }
        lastPayloadRef.current = payloadKey;
        setSyncStatus('synced');
      } catch (error) {
        setSyncStatus('error');
        const msg = error instanceof Error ? error.message : String(error);
        if (msg.includes('Quota exceeded')) {
          setAuthError('Cloud sync daily quota reached. Your progress is still saved locally.');
          return;
        }
        handleFirestoreError(error, userDocExistsRef.current[curr.uid] ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    []
  );

  const loadAndMergeCloudProgress = useCallback(
    async (local: PlayerProgress): Promise<PlayerProgress | null> => {
      const curr = auth.currentUser;
      if (!curr || !curr.email || !curr.emailVerified) return null;

      const path = `users/${curr.uid}`;
      const ref = doc(db, 'users', curr.uid);
      setSyncStatus('syncing');

      try {
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          userDocExistsRef.current[curr.uid] = false;
          await syncProgressToCloud(local, false);
          return local;
        }

        userDocExistsRef.current[curr.uid] = true;
        const cloud = cloudFieldsToProgress(snap.data() as Record<string, unknown>);
        const merged = mergePlayerProgress(local, cloud);

        const mergedFields = buildCloudUserFields(
          {
            uid: curr.uid,
            email: curr.email,
            displayName: curr.displayName,
            photoURL: curr.photoURL,
          },
          merged
        );
        const cloudFields = buildCloudUserFields(
          {
            uid: curr.uid,
            email: curr.email,
            displayName: curr.displayName,
            photoURL: curr.photoURL,
          },
          cloud
        );

        // Only write back if local progress actually improved cloud records or profile changed
        if (JSON.stringify(mergedFields) !== JSON.stringify(cloudFields)) {
          await syncProgressToCloud(merged, false);
        } else {
          lastPayloadRef.current = JSON.stringify(cloudFields);
          setSyncStatus('synced');
        }
        return merged;
      } catch (error) {
        setSyncStatus('error');
        const msg = error instanceof Error ? error.message : String(error);
        if (msg.includes('Quota exceeded')) {
          setAuthError('Cloud sync daily quota reached. Playing with local saves.');
          return null;
        }
        handleFirestoreError(error, OperationType.GET, path);
      }
    },
    [syncProgressToCloud]
  );

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        authBusy,
        authError,
        syncStatus,
        clearAuthError,
        signInWithGoogle,
        signOutUser,
        syncProgressToCloud,
        loadAndMergeCloudProgress,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return ctx;
}
