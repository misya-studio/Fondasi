import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType, testConnection } from '../firebase';
import {
  ChildAvatarColor,
  ChildProfile,
  DeviceSlot,
  TrackId,
  UserProfile,
  UserProgress,
} from '../types/math';
import {
  DEFAULT_MAX_CHILDREN,
  DEFAULT_MAX_DEVICES,
  getMaxChildren,
  hasFullAccess,
  isAdminEmail,
} from '../utils/access';
import {
  ACTIVE_CHILD_STORAGE_KEY,
  createChildId,
  createFreshProgress,
  normalizeProgress,
  sanitizeProgressPayload,
} from '../utils/children';
import { getDeviceLabel, getOrCreateDeviceId } from '../utils/device';

interface AddChildInput {
  nickname: string;
  avatarColor: ChildAvatarColor;
  activeTrack: TrackId;
  initialProgress?: UserProgress;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authLoading: boolean;
  isAdmin: boolean;
  hasFull: boolean;
  emailVerified: boolean;
  currentDeviceId: string;
  activeDevices: DeviceSlot[];
  deviceLimitReached: boolean;
  deviceBusy: boolean;
  deviceSlotClaimed: boolean;
  kickedOutNotice: boolean;
  cloudProgress: Partial<UserProgress> | null;
  childrenProfiles: ChildProfile[];
  activeChild: ChildProfile | null;
  childrenLoaded: boolean;
  needsChildOnboarding: boolean;
  maxChildren: number;
  clearKickedOutNotice: () => void;
  clearCloudProgress: () => void;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  sendResetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  logout: () => Promise<void>;
  removeDevice: (deviceId: string) => Promise<void>;
  saveCloudProgress: (progress: UserProgress) => void;
  updateDisplayName: (name: string) => Promise<void>;
  selectChild: (childId: string) => void;
  addChildProfile: (input: AddChildInput) => Promise<ChildProfile>;
  updateChildProfile: (
    childId: string,
    patch: { nickname?: string; avatarColor?: ChildAvatarColor; activeTrack?: TrackId }
  ) => Promise<void>;
  deleteChildProfile: (childId: string) => Promise<void>;
  saveChildProgress: (childId: string, progress: UserProgress) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function sanitizeDisplayName(name: string | null | undefined, email: string | null | undefined): string {
  const base = (name || email?.split('@')[0] || 'Pengguna').trim();
  const safe = base.length >= 1 ? base : 'Pengguna';
  return safe.slice(0, 80);
}

function sanitizeNickname(name: string): string {
  const trimmed = name.trim();
  return (trimmed.length >= 1 ? trimmed : 'Anak').slice(0, 40);
}

function sanitizePhotoUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== 'string') return null;
  return url.length <= 300 ? url : null;
}

