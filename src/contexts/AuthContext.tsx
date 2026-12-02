import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import type { AppUser, UserRole } from '../types/gym';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
  testConnection,
} from '../services/firebase';
import { triggerHaptic } from '../utils/haptics';

export type WorkspaceMode = 'firebase' | 'demo';

interface AuthContextValue {
  user: AppUser | null;
  firebaseUser: FirebaseUser | null;
  loading: boolean;
  authReady: boolean;
  mode: WorkspaceMode;
  firebaseConnected: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  enterDemoMode: (role?: UserRole) => void;
  switchDemoRole: (role: UserRole) => void;
  updateCurrentUserProfile: (displayName: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEMO_SESSION_KEY = 'gymflow_demo_session';
const BOOTSTRAP_OWNER_EMAIL = 'dion.stacey03@gmail.com';

const DEMO_USERS: Record<UserRole, AppUser> = {
  owner: {
    uid: 'demo_owner',
    email: 'owner@example.com',
    displayName: 'Dinesh Perera',
    role: 'owner',
    createdAt: '2026-01-01T08:00:00+05:30',
    updatedAt: '2026-01-01T08:00:00+05:30',
  },
  admin: {
    uid: 'demo_admin',
    email: 'admin@example.com',
    displayName: 'Tharushi Wijesinghe',
    role: 'admin',
    createdAt: '2026-01-01T08:00:00+05:30',
    updatedAt: '2026-01-01T08:00:00+05:30',
  },
  trainer: {
    uid: 'demo_trainer',
    email: 'kasun.madushan@example.com',
    displayName: 'Kasun Madushan',
    role: 'trainer',
    trainerId: 'trn_kasun',
    photoURL: '/src/assets/images/trainer_marcus_1796222195531.jpg',
    createdAt: '2026-01-01T08:00:00+05:30',
    updatedAt: '2026-01-01T08:00:00+05:30',
  },
  receptionist: {
    uid: 'demo_receptionist',
    email: 'frontdesk@example.com',
    displayName: 'Nethmi Fernando',
    role: 'receptionist',
    createdAt: '2026-01-01T08:00:00+05:30',
    updatedAt: '2026-01-01T08:00:00+05:30',
  },
  member: {
    uid: 'demo_member',
    email: 'kavindu.perera@example.com',
    displayName: 'Kavindu Perera',
    role: 'member',
    memberId: 'mem_1001',
    createdAt: '2026-01-01T08:00:00+05:30',
    updatedAt: '2026-01-01T08:00:00+05:30',
  },
};

function mapFirebaseAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please verify your credentials.';
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in is not enabled in Firebase Console yet. Use Sign in with Google or enable Email/Password under Authentication > Sign-in method.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completion.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed.';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [mode, setMode] = useState<WorkspaceMode>('demo');
  const [firebaseConnected, setFirebaseConnected] = useState<boolean>(false);

  useEffect(() => {
    let unsub: (() => void) | undefined;

    const init = async () => {
      // Check saved demo session first if no Firebase user
      let savedDemoRole: UserRole | null = null;
      try {
        const raw = localStorage.getItem(DEMO_SESSION_KEY);
        if (raw && (raw in DEMO_USERS)) {
          savedDemoRole = raw as UserRole;
        }
      } catch {
        // ignore
      }

      if (isFirebaseConfigured && auth && db) {
        const online = await testConnection();
        setFirebaseConnected(online);

        unsub = onAuthStateChanged(auth, async (fbUser) => {
          if (fbUser) {
            setFirebaseUser(fbUser);
            setMode('firebase');
            try {
              const userRef = doc(db!, 'users', fbUser.uid);
              const snap = await getDoc(userRef);
              const isOwnerEmail =
                fbUser.email?.toLowerCase() === BOOTSTRAP_OWNER_EMAIL.toLowerCase() &&
                fbUser.emailVerified;

              if (snap.exists()) {
                const data = snap.data() as Partial<AppUser>;
                const resolvedRole: UserRole = isOwnerEmail ? 'owner' : (data.role || 'member');
                if (isOwnerEmail && data.role !== 'owner') {
                  await updateDoc(userRef, { role: 'owner', updatedAt: serverTimestamp() });
                }
                if (isOwnerEmail) {
                  await setDoc(
                    doc(db!, 'admins', fbUser.uid),
                    {
                      uid: fbUser.uid,
                      email: fbUser.email || BOOTSTRAP_OWNER_EMAIL,
                      role: 'owner',
                      createdAt: serverTimestamp(),
                    },
                    { merge: true }
                  );
                }
                setUser({
                  uid: fbUser.uid,
                  email: fbUser.email || data.email || '',
                  displayName: fbUser.displayName || data.displayName || 'GYMFLOW User',
                  role: resolvedRole,
                  photoURL: fbUser.photoURL || data.photoURL,
                  memberId: data.memberId,
                  trainerId: data.trainerId,
                  createdAt: typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                });
              } else {
                const initialRole: UserRole = isOwnerEmail ? 'owner' : 'member';
                const profilePayload = {
                  uid: fbUser.uid,
                  email: fbUser.email || '',
                  displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'GYMFLOW User',
                  role: initialRole,
                  ...(fbUser.photoURL ? { photoURL: fbUser.photoURL } : {}),
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                };
                await setDoc(userRef, profilePayload);
                if (isOwnerEmail) {
                  await setDoc(doc(db!, 'admins', fbUser.uid), {
                    uid: fbUser.uid,
                    email: fbUser.email || BOOTSTRAP_OWNER_EMAIL,
                    role: 'owner',
                    createdAt: serverTimestamp(),
                  });
                }
                setUser({
                  uid: fbUser.uid,
                  email: fbUser.email || '',
                  displayName: profilePayload.displayName,
                  role: initialRole,
                  photoURL: fbUser.photoURL || undefined,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                });
              }
              try {
                localStorage.removeItem(DEMO_SESSION_KEY);
              } catch {
                // ignore
              }
            } catch (err) {
              console.error('Error syncing user profile:', err);
              setUser({
                uid: fbUser.uid,
                email: fbUser.email || '',
                displayName: fbUser.displayName || 'GYMFLOW User',
                role:
                  fbUser.email?.toLowerCase() === BOOTSTRAP_OWNER_EMAIL.toLowerCase()
                    ? 'owner'
                    : 'member',
                photoURL: fbUser.photoURL || undefined,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              });
            }
          } else {
            setFirebaseUser(null);
            if (savedDemoRole) {
              setMode('demo');
              setUser(DEMO_USERS[savedDemoRole]);
            } else {
              setUser(null);
            }
          }
          setLoading(false);
          setAuthReady(true);
        });
      } else {
        setFirebaseConnected(false);
        if (savedDemoRole) {
          setMode('demo');
          setUser(DEMO_USERS[savedDemoRole]);
        }
        setLoading(false);
        setAuthReady(true);
      }
    };

    init();
    return () => {
      if (unsub) unsub();
    };
  }, []);

  const signInWithGoogle = async () => {
    if (!auth || !googleProvider) {
      throw new Error('Firebase Authentication is not configured in this environment.');
    }
    try {
      await signInWithPopup(auth, googleProvider);
      triggerHaptic('success');
    } catch (error) {
      triggerHaptic('error');
      throw new Error(mapFirebaseAuthError(error));
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    if (!auth) {
      throw new Error('Firebase Authentication is not configured.');
    }
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      triggerHaptic('success');
    } catch (error) {
      triggerHaptic('error');
      throw new Error(mapFirebaseAuthError(error));
    }
  };

  const registerWithEmail = async (name: string, email: string, password: string) => {
    if (!auth) {
      throw new Error('Firebase Authentication is not configured.');
    }
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Verification email best-effort
      }
      triggerHaptic('success');
    } catch (error) {
      triggerHaptic('error');
      throw new Error(mapFirebaseAuthError(error));
    }
  };

  const sendResetEmail = async (email: string) => {
    if (!auth) {
      throw new Error('Firebase Authentication is not configured.');
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      triggerHaptic('success');
    } catch (error) {
      triggerHaptic('error');
      throw new Error(mapFirebaseAuthError(error));
    }
  };

  const enterDemoMode = (role: UserRole = 'owner') => {
    triggerHaptic('success');
    setMode('demo');
    setUser(DEMO_USERS[role]);
    try {
      localStorage.setItem(DEMO_SESSION_KEY, role);
    } catch {
      // ignore
    }
  };

  const switchDemoRole = (role: UserRole) => {
    if (mode !== 'demo') return;
    triggerHaptic('toggle');
    setUser(DEMO_USERS[role]);
    try {
      localStorage.setItem(DEMO_SESSION_KEY, role);
    } catch {
      // ignore
    }
  };

  const updateCurrentUserProfile = async (displayName: string) => {
    if (!user) return;
    const trimmed = displayName.trim();
    if (!trimmed) throw new Error('Display name cannot be empty.');
    if (mode === 'firebase' && auth?.currentUser && db) {
      try {
        await updateProfile(auth.currentUser, { displayName: trimmed });
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: trimmed,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    }
    setUser((prev) => (prev ? { ...prev, displayName: trimmed, updatedAt: new Date().toISOString() } : prev));
    triggerHaptic('success');
  };

  const logout = async () => {
    triggerHaptic('light');
    try {
      localStorage.removeItem(DEMO_SESSION_KEY);
    } catch {
      // ignore
    }
    if (auth && firebaseUser) {
      await signOut(auth);
    }
    setUser(null);
    setFirebaseUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        firebaseUser,
        loading,
        authReady,
        mode,
        firebaseConnected,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        sendResetEmail,
        enterDemoMode,
        switchDemoRole,
        updateCurrentUserProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
