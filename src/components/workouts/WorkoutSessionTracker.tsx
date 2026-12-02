import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Dumbbell,
  History,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../../contexts/AuthContext';
import { useGymData } from '../../contexts/GymDataContext';
import { useToast } from '../../contexts/ToastContext';
import { ClayButton, ClayCard, ClayInput, ClaySelect } from '../ui/ClayPrimitives';
import { formatDate, getTodayISO } from '../../utils/formatters';
import { prefersReducedMotion, triggerHaptic } from '../../utils/haptics';
import { isStaffRole } from '../../utils/rbac';
import type {
  WorkoutExerciseLog,
  WorkoutPlan,
  WorkoutSessionLog,
  WorkoutSetEntry,
} from '../../types/gym';

interface WorkoutSessionTrackerProps {
  initialPlan?: WorkoutPlan | null;
  onPlanApplied?: () => void;
}

function parseTargetReps(repsRaw: string): number {
  const match = repsRaw.match(/\d+/);
  if (!match) return 10;
  const parsed = Number.parseInt(match[0], 10);
  if (Number.isNaN(parsed) || parsed < 1) return 10;
  return Math.min(500, parsed);
}

function buildEntriesFromPlan(plan: WorkoutPlan): WorkoutExerciseLog[] {
  return plan.exercises.map((item) => {
    const setCount = Math.max(1, Math.min(20, Number(item.sets) || 3));
    const parsedReps = parseTargetReps(item.reps);
    const baseWeight = Math.max(0, Number(item.weightKg) || 0);
    const sets: WorkoutSetEntry[] = Array.from({ length: setCount }, (_, idx) => ({
      setNumber: idx + 1,
      reps: parsedReps,
      weightKg: baseWeight,
      completed: true,
    }));
    return {
      exerciseId: item.exerciseId,
      exerciseName: item.name,
      sets,
    };
  });
}