function readStoredActiveChildId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_CHILD_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredActiveChildId(childId: string | null) {
  try {
    if (childId) localStorage.setItem(ACTIVE_CHILD_STORAGE_KEY, childId);
    else localStorage.removeItem(ACTIVE_CHILD_STORAGE_KEY);
  } catch {
    // ignore storage quota errors
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAdminFlag, setIsAdminFlag] = useState(false);
  const [currentDeviceId] = useState<string>(() => getOrCreateDeviceId());
  const [activeDevices, setActiveDevices] = useState<DeviceSlot[]>([]);
  const [deviceLimitReached, setDeviceLimitReached] = useState(false);
  const [deviceBusy, setDeviceBusy] = useState(false);
  const [deviceSlotClaimed, setDeviceSlotClaimed] = useState(false);
  const [kickedOutNotice, setKickedOutNotice] = useState(false);
  const [cloudProgress, setCloudProgress] = useState<Partial<UserProgress> | null>(null);

  const [childrenProfiles, setChildrenProfiles] = useState<ChildProfile[]>([]);
  const [activeChildId, setActiveChildId] = useState<string | null>(readStoredActiveChildId);
  const [childrenLoaded, setChildrenLoaded] = useState(false);

  const profileUnsubRef = useRef<(() => void) | null>(null);
  const devicesUnsubRef = useRef<(() => void) | null>(null);
  const childrenUnsubRef = useRef<(() => void) | null>(null);
  const currentDeviceUnsubRef = useRef<(() => void) | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const childSaveTimersRef = useRef<Record<string, number>>({});
  const claimedRef = useRef(false);
  const signingOutVoluntarilyRef = useRef(false);
  const hydratedProgressForUidRef = useRef<string | null>(null);
  const childrenCountRef = useRef(0);
  const maxChildrenRef = useRef(DEFAULT_MAX_CHILDREN);

  const cleanupListeners = useCallback(() => {
    profileUnsubRef.current?.();
    profileUnsubRef.current = null;
    devicesUnsubRef.current?.();
    devicesUnsubRef.current = null;
    childrenUnsubRef.current?.();
    childrenUnsubRef.current = null;
    currentDeviceUnsubRef.current?.();
    currentDeviceUnsubRef.current = null;
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    Object.values(childSaveTimersRef.current).forEach((timerId) => {
      window.clearTimeout(timerId);
    });
    childSaveTimersRef.current = {};
    claimedRef.current = false;
    setDeviceSlotClaimed(false);
  }, []);

  useEffect(() => {
    testConnection();
  }, []);

  const claimDeviceSlot = useCallback(
    async (uid: string, maxAllowed: number) => {
      const devicesPath = `users/${uid}/devices`;
      const devRef = doc(db, 'users', uid, 'devices', currentDeviceId);
      const label = getDeviceLabel();

      setDeviceBusy(true);
      try {
        const devicesQuery = query(
          collection(db, 'users', uid, 'devices'),
          where('ownerId', '==', uid),
          limit(20)
        );
        const listSnap = await getDocs(devicesQuery);
        const existingDevices: DeviceSlot[] = listSnap.docs.map((d) => d.data() as DeviceSlot);
        const alreadyHere = existingDevices.find((d) => d.deviceId === currentDeviceId);

        if (alreadyHere) {
          await updateDoc(devRef, {
            label,
            lastActiveAt: serverTimestamp(),
          });
          claimedRef.current = true;
          setDeviceSlotClaimed(true);
          setDeviceLimitReached(false);
        } else if (existingDevices.length < maxAllowed) {
          await setDoc(devRef, {
            deviceId: currentDeviceId,
            ownerId: uid,
            label,
            createdAt: serverTimestamp(),
            lastActiveAt: serverTimestamp(),
          });
          claimedRef.current = true;
          setDeviceSlotClaimed(true);
          setDeviceLimitReached(false);
        } else {
          claimedRef.current = false;
          setDeviceSlotClaimed(false);
          setActiveDevices(existingDevices);
          setDeviceLimitReached(true);
          return;
        }

        currentDeviceUnsubRef.current?.();
        currentDeviceUnsubRef.current = onSnapshot(
          devRef,
          (snap) => {
            if (claimedRef.current && !snap.exists() && !signingOutVoluntarilyRef.current) {
              claimedRef.current = false;
              setDeviceSlotClaimed(false);
              setKickedOutNotice(true);
              cleanupListeners();
              signOut(auth).catch(() => {});
            }
          },
          (err) => {
            handleFirestoreError(err, OperationType.GET, `${devicesPath}/${currentDeviceId}`);
          }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, devicesPath);
      } finally {
        setDeviceBusy(false);
      }
    },
    [cleanupListeners, currentDeviceId]
  );

  const bootstrapUser = useCallback(
    async (firebaseUser: User) => {
      cleanupListeners();
      setChildrenLoaded(false);

      const emailVerified = firebaseUser.emailVerified;
      const emailLower = (firebaseUser.email || '').toLowerCase();
      const adminByEmail = isAdminEmail(emailLower, emailVerified);

      if (!emailVerified) {
        setProfile({
          uid: firebaseUser.uid,
          email: emailLower,
          displayName: sanitizeDisplayName(firebaseUser.displayName, emailLower),
          photoURL: sanitizePhotoUrl(firebaseUser.photoURL),
          role: 'user',
          subscriptionStatus: 'free',
          subscriptionPlan: 'free',
          subscriptionExpiresAt: null,
          maxDevices: DEFAULT_MAX_DEVICES,
          maxChildren: DEFAULT_MAX_CHILDREN,
        });
        setIsAdminFlag(false);
        setActiveDevices([]);
        setDeviceLimitReached(false);
        setDeviceSlotClaimed(false);
        setChildrenProfiles([]);
        setChildrenLoaded(true);
        return;
      }

      const userPath = `users/${firebaseUser.uid}`;
      const userRef = doc(db, 'users', firebaseUser.uid);

      try {
        let snap = await getDoc(userRef);
        if (!snap.exists()) {
          let initialMaxDevices = DEFAULT_MAX_DEVICES;
          try {
            const settingsSnap = await getDoc(doc(db, 'settings', 'app'));
            if (settingsSnap.exists()) {
              const rawVal = settingsSnap.data()?.defaultMaxDevices;
              if (typeof rawVal === 'number' && Number.isInteger(rawVal) && rawVal >= 1 && rawVal <= 10) {
                initialMaxDevices = rawVal;
              }
            }
          } catch {
            initialMaxDevices = DEFAULT_MAX_DEVICES;
          }

          const initialPayload: Record<string, unknown> = {
            uid: firebaseUser.uid,
            email: emailLower,
            displayName: sanitizeDisplayName(firebaseUser.displayName, emailLower),
            photoURL: sanitizePhotoUrl(firebaseUser.photoURL),
            role: adminByEmail ? 'admin' : 'user',
            subscriptionStatus: adminByEmail ? 'active' : 'free',
            subscriptionPlan: adminByEmail ? 'lifetime' : 'free',
            subscriptionExpiresAt: null,
            maxDevices: initialMaxDevices,
            maxChildren: adminByEmail ? 5 : DEFAULT_MAX_CHILDREN,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, initialPayload);
          snap = await getDoc(userRef);
        }

        const loadedProfile = snap.data() as UserProfile | undefined;
        let isAdminDoc = false;
        if (!adminByEmail) {
          try {
            const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
            isAdminDoc = adminSnap.exists();
          } catch {
            isAdminDoc = false;
          }
        }
        setIsAdminFlag(adminByEmail || isAdminDoc || loadedProfile?.role === 'admin');

        profileUnsubRef.current = onSnapshot(
          userRef,
          (docSnap) => {
            if (!docSnap.exists()) return;
            const data = docSnap.data() as UserProfile;
            setProfile(data);
            setIsAdminFlag(adminByEmail || isAdminDoc || data.role === 'admin');
            if (
              data.progressData &&
              hydratedProgressForUidRef.current !== firebaseUser.uid
            ) {
              hydratedProgressForUidRef.current = firebaseUser.uid;
              setCloudProgress(data.progressData);
            }
          },
          (err) => {
            handleFirestoreError(err, OperationType.GET, userPath);
          }
        );

        const devicesQuery = query(
          collection(db, 'users', firebaseUser.uid, 'devices'),
          where('ownerId', '==', firebaseUser.uid),
          limit(20)
        );
        devicesUnsubRef.current = onSnapshot(
          devicesQuery,
          (querySnap) => {
            const list = querySnap.docs.map((d) => d.data() as DeviceSlot);
            list.sort((a, b) => {
              const am =
                a.lastActiveAt && 'toMillis' in a.lastActiveAt
                  ? a.lastActiveAt.toMillis()
                  : 0;
              const bm =
                b.lastActiveAt && 'toMillis' in b.lastActiveAt
                  ? b.lastActiveAt.toMillis()
                  : 0;
              return bm - am;
            });
            setActiveDevices(list);
          },
          (err) => {
            handleFirestoreError(err, OperationType.LIST, `users/${firebaseUser.uid}/devices`);
          }
        );

        const childrenQuery = query(
          collection(db, 'users', firebaseUser.uid, 'children'),
          where('ownerId', '==', firebaseUser.uid),
          limit(10)
        );
        childrenUnsubRef.current = onSnapshot(
          childrenQuery,
          (querySnap) => {
            const list = querySnap.docs.map((d) => {
              const data = d.data() as Partial<ChildProfile>;
              return {
                id: data.id || d.id,
                ownerId: data.ownerId || firebaseUser.uid,
                nickname: sanitizeNickname(data.nickname || 'Anak'),
                avatarColor: data.avatarColor ?? 'sky',
                activeTrack: data.activeTrack ?? 'tka',
                progressData: normalizeProgress(data.progressData, data.activeTrack ?? 'tka'),
                createdAt: data.createdAt ?? null,
                updatedAt: data.updatedAt ?? null,
              } as ChildProfile;
            });
            list.sort((a, b) => {
              const am = a.createdAt && 'toMillis' in a.createdAt ? a.createdAt.toMillis() : 0;
              const bm = b.createdAt && 'toMillis' in b.createdAt ? b.createdAt.toMillis() : 0;
              return am - bm;
            });
            setChildrenProfiles(list);
            setChildrenLoaded(true);

            setActiveChildId((prevId) => {
              if (prevId && list.some((c) => c.id === prevId)) return prevId;
              const fallback = list[0]?.id ?? null;
              writeStoredActiveChildId(fallback);
              return fallback;
            });
          },
          (err) => {
            handleFirestoreError(err, OperationType.LIST, `users/${firebaseUser.uid}/children`);
            setChildrenLoaded(true);
          }
        );

        await claimDeviceSlot(
          firebaseUser.uid,
          loadedProfile?.maxDevices ?? DEFAULT_MAX_DEVICES
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, userPath);
        setChildrenLoaded(true);
      }
    },
    [claimDeviceSlot, cleanupListeners]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        signingOutVoluntarilyRef.current = false;
        await bootstrapUser(firebaseUser);
      } else {
        cleanupListeners();
        setProfile(null);
        setIsAdminFlag(false);
        setActiveDevices([]);
        setDeviceLimitReached(false);
        setCloudProgress(null);
        setChildrenProfiles([]);
        setChildrenLoaded(false);
        hydratedProgressForUidRef.current = null;
      }
      setAuthLoading(false);
    });
    return () => {
      unsub();
      cleanupListeners();
    };
  }, [bootstrapUser, cleanupListeners]);

  const loginWithGoogle = useCallback(async () => {
    setKickedOutNotice(false);
    await signInWithPopup(auth, googleProvider);
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    setKickedOutNotice(false);
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const registerWithEmail = useCallback(async (name: string, email: string, password: string) => {
    setKickedOutNotice(false);
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const safeName = sanitizeDisplayName(name, email);
    await updateProfile(cred.user, { displayName: safeName });
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // non-fatal if verification email throttled
    }
  }, []);

  const sendResetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const refreshVerificationStatus = useCallback(async () => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const refreshed = auth.currentUser;
    if (refreshed.emailVerified) {
      await refreshed.getIdToken(true);
      setUser(refreshed);
      await bootstrapUser(refreshed);
      return true;
    }
    return false;
  }, [bootstrapUser]);

  const logout = useCallback(async () => {
    signingOutVoluntarilyRef.current = true;
    const uid = auth.currentUser?.uid;
    const verified = auth.currentUser?.emailVerified;
    cleanupListeners();
    if (uid && verified) {
      try {
        await deleteDoc(doc(db, 'users', uid, 'devices', currentDeviceId));
      } catch {
        // ignore if already removed
      }
    }
    await signOut(auth);
    setDeviceLimitReached(false);
  }, [cleanupListeners, currentDeviceId]);

  const removeDevice = useCallback(
    async (targetDeviceId: string) => {
      const uid = auth.currentUser?.uid;
      if (!uid) return;
      const targetPath = `users/${uid}/devices/${targetDeviceId}`;
      setDeviceBusy(true);
      try {
        await deleteDoc(doc(db, 'users', uid, 'devices', targetDeviceId));
        if (targetDeviceId === currentDeviceId) {
          await logout();
        } else if (deviceLimitReached) {
          await claimDeviceSlot(uid, profile?.maxDevices ?? DEFAULT_MAX_DEVICES);
        }
      } catch (err) {
        throw handleFirestoreError(err, OperationType.DELETE, targetPath);
      } finally {
        setDeviceBusy(false);
      }
    },
    [claimDeviceSlot, currentDeviceId, deviceLimitReached, logout, profile?.maxDevices]
  );

  const saveCloudProgress = useCallback((progress: UserProgress) => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified || !claimedRef.current) return;

    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = window.setTimeout(async () => {
      const uid = auth.currentUser?.uid;
      if (!uid || !auth.currentUser?.emailVerified || !claimedRef.current) return;
      try {
        await updateDoc(doc(db, 'users', uid), {
          progressData: sanitizeProgressPayload(progress),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    }, 1500);
  }, []);

  const updateDisplayName = useCallback(async (name: string) => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified) return;
    const safeName = sanitizeDisplayName(name, current.email);
    await updateProfile(current, { displayName: safeName });
    try {
      await updateDoc(doc(db, 'users', current.uid), {
        displayName: safeName,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      throw handleFirestoreError(err, OperationType.UPDATE, `users/${current.uid}`);
    }
  }, []);

  const selectChild = useCallback((childId: string) => {
    setActiveChildId(childId);
    writeStoredActiveChildId(childId);
  }, []);

  const addChildProfile = useCallback(
    async (input: AddChildInput): Promise<ChildProfile> => {
      const current = auth.currentUser;
      if (!current || !current.emailVerified) {
        throw new Error('Silakan masuk dan verifikasi email terlebih dahulu.');
      }
      // First child is always free & mandatory on onboarding; extra children require slot quota
      if (childrenCountRef.current >= 1 && childrenCountRef.current >= maxChildrenRef.current) {
        throw new Error('CHILD_SLOT_LIMIT');
      }
      const childId = createChildId();
      const safeNickname = sanitizeNickname(input.nickname);
      const prog = input.initialProgress
        ? normalizeProgress({ ...input.initialProgress, activeTrack: input.activeTrack })
        : createFreshProgress(input.activeTrack);

      const childRef = doc(db, 'users', current.uid, 'children', childId);
      const payload = {
        id: childId,
        ownerId: current.uid,
        nickname: safeNickname,
        avatarColor: input.avatarColor,
        activeTrack: input.activeTrack,
        progressData: sanitizeProgressPayload(prog),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(childRef, payload);
      } catch (err) {
        throw handleFirestoreError(err, OperationType.CREATE, `users/${current.uid}/children/${childId}`);
      }

      const created: ChildProfile = {
        id: childId,
        ownerId: current.uid,
        nickname: safeNickname,
        avatarColor: input.avatarColor,
        activeTrack: input.activeTrack,
        progressData: prog,
      };
      setChildrenProfiles((prev) => {
        if (prev.some((c) => c.id === childId)) return prev;
        return [...prev, created];
      });
      setActiveChildId(childId);
      writeStoredActiveChildId(childId);
      return created;
    },
    []
  );

  const updateChildProfile = useCallback(
    async (
      childId: string,
      patch: { nickname?: string; avatarColor?: ChildAvatarColor; activeTrack?: TrackId }
    ) => {
      const current = auth.currentUser;
      if (!current || !current.emailVerified) return;
      const updatePayload: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (patch.nickname !== undefined) {
        updatePayload.nickname = sanitizeNickname(patch.nickname);
      }
      if (patch.avatarColor !== undefined) {
        updatePayload.avatarColor = patch.avatarColor;
      }
      if (patch.activeTrack !== undefined) {
        updatePayload.activeTrack = patch.activeTrack;
      }
      try {
        await updateDoc(doc(db, 'users', current.uid, 'children', childId), updatePayload);
      } catch (err) {
        throw handleFirestoreError(err, OperationType.UPDATE, `users/${current.uid}/children/${childId}`);
      }
    },
    []
  );

  const deleteChildProfile = useCallback(async (childId: string) => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified) return;
    if (childSaveTimersRef.current[childId]) {
      window.clearTimeout(childSaveTimersRef.current[childId]);
      delete childSaveTimersRef.current[childId];
    }
    try {
      await deleteDoc(doc(db, 'users', current.uid, 'children', childId));
    } catch (err) {
      throw handleFirestoreError(err, OperationType.DELETE, `users/${current.uid}/children/${childId}`);
    }
  }, []);

  const saveChildProgress = useCallback((childId: string, progress: UserProgress) => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified || !childId) return;

    if (childSaveTimersRef.current[childId]) {
      window.clearTimeout(childSaveTimersRef.current[childId]);
    }

    childSaveTimersRef.current[childId] = window.setTimeout(async () => {
      const uid = auth.currentUser?.uid;
      if (!uid || !auth.currentUser?.emailVerified) return;
      try {
        await updateDoc(doc(db, 'users', uid, 'children', childId), {
          activeTrack: progress.activeTrack,
          progressData: sanitizeProgressPayload(progress),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/children/${childId}`);
      }
    }, 1500);
  }, []);

  const activeChild = useMemo(() => {
    if (childrenProfiles.length === 0) return null;
    if (activeChildId) {
      const found = childrenProfiles.find((c) => c.id === activeChildId);
      if (found) return found;
    }
    return childrenProfiles[0];
  }, [activeChildId, childrenProfiles]);

  const isAdmin = isAdminFlag;
  const emailVerified = Boolean(user?.emailVerified);
  const hasFull = hasFullAccess(profile, isAdmin);
  const maxChildren = getMaxChildren(profile, isAdmin);
  childrenCountRef.current = childrenProfiles.length;
  maxChildrenRef.current = maxChildren;

  const needsChildOnboarding = Boolean(
    user && emailVerified && deviceSlotClaimed && childrenLoaded && childrenProfiles.length === 0
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authLoading,
        isAdmin,
        hasFull,
        emailVerified,
        currentDeviceId,
        activeDevices,
        deviceLimitReached,
        deviceBusy,
        deviceSlotClaimed,
        kickedOutNotice,
        cloudProgress,
        childrenProfiles,
        activeChild,
        childrenLoaded,
        needsChildOnboarding,
        maxChildren,
        clearKickedOutNotice: () => setKickedOutNotice(false),
        clearCloudProgress: () => setCloudProgress(null),
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        sendResetPassword,
        resendVerificationEmail,
        refreshVerificationStatus,
        logout,
        removeDevice,
        saveCloudProgress,
        updateDisplayName,
        selectChild,
        addChildProfile,
        updateChildProfile,
        deleteChildProfile,
        saveChildProgress,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
