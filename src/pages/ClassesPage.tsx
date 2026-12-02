import React, { useMemo, useState } from 'react';
import { Plus, Calendar, Clock, Users, Edit2, XCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useGymData } from '../contexts/GymDataContext';
import { useToast } from '../contexts/ToastContext';
import { ClayButton, ClayCard, ClayInput, ClaySelect, StatusBadge } from '../components/ui/ClayPrimitives';
import { Modal } from '../components/ui/Overlays';
import { DataTable } from '../components/ui/DataDisplay';
import { formatDate, formatTimeOnly, getTodayISO } from '../utils/formatters';
import { hasPermission } from '../utils/rbac';
import type { ClassType, GymClass } from '../types/gym';

export function ClassesPage() {
  const { user } = useAuth();
  const {
    classes,
    classBookings,
    trainers,
    members,
    saveGymClass,
    cancelGymClass,
    bookClass,
    updateBookingStatus,
  } = useGymData();
  const { showToast } = useToast();

  const [viewMode, setViewMode] = useState<'schedule' | 'daily' | 'bookings'>('schedule');
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<GymClass | null>(null);
  const [bookingClassTarget, setBookingClassTarget] = useState<GymClass | null>(null);
  const [bookingMemberId, setBookingMemberId] = useState(members[0]?.id || '');

  // Class form
  const [title, setTitle] = useState('');
  const [classType, setClassType] = useState<ClassType>('hiit');
  const [trainerId, setTrainerId] = useState(trainers[0]?.id || '');
  const [room, setRoom] = useState('Turf Arena');
  const [date, setDate] = useState(getTodayISO());
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('09:50');
  const [capacity, setCapacity] = useState('16');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const canManageClasses = hasPermission(user?.role, 'manage_classes');

  const sortedClasses = useMemo(
    () =>
      [...classes].sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)),
    [classes]
  );

  const dailyClasses = useMemo(
    () => sortedClasses.filter((c) => c.date === selectedDate),
    [sortedClasses, selectedDate]
  );

  const openCreate = () => {
    setEditingClass(null);
    setTitle('');
    setClassType('hiit');
    setTrainerId(trainers[0]?.id || '');
    setRoom('Turf Arena');
    setDate(getTodayISO());
    setStartTime('09:00');
    setEndTime('09:50');
    setCapacity('16');
    setDescription('');
    setClassModalOpen(true);
  };

  const openEdit = (c: GymClass) => {
    setEditingClass(c);
    setTitle(c.title);
    setClassType(c.classType);
    setTrainerId(c.trainerId);
    setRoom(c.room);
    setDate(c.date);
    setStartTime(c.startTime);
    setEndTime(c.endTime);
    setCapacity(String(c.capacity));
    setDescription(c.description);
    setClassModalOpen(true);
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    const tr = trainers.find((t) => t.id === trainerId);
    if (!tr) return;
    setSaving(true);
    try {
      await saveGymClass(
        {
          title: title.trim(),
          classType,
          trainerId: tr.id,
          trainerName: tr.name,
          room: room.trim(),
          date,
          startTime,
          endTime,
          capacity: Math.max(1, Number(capacity) || 12),
          status: editingClass?.status || 'scheduled',
          description: description.trim(),
        },
        editingClass?.id
      );
      showToast(editingClass ? 'Class updated' : 'Class scheduled', 'success');
      setClassModalOpen(false);
    } catch (err) {
      showToast('Scheduling conflict', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const handleBookMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingClassTarget || !bookingMemberId) return;
    try {
      await bookClass(bookingClassTarget.id, bookingMemberId);
      showToast('Reservation confirmed', 'success', bookingClassTarget.title);
      setBookingClassTarget(null);
    } catch (err) {
      showToast('Booking failed', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-[var(--gf-text)]">Class & Session Schedule</h2>
          <p className="text-xs text-[var(--gf-text-muted)] mt-0.5">
            Live capacity tracking with automatic trainer and room conflict prevention
          </p>
        </div>
        {canManageClasses && (
          <ClayButton icon={<Plus className="w-4 h-4" />} onClick={openCreate}>
            Schedule Class
          </ClayButton>
        )}
      </div>

      {/* View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 clay-inset rounded-2xl">
          {[
            { id: 'schedule', label: 'Upcoming Sessions' },
            { id: 'daily', label: 'Daily Calendar' },
            { id: 'bookings', label: `Reservations (${classBookings.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewMode(tab.id as typeof viewMode)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                viewMode === tab.id
                  ? 'bg-[var(--gf-primary)] text-white shadow-sm'
                  : 'text-[var(--gf-text-muted)] hover:text-[var(--gf-text)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {viewMode === 'daily' && (
          <ClayInput
            aria-label="Filter date"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="sm:w-48"
          />
        )}
      </div>

      {(viewMode === 'schedule' || viewMode === 'daily') && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {(viewMode === 'daily' ? dailyClasses : sortedClasses).map((cls) => {
            const seatsLeft = Math.max(0, cls.capacity - cls.enrolledCount);
            const pct = Math.min(100, Math.round((cls.enrolledCount / cls.capacity) * 100));
            return (
              <ClayCard key={cls.id} className="flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--gf-primary)] uppercase tracking-wider">
                        {cls.classType.replace('_', ' ')}
                      </p>
                      <h3 className="text-base font-display font-bold text-[var(--gf-text)] mt-0.5 truncate">
                        {cls.title}
                      </h3>
                    </div>
                    <StatusBadge status={cls.status} />
                  </div>

                  <p className="text-xs text-[var(--gf-text-muted)] leading-relaxed">{cls.description}</p>

                  <div className="clay-inset p-3 space-y-1.5 text-xs">
                    <p className="flex items-center gap-2 text-[var(--gf-text)] tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-[var(--gf-primary)] shrink-0" />
                      {formatDate(cls.date)}
                    </p>
                    <p className="flex items-center gap-2 text-[var(--gf-text)] tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-[var(--gf-accent)] shrink-0" />
                      {formatTimeOnly(cls.startTime)} – {formatTimeOnly(cls.endTime)} · {cls.room}
                    </p>
                    <p className="flex items-center gap-2 text-[var(--gf-text)]">
                      <Users className="w-3.5 h-3.5 text-[var(--gf-text-muted)] shrink-0" />
                      Coach {cls.trainerName}
                    </p>
                  </div>

                  {/* Capacity Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs tabular-nums">
                      <span className="text-[var(--gf-text-muted)]">
                        {cls.enrolledCount} / {cls.capacity} booked
                      </span>
                      <span className="font-semibold text-[var(--gf-text)]">
                        {seatsLeft === 0 ? 'Full' : `${seatsLeft} seats left`}
                      </span>
                    </div>
                    <div className="h-2 rounded-full clay-inset overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--gf-primary)] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--gf-border)]">
                  <ClayButton
                    size="sm"
                    disabled={cls.status !== 'scheduled' || seatsLeft === 0}
                    onClick={() => {
                      const activeMem = members.find((m) => !m.archived && m.status === 'active');
                      if (activeMem) setBookingMemberId(activeMem.id);
                      setBookingClassTarget(cls);
                    }}
                  >
                    {seatsLeft === 0 ? 'Class Full' : 'Reserve Seat'}
                  </ClayButton>
                  {canManageClasses && cls.status === 'scheduled' && (
                    <>
                      <ClayButton size="sm" variant="ghost" onClick={() => openEdit(cls)} icon={<Edit2 className="w-3.5 h-3.5" />}>
                        Edit
                      </ClayButton>
                      <ClayButton
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          await cancelGymClass(cls.id);
                          showToast('Class cancelled', 'info', cls.title);
                        }}
                        icon={<XCircle className="w-3.5 h-3.5 text-[var(--gf-error)]" />}
                      >
                        Cancel
                      </ClayButton>
                    </>
                  )}
                </div>
              </ClayCard>
            );
          })}
        </div>
      )}

      {viewMode === 'bookings' && (
        <ClayCard>
          <DataTable
            columns={[
              { key: 'class', header: 'Session', render: (b) => <span className="font-semibold">{b.classTitle}</span> },
              { key: 'member', header: 'Member', render: (b) => b.memberName },
              { key: 'booked', header: 'Booked At', render: (b) => <span className="tabular-nums text-xs">{formatDate(b.bookedAt)}</span> },
              { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
              {
                key: 'actions',
                header: 'Attendance',
                align: 'right',
                render: (b) =>
                  b.status === 'booked' ? (
                    <div className="inline-flex gap-1.5">
                      <ClayButton
                        size="sm"
                        variant="secondary"
                        onClick={() => updateBookingStatus(b.id, 'attended')}
                        icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                      >
                        Mark Attended
                      </ClayButton>
                      <ClayButton
                        size="sm"
                        variant="ghost"
                        onClick={() => updateBookingStatus(b.id, 'cancelled')}
                      >
                        Cancel
                      </ClayButton>
                    </div>
                  ) : (
                    <span className="text-xs text-[var(--gf-text-muted)]">Finalized</span>
                  ),
              },
            ]}
            data={classBookings}
            rowKey={(b) => b.id}
          />
        </ClayCard>
      )}

      {/* Schedule / Edit Class Modal */}
      <Modal
        open={classModalOpen}
        onClose={() => setClassModalOpen(false)}
        title={editingClass ? `Edit ${editingClass.title}` : 'Schedule New Class'}
      >
        <form onSubmit={handleSaveClass} className="space-y-4">
          <ClayInput label="Class Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ClaySelect
              label="Class Type"
              value={classType}
              onChange={(e) => setClassType(e.target.value as ClassType)}
              options={[
                { value: 'yoga', label: 'Yoga' },
                { value: 'zumba', label: 'Zumba' },
                { value: 'hiit', label: 'HIIT' },
                { value: 'crossfit', label: 'CrossFit' },
                { value: 'strength', label: 'Strength Training' },
                { value: 'spin', label: 'Spin' },
                { value: 'personal_training', label: 'Personal Training' },
                { value: 'custom', label: 'Custom' },
              ]}
            />
            <ClaySelect
              label="Assigned Trainer"
              value={trainerId}
              onChange={(e) => setTrainerId(e.target.value)}
              options={trainers.map((t) => ({ value: t.id, label: t.name }))}
            />
            <ClayInput label="Room / Studio" value={room} onChange={(e) => setRoom(e.target.value)} required />
            <ClayInput label="Capacity" type="number" min={1} max={500} value={capacity} onChange={(e) => setCapacity(e.target.value)} required />
            <ClayInput label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            <div className="grid grid-cols-2 gap-2">
              <ClayInput label="Start" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
              <ClayInput label="End" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
            </div>
          </div>
          <ClayInput label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <div className="flex justify-end gap-3 pt-2">
            <ClayButton variant="secondary" onClick={() => setClassModalOpen(false)}>
              Cancel
            </ClayButton>
            <ClayButton type="submit" loading={saving}>
              Save Class
            </ClayButton>
          </div>
        </form>
      </Modal>

      {/* Reserve Seat Modal */}
      <Modal
        open={Boolean(bookingClassTarget)}
        onClose={() => setBookingClassTarget(null)}
        title={`Reserve Seat · ${bookingClassTarget?.title || ''}`}
        size="sm"
      >
        <form onSubmit={handleBookMember} className="space-y-4">
          <ClaySelect
            label="Active Member"
            value={bookingMemberId}
            onChange={(e) => setBookingMemberId(e.target.value)}
            options={members
              .filter((m) => !m.archived && m.status === 'active')
              .map((m) => ({ value: m.id, label: `${m.fullName} (${m.memberCode})` }))}
          />
          <div className="flex justify-end gap-3">
            <ClayButton variant="secondary" onClick={() => setBookingClassTarget(null)}>
              Cancel
            </ClayButton>
            <ClayButton type="submit">Confirm Reservation</ClayButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
