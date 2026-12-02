export type UserRole = 'owner' | 'admin' | 'trainer' | 'receptionist' | 'member';

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  photoURL?: string;
  memberId?: string;
  trainerId?: string;
  createdAt: string;
  updatedAt: string;
}

export type MemberStatus = 'active' | 'expired' | 'suspended' | 'pending';

export interface Member {
  id: string;
  memberCode: string;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender?: string;
  address: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  avatarUrl?: string;
  registrationDate: string;
  planId: string;
  planName: string;
  membershipStartDate: string;
  membershipExpiryDate: string;
  status: MemberStatus;
  assignedTrainerId?: string;
  assignedTrainerName?: string;
  ownerUid: string;
  qrToken: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MemberPrivateNote {
  id: string;
  memberId: string;
  authorUid: string;
  authorName: string;
  category: 'medical' | 'fitness' | 'general';
  content: string;
  createdAt: string;
  updatedAt: string;
}

export type BillingCycle = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'half_yearly' | 'annual' | 'custom';

export interface MembershipPlan {
  id: string;
  name: string;
  billingCycle: BillingCycle;
  durationDays: number;
  price: number;
  description: string;
  accessPrivileges: string[];
  trainingSessionsIncluded: number;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

export type MembershipActionType = 'assigned' | 'renewed' | 'upgraded' | 'downgraded' | 'suspended' | 'cancelled';

export interface MembershipRecord {
  id: string;
  memberId: string;
  memberName: string;
  planId: string;
  planName: string;
  startDate: string;
  expiryDate: string;
  price: number;
  status: 'active' | 'expired' | 'suspended' | 'cancelled' | 'pending';
  actionType: MembershipActionType;
  authorizedByUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceRecord {
  id: string;
  memberId: string;
  memberCode: string;
  memberName: string;
  checkInTime: string;
  checkOutTime?: string;
  date: string; // YYYY-MM-DD
  method: 'qr' | 'manual';
  status: 'checked_in' | 'checked_out';
  recordedByUid: string;
  createdAt: string;
  updatedAt: string;
}

export type PaymentMethod = 'cash' | 'card' | 'bank_transfer' | 'online' | 'other';
export type PaymentStatus = 'paid' | 'pending' | 'failed' | 'refunded' | 'partially_paid';

export interface PaymentRecord {
  id: string;
  invoiceNumber: string;
  memberId: string;
  memberName: string;
  membershipId?: string;
  planName: string;
  amount: number;
  amountPaid: number;
  taxAmount: number;
  currency: CurrencyCode;
  method: PaymentMethod;
  paymentDate: string;
  status: PaymentStatus;
  referenceNumber: string;
  notes: string;
  recordedByUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface Trainer {
  id: string;
  trainerCode: string;
  name: string;
  email: string;
  phone: string;
  specialization: string;
  certifications: string[];
  experienceYears: number;
  avatarUrl?: string;
  availability: string;
  status: 'active' | 'on_leave' | 'inactive';
  userUid?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TrainerCompensation {
  id: string;
  trainerId: string;
  baseSalary: number;
  commissionRate: number;
  paySchedule: 'monthly' | 'biweekly';
  notes: string;
  updatedAt: string;
}

export type ExerciseCategory = 'chest' | 'back' | 'shoulders' | 'arms' | 'legs' | 'core' | 'cardio' | 'mobility';

export interface Exercise {
  id: string;
  name: string;
  category: ExerciseCategory;
  equipment: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  instructions: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkoutExerciseItem {
  exerciseId: string;
  name: string;
  sets: number;
  reps: string;
  weightKg: number;
  durationMin: number;
  restSec: number;
}

export interface WorkoutPlan {
  id: string;
  name: string;
  description: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  targetMuscleGroups: string[];
  durationWeeks: number;
  exercises: WorkoutExerciseItem[];
  assignedMemberId?: string;
  assignedMemberName?: string;
  assignedTrainerId?: string;
  assignedTrainerName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProgressLog {
  id: string;
  memberId: string;
  date: string;
  weightKg: number;
  bodyFatPct?: number;
  chestCm?: number;
  waistCm?: number;
  workoutsCompleted: number;
  personalRecord?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkoutSetEntry {
  setNumber: number;
  reps: number;
  weightKg: number;
  completed: boolean;
}

export interface WorkoutExerciseLog {
  exerciseId: string;
  exerciseName: string;
  sets: WorkoutSetEntry[];
  notes?: string;
}

export interface WorkoutSessionLog {
  id: string;
  memberId: string;
  memberName: string;
  memberUid: string;
  workoutPlanId?: string;
  workoutPlanName?: string;
  date: string;
  durationMinutes?: number;
  exercises: WorkoutExerciseLog[];
  totalVolumeKg: number;
  totalSets: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type ClassType = 'yoga' | 'zumba' | 'hiit' | 'crossfit' | 'strength' | 'spin' | 'personal_training' | 'custom';

export interface GymClass {
  id: string;
  title: string;
  classType: ClassType;
  trainerId: string;
  trainerName: string;
  room: string;
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  enrolledCount: number;
  status: 'scheduled' | 'cancelled' | 'completed';
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClassBooking {
  id: string;
  classId: string;
  classTitle: string;
  memberId: string;
  memberName: string;
  status: 'booked' | 'attended' | 'cancelled';
  bookedAt: string;
  createdAt: string;
  updatedAt: string;
}

export type EquipmentStatus = 'available' | 'in_use' | 'under_maintenance' | 'out_of_service';
export type EquipmentCondition = 'excellent' | 'good' | 'fair' | 'needs_repair';

export interface Equipment {
  id: string;
  name: string;
  category: string;
  quantity: number;
  purchaseDate: string;
  warrantyExpiry: string;
  lastMaintenanceDate: string;
  nextMaintenanceDate: string;
  condition: EquipmentCondition;
  status: EquipmentStatus;
  location: string;
  createdAt: string;
  updatedAt: string;
}

export interface MaintenanceRecord {
  id: string;
  equipmentId: string;
  equipmentName: string;
  date: string;
  type: 'routine' | 'repair' | 'inspection';
  technician: string;
  cost: number;
  notes: string;
  status: 'scheduled' | 'in_progress' | 'completed';
  createdAt: string;
  updatedAt: string;
}

export type NotificationType =
  | 'membership_expiration'
  | 'payment_reminder'
  | 'payment_confirmation'
  | 'class_reminder'
  | 'booking_confirmation'
  | 'attendance_alert'
  | 'trainer_assignment'
  | 'system_announcement';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  recipientUid?: string;
  targetRole?: UserRole;
  read: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CurrencyCode = 'LKR' | 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'INR';

export interface GymSettings {
  gymName: string;
  tagline: string;
  logoUrl?: string;
  address: string;
  phone: string;
  email: string;
  openingHours: string;
  currency: CurrencyCode;
  locale?: string;
  timezone?: string;
  taxRatePct: number;
  invoicePrefix: string;
  defaultPlanId?: string;
  autoExpireAlertsDays: number;
  updatedAt: string;
}

export interface NotificationPreferences {
  membershipExpiration: boolean;
  paymentReminders: boolean;
  classReminders: boolean;
  attendanceAlerts: boolean;
  systemAnnouncements: boolean;
}
