import type {
  AppNotification,
  AttendanceRecord,
  ClassBooking,
  Equipment,
  Exercise,
  GymClass,
  GymSettings,
  MaintenanceRecord,
  Member,
  MemberPrivateNote,
  MembershipPlan,
  MembershipRecord,
  PaymentRecord,
  ProgressLog,
  Trainer,
  TrainerCompensation,
  WorkoutPlan,
  WorkoutSessionLog,
} from '../types/gym';
import { addDaysISO, formatCurrency, getTodayISO } from '../utils/formatters';

export interface GymDataset {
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
}

export function createDemoSeedData(): GymDataset {
  const today = getTodayISO();
  const nowIso = new Date().toISOString();

  const settings: GymSettings = {
    gymName: 'GYMFLOW Fitness Colombo',
    tagline: 'Train Smarter. Manage Better.',
    address: '42 Ward Place, Colombo 07, Sri Lanka',
    phone: '+94 11 269 4510',
    email: 'hello@example.com',
    openingHours: '05:30 – 22:00 (Mon–Fri) · 06:30 – 20:00 (Sat–Sun)',
    currency: 'LKR',
    locale: 'en-LK',
    timezone: 'Asia/Colombo',
    taxRatePct: 0,
    invoicePrefix: 'GF',
    defaultPlanId: 'plan_monthly',
    autoExpireAlertsDays: 10,
    updatedAt: nowIso,
  };

  // 6 Sri Lankan Membership Plans
  const plans: MembershipPlan[] = [
    {
      id: 'plan_daily',
      name: 'Daily',
      billingCycle: 'daily',
      durationDays: 1,
      price: 500,
      description: 'Single-day full facility access including cardio zone, weights floor, and locker rooms.',
      accessPrivileges: ['Gym Floor', 'Cardio Zone', 'Locker Room'],
      trainingSessionsIncluded: 0,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'plan_weekly',
      name: 'Weekly',
      billingCycle: 'weekly',
      durationDays: 7,
      price: 1500,
      description: 'Seven-day flexible pass with two scheduled studio classes included.',
      accessPrivileges: ['Gym Floor', 'Cardio Zone', '2 Studio Classes'],
      trainingSessionsIncluded: 0,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'plan_monthly',
      name: 'Monthly',
      billingCycle: 'monthly',
      durationDays: 30,
      price: 5000,
      description: 'Unlimited gym floor, all studio classes, and one baseline fitness assessment.',
      accessPrivileges: ['Unlimited Gym Floor', 'All Group Classes', 'Locker & Shower'],
      trainingSessionsIncluded: 1,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'plan_quarterly',
      name: 'Quarterly',
      billingCycle: 'quarterly',
      durationDays: 90,
      price: 13500,
      description: '90-day performance membership with monthly body composition check-ins.',
      accessPrivileges: ['Unlimited Gym Floor', 'All Group Classes', 'Body Comp Check-Ins', 'Guest Passes (2/mo)'],
      trainingSessionsIncluded: 4,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'plan_half_yearly',
      name: 'Half-yearly',
      billingCycle: 'half_yearly',
      durationDays: 180,
      price: 25000,
      description: 'Six-month structured coaching tier with dedicated strength and conditioning programming.',
      accessPrivileges: ['Full Club Access', 'All Group Classes', 'Priority Booking', 'Recovery Lounge'],
      trainingSessionsIncluded: 8,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'plan_annual',
      name: 'Annual',
      billingCycle: 'annual',
      durationDays: 365,
      price: 45000,
      description: 'Full-year all-access club membership with private locker and 18 personal training sessions.',
      accessPrivileges: ['VIP Club Access', 'All Group Classes', 'Private Locker', 'Unlimited Guest Passes'],
      trainingSessionsIncluded: 18,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  // 5 Fictional Sri Lankan Trainers
  const trainers: Trainer[] = [
    {
      id: 'trn_kasun',
      trainerCode: 'TRN-01',
      name: 'Kasun Madushan',
      email: 'kasun.madushan@example.com',
      phone: '+94 77 312 4801',
      specialization: 'Strength & Conditioning',
      certifications: ['CSCS', 'SLRF Level 2', 'FMS'],
      experienceYears: 9,
      avatarUrl: '/src/assets/images/trainer_marcus_1796222195531.jpg',
      availability: 'Mon–Fri 06:00 – 14:00',
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'trn_dinithi',
      trainerCode: 'TRN-02',
      name: 'Dinithi Samarasinghe',
      email: 'dinithi.samarasinghe@example.com',
      phone: '+94 71 458 2910',
      specialization: 'Yoga Flow & Joint Mobility',
      certifications: ['RYT-500', 'FRCms', 'NASM-CES'],
      experienceYears: 7,
      avatarUrl: '/src/assets/images/trainer_elena_1796222196013.jpg',
      availability: 'Mon–Sat 06:30 – 14:30',
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'trn_imran',
      trainerCode: 'TRN-03',
      name: 'Imran Mohamed',
      email: 'imran.mohamed@example.com',
      phone: '+94 76 824 5109',
      specialization: 'HIIT & Functional Conditioning',
      certifications: ['CF-L2', 'ACSM-CPT'],
      experienceYears: 6,
      avatarUrl: '/src/assets/images/trainer_devon_1796222196381.jpg',
      availability: 'Tue–Sat 10:00 – 18:30',
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'trn_tharshini',
      trainerCode: 'TRN-04',
      name: 'Tharshini Rajendran',
      email: 'tharshini.rajendran@example.com',
      phone: '+94 77 905 3372',
      specialization: 'Cardio Endurance & Zumba',
      certifications: ['ZIN Certified', 'ACE-CPT'],
      experienceYears: 8,
      avatarUrl: '/src/assets/images/trainer_priya_1796222197022.jpg',
      availability: 'Mon–Fri 12:00 – 20:00',
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'trn_harsha',
      trainerCode: 'TRN-05',
      name: 'Harsha Wijeratne',
      email: 'harsha.wijeratne@example.com',
      phone: '+94 71 632 8840',
      specialization: 'Hypertrophy & Athletic Rehab',
      certifications: ['NASM-CPT', 'EXOS-XPS'],
      experienceYears: 5,
      availability: 'Wed–Sun 09:00 – 17:00',
      status: 'on_leave',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const compensations: TrainerCompensation[] = [
    { id: 'comp_1', trainerId: 'trn_kasun', baseSalary: 85000, commissionRate: 25, paySchedule: 'monthly', notes: 'Lead Strength Coach', updatedAt: nowIso },
    { id: 'comp_2', trainerId: 'trn_dinithi', baseSalary: 78000, commissionRate: 22, paySchedule: 'monthly', notes: 'Head of Yoga & Mobility', updatedAt: nowIso },
    { id: 'comp_3', trainerId: 'trn_imran', baseSalary: 72000, commissionRate: 20, paySchedule: 'biweekly', notes: 'Group HIIT Lead', updatedAt: nowIso },
    { id: 'comp_4', trainerId: 'trn_tharshini', baseSalary: 80000, commissionRate: 22, paySchedule: 'monthly', notes: 'Cardio & Studio Lead', updatedAt: nowIso },
    { id: 'comp_5', trainerId: 'trn_harsha', baseSalary: 68000, commissionRate: 18, paySchedule: 'biweekly', notes: 'Returning next month', updatedAt: nowIso },
  ];

  // 20 Fictional Sri Lankan Members
  const rawMembers: Array<{
    name: string;
    email: string;
    phone: string;
    dob: string;
    gender: string;
    address: string;
    emergencyName: string;
    emergencyPhone: string;
    planId: string;
    startOffset: number;
    status: Member['status'];
    trainerIdx: number;
  }> = [
    { name: 'Kavindu Perera', email: 'kavindu.perera@example.com', phone: '+94 77 123 4567', dob: '1993-04-12', gender: 'Male', address: '18 Galle Road, Colombo 03', emergencyName: 'Ruwan Perera', emergencyPhone: '+94 77 812 3401', planId: 'plan_annual', startOffset: -120, status: 'active', trainerIdx: 0 },
    { name: 'Nethmi Jayawardena', email: 'nethmi.jayawardena@example.com', phone: '+94 71 234 5678', dob: '1996-08-23', gender: 'Female', address: '45 Stanley Thilakaratne Mw, Nugegoda', emergencyName: 'Kamal Jayawardena', emergencyPhone: '+94 71 823 4502', planId: 'plan_monthly', startOffset: -18, status: 'active', trainerIdx: 1 },
    { name: 'Kasun Bandara', email: 'kasun.bandara@example.com', phone: '+94 76 345 6789', dob: '1990-11-05', gender: 'Male', address: '112 Peradeniya Road, Kandy', emergencyName: 'Saman Bandara', emergencyPhone: '+94 76 834 5603', planId: 'plan_quarterly', startOffset: -84, status: 'active', trainerIdx: 2 },
    { name: 'Tharindu Senanayake', email: 'tharindu.senanayake@example.com', phone: '+94 77 456 7890', dob: '1994-02-19', gender: 'Male', address: '29 Hill Street, Dehiwala', emergencyName: 'Anoma Senanayake', emergencyPhone: '+94 77 845 6704', planId: 'plan_half_yearly', startOffset: -60, status: 'active', trainerIdx: 3 },
    { name: 'Dilshan Silva', email: 'dilshan.silva@example.com', phone: '+94 71 567 8901', dob: '1988-06-30', gender: 'Male', address: '78 High Level Road, Maharagama', emergencyName: 'Nimal Silva', emergencyPhone: '+94 71 856 7805', planId: 'plan_monthly', startOffset: -36, status: 'expired', trainerIdx: 0 },
    { name: 'Sachini Fernando', email: 'sachini.fernando@example.com', phone: '+94 76 678 9012', dob: '1997-01-14', gender: 'Female', address: '64 Lewis Place, Negombo', emergencyName: 'Priyani Fernando', emergencyPhone: '+94 76 867 8906', planId: 'plan_quarterly', startOffset: -25, status: 'active', trainerIdx: 1 },
    { name: 'Ashan Wickramasinghe', email: 'ashan.wickramasinghe@example.com', phone: '+94 77 789 0123', dob: '1991-09-08', gender: 'Male', address: '15 Parliament Road, Rajagiriya', emergencyName: 'Devika Wickramasinghe', emergencyPhone: '+94 77 878 9007', planId: 'plan_monthly', startOffset: -26, status: 'active', trainerIdx: 2 },
    { name: 'Malith Gunasekara', email: 'malith.gunasekara@example.com', phone: '+94 71 890 1234', dob: '1995-12-03', gender: 'Male', address: '91 Wakwella Road, Galle', emergencyName: 'Ranjith Gunasekara', emergencyPhone: '+94 71 889 0108', planId: 'plan_annual', startOffset: -200, status: 'active', trainerIdx: 3 },
    { name: 'Chathura Rajapaksa', email: 'chathura.rajapaksa@example.com', phone: '+94 75 901 2345', dob: '1986-03-27', gender: 'Male', address: '33 Colombo Road, Kurunegala', emergencyName: 'Mahesh Rajapaksa', emergencyPhone: '+94 75 890 1209', planId: 'plan_monthly', startOffset: -45, status: 'expired', trainerIdx: 0 },
    { name: 'Shalini Karunaratne', email: 'shalini.karunaratne@example.com', phone: '+94 77 214 6830', dob: '1999-07-11', gender: 'Female', address: '52 Hotel Road, Mount Lavinia', emergencyName: 'Lakshmi Karunaratne', emergencyPhone: '+94 77 801 2310', planId: 'plan_weekly', startOffset: -3, status: 'active', trainerIdx: 1 },
    { name: 'Fathima Farook', email: 'fathima.farook@example.com', phone: '+94 76 325 7941', dob: '1992-05-16', gender: 'Female', address: '88 Pamankada Lane, Colombo 06', emergencyName: 'Farook Cassim', emergencyPhone: '+94 76 812 3411', planId: 'plan_quarterly', startOffset: -12, status: 'active', trainerIdx: 2 },
    { name: 'Zainab Nazeer', email: 'zainab.nazeer@example.com', phone: '+94 77 436 8052', dob: '1994-10-21', gender: 'Female', address: '104 Negombo Road, Wattala', emergencyName: 'Nazeer Ahamed', emergencyPhone: '+94 77 823 4512', planId: 'plan_monthly', startOffset: -15, status: 'suspended', trainerIdx: 3 },
    { name: 'Rifan Mohamed', email: 'rifan.mohamed@example.com', phone: '+94 75 547 9163', dob: '1989-08-09', gender: 'Male', address: '27 Pannipitiya Road, Battaramulla', emergencyName: 'Rizwan Mohamed', emergencyPhone: '+94 75 834 5613', planId: 'plan_half_yearly', startOffset: -90, status: 'active', trainerIdx: 0 },
    { name: 'Kavinthan Sivalingam', email: 'kavinthan.sivalingam@example.com', phone: '+94 77 658 0274', dob: '1998-02-28', gender: 'Male', address: '71 Kotahena Street, Colombo 13', emergencyName: 'Sivalingam Nadarajah', emergencyPhone: '+94 77 845 6714', planId: 'plan_monthly', startOffset: -2, status: 'active', trainerIdx: 1 },
    { name: 'Niroshan Sivakumar', email: 'niroshan.sivakumar@example.com', phone: '+94 71 769 1385', dob: '1993-11-18', gender: 'Male', address: '19 Hospital Road, Jaffna', emergencyName: 'Sivakumar Velupillai', emergencyPhone: '+94 71 856 7815', planId: 'plan_monthly', startOffset: 0, status: 'pending', trainerIdx: 2 },
    { name: 'Aishwarya Ganeshan', email: 'aishwarya.ganeshan@example.com', phone: '+94 76 870 2496', dob: '1995-04-04', gender: 'Female', address: '14 Lorenz Road, Colombo 04', emergencyName: 'Ganeshan Subramaniam', emergencyPhone: '+94 76 867 8916', planId: 'plan_quarterly', startOffset: -40, status: 'active', trainerIdx: 3 },
    { name: 'Priyanka Ratnayake', email: 'priyanka.ratnayake@example.com', phone: '+94 77 981 3507', dob: '1987-07-22', gender: 'Female', address: '58 Galaha Road, Peradeniya', emergencyName: 'Upali Ratnayake', emergencyPhone: '+94 77 878 9017', planId: 'plan_annual', startOffset: -30, status: 'active', trainerIdx: 0 },
    { name: 'Sanduni Dissanayake', email: 'sanduni.dissanayake@example.com', phone: '+94 71 192 4618', dob: '1996-01-30', gender: 'Female', address: '39 Rahula Road, Matara', emergencyName: 'Chandana Dissanayake', emergencyPhone: '+94 71 889 0118', planId: 'plan_monthly', startOffset: -27, status: 'active', trainerIdx: 1 },
    { name: 'Ishanika Herath', email: 'ishanika.herath@example.com', phone: '+94 76 203 5729', dob: '1991-06-15', gender: 'Female', address: '22 Narahenpita Road, Nawala', emergencyName: 'Tilak Herath', emergencyPhone: '+94 76 890 1219', planId: 'plan_quarterly', startOffset: -95, status: 'expired', trainerIdx: 2 },
    { name: 'Nuwantha Abeysekera', email: 'nuwantha.abeysekera@example.com', phone: '+94 77 314 6839', dob: '1997-09-25', gender: 'Male', address: '84 Main Street, Ratnapura', emergencyName: 'Wasantha Abeysekera', emergencyPhone: '+94 77 801 2320', planId: 'plan_monthly', startOffset: -5, status: 'active', trainerIdx: 3 },
  ];

  const members: Member[] = rawMembers.map((m, i) => {
    const plan = plans.find((p) => p.id === m.planId) || plans[2];
    const trainer = trainers[m.trainerIdx];
    const startDate = addDaysISO(today, m.startOffset);
    const expiryDate = addDaysISO(startDate, plan.durationDays);
    const num = 1001 + i;
    const id = `mem_${num}`;
    return {
      id,
      memberCode: `GF-${num}`,
      fullName: m.name,
      email: m.email,
      phone: m.phone,
      dateOfBirth: m.dob,
      gender: m.gender,
      address: m.address,
      emergencyContactName: m.emergencyName,
      emergencyContactPhone: m.emergencyPhone,
      registrationDate: startDate,
      planId: plan.id,
      planName: plan.name,
      membershipStartDate: startDate,
      membershipExpiryDate: expiryDate,
      status: m.status,
      assignedTrainerId: trainer.id,
      assignedTrainerName: trainer.name,
      ownerUid: 'demo_owner',
      qrToken: `GYMFLOW:${id}:GF-${num}`,
      archived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  });

  const privateNotes: MemberPrivateNote[] = [
    {
      id: 'note_1',
      memberId: 'mem_1001',
      authorUid: 'demo_trainer',
      authorName: 'Kasun Madushan',
      category: 'fitness',
      content: 'Focus on eccentric tempo during squats; mild left ankle stiffness on deep dorsiflexion.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'note_2',
      memberId: 'mem_1002',
      authorUid: 'demo_trainer',
      authorName: 'Dinithi Samarasinghe',
      category: 'medical',
      content: 'Cleared for full overhead pressing after shoulder rehab; avoid high-impact plyo this month.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const memberships: MembershipRecord[] = members.slice(0, 12).map((m, i) => {
    const plan = plans.find((p) => p.id === m.planId) || plans[2];
    return {
      id: `mship_${i + 1}`,
      memberId: m.id,
      memberName: m.fullName,
      planId: plan.id,
      planName: plan.name,
      startDate: m.membershipStartDate,
      expiryDate: m.membershipExpiryDate,
      price: plan.price,
      status: m.status,
      actionType: i % 3 === 0 ? 'renewed' : 'assigned',
      authorizedByUid: 'demo_owner',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  });

  // 15 LKR Payment Records
  const paymentMethods: PaymentRecord['method'][] = ['card', 'online', 'bank_transfer', 'cash', 'card'];
  const payments: PaymentRecord[] = members.slice(0, 15).map((m, i) => {
    const plan = plans.find((p) => p.id === m.planId) || plans[2];
    const tax = 0;
    const total = plan.price;
    let status: PaymentRecord['status'] = 'paid';
    let amountPaid = total;
    if (i === 4 || i === 14) {
      status = 'pending';
      amountPaid = 0;
    } else if (i === 7) {
      status = 'partially_paid';
      amountPaid = Math.round(total * 0.5);
    } else if (i === 11) {
      status = 'refunded';
      amountPaid = 0;
    }
    const dayOffset = -(i * 4);
    return {
      id: `pay_${i + 1}`,
      invoiceNumber: `GF-2026-${String(401 + i)}`,
      memberId: m.id,
      memberName: m.fullName,
      membershipId: memberships[i]?.id,
      planName: plan.name,
      amount: total,
      amountPaid,
      taxAmount: tax,
      currency: 'LKR',
      method: paymentMethods[i % paymentMethods.length],
      paymentDate: addDaysISO(today, dayOffset),
      status,
      referenceNumber: `TXN-${88020 + i * 17}`,
      notes: status === 'partially_paid' ? '50% advance paid; balance due at next club visit.' : 'Standard Sri Lankan membership billing',
      recordedByUid: 'demo_owner',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  });

  // 30 Attendance Records in Asia/Colombo (+05:30)
  const attendance: AttendanceRecord[] = [];
  for (let i = 0; i < 30; i++) {
    const m = members[i % 18];
    const isToday = i < 8;
    const date = isToday ? today : addDaysISO(today, -Math.floor((i - 5) / 3));
    const hour = 6 + (i % 13);
    const min = (i * 11) % 60;
    const checkIn = `${date}T${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}:00+05:30`;
    const stillIn = isToday && i < 4;
    const checkOut = stillIn
      ? undefined
      : `${date}T${String(Math.min(21, hour + 1)).padStart(2, '0')}:${String((min + 15) % 60).padStart(2, '0')}:00+05:30`;
    attendance.push({
      id: `att_${i + 1}`,
      memberId: m.id,
      memberCode: m.memberCode,
      memberName: m.fullName,
      checkInTime: checkIn,
      checkOutTime: checkOut,
      date,
      method: i % 2 === 0 ? 'qr' : 'manual',
      status: stillIn ? 'checked_in' : 'checked_out',
      recordedByUid: 'demo_receptionist',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  const exercises: Exercise[] = [
    { id: 'ex_1', name: 'Barbell Back Squat', category: 'legs', equipment: 'Squat Rack & Barbell', difficulty: 'intermediate', instructions: 'Brace core, descend until hip crease passes knee, drive evenly through mid-foot.', createdAt: nowIso, updatedAt: nowIso },
    { id: 'ex_2', name: 'Incline Dumbbell Press', category: 'chest', equipment: 'Dumbbells & Incline Bench', difficulty: 'beginner', instructions: 'Set bench to 30 degrees, lower dumbbells under control with elbows tucked 45 degrees.', createdAt: nowIso, updatedAt: nowIso },
    { id: 'ex_3', name: 'Chest-Supported Row', category: 'back', equipment: 'Row Machine / Bench', difficulty: 'beginner', instructions: 'Pull shoulder blades back and down, pause briefly at full contraction.', createdAt: nowIso, updatedAt: nowIso },
    { id: 'ex_4', name: 'Standing Overhead Press', category: 'shoulders', equipment: 'Barbell', difficulty: 'intermediate', instructions: 'Squeeze glutes, press bar vertically past forehead, lock out over mid-foot.', createdAt: nowIso, updatedAt: nowIso },
    { id: 'ex_5', name: 'Cable Rope Tricep Pushdown', category: 'arms', equipment: 'Cable Stack', difficulty: 'beginner', instructions: 'Keep elbows pinned at sides and extend smoothly.', createdAt: nowIso, updatedAt: nowIso },
    { id: 'ex_6', name: 'Hanging Leg Raise', category: 'core', equipment: 'Pull-Up Rig', difficulty: 'intermediate', instructions: 'Posteriorly tilt pelvis to curl knees or toes smoothly without swinging.', createdAt: nowIso, updatedAt: nowIso },
    { id: 'ex_7', name: 'Assault AirBike Intervals', category: 'cardio', equipment: 'Assault Bike', difficulty: 'intermediate', instructions: 'Maintain steady RPM cadence during work intervals with full recovery breaths.', createdAt: nowIso, updatedAt: nowIso },
    { id: 'ex_8', name: '90/90 Hip Switches', category: 'mobility', equipment: 'Floor Mat', difficulty: 'beginner', instructions: 'Rotate hips smoothly side to side keeping torso tall.', createdAt: nowIso, updatedAt: nowIso },
    { id: 'ex_9', name: 'Romanian Deadlift', category: 'legs', equipment: 'Barbell', difficulty: 'intermediate', instructions: 'Hinge hips backward with soft knees until hamstring tension peaks.', createdAt: nowIso, updatedAt: nowIso },
    { id: 'ex_10', name: 'Hammer Curl', category: 'arms', equipment: 'Dumbbells', difficulty: 'beginner', instructions: 'Neutral grip curl with controlled eccentric.', createdAt: nowIso, updatedAt: nowIso },
  ];

  // 6 Workout Plans
  const workoutPlans: WorkoutPlan[] = [
    {
      id: 'wp_1',
      name: '4-Day Upper / Lower Strength',
      description: 'Progressive compound lifting cycle focused on squat, press, and pull mechanics.',
      difficulty: 'intermediate',
      targetMuscleGroups: ['Legs', 'Chest', 'Back', 'Shoulders'],
      durationWeeks: 8,
      exercises: [
        { exerciseId: 'ex_1', name: 'Barbell Back Squat', sets: 4, reps: '6-8', weightKg: 95, durationMin: 18, restSec: 120 },
        { exerciseId: 'ex_2', name: 'Incline Dumbbell Press', sets: 3, reps: '8-10', weightKg: 28, durationMin: 12, restSec: 90 },
        { exerciseId: 'ex_3', name: 'Chest-Supported Row', sets: 3, reps: '10-12', weightKg: 55, durationMin: 12, restSec: 75 },
      ],
      assignedMemberId: 'mem_1001',
      assignedMemberName: 'Kavindu Perera',
      assignedTrainerId: 'trn_kasun',
      assignedTrainerName: 'Kasun Madushan',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'wp_2',
      name: 'Posture & Joint Mobility Reset',
      description: 'Low-impact mobility and core stability protocol for office professionals.',
      difficulty: 'beginner',
      targetMuscleGroups: ['Mobility', 'Core', 'Back'],
      durationWeeks: 6,
      exercises: [
        { exerciseId: 'ex_8', name: '90/90 Hip Switches', sets: 3, reps: '12', weightKg: 0, durationMin: 10, restSec: 45 },
        { exerciseId: 'ex_6', name: 'Hanging Leg Raise', sets: 3, reps: '10', weightKg: 0, durationMin: 8, restSec: 60 },
      ],
      assignedMemberId: 'mem_1002',
      assignedMemberName: 'Nethmi Jayawardena',
      assignedTrainerId: 'trn_dinithi',
      assignedTrainerName: 'Dinithi Samarasinghe',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'wp_3',
      name: 'Metabolic Engine Conditioning',
      description: 'High-output energy system intervals paired with posterior chain accessories.',
      difficulty: 'advanced',
      targetMuscleGroups: ['Cardio', 'Legs', 'Core'],
      durationWeeks: 6,
      exercises: [
        { exerciseId: 'ex_7', name: 'Assault AirBike Intervals', sets: 6, reps: '30s ON', weightKg: 0, durationMin: 12, restSec: 60 },
        { exerciseId: 'ex_9', name: 'Romanian Deadlift', sets: 4, reps: '8', weightKg: 85, durationMin: 14, restSec: 90 },
      ],
      assignedMemberId: 'mem_1003',
      assignedMemberName: 'Kasun Bandara',
      assignedTrainerId: 'trn_imran',
      assignedTrainerName: 'Imran Mohamed',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'wp_4',
      name: 'Endurance Base & Hip Power',
      description: 'Supportive strength work tailored for distance runners and studio athletes.',
      difficulty: 'intermediate',
      targetMuscleGroups: ['Legs', 'Core', 'Cardio'],
      durationWeeks: 10,
      exercises: [
        { exerciseId: 'ex_9', name: 'Romanian Deadlift', sets: 3, reps: '10', weightKg: 65, durationMin: 12, restSec: 90 },
        { exerciseId: 'ex_8', name: '90/90 Hip Switches', sets: 2, reps: '14', weightKg: 0, durationMin: 8, restSec: 30 },
      ],
      assignedMemberId: 'mem_1004',
      assignedMemberName: 'Tharindu Senanayake',
      assignedTrainerId: 'trn_tharshini',
      assignedTrainerName: 'Tharshini Rajendran',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'wp_5',
      name: 'Lean Hypertrophy Foundation',
      description: 'Balanced push/pull split designed for consistent weekly progression.',
      difficulty: 'beginner',
      targetMuscleGroups: ['Chest', 'Shoulders', 'Arms'],
      durationWeeks: 8,
      exercises: [
        { exerciseId: 'ex_2', name: 'Incline Dumbbell Press', sets: 3, reps: '10', weightKg: 20, durationMin: 10, restSec: 75 },
        { exerciseId: 'ex_4', name: 'Standing Overhead Press', sets: 3, reps: '8', weightKg: 35, durationMin: 10, restSec: 90 },
        { exerciseId: 'ex_10', name: 'Hammer Curl', sets: 3, reps: '12', weightKg: 12, durationMin: 8, restSec: 60 },
      ],
      assignedMemberId: 'mem_1006',
      assignedMemberName: 'Sachini Fernando',
      assignedTrainerId: 'trn_dinithi',
      assignedTrainerName: 'Dinithi Samarasinghe',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'wp_6',
      name: 'Athletic Power & Core',
      description: 'Explosive barbell & core stability conditioning.',
      difficulty: 'advanced',
      targetMuscleGroups: ['Legs', 'Shoulders', 'Core'],
      durationWeeks: 12,
      exercises: [
        { exerciseId: 'ex_1', name: 'Barbell Back Squat', sets: 5, reps: '5', weightKg: 110, durationMin: 20, restSec: 150 },
        { exerciseId: 'ex_4', name: 'Standing Overhead Press', sets: 4, reps: '6', weightKg: 55, durationMin: 14, restSec: 120 },
        { exerciseId: 'ex_6', name: 'Hanging Leg Raise', sets: 4, reps: '12', weightKg: 0, durationMin: 10, restSec: 60 },
      ],
      assignedMemberId: 'mem_1013',
      assignedMemberName: 'Rifan Mohamed',
      assignedTrainerId: 'trn_kasun',
      assignedTrainerName: 'Kasun Madushan',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const progressLogs: ProgressLog[] = [
    { id: 'prog_1', memberId: 'mem_1001', date: addDaysISO(today, -45), weightKg: 84.5, bodyFatPct: 16.8, chestCm: 104, waistCm: 84, workoutsCompleted: 14, personalRecord: 'Squat 115kg x 5', createdAt: nowIso, updatedAt: nowIso },
    { id: 'prog_2', memberId: 'mem_1001', date: addDaysISO(today, -30), weightKg: 83.6, bodyFatPct: 15.9, chestCm: 104.5, waistCm: 83, workoutsCompleted: 26, personalRecord: 'Squat 122.5kg x 5', createdAt: nowIso, updatedAt: nowIso },
    { id: 'prog_3', memberId: 'mem_1001', date: addDaysISO(today, -15), weightKg: 82.9, bodyFatPct: 15.1, chestCm: 105, waistCm: 82, workoutsCompleted: 38, personalRecord: 'Deadlift 160kg x 3', createdAt: nowIso, updatedAt: nowIso },
    { id: 'prog_4', memberId: 'mem_1001', date: today, weightKg: 82.4, bodyFatPct: 14.6, chestCm: 105.5, waistCm: 81.5, workoutsCompleted: 49, personalRecord: 'Squat 130kg x 5', createdAt: nowIso, updatedAt: nowIso },
    { id: 'prog_5', memberId: 'mem_1002', date: addDaysISO(today, -20), weightKg: 62.5, bodyFatPct: 21.0, waistCm: 69, workoutsCompleted: 8, personalRecord: '60s Crow Pose Hold', createdAt: nowIso, updatedAt: nowIso },
    { id: 'prog_6', memberId: 'mem_1002', date: today, weightKg: 61.8, bodyFatPct: 20.2, waistCm: 68, workoutsCompleted: 18, personalRecord: 'Full Thoracic Bridge', createdAt: nowIso, updatedAt: nowIso },
  ];

  const workoutLogs: WorkoutSessionLog[] = [
    {
      id: 'wlog_1',
      memberId: 'mem_1001',
      memberName: 'Kavindu Perera',
      memberUid: 'demo_member',
      workoutPlanId: 'wp_1',
      workoutPlanName: '4-Day Upper / Lower Strength',
      date: addDaysISO(today, -2),
      durationMinutes: 54,
      exercises: [
        {
          exerciseId: 'ex_1',
          exerciseName: 'Barbell Back Squat',
          sets: [
            { setNumber: 1, reps: 8, weightKg: 95, completed: true },
            { setNumber: 2, reps: 8, weightKg: 100, completed: true },
            { setNumber: 3, reps: 6, weightKg: 105, completed: true },
            { setNumber: 4, reps: 6, weightKg: 105, completed: true },
          ],
          notes: 'Smooth depth and strong bar speed on final top sets.',
        },
        {
          exerciseId: 'ex_2',
          exerciseName: 'Incline Dumbbell Press',
          sets: [
            { setNumber: 1, reps: 10, weightKg: 28, completed: true },
            { setNumber: 2, reps: 10, weightKg: 28, completed: true },
            { setNumber: 3, reps: 9, weightKg: 30, completed: true },
          ],
        },
      ],
      totalVolumeKg: 3650,
      totalSets: 7,
      notes: 'Felt strong after 10-minute hip warm-up.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'wlog_2',
      memberId: 'mem_1001',
      memberName: 'Kavindu Perera',
      memberUid: 'demo_member',
      workoutPlanId: 'wp_1',
      workoutPlanName: '4-Day Upper / Lower Strength',
      date: addDaysISO(today, -5),
      durationMinutes: 48,
      exercises: [
        {
          exerciseId: 'ex_3',
          exerciseName: 'Chest-Supported Row',
          sets: [
            { setNumber: 1, reps: 12, weightKg: 55, completed: true },
            { setNumber: 2, reps: 10, weightKg: 60, completed: true },
            { setNumber: 3, reps: 10, weightKg: 60, completed: true },
          ],
        },
        {
          exerciseId: 'ex_4',
          exerciseName: 'Standing Overhead Press',
          sets: [
            { setNumber: 1, reps: 8, weightKg: 50, completed: true },
            { setNumber: 2, reps: 8, weightKg: 50, completed: true },
            { setNumber: 3, reps: 7, weightKg: 52.5, completed: true },
          ],
        },
      ],
      totalVolumeKg: 3027.5,
      totalSets: 6,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'wlog_3',
      memberId: 'mem_1002',
      memberName: 'Nethmi Jayawardena',
      memberUid: 'demo_owner',
      workoutPlanId: 'wp_2',
      workoutPlanName: 'Posture & Joint Mobility Reset',
      date: addDaysISO(today, -1),
      durationMinutes: 36,
      exercises: [
        {
          exerciseId: 'ex_8',
          exerciseName: '90/90 Hip Switches',
          sets: [
            { setNumber: 1, reps: 12, weightKg: 0, completed: true },
            { setNumber: 2, reps: 12, weightKg: 0, completed: true },
            { setNumber: 3, reps: 12, weightKg: 0, completed: true },
          ],
        },
        {
          exerciseId: 'ex_6',
          exerciseName: 'Hanging Leg Raise',
          sets: [
            { setNumber: 1, reps: 10, weightKg: 0, completed: true },
            { setNumber: 2, reps: 10, weightKg: 0, completed: true },
          ],
        },
      ],
      totalVolumeKg: 0,
      totalSets: 5,
      notes: 'Controlled tempo without lower-back swing.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  // 5 Scheduled Fitness Classes (24-hour times)
  const classes: GymClass[] = [
    {
      id: 'cls_1',
      title: 'Yoga Flow',
      classType: 'yoga',
      trainerId: 'trn_dinithi',
      trainerName: 'Dinithi Samarasinghe',
      room: 'Studio A · Colombo Loft',
      date: today,
      startTime: '06:30',
      endTime: '07:30',
      capacity: 18,
      enrolledCount: 14,
      status: 'scheduled',
      description: 'Breath-led vinyasa flow pairing thoracic mobility with deep hip openers.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'cls_2',
      title: 'Morning Cardio',
      classType: 'spin',
      trainerId: 'trn_tharshini',
      trainerName: 'Tharshini Rajendran',
      room: 'Cardio Theater',
      date: today,
      startTime: '07:45',
      endTime: '08:35',
      capacity: 22,
      enrolledCount: 16,
      status: 'scheduled',
      description: 'High-energy indoor cycling and aerobic endurance climb intervals.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'cls_3',
      title: 'HIIT Workout',
      classType: 'hiit',
      trainerId: 'trn_imran',
      trainerName: 'Imran Mohamed',
      room: 'Turf Arena',
      date: today,
      startTime: '17:30',
      endTime: '18:20',
      capacity: 16,
      enrolledCount: 15,
      status: 'scheduled',
      description: '45-minute sled, Assault Bike, and kettlebell conditioning intervals.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'cls_4',
      title: 'Strength & Conditioning',
      classType: 'strength',
      trainerId: 'trn_kasun',
      trainerName: 'Kasun Madushan',
      room: 'Main Lift Bay',
      date: addDaysISO(today, 1),
      startTime: '18:30',
      endTime: '19:30',
      capacity: 14,
      enrolledCount: 11,
      status: 'scheduled',
      description: 'Coach-supervised compound barbell mechanics for squat, deadlift, and press.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'cls_5',
      title: 'Zumba Fitness',
      classType: 'zumba',
      trainerId: 'trn_tharshini',
      trainerName: 'Tharshini Rajendran',
      room: 'Studio A · Colombo Loft',
      date: addDaysISO(today, 2),
      startTime: '19:00',
      endTime: '19:55',
      capacity: 24,
      enrolledCount: 18,
      status: 'scheduled',
      description: 'High-energy dance cardio choreography for all fitness levels.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const classBookings: ClassBooking[] = [
    { id: 'cb_1', classId: 'cls_1', classTitle: 'Yoga Flow', memberId: 'mem_1002', memberName: 'Nethmi Jayawardena', status: 'booked', bookedAt: nowIso, createdAt: nowIso, updatedAt: nowIso },
    { id: 'cb_2', classId: 'cls_3', classTitle: 'HIIT Workout', memberId: 'mem_1003', memberName: 'Kasun Bandara', status: 'booked', bookedAt: nowIso, createdAt: nowIso, updatedAt: nowIso },
    { id: 'cb_3', classId: 'cls_4', classTitle: 'Strength & Conditioning', memberId: 'mem_1001', memberName: 'Kavindu Perera', status: 'booked', bookedAt: nowIso, createdAt: nowIso, updatedAt: nowIso },
    { id: 'cb_4', classId: 'cls_2', classTitle: 'Morning Cardio', memberId: 'mem_1004', memberName: 'Tharindu Senanayake', status: 'booked', bookedAt: nowIso, createdAt: nowIso, updatedAt: nowIso },
  ];

  // 10 Equipment Records
  const equipment: Equipment[] = [
    { id: 'eq_1', name: 'Rogue Monster Squat Racks', category: 'Strength Racks', quantity: 6, purchaseDate: '2024-03-15', warrantyExpiry: '2029-03-15', lastMaintenanceDate: addDaysISO(today, -28), nextMaintenanceDate: addDaysISO(today, 62), condition: 'excellent', status: 'available', location: 'Main Lift Bay', createdAt: nowIso, updatedAt: nowIso },
    { id: 'eq_2', name: 'Concept2 RowErg Model D', category: 'Cardio', quantity: 8, purchaseDate: '2024-05-10', warrantyExpiry: '2027-05-10', lastMaintenanceDate: addDaysISO(today, -19), nextMaintenanceDate: addDaysISO(today, 11), condition: 'good', status: 'available', location: 'Cardio Zone', createdAt: nowIso, updatedAt: nowIso },
    { id: 'eq_3', name: 'Assault AirBike Pro', category: 'Cardio', quantity: 6, purchaseDate: '2024-07-01', warrantyExpiry: '2026-07-01', lastMaintenanceDate: addDaysISO(today, -45), nextMaintenanceDate: addDaysISO(today, 2), condition: 'needs_repair', status: 'under_maintenance', location: 'Turf Arena', createdAt: nowIso, updatedAt: nowIso },
    { id: 'eq_4', name: 'Eleiko Competition Barbells (20kg)', category: 'Free Weights', quantity: 10, purchaseDate: '2024-02-01', warrantyExpiry: '2030-02-01', lastMaintenanceDate: addDaysISO(today, -14), nextMaintenanceDate: addDaysISO(today, 76), condition: 'excellent', status: 'available', location: 'Main Lift Bay', createdAt: nowIso, updatedAt: nowIso },
    { id: 'eq_5', name: 'Dual Adjustable Cable Pulley', category: 'Machines', quantity: 3, purchaseDate: '2023-11-20', warrantyExpiry: '2026-11-20', lastMaintenanceDate: addDaysISO(today, -52), nextMaintenanceDate: addDaysISO(today, -2), condition: 'fair', status: 'available', location: 'Machine Circuit', createdAt: nowIso, updatedAt: nowIso },
    { id: 'eq_6', name: 'Stages SC3 Indoor Spin Bikes', category: 'Cycling', quantity: 22, purchaseDate: '2024-09-12', warrantyExpiry: '2027-09-12', lastMaintenanceDate: addDaysISO(today, -10), nextMaintenanceDate: addDaysISO(today, 50), condition: 'excellent', status: 'available', location: 'Cardio Theater', createdAt: nowIso, updatedAt: nowIso },
    { id: 'eq_7', name: 'Cast Iron Kettlebell Set (8–32kg)', category: 'Free Weights', quantity: 36, purchaseDate: '2024-01-10', warrantyExpiry: '2032-01-10', lastMaintenanceDate: addDaysISO(today, -60), nextMaintenanceDate: addDaysISO(today, 120), condition: 'excellent', status: 'available', location: 'Turf Arena', createdAt: nowIso, updatedAt: nowIso },
    { id: 'eq_8', name: 'Woodway 4Front Treadmill', category: 'Cardio', quantity: 5, purchaseDate: '2024-06-20', warrantyExpiry: '2027-06-20', lastMaintenanceDate: addDaysISO(today, -35), nextMaintenanceDate: addDaysISO(today, 5), condition: 'good', status: 'in_use', location: 'Cardio Zone', createdAt: nowIso, updatedAt: nowIso },
    { id: 'eq_9', name: 'Manduka Pro Yoga Mats', category: 'Studio', quantity: 30, purchaseDate: '2025-01-15', warrantyExpiry: '2028-01-15', lastMaintenanceDate: addDaysISO(today, -7), nextMaintenanceDate: addDaysISO(today, 23), condition: 'excellent', status: 'available', location: 'Studio A · Colombo Loft', createdAt: nowIso, updatedAt: nowIso },
    { id: 'eq_10', name: 'Leg Press 45-Degree Sled', category: 'Machines', quantity: 2, purchaseDate: '2023-08-05', warrantyExpiry: '2026-08-05', lastMaintenanceDate: addDaysISO(today, -80), nextMaintenanceDate: addDaysISO(today, -5), condition: 'needs_repair', status: 'out_of_service', location: 'Machine Circuit', createdAt: nowIso, updatedAt: nowIso },
  ];

  const maintenanceRecords: MaintenanceRecord[] = [
    { id: 'mnt_1', equipmentId: 'eq_3', equipmentName: 'Assault AirBike Pro', date: today, type: 'repair', technician: 'Lanka Fitness Engineering', cost: 18500, notes: 'Replacing chain tensioner on unit #4', status: 'in_progress', createdAt: nowIso, updatedAt: nowIso },
    { id: 'mnt_2', equipmentId: 'eq_10', equipmentName: 'Leg Press 45-Degree Sled', date: addDaysISO(today, 1), type: 'repair', technician: 'Colombo Barbell Tech', cost: 32000, notes: 'Linear bearing replacement ordered', status: 'scheduled', createdAt: nowIso, updatedAt: nowIso },
    { id: 'mnt_3', equipmentId: 'eq_5', equipmentName: 'Dual Adjustable Cable Pulley', date: addDaysISO(today, -3), type: 'inspection', technician: 'Lanka Fitness Engineering', cost: 9500, notes: 'Cable fray check and silicone lubrication', status: 'completed', createdAt: nowIso, updatedAt: nowIso },
  ];

  const notifications: AppNotification[] = [
    { id: 'notif_1', type: 'membership_expiration', title: '3 Memberships Expiring Soon', message: 'Kasun Bandara, Ashan Wickramasinghe, and Sanduni Dissanayake expire within 7 days.', read: false, createdAt: nowIso, updatedAt: nowIso },
    { id: 'notif_2', type: 'payment_reminder', title: 'Pending Invoice GF-2026-405', message: `Dilshan Silva has an unpaid balance of ${formatCurrency(5000, 'LKR')} for Monthly.`, read: false, createdAt: nowIso, updatedAt: nowIso },
    { id: 'notif_3', type: 'attendance_alert', title: 'Morning Floor Check-Ins', message: '8 members checked in today across morning strength and yoga sessions.', read: false, createdAt: nowIso, updatedAt: nowIso },
    { id: 'notif_4', type: 'class_reminder', title: 'HIIT Workout Nearly Full', message: 'HIIT Workout at 17:30 has 15 of 16 seats reserved.', read: true, createdAt: nowIso, updatedAt: nowIso },
    { id: 'notif_5', type: 'payment_confirmation', title: `Payment Recorded (${formatCurrency(45000, 'LKR')})`, message: 'Annual invoice GF-2026-401 settled by Kavindu Perera via Card.', read: true, createdAt: nowIso, updatedAt: nowIso },
  ];

  return {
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
  };
}