export function WorkoutSessionTracker({ initialPlan, onPlanApplied }: WorkoutSessionTrackerProps) {
  const { user } = useAuth();
  const {
    members,
    exercises,
    workoutPlans,
    workoutLogs,
    addWorkoutLog,
    deleteWorkoutLog,
  } = useGymData();
  const { showToast } = useToast();

  const isStaff = isStaffRole(user?.role);
  const reducedMotion = prefersReducedMotion();

  const activeMembers = useMemo(
    () => members.filter((m) => !m.archived),
    [members]
  );

  // Resolve member identity for member users vs staff selection
  const ownMemberProfile = useMemo(() => {
    if (!user) return undefined;
    return (
      activeMembers.find((m) => user.memberId && m.id === user.memberId) ||
      activeMembers.find((m) => m.ownerUid === user.uid) ||
      activeMembers.find((m) => m.email.toLowerCase() === user.email.toLowerCase())
    );
  }, [activeMembers, user]);

  const [selectedMemberId, setSelectedMemberId] = useState<string>(() => {
    if (!isStaff && ownMemberProfile) return ownMemberProfile.id;
    return activeMembers[0]?.id || user?.memberId || user?.uid || '';
  });

  useEffect(() => {
    if (!isStaff) {
      setSelectedMemberId(ownMemberProfile?.id || user?.memberId || user?.uid || '');
    } else if (!selectedMemberId && activeMembers[0]) {
      setSelectedMemberId(activeMembers[0].id);
    }
  }, [isStaff, ownMemberProfile, user, activeMembers, selectedMemberId]);

  const targetMember = useMemo(() => {
    if (!isStaff) {
      if (ownMemberProfile) {
        return {
          id: ownMemberProfile.id,
          name: ownMemberProfile.fullName,
          uid: user?.uid || ownMemberProfile.ownerUid,
          code: ownMemberProfile.memberCode,
        };
      }
      return {
        id: user?.memberId || user?.uid || 'self_member',
        name: user?.displayName || 'Member',
        uid: user?.uid || 'demo_member',
        code: undefined,
      };
    }

    const found = activeMembers.find((m) => m.id === selectedMemberId) || activeMembers[0];
    if (found) {
      return {
        id: found.id,
        name: found.fullName,
        uid: found.ownerUid || user?.uid || 'demo_owner',
        code: found.memberCode,
      };
    }
    return {
      id: user?.uid || 'staff_self',
      name: user?.displayName || 'Member',
      uid: user?.uid || 'demo_owner',
      code: undefined,
    };
  }, [isStaff, ownMemberProfile, activeMembers, selectedMemberId, user]);

  // Session form state
  const [sessionDate, setSessionDate] = useState<string>(getTodayISO());
  const [durationMinutes, setDurationMinutes] = useState<string>('45');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [pickerExerciseId, setPickerExerciseId] = useState<string>(() => exercises[0]?.id || '');
  const [entries, setEntries] = useState<WorkoutExerciseLog[]>([]);
  const [sessionNotes, setSessionNotes] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!pickerExerciseId && exercises[0]) {
      setPickerExerciseId(exercises[0].id);
    }
  }, [exercises, pickerExerciseId]);

  // Apply external plan when launched from Workout Plans tab
  useEffect(() => {
    if (!initialPlan) return;
    setSelectedPlanId(initialPlan.id);
    setEntries(buildEntriesFromPlan(initialPlan));
    if (isStaff && initialPlan.assignedMemberId && activeMembers.some((m) => m.id === initialPlan.assignedMemberId)) {
      setSelectedMemberId(initialPlan.assignedMemberId);
    }
    setFormError(null);
    onPlanApplied?.();
  }, [initialPlan, isStaff, activeMembers, onPlanApplied]);

  const memberLogs = useMemo(() => {
    return [...workoutLogs]
      .filter((log) => {
        if (!isStaff) {
          return log.memberId === targetMember.id || log.memberUid === targetMember.uid;
        }
        return log.memberId === targetMember.id;
      })
      .sort((a, b) => {
        const byDate = b.date.localeCompare(a.date);
        return byDate !== 0 ? byDate : b.createdAt.localeCompare(a.createdAt);
      });
  }, [workoutLogs, isStaff, targetMember]);

  // Lookup last logged stats per exercise for quick overload context
  const lastExerciseHistory = useMemo(() => {
    const map = new Map<string, { setsCount: number; maxWeight: number; topReps: number; date: string }>();
    for (const log of memberLogs) {
      for (const ex of log.exercises) {
        if (map.has(ex.exerciseId)) continue;
        const completed = ex.sets.filter((s) => s.completed);
        const sourceSets = completed.length > 0 ? completed : ex.sets;
        if (sourceSets.length === 0) continue;
        const maxWeight = Math.max(...sourceSets.map((s) => s.weightKg));
        const topSet = sourceSets.find((s) => s.weightKg === maxWeight) || sourceSets[0];
        map.set(ex.exerciseId, {
          setsCount: sourceSets.length,
          maxWeight,
          topReps: topSet.reps,
          date: log.date,
        });
      }
    }
    return map;
  }, [memberLogs]);

  const activePlan = useMemo(
    () => workoutPlans.find((p) => p.id === selectedPlanId),
    [workoutPlans, selectedPlanId]
  );

  const sessionStats = useMemo(() => {
    let completedSets = 0;
    let totalSets = 0;
    let totalVolumeKg = 0;
    for (const ex of entries) {
      for (const s of ex.sets) {
        totalSets += 1;
        if (s.completed) {
          completedSets += 1;
          totalVolumeKg += (Number(s.reps) || 0) * (Number(s.weightKg) || 0);
        }
      }
    }
    return {
      exerciseCount: entries.length,
      completedSets,
      totalSets,
      totalVolumeKg: Number(totalVolumeKg.toFixed(1)),
    };
  }, [entries]);

  const handleLoadPlan = (planId: string) => {
    setSelectedPlanId(planId);
    setFormError(null);
    if (!planId) return;
    const plan = workoutPlans.find((p) => p.id === planId);
    if (!plan) return;
    triggerHaptic('light');
    setEntries(buildEntriesFromPlan(plan));
    showToast(`Loaded "${plan.name}"`, 'info');
  };

  const handleAddExercise = () => {
    const ex = exercises.find((item) => item.id === pickerExerciseId);
    if (!ex) return;
    triggerHaptic('light');
    setFormError(null);
    const prev = lastExerciseHistory.get(ex.id);
    const defaultWeight = prev ? prev.maxWeight : 20;
    const defaultReps = prev ? prev.topReps : 10;

    setEntries((curr) => [
      ...curr,
      {
        exerciseId: ex.id,
        exerciseName: ex.name,
        sets: [
          { setNumber: 1, reps: defaultReps, weightKg: defaultWeight, completed: true },
          { setNumber: 2, reps: defaultReps, weightKg: defaultWeight, completed: true },
          { setNumber: 3, reps: defaultReps, weightKg: defaultWeight, completed: true },
        ],
      },
    ]);
  };

  const handleRemoveExercise = (exIndex: number) => {
    triggerHaptic('light');
    setEntries((curr) => curr.filter((_, idx) => idx !== exIndex));
  };

  const handleAddSet = (exIndex: number) => {
    triggerHaptic('light');
    setEntries((curr) =>
      curr.map((ex, idx) => {
        if (idx !== exIndex) return ex;
        if (ex.sets.length >= 20) return ex;
        const lastSet = ex.sets[ex.sets.length - 1];
        const nextSet: WorkoutSetEntry = {
          setNumber: ex.sets.length + 1,
          reps: lastSet ? lastSet.reps : 10,
          weightKg: lastSet ? lastSet.weightKg : 20,
          completed: true,
        };
        return { ...ex, sets: [...ex.sets, nextSet] };
      })
    );
  };

  const handleRemoveSet = (exIndex: number, setIndex: number) => {
    triggerHaptic('light');
    setEntries((curr) =>
      curr
        .map((ex, idx) => {
          if (idx !== exIndex) return ex;
          const remaining = ex.sets
            .filter((_, sIdx) => sIdx !== setIndex)
            .map((s, newIdx) => ({ ...s, setNumber: newIdx + 1 }));
          return { ...ex, sets: remaining };
        })
        .filter((ex) => ex.sets.length > 0)
    );
  };

  const handleUpdateSet = (
    exIndex: number,
    setIndex: number,
    patch: Partial<WorkoutSetEntry>
  ) => {
    setFormError(null);
    setEntries((curr) =>
      curr.map((ex, idx) => {
        if (idx !== exIndex) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, sIdx) => (sIdx === setIndex ? { ...s, ...patch } : s)),
        };
      })
    );
  };

  const handleToggleSetCompleted = (exIndex: number, setIndex: number) => {
    triggerHaptic('toggle');
    setFormError(null);
    setEntries((curr) =>
      curr.map((ex, idx) => {
        if (idx !== exIndex) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, sIdx) =>
            sIdx === setIndex ? { ...s, completed: !s.completed } : s
          ),
        };
      })
    );
  };

  const handleUpdateExerciseNote = (exIndex: number, notes: string) => {
    setEntries((curr) =>
      curr.map((ex, idx) => (idx === exIndex ? { ...ex, notes } : ex))
    );
  };

  const handleRepeatSession = (log: WorkoutSessionLog) => {
    triggerHaptic('light');
    setSelectedPlanId(log.workoutPlanId || '');
    setSessionDate(getTodayISO());
    setDurationMinutes(log.durationMinutes ? String(log.durationMinutes) : '45');
    setEntries(
      log.exercises.map((ex) => ({
        exerciseId: ex.exerciseId,
        exerciseName: ex.exerciseName,
        sets: ex.sets.map((s, idx) => ({
          setNumber: idx + 1,
          reps: s.reps,
          weightKg: s.weightKg,
          completed: true,
        })),
        notes: ex.notes,
      }))
    );
    setFormError(null);
    showToast('Loaded previous session sets into tracker', 'info');
  };

  const handleResetForm = () => {
    triggerHaptic('light');
    setEntries([]);
    setSelectedPlanId('');
    setSessionNotes('');
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (entries.length === 0) {
      triggerHaptic('error');
      setFormError('Add at least one exercise or load a workout plan before saving.');
      return;
    }

    const completedCount = sessionStats.completedSets;
    if (completedCount === 0) {
      triggerHaptic('error');
      setFormError('Mark at least one set as completed to log this workout session.');
      return;
    }

    for (const ex of entries) {
      for (const s of ex.sets) {
        if (s.completed && (!Number.isFinite(s.reps) || s.reps < 1 || s.reps > 500)) {
          triggerHaptic('error');
          setFormError(`Enter valid reps (1–500) for ${ex.exerciseName} set ${s.setNumber}.`);
          return;
        }
        if (s.completed && (!Number.isFinite(s.weightKg) || s.weightKg < 0 || s.weightKg > 1000)) {
          triggerHaptic('error');
          setFormError(`Enter a valid weight (0–1000 kg) for ${ex.exerciseName} set ${s.setNumber}.`);
          return;
        }
      }
    }

    const parsedDuration = Number(durationMinutes);
    if (durationMinutes.trim() && (Number.isNaN(parsedDuration) || parsedDuration < 1 || parsedDuration > 600)) {
      triggerHaptic('error');
      setFormError('Session duration must be between 1 and 600 minutes.');
      return;
    }

    setSubmitting(true);
    try {
      const normalizedExercises: WorkoutExerciseLog[] = entries
        .map((ex) => {
          const keptSets = ex.sets.filter((s) => s.completed);
          return {
            exerciseId: ex.exerciseId,
            exerciseName: ex.exerciseName,
            sets: keptSets.map((s, idx) => ({
              setNumber: idx + 1,
              reps: Math.round(Number(s.reps) || 1),
              weightKg: Number((Number(s.weightKg) || 0).toFixed(2)),
              completed: true,
            })),
            ...(ex.notes?.trim() ? { notes: ex.notes.trim() } : {}),
          };
        })
        .filter((ex) => ex.sets.length > 0);

      await addWorkoutLog({
        memberId: targetMember.id,
        memberName: targetMember.name,
        memberUid: targetMember.uid,
        ...(activePlan ? { workoutPlanId: activePlan.id, workoutPlanName: activePlan.name } : {}),
        date: sessionDate || getTodayISO(),
        ...(durationMinutes.trim() ? { durationMinutes: Math.round(parsedDuration) } : {}),
        exercises: normalizedExercises,
        totalVolumeKg: sessionStats.totalVolumeKg,
        totalSets: sessionStats.completedSets,
        ...(sessionNotes.trim() ? { notes: sessionNotes.trim() } : {}),
      });

      triggerHaptic('success');
      showToast(
        `Session saved (${sessionStats.completedSets} sets · ${sessionStats.totalVolumeKg.toLocaleString()} kg)`,
        'success'
      );
      setEntries([]);
      setSelectedPlanId('');
      setSessionNotes('');
    } catch (err) {
      triggerHaptic('error');
      const msg = err instanceof Error ? err.message : 'Could not save workout session.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const canDeleteLog = (log: WorkoutSessionLog) => {
    if (!user) return false;
    return user.role === 'owner' || user.role === 'admin' || log.memberUid === user.uid;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Active Session Logger Form */}
      <ClayCard className="lg:col-span-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-display font-bold text-[var(--gf-text)]">
              Active Workout Session
            </h3>
            <p className="text-xs text-[var(--gf-text-muted)] mt-0.5">
              Log sets, reps, and weight in kilograms during training
            </p>
          </div>
          {entries.length > 0 && (
            <ClayButton
              variant="ghost"
              size="sm"
              icon={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={handleResetForm}
            >
              Clear Session
            </ClayButton>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Session Header Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {isStaff ? (
              <ClaySelect
                label="Member"
                value={targetMember.id}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                options={
                  activeMembers.length > 0
                    ? activeMembers.map((m) => ({
                        value: m.id,
                        label: `${m.fullName} (${m.memberCode})`,
                      }))
                    : [{ value: targetMember.id, label: targetMember.name }]
                }
              />
            ) : (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[var(--gf-text)]">Athlete</span>
                <div className="min-h-[44px] px-3.5 py-2 clay-inset flex items-center justify-between text-sm text-[var(--gf-text)]">
                  <span className="font-medium truncate">{targetMember.name}</span>
                  {targetMember.code && (
                    <span className="text-xs font-mono-tabular text-[var(--gf-text-muted)] shrink-0">
                      {targetMember.code}
                    </span>
                  )}
                </div>
              </div>
            )}

            <ClaySelect
              label="Load Workout Plan (Optional)"
              value={selectedPlanId}
              onChange={(e) => handleLoadPlan(e.target.value)}
              options={[
                { value: '', label: 'Custom / Freeform Session' },
                ...workoutPlans.map((wp) => ({
                  value: wp.id,
                  label: `${wp.name} (${wp.exercises.length} exercises)`,
                })),
              ]}
            />

            <ClayInput
              label="Session Date"
              type="date"
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              required
            />

            <ClayInput
              label="Duration (Minutes)"
              type="number"
              min={1}
              max={600}
              inputMode="numeric"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              placeholder="45"
            />
          </div>

          {/* Add Exercise Bar */}
          <div className="clay-inset p-3.5 flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1 min-w-0">
              <ClaySelect
                label="Add Exercise from Library"
                value={pickerExerciseId}
                onChange={(e) => setPickerExerciseId(e.target.value)}
                options={
                  exercises.length > 0
                    ? exercises.map((ex) => ({
                        value: ex.id,
                        label: `${ex.name} · ${ex.category}`,
                      }))
                    : [{ value: '', label: 'No exercises available' }]
                }
              />
            </div>
            <ClayButton
              type="button"
              variant="secondary"
              icon={<Plus className="w-4 h-4" />}
              onClick={handleAddExercise}
              disabled={exercises.length === 0}
              className="w-full sm:w-auto"
            >
              Add Exercise
            </ClayButton>
          </div>

          {/* Logged Exercise Blocks */}
          {entries.length === 0 ? (
            <div className="clay-inset px-5 py-9 text-center space-y-2">
              <Dumbbell className="w-7 h-7 text-[var(--gf-primary)] mx-auto opacity-80" aria-hidden="true" />
              <p className="text-sm font-semibold text-[var(--gf-text)]">
                Ready to track your session
              </p>
              <p className="text-xs text-[var(--gf-text-muted)] max-w-md mx-auto">
                Add exercises from the library above or select a Workout Plan template to auto-fill sets, target reps, and weights.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <AnimatePresence initial={false}>
                {entries.map((entry, exIdx) => {
                  const meta = exercises.find((e) => e.id === entry.exerciseId);
                  const prev = lastExerciseHistory.get(entry.exerciseId);
                  const completedSets = entry.sets.filter((s) => s.completed);
                  const exReps = completedSets.reduce((sum, s) => sum + (Number(s.reps) || 0), 0);
                  const exVolume = completedSets.reduce(
                    (sum, s) => sum + (Number(s.reps) || 0) * (Number(s.weightKg) || 0),
                    0
                  );

                  return (
                    <motion.div
                      key={`${entry.exerciseId}_${exIdx}`}
                      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reducedMotion ? undefined : { opacity: 0, y: -6 }}
                      transition={{ duration: 0.16 }}
                      className="clay-inset p-4 space-y-3"
                    >
                      {/* Exercise Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h4 className="text-sm font-display font-bold text-[var(--gf-text)] truncate">
                            {entry.exerciseName}
                          </h4>
                          <p className="text-xs text-[var(--gf-text-muted)] mt-0.5 capitalize">
                            {meta ? `${meta.category} · ${meta.equipment}` : 'Custom movement'}
                            {prev && (
                              <span className="normal-case">
                                {' · '}Last: {prev.setsCount} sets, top {prev.maxWeight}kg × {prev.topReps}
                              </span>
                            )}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveExercise(exIdx)}
                          aria-label={`Remove ${entry.exerciseName}`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[var(--gf-text-muted)] hover:text-[var(--gf-error)] transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Desktop Column Labels */}
                      <div className="hidden sm:grid sm:grid-cols-[44px_1fr_1fr_52px_40px] gap-2.5 px-1 text-xs font-semibold text-[var(--gf-text-muted)]">
                        <span>Set</span>
                        <span>Weight (kg)</span>
                        <span>Reps</span>
                        <span className="text-center">Done</span>
                        <span className="sr-only">Remove set</span>
                      </div>

                      {/* Set Rows */}
                      <div className="space-y-2.5">
                        {entry.sets.map((set, setIdx) => (
                          <div
                            key={setIdx}
                            className={`rounded-2xl p-2.5 sm:p-1.5 border transition-colors ${
                              set.completed
                                ? 'bg-[var(--gf-surface)] border-[var(--gf-primary)]/20'
                                : 'bg-[var(--gf-surface)]/55 border-[var(--gf-border)] opacity-80'
                            }`}
                          >
                            <div className="grid grid-cols-1 sm:grid-cols-[44px_1fr_1fr_52px_40px] items-center gap-2.5">
                              {/* Mobile Header Row / Desktop Set Number */}
                              <div className="flex items-center justify-between sm:justify-center">
                                <span className="text-xs font-mono-tabular font-semibold text-[var(--gf-text-muted)] sm:text-center">
                                  <span className="sm:hidden">Set </span>
                                  {String(set.setNumber).padStart(2, '0')}
                                </span>
                                <div className="flex items-center gap-2 sm:hidden">
                                  <button
                                    type="button"
                                    aria-pressed={set.completed}
                                    aria-label={`Mark set ${set.setNumber} completed`}
                                    onClick={() => handleToggleSetCompleted(exIdx, setIdx)}
                                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                                      set.completed
                                        ? 'bg-[var(--gf-primary)] text-white shadow-sm'
                                        : 'clay-inset text-[var(--gf-text-muted)]'
                                    }`}
                                  >
                                    <Check className="w-4 h-4 stroke-[2.5]" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Delete set ${set.setNumber}`}
                                    onClick={() => handleRemoveSet(exIdx, setIdx)}
                                    className="w-10 h-10 rounded-xl flex items-center justify-center text-[var(--gf-text-muted)] hover:text-[var(--gf-error)] cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>

                              {/* Weight & Reps Inputs */}
                              <div className="grid grid-cols-2 gap-2 sm:contents">
                                <div className="min-w-0">
                                  <label className="block sm:hidden text-[11px] font-medium text-[var(--gf-text-muted)] mb-1">
                                    Weight (kg)
                                  </label>
                                  <input
                                    type="number"
                                    step="0.5"
                                    min={0}
                                    max={1000}
                                    inputMode="decimal"
                                    aria-label={`${entry.exerciseName} set ${set.setNumber} weight in kg`}
                                    value={set.weightKg}
                                    onChange={(e) =>
                                      handleUpdateSet(exIdx, setIdx, {
                                        weightKg: Math.max(0, Number(e.target.value) || 0),
                                      })
                                    }
                                    className="w-full min-h-[44px] px-3 py-1.5 text-sm font-mono-tabular text-[var(--gf-text)] clay-inset focus:ring-2 focus:ring-[var(--gf-primary)]/40 focus:outline-none"
                                  />
                                </div>

                                <div className="min-w-0">
                                  <label className="block sm:hidden text-[11px] font-medium text-[var(--gf-text-muted)] mb-1">
                                    Reps
                                  </label>
                                  <input
                                    type="number"
                                    min={1}
                                    max={500}
                                    inputMode="numeric"
                                    aria-label={`${entry.exerciseName} set ${set.setNumber} reps`}
                                    value={set.reps}
                                    onChange={(e) =>
                                      handleUpdateSet(exIdx, setIdx, {
                                        reps: Math.max(0, Number(e.target.value) || 0),
                                      })
                                    }
                                    className="w-full min-h-[44px] px-3 py-1.5 text-sm font-mono-tabular text-[var(--gf-text)] clay-inset focus:ring-2 focus:ring-[var(--gf-primary)]/40 focus:outline-none"
                                  />
                                </div>
                              </div>

                              {/* Desktop Done Toggle */}
                              <div className="hidden sm:flex justify-center">
                                <button
                                  type="button"
                                  aria-pressed={set.completed}
                                  aria-label={`Mark set ${set.setNumber} completed`}
                                  onClick={() => handleToggleSetCompleted(exIdx, setIdx)}
                                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                                    set.completed
                                      ? 'bg-[var(--gf-primary)] text-white shadow-sm'
                                      : 'clay-inset text-[var(--gf-text-muted)] hover:text-[var(--gf-text)]'
                                  }`}
                                >
                                  <Check className="w-4 h-4 stroke-[2.5]" />
                                </button>
                              </div>

                              {/* Desktop Remove Set */}
                              <div className="hidden sm:flex justify-center">
                                <button
                                  type="button"
                                  aria-label={`Delete set ${set.setNumber}`}
                                  onClick={() => handleRemoveSet(exIdx, setIdx)}
                                  className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--gf-text-muted)] hover:text-[var(--gf-error)] cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Exercise Footer: Add Set + Notes + Subtotal */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                        <div className="flex items-center gap-3">
                          <ClayButton
                            type="button"
                            variant="secondary"
                            size="sm"
                            icon={<Plus className="w-3.5 h-3.5" />}
                            onClick={() => handleAddSet(exIdx)}
                            disabled={entry.sets.length >= 20}
                          >
                            Add Set
                          </ClayButton>
                          <span className="text-xs font-mono-tabular text-[var(--gf-text-muted)]">
                            {completedSets.length}/{entry.sets.length} sets · {exReps} reps · {exVolume.toLocaleString()} kg
                          </span>
                        </div>
                        <input
                          type="text"
                          value={entry.notes || ''}
                          onChange={(e) => handleUpdateExerciseNote(exIdx, e.target.value)}
                          placeholder="Cue or tempo note (optional)"
                          aria-label={`${entry.exerciseName} note`}
                          maxLength={300}
                          className="sm:w-56 min-h-[38px] px-3 py-1.5 text-xs text-[var(--gf-text)] placeholder:text-[var(--gf-text-muted)] clay-inset focus:ring-2 focus:ring-[var(--gf-primary)]/40 focus:outline-none"
                        />
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}

          {/* Session Notes */}
          <ClayInput
            label="Session Notes (Optional)"
            value={sessionNotes}
            onChange={(e) => setSessionNotes(e.target.value)}
            placeholder="Energy level, warm-up focus, or equipment adjustments..."
            maxLength={500}
          />

          {formError && (
            <p role="alert" className="text-xs font-semibold text-[var(--gf-error)] px-1">
              {formError}
            </p>
          )}

          {/* Totals & Submit Bar */}
          <div className="pt-3 border-t border-[var(--gf-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--gf-text-muted)] font-mono-tabular">
              <span>
                Exercises: <strong className="text-[var(--gf-text)]">{sessionStats.exerciseCount}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Completed Sets: <strong className="text-[var(--gf-text)]">{sessionStats.completedSets}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Total Volume: <strong className="text-[var(--gf-primary)]">{sessionStats.totalVolumeKg.toLocaleString()} kg</strong>
              </span>
            </div>

            <ClayButton
              type="submit"
              loading={submitting}
              icon={<Save className="w-4 h-4" />}
              className="w-full sm:w-auto"
            >
              Save Workout Session
            </ClayButton>
          </div>
        </form>
      </ClayCard>

      {/* Recent Logged Sessions */}
      <ClayCard className="lg:col-span-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-display font-bold text-[var(--gf-text)]">
              Session History
            </h3>
            <p className="text-xs text-[var(--gf-text-muted)] mt-0.5">
              {targetMember.name} · {memberLogs.length} logged {memberLogs.length === 1 ? 'session' : 'sessions'}
            </p>
          </div>
          <History className="w-4 h-4 text-[var(--gf-primary)] shrink-0 mt-1" aria-hidden="true" />
        </div>

        {memberLogs.length === 0 ? (
          <div className="clay-inset px-4 py-8 text-center space-y-1.5">
            <p className="text-sm font-semibold text-[var(--gf-text)]">No workout sessions yet</p>
            <p className="text-xs text-[var(--gf-text-muted)]">
              Logged sets, reps, and total training volume for {targetMember.name} will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[760px] overflow-y-auto pr-0.5">
            {memberLogs.map((log) => (
              <div key={log.id} className="clay-inset p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-display font-bold text-[var(--gf-text)] truncate">
                      {log.workoutPlanName || `${log.exercises.length} Exercise Session`}
                    </p>
                    <p className="text-xs text-[var(--gf-text-muted)] font-mono-tabular mt-0.5">
                      {formatDate(log.date)}
                      {log.durationMinutes ? ` · ${log.durationMinutes} min` : ''}
                      {' · '}
                      {log.totalSets} sets
                      {' · '}
                      {log.totalVolumeKg.toLocaleString()} kg
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleRepeatSession(log)}
                      title="Load session into tracker"
                      aria-label={`Repeat session from ${log.date}`}
                      className="min-w-[36px] min-h-[36px] px-2 rounded-xl flex items-center gap-1 text-xs font-semibold text-[var(--gf-primary)] hover:bg-[var(--gf-primary)]/10 transition-colors cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Repeat</span>
                    </button>
                    {canDeleteLog(log) && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await deleteWorkoutLog(log.id);
                            triggerHaptic('light');
                            showToast('Workout session deleted', 'info');
                          } catch (err) {
                            showToast(
                              err instanceof Error ? err.message : 'Unable to delete session',
                              'error'
                            );
                          }
                        }}
                        aria-label={`Delete workout session from ${log.date}`}
                        className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-[var(--gf-text-muted)] hover:text-[var(--gf-error)] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-[var(--gf-border)]">
                  {log.exercises.map((ex, idx) => {
                    const topWeight = ex.sets.length > 0 ? Math.max(...ex.sets.map((s) => s.weightKg)) : 0;
                    const repsSummary = ex.sets.map((s) => s.reps).join('/');
                    return (
                      <div key={`${ex.exerciseId}_${idx}`} className="py-1.5 flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-[var(--gf-text)] truncate">
                          {ex.exerciseName}
                        </span>
                        <span className="font-mono-tabular text-[var(--gf-text-muted)] shrink-0">
                          {ex.sets.length} sets ({repsSummary}) {topWeight > 0 ? `@ ${topWeight}kg` : 'BW'}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {log.notes && (
                  <p className="text-xs text-[var(--gf-text-muted)] pt-1 border-t border-[var(--gf-border)]">
                    {log.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </ClayCard>
    </div>
  );
}
