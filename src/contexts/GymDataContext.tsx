import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  AppNotification,
  AppUser,
  AttendanceRecord,
  ClassBooking,
  Equipment,
  Exercise,
  GymClass,
  GymSettings,
  MaintenanceRecord,
  Member,
  MemberPrivateNote,
  MembershipActionType,
  MembershipPlan,
  MembershipRecord,
  NotificationPreferences,
  PaymentMethod,
  PaymentRecord,
  ProgressLog,
  Trainer,
  TrainerCompensation,
  UserRole,
  WorkoutPlan,
  WorkoutSessionLog,
} from '../types/gym';
import { db, handleFirestoreError, OperationType } from '../services/firebase';
import { createDemoSeedData, type GymDataset } from '../services/seedData';
import { useAuth } from './AuthContext';
import { addDaysISO, generateId, getTodayISO } from '../utils/formatters';
import { hasPermission } from '../utils/rbac';

const DEMO_STORAGE_KEY = 'gymflow_demo_dataset_lk_v1';
const NOTIF_PREF_KEY = 'gymflow_notif_prefs_v1';

const DEFAULT_NOTIF_PREFS: NotificationPreferences = {
  membershipExpiration: true,
  paymentReminders: true,
  classReminders: true,
  attendanceAlerts: true,
  systemAnnouncements: true,
};

function toIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function normalizeDoc<T>(id: string, data: Record<string, unknown>): T {
  const copy: Record<string, unknown> = { ...data, id };
  if ('createdAt' in copy) copy.createdAt = toIso(copy.createdAt);
  if ('updatedAt' in copy) copy.updatedAt = toIso(copy.updatedAt);
  return copy as T;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) clean[k] = v;
  }
  return clean;
}

function timesOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  return startA < endB && startB < endA;
}

export interface AddMemberInput {
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender?: string;
  address: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  avatarUrl?: string;
  planId: string;
  membershipStartDate?: string;
  assignedTrainerId?: string;
}

export interface RecordPaymentInput {
  memberId: string;
  planName: string;
  membershipId?: string;
  amount: number;
  amountPaid: number;
  method: PaymentMethod;
  referenceNumber: string;
  notes: string;
  paymentDate?: string;
}

interface GymDataContextValue {
  loading: boolean;
  error: string | null;
  isDemoMode: boolean;
  members: Member[];
  privateNotes: MemberPrivateNote[];
  plans: MembershipPlan[];
  memberships: MembershipRecord[];
  attendance: AttendanceRecord[];
  payments: PaymentRecord[];
  trainers: Trainer[];
  compensations: TrainerCompensation[];
  exercises: Exercise[];
  workoutPlans: WorkoutPlan[];
  progressLogs: ProgressLog[];
  workoutLogs: WorkoutSessionLog[];
  classes: GymClass[];
  classBookings: ClassBooking[];
  equipment: Equipment[];
  maintenanceRecords: MaintenanceRecord[];
  notifications: AppNotification[];
  settings: GymSettings;
  usersList: AppUser[];
  notifPrefs: NotificationPreferences;
  updateNotifPrefs: (prefs: NotificationPreferences) => void;

  // Demo / Seed Management
  resetDemoData: () => void;
  seedFirestoreStarterData: () => Promise<void>;

  // Member actions
  addMember: (input: AddMemberInput) => Promise<Member>;
  updateMember: (memberId: string, updates: Partial<Member>) => Promise<void>;
  archiveMember: (memberId: string, archived?: boolean) => Promise<void>;
  deleteMember: (memberId: string) => Promise<void>;
  loadMemberPrivateNotes: (memberId: string) => Promise<MemberPrivateNote[]>;
  addMemberPrivateNote: (memberId: string, category: MemberPrivateNote['category'], content: string) => Promise<void>;

