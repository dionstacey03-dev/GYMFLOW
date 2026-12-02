import React, { useMemo, useState } from 'react';
import { Plus, Dumbbell, Trash2, TrendingUp, Play } from 'lucide-react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { useGymData } from '../contexts/GymDataContext';
import { useToast } from '../contexts/ToastContext';
import { ClayButton, ClayCard, ClayInput, ClaySelect, SearchBar } from '../components/ui/ClayPrimitives';
import { ChartCard } from '../components/ui/StatCard';
import { Modal } from '../components/ui/Overlays';
import { WorkoutSessionTracker } from '../components/workouts/WorkoutSessionTracker';
import { formatDate, getTodayISO } from '../utils/formatters';
import { hasPermission } from '../utils/rbac';
import type { ExerciseCategory, WorkoutExerciseItem, WorkoutPlan } from '../types/gym';

const CATEGORIES: ExerciseCategory[] = [
  'chest',
  'back',
  'shoulders',
  'arms',
  'legs',
  'core',
  'cardio',
  'mobility',
];

export function WorkoutsPage() {
  const { user } = useAuth();
  const {
    exercises,
    workoutPlans,
    progressLogs,
    workoutLogs,
    members,
    trainers,
    saveExercise,
    saveWorkoutPlan,
    deleteWorkoutPlan,
    addProgressLog,
  } = useGymData();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'tracker' | 'plans' | 'library' | 'progress'>(
    user?.role === 'member' ? 'tracker' : 'plans'
  );
  const [activeSessionPlan, setActiveSessionPlan] = useState<WorkoutPlan | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  // Workout Plan modal
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [planName, setPlanName] = useState('');
  const [planDesc, setPlanDesc] = useState('');
  const [planDifficulty, setPlanDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [planWeeks, setPlanWeeks] = useState('6');
  const [planMemberId, setPlanMemberId] = useState('');
  const [planTrainerId, setPlanTrainerId] = useState('');
  const [selectedExId, setSelectedExId] = useState(exercises[0]?.id || '');
  const [exSets, setExSets] = useState('3');
  const [exReps, setExReps] = useState('10');
  const [exWeight, setExWeight] = useState('40');
  const [exDuration, setExDuration] = useState('12');
  const [exRest, setExRest] = useState('90');
  const [planExercises, setPlanExercises] = useState<WorkoutExerciseItem[]>([]);

  // Exercise modal
  const [exModalOpen, setExModalOpen] = useState(false);
  const [exName, setExName] = useState('');
  const [exCategory, setExCategory] = useState<ExerciseCategory>('chest');
  const [exEquipment, setExEquipment] = useState('');
  const [exDiff, setExDiff] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [exInstr, setExInstr] = useState('');

  // Progress log modal
  const [progressMemberId, setProgressMemberId] = useState(members[0]?.id || '');
  const [progModalOpen, setProgModalOpen] = useState(false);
  const [weightKg, setWeightKg] = useState('76.5');
  const [bodyFatPct, setBodyFatPct] = useState('16.0');
  const [chestCm, setChestCm] = useState('100');
  const [waistCm, setWaistCm] = useState('80');
  const [workoutsDone, setWorkoutsDone] = useState('12');
  const [prText, setPrText] = useState('');

  const canManageWorkouts = hasPermission(user?.role, 'manage_workouts');

  const filteredExercises = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exercises
      .filter((e) => (categoryFilter === 'all' ? true : e.category === categoryFilter))
      .filter((e) => (!q ? true : e.name.toLowerCase().includes(q) || e.equipment.toLowerCase().includes(q)));
  }, [exercises, categoryFilter, search]);

  const memberProgress = useMemo(
    () =>
      progressLogs
        .filter((l) => l.memberId === progressMemberId)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [progressLogs, progressMemberId]
  );

  const addExerciseToPlan = () => {
    const ex = exercises.find((e) => e.id === selectedExId);
    if (!ex) return;
    setPlanExercises((prev) => [
      ...prev,
      {
        exerciseId: ex.id,
        name: ex.name,
        sets: Math.max(1, Number(exSets) || 3),
        reps: exReps || '10',
        weightKg: Math.max(0, Number(exWeight) || 0),
        durationMin: Math.max(1, Number(exDuration) || 10),
        restSec: Math.max(15, Number(exRest) || 60),
      },
    ]);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    const m = members.find((mem) => mem.id === planMemberId);
    const t = trainers.find((trn) => trn.id === planTrainerId);
    await saveWorkoutPlan({
      name: planName.trim(),
      description: planDesc.trim(),
      difficulty: planDifficulty,
      targetMuscleGroups: Array.from(
        new Set(
          planExercises
            .map((item) => exercises.find((ex) => ex.id === item.exerciseId)?.category || 'full')
            .slice(0, 6)
        )
      ),
      durationWeeks: Math.max(1, Number(planWeeks) || 6),
      exercises: planExercises,
      assignedMemberId: m?.id,
      assignedMemberName: m?.fullName,
      assignedTrainerId: t?.id,
      assignedTrainerName: t?.name,
    });
    showToast('Workout plan created', 'success');
    setPlanModalOpen(false);
    setPlanName('');
    setPlanDesc('');
    setPlanExercises([]);
  };

  const handleSaveExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveExercise({
      name: exName.trim(),
      category: exCategory,
      equipment: exEquipment.trim(),
      difficulty: exDiff,
      instructions: exInstr.trim(),
    });
    showToast('Exercise added to library', 'success');
    setExModalOpen(false);
    setExName('');
    setExEquipment('');
    setExInstr('');
  };

  const handleSaveProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    await addProgressLog({
      memberId: progressMemberId,
      date: getTodayISO(),
      weightKg: Number(weightKg) || 70,
      bodyFatPct: Number(bodyFatPct) || undefined,
      chestCm: Number(chestCm) || undefined,
      waistCm: Number(waistCm) || undefined,
      workoutsCompleted: Number(workoutsDone) || 0,
      personalRecord: prText.trim() || undefined,
    });
    showToast('Progress log saved', 'success');
    setProgModalOpen(false);
    setPrText('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-[var(--gf-text)]">Workouts & Fitness Progress</h2>
          <p className="text-xs text-[var(--gf-text-muted)] mt-0.5">
            Training templates, exercise library, and member milestone tracking (informational only, not medical advice)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {tab !== 'tracker' && (
            <ClayButton
              variant={canManageWorkouts ? 'secondary' : 'primary'}
              icon={<Play className="w-4 h-4" />}
              onClick={() => setTab('tracker')}
            >
              Log Workout Session
            </ClayButton>
          )}
          {canManageWorkouts && (
            <>
              <ClayButton variant="secondary" icon={<Plus className="w-4 h-4" />} onClick={() => setExModalOpen(true)}>
                Add Exercise
              </ClayButton>
              <ClayButton
                icon={<Plus className="w-4 h-4" />}
                onClick={() => {
                  if (exercises[0]) setSelectedExId(exercises[0].id);
                  setPlanModalOpen(true);
                }}
              >
                Create Workout Plan
              </ClayButton>
            </>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="overflow-x-auto max-w-full pb-1">
        <div className="inline-flex items-center gap-1 p-1 clay-inset rounded-2xl">
          {[
            { id: 'tracker', label: `Track Session (${workoutLogs.length})` },
            { id: 'plans', label: `Workout Plans (${workoutPlans.length})` },
            { id: 'library', label: `Exercise Library (${exercises.length})` },
            { id: 'progress', label: 'Fitness Progress' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-[var(--gf-primary)] text-white shadow-sm'
                  : 'text-[var(--gf-text-muted)] hover:text-[var(--gf-text)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'tracker' && (
        <WorkoutSessionTracker
          initialPlan={activeSessionPlan}
          onPlanApplied={() => setActiveSessionPlan(null)}
        />
      )}

      {tab === 'plans' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {workoutPlans.map((wp) => (
            <ClayCard key={wp.id} className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-display font-bold text-[var(--gf-text)]">{wp.name}</h3>
                  <p className="text-xs text-[var(--gf-text-muted)] capitalize mt-0.5">
                    {wp.difficulty} · {wp.durationWeeks} weeks · {wp.targetMuscleGroups.join(' / ')}
                  </p>
                </div>
                {canManageWorkouts && (
                  <button
                    type="button"
                    aria-label={`Delete ${wp.name}`}
                    onClick={() => {
                      deleteWorkoutPlan(wp.id);
                      showToast('Workout plan removed', 'info');
                    }}
                    className="p-2 rounded-xl text-[var(--gf-text-muted)] hover:text-[var(--gf-error)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <p className="text-xs text-[var(--gf-text-muted)] leading-relaxed">{wp.description}</p>

              <div className="clay-inset p-3 space-y-2">
                {wp.exercises.map((ex, i) => (
                  <div key={`${ex.exerciseId}_${i}`} className="flex items-center justify-between text-xs gap-2">
                    <span className="font-semibold text-[var(--gf-text)] truncate">{ex.name}</span>
                    <span className="font-mono-tabular text-[var(--gf-text-muted)] shrink-0">
                      {ex.sets}×{ex.reps} · {ex.weightKg > 0 ? `${ex.weightKg}kg` : `${ex.durationMin}m`} · Rest {ex.restSec}s
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--gf-text-muted)] pt-2 border-t border-[var(--gf-border)]">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>Member: <strong className="text-[var(--gf-text)]">{wp.assignedMemberName || 'Template'}</strong></span>
                  <span>Coach: <strong className="text-[var(--gf-text)]">{wp.assignedTrainerName || 'Any'}</strong></span>
                </div>
                <ClayButton
                  variant="secondary"
                  size="sm"
                  icon={<Play className="w-3.5 h-3.5" />}
                  onClick={() => {
                    setActiveSessionPlan(wp);
                    setTab('tracker');
                  }}
                >
                  Start Session
                </ClayButton>
              </div>
            </ClayCard>
          ))}
        </div>
      )}

      {tab === 'library' && (
        <div className="space-y-4">
          <ClayCard padding="sm">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <SearchBar value={search} onChange={setSearch} placeholder="Search exercises or equipment..." />
              </div>
              <div className="sm:w-48">
                <ClaySelect
                  aria-label="Filter exercise category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  options={[
                    { value: 'all', label: 'All Categories' },
                    ...CATEGORIES.map((c) => ({ value: c, label: c.charAt(0).toUpperCase() + c.slice(1) })),
                  ]}
                />
              </div>
            </div>
          </ClayCard>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredExercises.map((ex) => (
              <ClayCard key={ex.id} className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-display font-bold text-[var(--gf-text)]">{ex.name}</h3>
                  <Dumbbell className="w-4 h-4 text-[var(--gf-primary)] shrink-0" />
                </div>
                <p className="text-xs text-[var(--gf-primary)] font-medium capitalize">
                  {ex.category} · {ex.difficulty} · {ex.equipment}
                </p>
                <p className="text-xs text-[var(--gf-text-muted)] leading-relaxed">{ex.instructions}</p>
              </ClayCard>
            ))}
          </div>
        </div>
      )}

      {tab === 'progress' && (
        <div className="space-y-5">
          <ClayCard padding="sm" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="sm:w-72">
              <ClaySelect
                label="Member Progress Profile"
                value={progressMemberId}
                onChange={(e) => setProgressMemberId(e.target.value)}
                options={members
                  .filter((m) => !m.archived)
                  .map((m) => ({ value: m.id, label: `${m.fullName} (${m.memberCode})` }))}
              />
            </div>
            {canManageWorkouts && (
              <ClayButton icon={<TrendingUp className="w-4 h-4" />} onClick={() => setProgModalOpen(true)}>
                Log Assessment
              </ClayButton>
            )}
          </ClayCard>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <ChartCard title="Body Weight & Body Fat Trend" subtitle="Historical coaching check-ins">
              {memberProgress.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-[var(--gf-text-muted)]">
                  No measurements logged for this member yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={memberProgress}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--gf-border)" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--gf-text-muted)' }} />
                    <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: 'var(--gf-text-muted)' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--gf-surface-elevated)',
                        borderColor: 'var(--gf-border)',
                        borderRadius: 14,
                        fontSize: 12,
                      }}
                    />
                    <Line type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#6558E8" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="bodyFatPct" name="Body Fat (%)" stroke="#55C6B4" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </ChartCard>

            <ClayCard className="space-y-3">
              <h3 className="text-base font-display font-bold text-[var(--gf-text)]">Personal Records & Measurements</h3>
              {memberProgress.length === 0 ? (
                <p className="text-sm text-[var(--gf-text-muted)] py-8 text-center">No progress records yet.</p>
              ) : (
                <div className="divide-y divide-[var(--gf-border)]">
                  {memberProgress.map((log) => (
                    <div key={log.id} className="py-2.5 flex items-center justify-between text-xs gap-3">
                      <div>
                        <p className="font-semibold text-[var(--gf-text)]">
                          {log.personalRecord || `${log.workoutsCompleted} sessions completed`}
                        </p>
                        <p className="text-[var(--gf-text-muted)] tabular-nums">
                          {formatDate(log.date)} · Waist {log.waistCm || '—'}cm · Chest {log.chestCm || '—'}cm
                        </p>
                      </div>
                      <div className="text-right font-mono-tabular shrink-0">
                        <p className="font-semibold">{log.weightKg} kg</p>
                        {log.bodyFatPct && <p className="text-[var(--gf-text-muted)]">{log.bodyFatPct}% BF</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ClayCard>
          </div>
        </div>
      )}

      {/* Create Workout Plan Modal */}
      <Modal open={planModalOpen} onClose={() => setPlanModalOpen(false)} title="Create Workout Plan" size="lg">
        <form onSubmit={handleSavePlan} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ClayInput label="Plan Name" value={planName} onChange={(e) => setPlanName(e.target.value)} required />
            <ClayInput label="Duration (Weeks)" type="number" min={1} max={52} value={planWeeks} onChange={(e) => setPlanWeeks(e.target.value)} required />
            <ClaySelect
              label="Difficulty"
              value={planDifficulty}
              onChange={(e) => setPlanDifficulty(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
              options={[
                { value: 'beginner', label: 'Beginner' },
                { value: 'intermediate', label: 'Intermediate' },
                { value: 'advanced', label: 'Advanced' },
              ]}
            />
            <ClaySelect
              label="Assign Member"
              value={planMemberId}
              onChange={(e) => setPlanMemberId(e.target.value)}
              options={[
                { value: '', label: 'General Template' },
                ...members.filter((m) => !m.archived).map((m) => ({ value: m.id, label: m.fullName })),
              ]}
            />
          </div>
          <ClaySelect
            label="Assigned Trainer"
            value={planTrainerId}
            onChange={(e) => setPlanTrainerId(e.target.value)}
            options={[
              { value: '', label: 'Unassigned' },
              ...trainers.map((t) => ({ value: t.id, label: t.name })),
            ]}
          />
          <ClayInput label="Description" value={planDesc} onChange={(e) => setPlanDesc(e.target.value)} />

          <div className="clay-inset p-4 space-y-3">
            <p className="text-xs font-semibold text-[var(--gf-text)]">Add Exercises to Program</p>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end">
              <div className="col-span-2">
                <ClaySelect
                  label="Exercise"
                  value={selectedExId}
                  onChange={(e) => setSelectedExId(e.target.value)}
                  options={exercises.map((e) => ({ value: e.id, label: e.name }))}
                />
              </div>
              <ClayInput label="Sets" type="number" value={exSets} onChange={(e) => setExSets(e.target.value)} />
              <ClayInput label="Reps" value={exReps} onChange={(e) => setExReps(e.target.value)} />
              <ClayInput label="Kg" type="number" value={exWeight} onChange={(e) => setExWeight(e.target.value)} />
              <ClayButton type="button" variant="secondary" onClick={addExerciseToPlan}>
                Add
              </ClayButton>
            </div>
            {planExercises.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-[var(--gf-border)]">
                {planExercises.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs">
                    <span>{item.name}</span>
                    <span className="font-mono-tabular">
                      {item.sets}×{item.reps} · {item.weightKg}kg · Rest {exRest}s ({exDuration}m)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3">
            <ClayButton variant="secondary" onClick={() => setPlanModalOpen(false)}>
              Cancel
            </ClayButton>
            <ClayButton type="submit">Save Workout Plan</ClayButton>
          </div>
        </form>
      </Modal>

      {/* Add Exercise Modal */}
      <Modal open={exModalOpen} onClose={() => setExModalOpen(false)} title="Add Exercise to Library" size="md">
        <form onSubmit={handleSaveExercise} className="space-y-4">
          <ClayInput label="Exercise Name" value={exName} onChange={(e) => setExName(e.target.value)} required />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ClaySelect
              label="Category"
              value={exCategory}
              onChange={(e) => setExCategory(e.target.value as ExerciseCategory)}
              options={CATEGORIES.map((c) => ({ value: c, label: c.charAt(0).toUpperCase() + c.slice(1) }))}
            />
            <ClaySelect
              label="Difficulty"
              value={exDiff}
              onChange={(e) => setExDiff(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
              options={[
                { value: 'beginner', label: 'Beginner' },
                { value: 'intermediate', label: 'Intermediate' },
                { value: 'advanced', label: 'Advanced' },
              ]}
            />
          </div>
          <ClayInput label="Required Equipment" value={exEquipment} onChange={(e) => setExEquipment(e.target.value)} required />
          <ClayInput label="Coaching Instructions" value={exInstr} onChange={(e) => setExInstr(e.target.value)} />
          <div className="flex justify-end gap-3">
            <ClayButton variant="secondary" onClick={() => setExModalOpen(false)}>
              Cancel
            </ClayButton>
            <ClayButton type="submit">Save Exercise</ClayButton>
          </div>
        </form>
      </Modal>

      {/* Log Progress Modal */}
      <Modal open={progModalOpen} onClose={() => setProgModalOpen(false)} title="Log Fitness Assessment" size="sm">
        <form onSubmit={handleSaveProgress} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <ClayInput label="Weight (kg)" type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} required />
            <ClayInput label="Body Fat (%)" type="number" step="0.1" value={bodyFatPct} onChange={(e) => setBodyFatPct(e.target.value)} />
            <ClayInput label="Chest (cm)" type="number" step="0.5" value={chestCm} onChange={(e) => setChestCm(e.target.value)} />
            <ClayInput label="Waist (cm)" type="number" step="0.5" value={waistCm} onChange={(e) => setWaistCm(e.target.value)} />
          </div>
          <ClayInput label="Workouts Completed" type="number" value={workoutsDone} onChange={(e) => setWorkoutsDone(e.target.value)} required />
          <ClayInput label="Personal Record (Optional)" value={prText} onChange={(e) => setPrText(e.target.value)} placeholder="Deadlift 140kg x 3" />
          <div className="flex justify-end gap-3">
            <ClayButton variant="secondary" onClick={() => setProgModalOpen(false)}>
              Cancel
            </ClayButton>
            <ClayButton type="submit">Save Assessment</ClayButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