  // Plans & Memberships
  savePlan: (plan: Omit<MembershipPlan, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  applyMembershipAction: (
    memberId: string,
    planId: string,
    actionType: MembershipActionType,
    customStartDate?: string
  ) => Promise<void>;

  // Attendance
  checkInMember: (memberIdOrCodeOrToken: string, method: 'qr' | 'manual') => Promise<AttendanceRecord>;
  checkOutMember: (attendanceId: string) => Promise<void>;

  // Payments
  recordPayment: (input: RecordPaymentInput) => Promise<PaymentRecord>;
  settlePaymentBalance: (paymentId: string, additionalAmount: number) => Promise<void>;
  refundPayment: (paymentId: string, reason: string) => Promise<void>;

  // Trainers
  saveTrainer: (trainer: Omit<Trainer, 'id' | 'trainerCode' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  saveTrainerCompensation: (trainerId: string, comp: Omit<TrainerCompensation, 'id' | 'trainerId' | 'updatedAt'>) => Promise<void>;

  // Workouts & Progress
  saveExercise: (exercise: Omit<Exercise, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  saveWorkoutPlan: (plan: Omit<WorkoutPlan, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  deleteWorkoutPlan: (planId: string) => Promise<void>;
  addProgressLog: (log: Omit<ProgressLog, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  addWorkoutLog: (
    log: Omit<WorkoutSessionLog, 'id' | 'memberUid' | 'createdAt' | 'updatedAt'> & { memberUid?: string }
  ) => Promise<WorkoutSessionLog>;
  deleteWorkoutLog: (logId: string) => Promise<void>;

  // Classes & Bookings
  saveGymClass: (gymClass: Omit<GymClass, 'id' | 'enrolledCount' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  cancelGymClass: (classId: string) => Promise<void>;
  bookClass: (classId: string, memberId: string) => Promise<void>;
  updateBookingStatus: (bookingId: string, status: ClassBooking['status']) => Promise<void>;

  // Equipment & Maintenance
  saveEquipment: (item: Omit<Equipment, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  deleteEquipment: (equipmentId: string) => Promise<void>;
  addMaintenanceRecord: (rec: Omit<MaintenanceRecord, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;

  // Notifications
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  pushNotification: (notif: Omit<AppNotification, 'id' | 'read' | 'createdAt' | 'updatedAt'>) => Promise<void>;

  // Settings & Users
  updateSettings: (updates: Partial<GymSettings>) => Promise<void>;
  updateUserRole: (uid: string, role: UserRole) => Promise<void>;
}

const GymDataContext = createContext<GymDataContextValue | undefined>(undefined);

function loadDemoDataset(): GymDataset {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GymDataset>;
      if (parsed && Array.isArray(parsed.members) && parsed.settings) {
        if (!Array.isArray(parsed.workoutLogs)) {
          const fallback = createDemoSeedData();
          return { ...(parsed as GymDataset), workoutLogs: fallback.workoutLogs };
        }
        return parsed as GymDataset;
      }
    }
  } catch {
    // ignore storage errors
  }
  const fresh = createDemoSeedData();
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // ignore
  }
  return fresh;
}

export function GymDataProvider({ children }: { children: React.ReactNode }) {
  const { user, authReady, mode } = useAuth();
  const isDemoMode = mode === 'demo';

  const [demoData, setDemoData] = useState<GymDataset>(() => loadDemoDataset());
  const [fsMembers, setFsMembers] = useState<Member[]>([]);
  const [fsPrivateNotes, setFsPrivateNotes] = useState<MemberPrivateNote[]>([]);
  const [fsPlans, setFsPlans] = useState<MembershipPlan[]>([]);
  const [fsMemberships, setFsMemberships] = useState<MembershipRecord[]>([]);
  const [fsAttendance, setFsAttendance] = useState<AttendanceRecord[]>([]);
  const [fsPayments, setFsPayments] = useState<PaymentRecord[]>([]);
  const [fsTrainers, setFsTrainers] = useState<Trainer[]>([]);
  const [fsCompensations, setFsCompensations] = useState<TrainerCompensation[]>([]);
  const [fsExercises, setFsExercises] = useState<Exercise[]>([]);
  const [fsWorkoutPlans, setFsWorkoutPlans] = useState<WorkoutPlan[]>([]);
  const [fsProgressLogs, setFsProgressLogs] = useState<ProgressLog[]>([]);
  const [fsWorkoutLogs, setFsWorkoutLogs] = useState<WorkoutSessionLog[]>([]);
  const [fsClasses, setFsClasses] = useState<GymClass[]>([]);
  const [fsClassBookings, setFsClassBookings] = useState<ClassBooking[]>([]);
  const [fsEquipment, setFsEquipment] = useState<Equipment[]>([]);
  const [fsMaintenanceRecords, setFsMaintenanceRecords] = useState<MaintenanceRecord[]>([]);
  const [fsNotifications, setFsNotifications] = useState<AppNotification[]>([]);
  const [fsSettings, setFsSettings] = useState<GymSettings>(() => createDemoSeedData().settings);
  const [fsUsersList, setFsUsersList] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(() => {
    try {
      const saved = localStorage.getItem(NOTIF_PREF_KEY);
      if (saved) return { ...DEFAULT_NOTIF_PREFS, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_NOTIF_PREFS;
  });

  const updateNotifPrefs = (prefs: NotificationPreferences) => {
    setNotifPrefs(prefs);
    try {
      localStorage.setItem(NOTIF_PREF_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  };

  // Persist demo dataset updates
  const updateDemo = useCallback((updater: (prev: GymDataset) => GymDataset) => {
    setDemoData((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // Live Firestore subscriptions when authenticated with Firebase
  useEffect(() => {
    if (!authReady || !user || mode !== 'firebase' || !db) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    // Clear previously authenticated data immediately when the account or role
    // changes; listeners may take a moment to deliver the new scoped snapshot.
    setFsMembers([]);
    setFsMemberships([]);
    setFsAttendance([]);
    setFsPayments([]);
    setFsProgressLogs([]);
    setFsWorkoutLogs([]);
    setFsClassBookings([]);
    setFsWorkoutPlans([]);
    setFsNotifications([]);
    setFsUsersList([]);
    const unsubs: Array<() => void> = [];
    const isStaff = hasPermission(user.role, 'manage_members') || user.role === 'trainer';

    const attach = <T extends object>(
      path: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
      refQuery = query(collection(db!, path))
    ) => {
      const unsub = onSnapshot(
        refQuery,
        (snap) => {
          const rows = snap.docs.map((d) => normalizeDoc<T>(d.id, d.data() as Record<string, unknown>));
          setter(rows);
          setLoading(false);
        },
        (err) => {
          console.warn(`Firestore listener warning (${path}):`, err.message);
          setLoading(false);
        }
      );
      unsubs.push(unsub);
    };

    // Members & operational collections scoped by RBAC
    if (isStaff) {
      attach<Member>('members', setFsMembers);
      attach<MembershipRecord>('memberships', setFsMemberships);
      attach<AttendanceRecord>('attendance', setFsAttendance);
      attach<PaymentRecord>('payments', setFsPayments);
      attach<MaintenanceRecord>('maintenanceRecords', setFsMaintenanceRecords);
      attach<AppNotification>('notifications', setFsNotifications);
      attach<WorkoutSessionLog>('workoutLogs', setFsWorkoutLogs);
    } else {
      // Members receive only records linked to their own profile. The queries
      // mirror Firestore rules so authorization and client data scope agree.
      if (user.memberId) {
        attach<Member>('members', setFsMembers, query(collection(db, 'members'), where('id', '==', user.memberId)));
        attach<MembershipRecord>('memberships', setFsMemberships, query(collection(db, 'memberships'), where('memberId', '==', user.memberId)));
        attach<AttendanceRecord>('attendance', setFsAttendance, query(collection(db, 'attendance'), where('memberId', '==', user.memberId)));
        attach<PaymentRecord>('payments', setFsPayments, query(collection(db, 'payments'), where('memberId', '==', user.memberId)));
        attach<ProgressLog>('progressLogs', setFsProgressLogs, query(collection(db, 'progressLogs'), where('memberId', '==', user.memberId)));
        attach<ClassBooking>('classBookings', setFsClassBookings, query(collection(db, 'classBookings'), where('memberId', '==', user.memberId)));
        attach<WorkoutPlan>('workoutPlans', setFsWorkoutPlans, query(collection(db, 'workoutPlans'), where('assignedMemberId', '==', user.memberId)));
      } else {
        // Legacy member accounts without a profile link see only their own
        // member record; they must link a profile before accessing histories.
        attach<Member>('members', setFsMembers, query(collection(db, 'members'), where('ownerUid', '==', user.uid)));
      }
      attach<AppNotification>('notifications', setFsNotifications, query(collection(db, 'notifications'), where('recipientUid', '==', user.uid)));
      attach<WorkoutSessionLog>('workoutLogs', setFsWorkoutLogs, query(collection(db, 'workoutLogs'), where('memberUid', '==', user.uid)));
    }

    attach<MembershipPlan>('membershipPlans', setFsPlans);
    attach<Trainer>('trainers', setFsTrainers);
    attach<Exercise>('exercises', setFsExercises);
    if (isStaff) {
      attach<WorkoutPlan>('workoutPlans', setFsWorkoutPlans);
      attach<ProgressLog>('progressLogs', setFsProgressLogs);
      attach<ClassBooking>('classBookings', setFsClassBookings);
    }
    attach<GymClass>('classes', setFsClasses);
    attach<Equipment>('equipment', setFsEquipment);

    if (user.role === 'owner' || user.role === 'admin') {
      attach<AppUser>('users', setFsUsersList);
    }

    const settingsUnsub = onSnapshot(
      doc(db, 'settings', 'gym_profile'),
      (snap) => {
        if (snap.exists()) {
          setFsSettings(normalizeDoc<GymSettings & Record<string, unknown>>(snap.id, snap.data() as Record<string, unknown>) as unknown as GymSettings);
        }
      },
      (err) => {
        console.warn('Settings listener warning:', err.message);
      }
    );
    unsubs.push(settingsUnsub);

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, user, mode]);

  const members = isDemoMode ? demoData.members : fsMembers;
  const privateNotes = isDemoMode ? demoData.privateNotes : fsPrivateNotes;
  const plans = isDemoMode ? demoData.plans : fsPlans;
  const memberships = isDemoMode ? demoData.memberships : fsMemberships;
  const attendance = isDemoMode ? demoData.attendance : fsAttendance;
  const payments = isDemoMode ? demoData.payments : fsPayments;
  const trainers = isDemoMode ? demoData.trainers : fsTrainers;
  const compensations = isDemoMode ? demoData.compensations : fsCompensations;
  const exercises = isDemoMode ? demoData.exercises : fsExercises;
  const workoutPlans = isDemoMode ? demoData.workoutPlans : fsWorkoutPlans;
  const progressLogs = isDemoMode ? demoData.progressLogs : fsProgressLogs;
  const workoutLogs = isDemoMode ? demoData.workoutLogs : fsWorkoutLogs;
  const classes = isDemoMode ? demoData.classes : fsClasses;
  const classBookings = isDemoMode ? demoData.classBookings : fsClassBookings;
  const equipment = isDemoMode ? demoData.equipment : fsEquipment;
  const maintenanceRecords = isDemoMode ? demoData.maintenanceRecords : fsMaintenanceRecords;
  const notifications = isDemoMode ? demoData.notifications : fsNotifications;
  const settings = isDemoMode ? demoData.settings : fsSettings;
  const usersList = isDemoMode
    ? [
        { uid: 'demo_owner', email: 'owner@example.com', displayName: 'Dinesh Perera', role: 'owner' as UserRole, createdAt: '', updatedAt: '' },
        { uid: 'demo_admin', email: 'admin@example.com', displayName: 'Tharushi Wijesinghe', role: 'admin' as UserRole, createdAt: '', updatedAt: '' },
        { uid: 'demo_trainer', email: 'kasun.madushan@example.com', displayName: 'Kasun Madushan', role: 'trainer' as UserRole, createdAt: '', updatedAt: '' },
        { uid: 'demo_receptionist', email: 'frontdesk@example.com', displayName: 'Nethmi Fernando', role: 'receptionist' as UserRole, createdAt: '', updatedAt: '' },
        { uid: 'demo_member', email: 'kavindu.perera@example.com', displayName: 'Kavindu Perera', role: 'member' as UserRole, createdAt: '', updatedAt: '' },
      ]
    : fsUsersList;

  const resetDemoData = () => {
    const fresh = createDemoSeedData();
    setDemoData(fresh);
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  };

  const seedFirestoreStarterData = async () => {
    if (!db || !user) throw new Error('Must be signed in to Cloud Firestore to seed starter records.');
    const seed = createDemoSeedData();
    const batch = writeBatch(db);

    batch.set(doc(db, 'settings', 'gym_profile'), {
      ...stripUndefined(seed.settings as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });

    for (const p of seed.plans) {
      batch.set(doc(db, 'membershipPlans', p.id), {
        ...stripUndefined(p as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const t of seed.trainers) {
      batch.set(doc(db, 'trainers', t.id), {
        ...stripUndefined(t as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const ex of seed.exercises) {
      batch.set(doc(db, 'exercises', ex.id), {
        ...stripUndefined(ex as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const eq of seed.equipment) {
      batch.set(doc(db, 'equipment', eq.id), {
        ...stripUndefined(eq as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const m of seed.members) {
      batch.set(doc(db, 'members', m.id), {
        ...stripUndefined({ ...m, ownerUid: user.uid } as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const wp of seed.workoutPlans) {
      batch.set(doc(db, 'workoutPlans', wp.id), {
        ...stripUndefined(wp as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const cls of seed.classes) {
      batch.set(doc(db, 'classes', cls.id), {
        ...stripUndefined(cls as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const pay of seed.payments) {
      batch.set(doc(db, 'payments', pay.id), {
        ...stripUndefined({ ...pay, recordedByUid: user.uid } as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const att of seed.attendance) {
      batch.set(doc(db, 'attendance', att.id), {
        ...stripUndefined({ ...att, recordedByUid: user.uid } as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const n of seed.notifications) {
      batch.set(doc(db, 'notifications', n.id), {
        ...stripUndefined({ ...n, recipientUid: user.uid } as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const wl of seed.workoutLogs) {
      batch.set(doc(db, 'workoutLogs', wl.id), {
        ...stripUndefined({ ...wl, memberUid: user.uid } as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'batch_seed');
    }
  };

  // --- MEMBER WORKFLOWS ---
  const addMember = async (input: AddMemberInput): Promise<Member> => {
    const emailNorm = input.email.trim().toLowerCase();
    if (members.some((m) => m.email.toLowerCase() === emailNorm && !m.archived)) {
      throw new Error('A member with this email address is already registered.');
    }
    const plan = plans.find((p) => p.id === input.planId);
    if (!plan) throw new Error('Selected membership plan was not found.');

    const trainer = trainers.find((t) => t.id === input.assignedTrainerId);
    const startDate = input.membershipStartDate || getTodayISO();
    const expiryDate = addDaysISO(startDate, plan.durationDays);
    const nextNum =
      1001 +
      members.reduce((max, m) => {
        const parsed = Number.parseInt(m.memberCode.replace(/\D/g, ''), 10);
        return Number.isFinite(parsed) && parsed >= max ? parsed - 1000 : max;
      }, members.length);
    const id = generateId('mem');
    const memberCode = `GF-${nextNum}`;
    const nowIso = new Date().toISOString();

    const newMember: Member = {
      id,
      memberCode,
      fullName: input.fullName.trim(),
      email: emailNorm,
      phone: input.phone.trim(),
      dateOfBirth: input.dateOfBirth,
      gender: input.gender || undefined,
      address: input.address.trim(),
      emergencyContactName: input.emergencyContactName.trim(),
      emergencyContactPhone: input.emergencyContactPhone.trim(),
      avatarUrl: input.avatarUrl || undefined,
      registrationDate: getTodayISO(),
      planId: plan.id,
      planName: plan.name,
      membershipStartDate: startDate,
      membershipExpiryDate: expiryDate,
      status: 'active',
      assignedTrainerId: trainer?.id,
      assignedTrainerName: trainer?.name,
      ownerUid: user?.uid || 'demo_owner',
      qrToken: `GYMFLOW:${id}:${memberCode}`,
      archived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const mshipRecord: MembershipRecord = {
      id: generateId('mship'),
      memberId: id,
      memberName: newMember.fullName,
      planId: plan.id,
      planName: plan.name,
      startDate,
      expiryDate,
      price: plan.price,
      status: 'active',
      actionType: 'assigned',
      authorizedByUid: user?.uid || 'demo_owner',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (isDemoMode) {
      updateDemo((prev) => ({
        ...prev,
        members: [newMember, ...prev.members],
        memberships: [mshipRecord, ...prev.memberships],
      }));
      return newMember;
    }

    if (!db || !user) throw new Error('Not connected to Firestore.');
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'members', id), {
        ...stripUndefined(newMember as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'memberships', mshipRecord.id), {
        ...stripUndefined(mshipRecord as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `members/${id}`);
    }
    return newMember;
  };

  const updateMember = async (memberId: string, updates: Partial<Member>) => {
    const nowIso = new Date().toISOString();
    if (isDemoMode) {
      updateDemo((prev) => ({
        ...prev,
        members: prev.members.map((m) => (m.id === memberId ? { ...m, ...updates, updatedAt: nowIso } : m)),
      }));
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      const sanitized = stripUndefined({ ...updates, updatedAt: serverTimestamp() } as Record<string, unknown>);
      delete sanitized.id;
      delete sanitized.ownerUid;
      delete sanitized.createdAt;
      await updateDoc(doc(db, 'members', memberId), sanitized);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `members/${memberId}`);
    }
  };

  const archiveMember = async (memberId: string, archived = true) => {
    await updateMember(memberId, { archived, status: archived ? 'suspended' : 'active' });
  };

  const deleteMember = async (memberId: string) => {
    if (isDemoMode) {
      updateDemo((prev) => ({
        ...prev,
        members: prev.members.filter((m) => m.id !== memberId),
      }));
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      await deleteDoc(doc(db, 'members', memberId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `members/${memberId}`);
    }
  };

  const loadMemberPrivateNotes = async (memberId: string): Promise<MemberPrivateNote[]> => {
    if (!hasPermission(user?.role, 'view_private_notes')) {
      return [];
    }
    if (isDemoMode) {
      return demoData.privateNotes.filter((n) => n.memberId === memberId);
    }
    if (!db) return [];
    try {
      const snap = await getDocs(collection(db, 'members', memberId, 'privateNotes'));
      const notes = snap.docs.map((d) => normalizeDoc<MemberPrivateNote & Record<string, unknown>>(d.id, d.data() as Record<string, unknown>) as unknown as MemberPrivateNote);
      setFsPrivateNotes((prev) => [...prev.filter((n) => n.memberId !== memberId), ...notes]);
      return notes;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `members/${memberId}/privateNotes`);
    }
  };

  const addMemberPrivateNote = async (
    memberId: string,
    category: MemberPrivateNote['category'],
    content: string
  ) => {
    if (!hasPermission(user?.role, 'edit_private_notes')) {
      throw new Error('You do not have permission to add private fitness or medical notes.');
    }
    const id = generateId('note');
    const nowIso = new Date().toISOString();
    const note: MemberPrivateNote = {
      id,
      memberId,
      authorUid: user?.uid || 'demo_trainer',
      authorName: user?.displayName || 'Staff',
      category,
      content: content.trim(),
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    if (isDemoMode) {
      updateDemo((prev) => ({ ...prev, privateNotes: [note, ...prev.privateNotes] }));
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      await setDoc(doc(db, 'members', memberId, 'privateNotes', id), {
        ...note,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setFsPrivateNotes((prev) => [note, ...prev]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `members/${memberId}/privateNotes/${id}`);
    }
  };

  // --- MEMBERSHIP PLANS & ASSIGNMENTS ---
  const savePlan = async (
    planInput: Omit<MembershipPlan, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    const id = existingId || generateId('plan');
    const nowIso = new Date().toISOString();
    if (isDemoMode) {
      updateDemo((prev) => {
        if (existingId) {
          return {
            ...prev,
            plans: prev.plans.map((p) => (p.id === existingId ? { ...p, ...planInput, updatedAt: nowIso } : p)),
          };
        }
        return {
          ...prev,
          plans: [...prev.plans, { id, ...planInput, createdAt: nowIso, updatedAt: nowIso }],
        };
      });
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      if (existingId) {
        await updateDoc(doc(db, 'membershipPlans', existingId), {
          ...stripUndefined(planInput as unknown as Record<string, unknown>),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'membershipPlans', id), {
          id,
          ...stripUndefined(planInput as unknown as Record<string, unknown>),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `membershipPlans/${id}`);
    }
  };

  const applyMembershipAction = async (
    memberId: string,
    planId: string,
    actionType: MembershipActionType,
    customStartDate?: string
  ) => {
    const member = members.find((m) => m.id === memberId);
    const plan = plans.find((p) => p.id === planId);
    if (!member) throw new Error('Member not found.');
    if (!plan) throw new Error('Membership plan not found.');

    const today = getTodayISO();
    let startDate = customStartDate || today;
    if (actionType === 'renewed' && member.membershipExpiryDate > today) {
      startDate = member.membershipExpiryDate;
    }
    const expiryDate =
      actionType === 'suspended' || actionType === 'cancelled'
        ? member.membershipExpiryDate
        : addDaysISO(startDate, plan.durationDays);

    const newStatus: Member['status'] =
      actionType === 'suspended'
        ? 'suspended'
        : actionType === 'cancelled'
          ? 'expired'
          : 'active';

    const recordStatus: MembershipRecord['status'] =
      actionType === 'suspended'
        ? 'suspended'
        : actionType === 'cancelled'
          ? 'cancelled'
          : 'active';

    const recId = generateId('mship');
    const nowIso = new Date().toISOString();
    const record: MembershipRecord = {
      id: recId,
      memberId: member.id,
      memberName: member.fullName,
      planId: plan.id,
      planName: plan.name,
      startDate,
      expiryDate,
      price: plan.price,
      status: recordStatus,
      actionType,
      authorizedByUid: user?.uid || 'demo_owner',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (isDemoMode) {
      updateDemo((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === memberId
            ? {
                ...m,
                planId: plan.id,
                planName: plan.name,
                membershipStartDate: startDate,
                membershipExpiryDate: expiryDate,
                status: newStatus,
                updatedAt: nowIso,
              }
            : m
        ),
        memberships: [record, ...prev.memberships],
      }));
      return;
    }

    if (!db) throw new Error('Not connected to Firestore.');
    try {
      await runTransaction(db, async (tx) => {
        const memRef = doc(db!, 'members', memberId);
        const memSnap = await tx.get(memRef);
        if (!memSnap.exists()) throw new Error('Member record missing in Firestore.');
        tx.update(memRef, {
          planId: plan.id,
          planName: plan.name,
          membershipStartDate: startDate,
          membershipExpiryDate: expiryDate,
          status: newStatus,
          updatedAt: serverTimestamp(),
        });
        tx.set(doc(db!, 'memberships', recId), {
          ...record,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `memberships/${recId}`);
    }
  };

  // --- ATTENDANCE ---
  const checkInMember = async (memberIdOrCodeOrToken: string, method: 'qr' | 'manual'): Promise<AttendanceRecord> => {
    const token = memberIdOrCodeOrToken.trim();
    const member = members.find(
      (m) =>
        m.id === token ||
        m.memberCode.toLowerCase() === token.toLowerCase() ||
        m.qrToken.toLowerCase() === token.toLowerCase()
    );
    if (!member) {
      throw new Error('No member matched that ID, code, or QR token.');
    }
    if (member.archived) {
      throw new Error(`${member.fullName} is archived and cannot check in.`);
    }
    if (member.status !== 'active') {
      throw new Error(`Check-in denied: ${member.fullName}'s membership status is "${member.status}".`);
    }
    const today = getTodayISO();
    const attendanceToday = attendance.find(
      (a) => a.memberId === member.id && a.date === today
    );
    if (attendanceToday) {
      throw new Error(`${member.fullName} already has an attendance record today.`);
    }

    const nowIso = new Date().toISOString();
    const newAtt: AttendanceRecord = {
      id: generateId('att'),
      memberId: member.id,
      memberCode: member.memberCode,
      memberName: member.fullName,
      checkInTime: nowIso,
      date: today,
      method,
      status: 'checked_in',
      recordedByUid: user?.uid || 'demo_receptionist',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (isDemoMode) {
      updateDemo((prev) => ({ ...prev, attendance: [newAtt, ...prev.attendance] }));
      return newAtt;
    }

    if (!db) throw new Error('Not connected to Firestore.');
    try {
      // Serialize check-in against a deterministic per-member/day document so
      // simultaneous scans cannot create duplicate active attendance records.
      const attendanceId = `att_${member.id.slice(0, 88)}_${today.replace(/-/g, '')}`;
      const attendanceRef = doc(db, 'attendance', attendanceId);
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(attendanceRef);
        if (snap.exists()) {
          throw new Error(`${member.fullName} already has an attendance record today.`);
        }
        tx.set(attendanceRef, {
          ...newAtt,
          id: attendanceId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      return { ...newAtt, id: attendanceId };
    } catch (err) {
      if (err instanceof Error && err.message.includes('attendance record today')) throw err;
      handleFirestoreError(err, OperationType.CREATE, 'attendance/daily-check-in');
    }
  };

  const checkOutMember = async (attendanceId: string) => {
    const nowIso = new Date().toISOString();
    if (isDemoMode) {
      updateDemo((prev) => ({
        ...prev,
        attendance: prev.attendance.map((a) =>
          a.id === attendanceId ? { ...a, checkOutTime: nowIso, status: 'checked_out', updatedAt: nowIso } : a
        ),
      }));
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      await updateDoc(doc(db, 'attendance', attendanceId), {
        checkOutTime: nowIso,
        status: 'checked_out',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `attendance/${attendanceId}`);
    }
  };

  // --- PAYMENTS ---
  const recordPayment = async (input: RecordPaymentInput): Promise<PaymentRecord> => {
    const member = members.find((m) => m.id === input.memberId);
    if (!member) throw new Error('Member not found.');
    if (input.amount <= 0) throw new Error('Invoice amount must be greater than zero.');
    if (input.amountPaid < 0 || input.amountPaid > input.amount) {
      throw new Error('Paid amount must be between 0 and total invoice amount.');
    }

    const taxRate = settings.taxRatePct || 0;
    const taxAmount = Number(((input.amount * taxRate) / (100 + taxRate)).toFixed(2));
    const status: PaymentRecord['status'] =
      input.amountPaid === 0 ? 'pending' : input.amountPaid < input.amount ? 'partially_paid' : 'paid';

    const id = generateId('pay');
    const invoiceNum = `${settings.invoicePrefix || 'GF'}-2026-${String(401 + payments.length)}`;
    const nowIso = new Date().toISOString();
    const rec: PaymentRecord = {
      id,
      invoiceNumber: invoiceNum,
      memberId: member.id,
      memberName: member.fullName,
      membershipId: input.membershipId,
      planName: input.planName,
      amount: Number(input.amount.toFixed(2)),
      amountPaid: Number(input.amountPaid.toFixed(2)),
      taxAmount,
      currency: settings.currency,
      method: input.method,
      paymentDate: input.paymentDate || getTodayISO(),
      status,
      referenceNumber: input.referenceNumber.trim() || `TXN-${Date.now().toString().slice(-6)}`,
      notes: input.notes.trim(),
      recordedByUid: user?.uid || 'demo_owner',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (isDemoMode) {
      updateDemo((prev) => ({ ...prev, payments: [rec, ...prev.payments] }));
      return rec;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      await setDoc(doc(db, 'payments', id), {
        ...stripUndefined(rec as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `payments/${id}`);
    }
    return rec;
  };

  const settlePaymentBalance = async (paymentId: string, additionalAmount: number) => {
    const existing = payments.find((p) => p.id === paymentId);
    if (!existing) throw new Error('Payment record not found.');
    const nextPaid = Number(Math.min(existing.amount, existing.amountPaid + additionalAmount).toFixed(2));
    const nextStatus: PaymentRecord['status'] = nextPaid >= existing.amount ? 'paid' : 'partially_paid';
    const nowIso = new Date().toISOString();

    if (isDemoMode) {
      updateDemo((prev) => ({
        ...prev,
        payments: prev.payments.map((p) =>
          p.id === paymentId ? { ...p, amountPaid: nextPaid, status: nextStatus, updatedAt: nowIso } : p
        ),
      }));
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      await updateDoc(doc(db, 'payments', paymentId), {
        amountPaid: nextPaid,
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `payments/${paymentId}`);
    }
  };

  const refundPayment = async (paymentId: string, reason: string) => {
    if (!hasPermission(user?.role, 'issue_refunds')) {
      throw new Error('Only Owners or Administrators are authorized to issue payment refunds.');
    }
    const nowIso = new Date().toISOString();
    if (isDemoMode) {
      updateDemo((prev) => ({
        ...prev,
        payments: prev.payments.map((p) =>
          p.id === paymentId
            ? { ...p, status: 'refunded', amountPaid: 0, notes: `${p.notes ? p.notes + ' · ' : ''}Refunded: ${reason}`, updatedAt: nowIso }
            : p
        ),
      }));
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      const existing = payments.find((p) => p.id === paymentId);
      await updateDoc(doc(db, 'payments', paymentId), {
        status: 'refunded',
        amountPaid: 0,
        notes: `${existing?.notes ? existing.notes + ' · ' : ''}Refunded: ${reason}`,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `payments/${paymentId}`);
    }
  };

  // --- TRAINERS ---
  const saveTrainer = async (
    trainerInput: Omit<Trainer, 'id' | 'trainerCode' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    const id = existingId || generateId('trn');
    const nowIso = new Date().toISOString();
    const code = `TRN-${String(trainers.length + 1).padStart(2, '0')}`;
    if (isDemoMode) {
      updateDemo((prev) => {
        if (existingId) {
          return {
            ...prev,
            trainers: prev.trainers.map((t) => (t.id === existingId ? { ...t, ...trainerInput, updatedAt: nowIso } : t)),
          };
        }
        return {
          ...prev,
          trainers: [...prev.trainers, { id, trainerCode: code, ...trainerInput, createdAt: nowIso, updatedAt: nowIso }],
        };
      });
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      if (existingId) {
        await updateDoc(doc(db, 'trainers', existingId), {
          ...stripUndefined(trainerInput as unknown as Record<string, unknown>),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'trainers', id), {
          id,
          trainerCode: code,
          ...stripUndefined(trainerInput as unknown as Record<string, unknown>),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `trainers/${id}`);
    }
  };

  const saveTrainerCompensation = async (
    trainerId: string,
    comp: Omit<TrainerCompensation, 'id' | 'trainerId' | 'updatedAt'>
  ) => {
    if (!hasPermission(user?.role, 'view_trainer_compensation')) {
      throw new Error('Unauthorized to modify trainer compensation.');
    }
    const nowIso = new Date().toISOString();
    const id = `comp_${trainerId}`;
    if (isDemoMode) {
      updateDemo((prev) => {
        const exists = prev.compensations.some((c) => c.trainerId === trainerId);
        return {
          ...prev,
          compensations: exists
            ? prev.compensations.map((c) => (c.trainerId === trainerId ? { ...c, ...comp, updatedAt: nowIso } : c))
            : [...prev.compensations, { id, trainerId, ...comp, updatedAt: nowIso }],
        };
      });
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      await setDoc(doc(db, 'trainers', trainerId, 'compensation', id), {
        id,
        trainerId,
        ...comp,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `trainers/${trainerId}/compensation/${id}`);
    }
  };

  // --- WORKOUTS & PROGRESS ---
  const saveExercise = async (
    exInput: Omit<Exercise, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    const id = existingId || generateId('ex');
    const nowIso = new Date().toISOString();
    if (isDemoMode) {
      updateDemo((prev) => ({
        ...prev,
        exercises: existingId
          ? prev.exercises.map((e) => (e.id === existingId ? { ...e, ...exInput, updatedAt: nowIso } : e))
          : [...prev.exercises, { id, ...exInput, createdAt: nowIso, updatedAt: nowIso }],
      }));
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      if (existingId) {
        await updateDoc(doc(db, 'exercises', existingId), {
          ...stripUndefined(exInput as unknown as Record<string, unknown>),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'exercises', id), {
          id,
          ...stripUndefined(exInput as unknown as Record<string, unknown>),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `exercises/${id}`);
    }
  };

  const saveWorkoutPlan = async (
    wpInput: Omit<WorkoutPlan, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    const id = existingId || generateId('wp');
    const nowIso = new Date().toISOString();
    if (isDemoMode) {
      updateDemo((prev) => ({
        ...prev,
        workoutPlans: existingId
          ? prev.workoutPlans.map((w) => (w.id === existingId ? { ...w, ...wpInput, updatedAt: nowIso } : w))
          : [{ id, ...wpInput, createdAt: nowIso, updatedAt: nowIso }, ...prev.workoutPlans],
      }));
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      if (existingId) {
        await updateDoc(doc(db, 'workoutPlans', existingId), {
          ...stripUndefined(wpInput as unknown as Record<string, unknown>),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'workoutPlans', id), {
          id,
          ...stripUndefined(wpInput as unknown as Record<string, unknown>),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `workoutPlans/${id}`);
    }
  };

  const deleteWorkoutPlan = async (planId: string) => {
    if (isDemoMode) {
      updateDemo((prev) => ({
        ...prev,
        workoutPlans: prev.workoutPlans.filter((w) => w.id !== planId),
      }));
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      await deleteDoc(doc(db, 'workoutPlans', planId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `workoutPlans/${planId}`);
    }
  };

  const addProgressLog = async (logInput: Omit<ProgressLog, 'id' | 'createdAt' | 'updatedAt'>) => {
    const id = generateId('prog');
    const nowIso = new Date().toISOString();
    const entry: ProgressLog = { id, ...logInput, createdAt: nowIso, updatedAt: nowIso };
    if (isDemoMode) {
      updateDemo((prev) => ({ ...prev, progressLogs: [...prev.progressLogs, entry] }));
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      await setDoc(doc(db, 'progressLogs', id), {
        ...stripUndefined(entry as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `progressLogs/${id}`);
    }
  };

  const addWorkoutLog = async (
    logInput: Omit<WorkoutSessionLog, 'id' | 'memberUid' | 'createdAt' | 'updatedAt'> & { memberUid?: string }
  ): Promise<WorkoutSessionLog> => {
    const id = generateId('wlog');
    const nowIso = new Date().toISOString();
    const resolvedUid = logInput.memberUid || user?.uid || 'demo_member';
    const clampedExercises = logInput.exercises.slice(0, 30).map((ex) => ({
      exerciseId: ex.exerciseId.slice(0, 128),
      exerciseName: ex.exerciseName.trim().slice(0, 120),
      sets: ex.sets.slice(0, 20).map((s, idx) => ({
        setNumber: idx + 1,
        reps: Math.max(1, Math.min(500, Math.round(Number(s.reps) || 1))),
        weightKg: Math.max(0, Math.min(1000, Number(s.weightKg) || 0)),
        completed: Boolean(s.completed),
      })),
      ...(ex.notes?.trim() ? { notes: ex.notes.trim().slice(0, 300) } : {}),
    }));

    const entry: WorkoutSessionLog = {
      id,
      memberId: logInput.memberId.slice(0, 128),
      memberName: logInput.memberName.trim().slice(0, 120) || 'Member',
      memberUid: resolvedUid.slice(0, 128),
      ...(logInput.workoutPlanId ? { workoutPlanId: logInput.workoutPlanId.slice(0, 128) } : {}),
      ...(logInput.workoutPlanName ? { workoutPlanName: logInput.workoutPlanName.trim().slice(0, 120) } : {}),
      date: (logInput.date || getTodayISO()).slice(0, 30),
      ...(typeof logInput.durationMinutes === 'number' && !Number.isNaN(logInput.durationMinutes)
        ? { durationMinutes: Math.max(0, Math.min(600, Math.round(logInput.durationMinutes))) }
        : {}),
      exercises: clampedExercises,
      totalVolumeKg: Math.max(0, Math.min(1000000, Number(logInput.totalVolumeKg.toFixed(2)))),
      totalSets: Math.max(1, Math.min(300, Math.round(logInput.totalSets))),
      ...(logInput.notes?.trim() ? { notes: logInput.notes.trim().slice(0, 500) } : {}),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (isDemoMode) {
      updateDemo((prev) => ({ ...prev, workoutLogs: [entry, ...(prev.workoutLogs || [])] }));
      return entry;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      await setDoc(doc(db, 'workoutLogs', id), {
        ...stripUndefined(entry as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return entry;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `workoutLogs/${id}`);
      throw err;
    }
  };

  const deleteWorkoutLog = async (logId: string) => {
    if (isDemoMode) {
      updateDemo((prev) => ({
        ...prev,
        workoutLogs: (prev.workoutLogs || []).filter((l) => l.id !== logId),
      }));
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      await deleteDoc(doc(db, 'workoutLogs', logId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `workoutLogs/${logId}`);
    }
  };

  // --- CLASSES & BOOKINGS (CONFLICT & CAPACITY GUARDED) ---
  const saveGymClass = async (
    clsInput: Omit<GymClass, 'id' | 'enrolledCount' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    if (clsInput.startTime >= clsInput.endTime) {
      throw new Error('End time must be later than start time.');
    }

    // Conflict validation for trainer and room
    const conflicting = classes.find((c) => {
      if (c.id === existingId || c.status !== 'scheduled' || c.date !== clsInput.date) return false;
      if (!timesOverlap(clsInput.startTime, clsInput.endTime, c.startTime, c.endTime)) return false;
      return c.trainerId === clsInput.trainerId || c.room.toLowerCase() === clsInput.room.toLowerCase();
    });
    if (conflicting) {
      if (conflicting.trainerId === clsInput.trainerId) {
        throw new Error(
          `Trainer conflict: ${clsInput.trainerName} is already teaching "${conflicting.title}" (${conflicting.startTime}–${conflicting.endTime}).`
        );
      }
      throw new Error(
        `Room conflict: ${clsInput.room} is already booked for "${conflicting.title}" (${conflicting.startTime}–${conflicting.endTime}).`
      );
    }

    const id = existingId || generateId('cls');
    const nowIso = new Date().toISOString();
    if (isDemoMode) {
      updateDemo((prev) => ({
        ...prev,
        classes: existingId
          ? prev.classes.map((c) => (c.id === existingId ? { ...c, ...clsInput, updatedAt: nowIso } : c))
          : [...prev.classes, { id, ...clsInput, enrolledCount: 0, createdAt: nowIso, updatedAt: nowIso }],
      }));
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      if (existingId) {
        await updateDoc(doc(db, 'classes', existingId), {
          ...stripUndefined(clsInput as unknown as Record<string, unknown>),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'classes', id), {
          id,
          ...stripUndefined(clsInput as unknown as Record<string, unknown>),
          enrolledCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `classes/${id}`);
    }
  };

  const cancelGymClass = async (classId: string) => {
    const nowIso = new Date().toISOString();
    if (isDemoMode) {
      updateDemo((prev) => ({
        ...prev,
        classes: prev.classes.map((c) => (c.id === classId ? { ...c, status: 'cancelled', updatedAt: nowIso } : c)),
      }));
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      await updateDoc(doc(db, 'classes', classId), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `classes/${classId}`);
    }
  };

  const bookClass = async (classId: string, memberId: string) => {
    const cls = classes.find((c) => c.id === classId);
    const member = members.find((m) => m.id === memberId);
    if (!cls) throw new Error('Class not found.');
    if (!member) throw new Error('Member not found.');
    if (cls.status !== 'scheduled') throw new Error('Cannot book a cancelled or completed class.');
    if (member.status !== 'active') throw new Error(`${member.fullName} does not have an active membership.`);
    const existingBooking = classBookings.find((b) => b.classId === classId && b.memberId === memberId);
    if (existingBooking && existingBooking.status !== 'cancelled') {
      throw new Error(`${member.fullName} is already booked for this class.`);
    }

    // Stable booking IDs prevent concurrent duplicate reservations for the same
    // member/class pair. Application-generated IDs are short; cap defensively.
    const bookingId = `cb_${classId.slice(0, 50)}_${memberId.slice(0, 50)}`;
    const nowIso = new Date().toISOString();
    const booking: ClassBooking = {
      id: bookingId,
      classId,
      classTitle: cls.title,
      memberId: member.id,
      memberName: member.fullName,
      status: 'booked',
      bookedAt: nowIso,
      createdAt: existingBooking?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    if (isDemoMode) {
      if (cls.enrolledCount >= cls.capacity) {
        throw new Error('Class is at full capacity.');
      }
      updateDemo((prev) => ({
        ...prev,
        classes: prev.classes.map((c) =>
          c.id === classId ? { ...c, enrolledCount: c.enrolledCount + 1, updatedAt: nowIso } : c
        ),
        classBookings: existingBooking
          ? prev.classBookings.map((b) => (b.id === existingBooking.id ? { ...booking, createdAt: b.createdAt } : b))
          : [booking, ...prev.classBookings],
      }));
      return;
    }

    if (!db) throw new Error('Not connected to Firestore.');
    try {
      await runTransaction(db, async (tx) => {
        const clsRef = doc(db!, 'classes', classId);
        const bookingRef = doc(db!, 'classBookings', bookingId);
        const clsSnap = await tx.get(clsRef);
        const bookingSnap = await tx.get(bookingRef);
        if (!clsSnap.exists()) throw new Error('Class no longer exists.');
        const data = clsSnap.data() as GymClass;
        if (data.status !== 'scheduled') throw new Error('Class is no longer available.');
        if (data.enrolledCount >= data.capacity) throw new Error('Class is at full capacity.');
        if (bookingSnap.exists() && bookingSnap.data().status !== 'cancelled') {
          throw new Error(`${member.fullName} is already booked for this class.`);
        }
        tx.update(clsRef, {
          enrolledCount: data.enrolledCount + 1,
          updatedAt: serverTimestamp(),
        });
        if (bookingSnap.exists()) {
          // Keep immutable booking identity fields unchanged on rebooking.
          tx.update(bookingRef, {
            status: 'booked',
            bookedAt: nowIso,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(bookingRef, {
            ...booking,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      });
    } catch (err) {
      if (err instanceof Error && /capacity|already booked|no longer exists|no longer available/.test(err.message)) throw err;
      handleFirestoreError(err, OperationType.WRITE, `classBookings/${bookingId}`);
    }
  };

  const updateBookingStatus = async (bookingId: string, status: ClassBooking['status']) => {
    const existing = classBookings.find((b) => b.id === bookingId);
    if (!existing) throw new Error('Booking not found.');
    const nowIso = new Date().toISOString();

    if (isDemoMode) {
      if (existing.status === status) return;
      if (existing.status === 'attended') throw new Error('An attended booking cannot be changed.');
      if (existing.status === 'cancelled' && status === 'attended') {
        throw new Error('A cancelled booking cannot be marked attended.');
      }
      const classRecord = classes.find((c) => c.id === existing.classId);
      if (status === 'booked' && existing.status === 'cancelled' && classRecord && classRecord.enrolledCount >= classRecord.capacity) {
        throw new Error('Class is at full capacity.');
      }
      updateDemo((prev) => ({
        ...prev,
        classBookings: prev.classBookings.map((b) => (b.id === bookingId ? { ...b, status, updatedAt: nowIso } : b)),
        classes: prev.classes.map((c) => {
          if (c.id !== existing.classId) return c;
          if (status === 'cancelled' && existing.status === 'booked') {
            return { ...c, enrolledCount: Math.max(0, c.enrolledCount - 1), updatedAt: nowIso };
          }
          if (status === 'booked' && existing.status === 'cancelled') {
            return { ...c, enrolledCount: Math.min(c.capacity, c.enrolledCount + 1), updatedAt: nowIso };
          }
          return c;
        }),
      }));
      return;
    }

    if (!db) throw new Error('Not connected to Firestore.');
    try {
      await runTransaction(db, async (tx) => {
        const bRef = doc(db!, 'classBookings', bookingId);
        const bSnap = await tx.get(bRef);
        if (!bSnap.exists()) throw new Error('Booking not found.');
        const current = bSnap.data() as ClassBooking;
        if (current.status === status) return;
        if (current.status === 'attended') throw new Error('An attended booking cannot be changed.');
        if (current.status === 'cancelled' && status === 'attended') {
          throw new Error('A cancelled booking cannot be marked attended.');
        }
        const cRef = doc(db!, 'classes', current.classId);
        const cSnap = await tx.get(cRef);
        if (!cSnap.exists()) throw new Error('Class no longer exists.');
        const clsData = cSnap.data() as GymClass;
        if (status === 'booked' && current.status === 'cancelled' && clsData.enrolledCount >= clsData.capacity) {
          throw new Error('Class is at full capacity.');
        }
        tx.update(bRef, { status, ...(status === 'booked' ? { bookedAt: nowIso } : {}), updatedAt: serverTimestamp() });
        if (status === 'cancelled' && current.status === 'booked') {
          tx.update(cRef, { enrolledCount: Math.max(0, clsData.enrolledCount - 1), updatedAt: serverTimestamp() });
        } else if (status === 'booked' && current.status === 'cancelled') {
          tx.update(cRef, { enrolledCount: clsData.enrolledCount + 1, updatedAt: serverTimestamp() });
        }
      });
    } catch (err) {
      if (err instanceof Error && /capacity|Booking not found|attended booking|Class no longer exists/.test(err.message)) throw err;
      handleFirestoreError(err, OperationType.UPDATE, `classBookings/${bookingId}`);
    }
  };

  // --- EQUIPMENT ---
  const saveEquipment = async (
    itemInput: Omit<Equipment, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    const id = existingId || generateId('eq');
    const nowIso = new Date().toISOString();
    if (isDemoMode) {
      updateDemo((prev) => ({
        ...prev,
        equipment: existingId
          ? prev.equipment.map((e) => (e.id === existingId ? { ...e, ...itemInput, updatedAt: nowIso } : e))
          : [{ id, ...itemInput, createdAt: nowIso, updatedAt: nowIso }, ...prev.equipment],
      }));
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      if (existingId) {
        await updateDoc(doc(db, 'equipment', existingId), {
          ...stripUndefined(itemInput as unknown as Record<string, unknown>),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'equipment', id), {
          id,
          ...stripUndefined(itemInput as unknown as Record<string, unknown>),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `equipment/${id}`);
    }
  };

  const deleteEquipment = async (equipmentId: string) => {
    if (isDemoMode) {
      updateDemo((prev) => ({
        ...prev,
        equipment: prev.equipment.filter((e) => e.id !== equipmentId),
      }));
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      await deleteDoc(doc(db, 'equipment', equipmentId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `equipment/${equipmentId}`);
    }
  };

  const addMaintenanceRecord = async (recInput: Omit<MaintenanceRecord, 'id' | 'createdAt' | 'updatedAt'>) => {
    const id = generateId('mnt');
    const nowIso = new Date().toISOString();
    const record: MaintenanceRecord = { id, ...recInput, createdAt: nowIso, updatedAt: nowIso };
    if (isDemoMode) {
      updateDemo((prev) => ({
        ...prev,
        maintenanceRecords: [record, ...prev.maintenanceRecords],
        equipment: prev.equipment.map((e) =>
          e.id === recInput.equipmentId
            ? {
                ...e,
                lastMaintenanceDate: recInput.status === 'completed' ? recInput.date : e.lastMaintenanceDate,
                status: recInput.status === 'completed' ? 'available' : 'under_maintenance',
                updatedAt: nowIso,
              }
            : e
        ),
      }));
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'maintenanceRecords', id), {
        ...stripUndefined(record as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'equipment', recInput.equipmentId), {
        status: recInput.status === 'completed' ? 'available' : 'under_maintenance',
        ...(recInput.status === 'completed' ? { lastMaintenanceDate: recInput.date } : {}),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `maintenanceRecords/${id}`);
    }
  };

  // --- NOTIFICATIONS ---
  const markNotificationRead = async (notificationId: string) => {
    const nowIso = new Date().toISOString();
    if (isDemoMode) {
      updateDemo((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === notificationId ? { ...n, read: true, updatedAt: nowIso } : n
        ),
      }));
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      await updateDoc(doc(db, 'notifications', notificationId), {
        read: true,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
    }
  };

  const markAllNotificationsRead = async () => {
    const nowIso = new Date().toISOString();
    if (isDemoMode) {
      updateDemo((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, read: true, updatedAt: nowIso })),
      }));
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      const batch = writeBatch(db);
      notifications.filter((n) => !n.read).forEach((n) => {
        batch.update(doc(db!, 'notifications', n.id), { read: true, updatedAt: serverTimestamp() });
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'notifications');
    }
  };

  const pushNotification = async (
    notifInput: Omit<AppNotification, 'id' | 'read' | 'createdAt' | 'updatedAt'>
  ) => {
    const id = generateId('notif');
    const nowIso = new Date().toISOString();
    const item: AppNotification = { id, ...notifInput, read: false, createdAt: nowIso, updatedAt: nowIso };
    if (isDemoMode) {
      updateDemo((prev) => ({ ...prev, notifications: [item, ...prev.notifications] }));
      return;
    }
    if (!db) return;
    try {
      await setDoc(doc(db, 'notifications', id), {
        ...stripUndefined(item as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `notifications/${id}`);
    }
  };

  // --- SETTINGS & USER ROLES ---
  const updateSettings = async (updates: Partial<GymSettings>) => {
    const nowIso = new Date().toISOString();
    const merged: GymSettings = { ...settings, ...updates, updatedAt: nowIso };
    if (isDemoMode) {
      updateDemo((prev) => ({ ...prev, settings: merged }));
      return;
    }
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      await setDoc(
        doc(db, 'settings', 'gym_profile'),
        {
          ...stripUndefined(merged as unknown as Record<string, unknown>),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setFsSettings(merged);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'settings/gym_profile');
    }
  };

  const updateUserRole = async (uid: string, role: UserRole) => {
    if (!hasPermission(user?.role, 'manage_users')) {
      throw new Error('Only Owners or Administrators can update user roles.');
    }
    if (uid === user?.uid) {
      throw new Error('You cannot change your own role.');
    }
    if ((role === 'admin' || role === 'owner') && user?.email?.toLowerCase() !== 'dion.stacey@gmail.com') {
      throw new Error('Only the bootstrap owner can promote users to Owner or Administrator.');
    }
    if (isDemoMode) return;
    if (!db) throw new Error('Not connected to Firestore.');
    try {
      const target = usersList.find((u) => u.uid === uid);
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid), { role, updatedAt: serverTimestamp() });
      const adminRef = doc(db, 'admins', uid);
      if (role === 'admin' || role === 'owner') {
        batch.set(adminRef, {
          uid,
          email: target?.email || '',
          role,
          createdAt: serverTimestamp(),
        });
      } else if (target?.role === 'admin' || target?.role === 'owner') {
        // Remove a privileged marker only when the target previously held
        // a privileged role; deleting a nonexistent marker is denied by rules.
        batch.delete(adminRef);
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  return (
    <GymDataContext.Provider
      value={{
        loading,
        error,
        isDemoMode,
        members,
        privateNotes,
        plans,
        memberships,
        attendance,
        payments,
        trainers,
        compensations,
        exercises,
        workoutPlans,
        progressLogs,
        workoutLogs,
        classes,
        classBookings,
        equipment,
        maintenanceRecords,
        notifications,
        settings,
        usersList,
        notifPrefs,
        updateNotifPrefs,
        resetDemoData,
        seedFirestoreStarterData,
        addMember,
        updateMember,
        archiveMember,
        deleteMember,
        loadMemberPrivateNotes,
        addMemberPrivateNote,
        savePlan,
        applyMembershipAction,
        checkInMember,
        checkOutMember,
        recordPayment,
        settlePaymentBalance,
        refundPayment,
        saveTrainer,
        saveTrainerCompensation,
        saveExercise,
        saveWorkoutPlan,
        deleteWorkoutPlan,
        addProgressLog,
        addWorkoutLog,
        deleteWorkoutLog,
        saveGymClass,
        cancelGymClass,
        bookClass,
        updateBookingStatus,
        saveEquipment,
        deleteEquipment,
        addMaintenanceRecord,
        markNotificationRead,
        markAllNotificationsRead,
        pushNotification,
        updateSettings,
        updateUserRole,
      }}
    >
      {children}
    </GymDataContext.Provider>
  );
}

export function useGymData() {
  const ctx = useContext(GymDataContext);
  if (!ctx) throw new Error('useGymData must be used inside GymDataProvider');
  return ctx;
}
