import React, { useEffect, useMemo, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { QRCodeSVG } from 'qrcode.react';
import { Camera, CameraOff, CheckCircle2, Download, LogOut, QrCode, Search, UserCheck } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useGymData } from '../contexts/GymDataContext';
import { useToast } from '../contexts/ToastContext';
import { ClayButton, ClayCard, ClaySelect, SearchBar, StatusBadge } from '../components/ui/ClayPrimitives';
import { ChartCard } from '../components/ui/StatCard';
import { DataTable } from '../components/ui/DataDisplay';
import { Modal } from '../components/ui/Overlays';
import { exportToCSV, formatDate, formatTimeOnly, getTodayISO } from '../utils/formatters';
import { triggerHaptic } from '../utils/haptics';

export function AttendancePage() {
  const { members, attendance, checkInMember, checkOutMember } = useGymData();
  const { showToast } = useToast();

  const today = getTodayISO();
  const [search, setSearch] = useState('');
  const [manualToken, setManualToken] = useState('');
  const [reportScope, setReportScope] = useState<'today' | 'month' | 'all'>('today');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [qrPreviewMemberId, setQrPreviewMemberId] = useState<string>(members[0]?.id || '');
  const [qrModalOpen, setQrModalOpen] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastScannedRef = useRef<string>('');

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  useEffect(() => {
    if (!cameraActive) return;
    let rafId = 0;
    let cancelled = false;

    const scanLoop = () => {
      if (cancelled || !videoRef.current || !canvasRef.current) return;
      const video = videoRef.current;
      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const decoded = jsQR(imageData.data, imageData.width, imageData.height);
          if (decoded?.data && decoded.data !== lastScannedRef.current) {
            lastScannedRef.current = decoded.data;
            handleQrCheckIn(decoded.data);
            setTimeout(() => {
              lastScannedRef.current = '';
            }, 3000);
          }
        }
      }
      rafId = requestAnimationFrame(scanLoop);
    };

    rafId = requestAnimationFrame(scanLoop);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [cameraActive]);

  const startCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not supported in this browser. Use manual check-in below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCameraError('Camera permission denied or unavailable. Use manual member search or QR token entry.');
      setCameraActive(false);
    }
  };

  const handleQrCheckIn = async (token: string) => {
    try {
      const rec = await checkInMember(token, 'qr');
      triggerHaptic('success');
      showToast(`Checked in: ${rec.memberName}`, 'success', `${rec.memberCode} via QR Pass`);
      setManualToken('');
    } catch (err) {
      triggerHaptic('error');
      showToast('Check-in blocked', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  const handleManualCheckIn = async (memberId: string) => {
    try {
      const rec = await checkInMember(memberId, 'manual');
      triggerHaptic('success');
      showToast(`Checked in: ${rec.memberName}`, 'success', `${rec.memberCode} verified active.`);
    } catch (err) {
      triggerHaptic('error');
      showToast('Check-in blocked', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  const handleCheckOut = async (attId: string, name: string) => {
    await checkOutMember(attId);
    showToast(`Checked out: ${name}`, 'info');
  };

  const currentlyIn = useMemo(
    () => attendance.filter((a) => a.date === today && a.status === 'checked_in'),
    [attendance, today]
  );

  const filteredLogs = useMemo(() => {
    const monthPrefix = today.slice(0, 7);
    const q = search.trim().toLowerCase();
    return attendance
      .filter((a) => {
        if (reportScope === 'today') return a.date === today;
        if (reportScope === 'month') return a.date.startsWith(monthPrefix);
        return true;
      })
      .filter((a) =>
        !q ? true : a.memberName.toLowerCase().includes(q) || a.memberCode.toLowerCase().includes(q)
      );
  }, [attendance, reportScope, today, search]);

  const quickSearchMembers = useMemo(() => {
    const q = manualToken.trim().toLowerCase();
    if (!q) return members.filter((m) => !m.archived).slice(0, 5);
    return members
      .filter((m) => !m.archived)
      .filter(
        (m) =>
          m.fullName.toLowerCase().includes(q) ||
          m.memberCode.toLowerCase().includes(q) ||
          m.qrToken.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [members, manualToken]);

  const peakHoursData = useMemo(() => {
    const buckets = new Map<string, number>();
    for (let h = 6; h <= 21; h += 2) {
      buckets.set(`${String(h).padStart(2, '0')}:00`, 0);
    }
    attendance.forEach((a) => {
      const parsed = new Date(a.checkInTime);
      if (Number.isNaN(parsed.getTime())) return;
      const h = parsed.getHours();
      const bucketHour = Math.max(6, Math.min(20, Math.floor(h / 2) * 2));
      const key = `${String(bucketHour).padStart(2, '0')}:00`;
      buckets.set(key, (buckets.get(key) || 0) + 1);
    });
    return Array.from(buckets.entries()).map(([hour, visits]) => ({ hour, visits }));
  }, [attendance]);

  const previewMember = members.find((m) => m.id === qrPreviewMemberId) || members[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-[var(--gf-text)]">Attendance & QR Desk</h2>
          <p className="text-xs text-[var(--gf-text-muted)] mt-0.5 tabular-nums">
            {currentlyIn.length} members currently on floor · {attendance.filter((a) => a.date === today).length} check-ins today
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ClayButton variant="secondary" icon={<QrCode className="w-4 h-4" />} onClick={() => setQrModalOpen(true)}>
            View Member QR Passes
          </ClayButton>
          <ClayButton
            variant="secondary"
            icon={<Download className="w-4 h-4" />}
            onClick={() => {
              exportToCSV(
                filteredLogs.map((a) => ({
                  Date: a.date,
                  MemberCode: a.memberCode,
                  MemberName: a.memberName,
                  CheckIn: a.checkInTime,
                  CheckOut: a.checkOutTime || '',
                  Method: a.method,
                  Status: a.status,
                })),
                `gymflow-attendance-${reportScope}`
              );
              showToast('Attendance exported', 'success');
            }}
          >
            Export CSV
          </ClayButton>
        </div>
      </div>

      {/* Check-In Desk Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Camera QR Scanner */}
        <ClayCard className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-display font-bold text-[var(--gf-text)]">QR Code Scanner</h3>
              <p className="text-xs text-[var(--gf-text-muted)]">Validates active status & blocks duplicate check-ins</p>
            </div>
            {cameraActive ? (
              <ClayButton size="sm" variant="danger" onClick={stopCamera} icon={<CameraOff className="w-4 h-4" />}>
                Stop
              </ClayButton>
            ) : (
              <ClayButton size="sm" onClick={startCamera} icon={<Camera className="w-4 h-4" />}>
                Enable Camera
              </ClayButton>
            )}
          </div>

          <div className="clay-inset overflow-hidden rounded-2xl aspect-video flex items-center justify-center relative">
            {cameraActive ? (
              <>
                <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
                <canvas ref={canvasRef} className="hidden" />
              </>
            ) : (
              <div className="text-center p-5 space-y-2">
                <QrCode className="w-9 h-9 text-[var(--gf-primary)] mx-auto opacity-80" />
                <p className="text-xs text-[var(--gf-text-muted)] max-w-xs">
                  {cameraError || 'Click Enable Camera to scan a member QR pass, or enter/select a member on the right.'}
                </p>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (manualToken.trim()) handleQrCheckIn(manualToken);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={manualToken}
              onChange={(e) => setManualToken(e.target.value)}
              placeholder="Scan or paste QR token / GF-1001..."
              className="flex-1 min-h-[44px] px-3.5 text-sm clay-inset focus:outline-none focus:ring-2 focus:ring-[var(--gf-primary)]/40"
            />
            <ClayButton type="submit" icon={<CheckCircle2 className="w-4 h-4" />}>
              Verify
            </ClayButton>
          </form>
        </ClayCard>

        {/* Manual Search Check-In + Active Floor */}
        <ClayCard className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-display font-bold text-[var(--gf-text)]">Quick Desk Check-In</h3>
              <p className="text-xs text-[var(--gf-text-muted)]">Search by member name or ID for instant check-in</p>
            </div>
            <Search className="w-4 h-4 text-[var(--gf-text-muted)]" />
          </div>

          <div className="divide-y divide-[var(--gf-border)]">
            {quickSearchMembers.map((m) => {
              const activeSession = currentlyIn.find((a) => a.memberId === m.id);
              return (
                <div key={m.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--gf-text)] truncate">{m.fullName}</p>
                    <p className="text-xs text-[var(--gf-text-muted)] font-mono-tabular">
                      {m.memberCode} · {m.planName}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusBadge status={m.status} />
                    {activeSession ? (
                      <ClayButton
                        size="sm"
                        variant="secondary"
                        onClick={() => handleCheckOut(activeSession.id, m.fullName)}
                        icon={<LogOut className="w-3.5 h-3.5" />}
                      >
                        Check Out
                      </ClayButton>
                    ) : (
                      <ClayButton
                        size="sm"
                        disabled={m.status !== 'active'}
                        onClick={() => handleManualCheckIn(m.id)}
                        icon={<UserCheck className="w-3.5 h-3.5" />}
                      >
                        Check In
                      </ClayButton>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </ClayCard>
      </div>

      {/* Currently Checked-In + Peak Hours Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ClayCard>
          <h3 className="text-base font-display font-bold text-[var(--gf-text)] mb-3">
            Currently Checked-In ({currentlyIn.length})
          </h3>
          {currentlyIn.length === 0 ? (
            <p className="text-sm text-[var(--gf-text-muted)] py-8 text-center">No members currently checked in.</p>
          ) : (
            <div className="divide-y divide-[var(--gf-border)] max-h-[260px] overflow-y-auto">
              {currentlyIn.map((a) => (
                <div key={a.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--gf-text)]">{a.memberName}</p>
                    <p className="text-xs text-[var(--gf-text-muted)] font-mono-tabular">
                      {a.memberCode} · In at {formatTimeOnly(a.checkInTime)} · {a.method.toUpperCase()}
                    </p>
                  </div>
                  <ClayButton size="sm" variant="secondary" onClick={() => handleCheckOut(a.id, a.memberName)}>
                    Check Out
                  </ClayButton>
                </div>
              ))}
            </div>
          )}
        </ClayCard>

        <ChartCard title="Peak Attendance Periods" subtitle="Check-in volume by 2-hour floor window">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={peakHoursData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--gf-border)" />
              <XAxis dataKey="hour" tick={{ fontSize: 11, fill: 'var(--gf-text-muted)' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--gf-text-muted)' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--gf-surface-elevated)',
                  borderColor: 'var(--gf-border)',
                  borderRadius: 14,
                  fontSize: 12,
                }}
              />
              <Bar dataKey="visits" fill="#6558E8" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Attendance History Report */}
      <ClayCard className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-display font-bold text-[var(--gf-text)]">Attendance History</h3>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-full sm:w-60">
              <SearchBar value={search} onChange={setSearch} placeholder="Search history..." />
            </div>
            <div className="w-full sm:w-40">
              <ClaySelect
                aria-label="Attendance report scope"
                value={reportScope}
                onChange={(e) => setReportScope(e.target.value as 'today' | 'month' | 'all')}
                options={[
                  { value: 'today', label: 'Daily Report' },
                  { value: 'month', label: 'Monthly Report' },
                  { value: 'all', label: 'All History' },
                ]}
              />
            </div>
          </div>
        </div>

        <DataTable
          columns={[
            { key: 'date', header: 'Date', render: (a) => <span className="tabular-nums">{formatDate(a.date)}</span> },
            {
              key: 'member',
              header: 'Member',
              render: (a) => (
                <div>
                  <p className="font-semibold">{a.memberName}</p>
                  <p className="text-xs text-[var(--gf-text-muted)] font-mono-tabular">{a.memberCode}</p>
                </div>
              ),
            },
            { key: 'in', header: 'Check-In', render: (a) => <span className="tabular-nums">{formatTimeOnly(a.checkInTime)}</span> },
            { key: 'out', header: 'Check-Out', render: (a) => <span className="tabular-nums">{formatTimeOnly(a.checkOutTime)}</span> },
            { key: 'method', header: 'Method', render: (a) => <span className="uppercase text-xs font-semibold">{a.method}</span> },
            { key: 'status', header: 'Status', render: (a) => <StatusBadge status={a.status} /> },
          ]}
          data={filteredLogs.slice(0, 30)}
          rowKey={(a) => a.id}
        />
      </ClayCard>

      {/* Member QR Pass Viewer Modal */}
      <Modal
        open={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        title="Member QR Pass Directory"
        subtitle="Select a member to preview or test QR check-in."
      >
        <div className="space-y-4">
          <ClaySelect
            label="Select Member"
            value={previewMember?.id || ''}
            onChange={(e) => setQrPreviewMemberId(e.target.value)}
            options={members
              .filter((m) => !m.archived)
              .map((m) => ({ value: m.id, label: `${m.fullName} (${m.memberCode})` }))}
          />
          {previewMember && (
            <div className="clay-inset p-6 flex flex-col items-center text-center gap-3">
              <div className="p-4 bg-white rounded-2xl shadow-sm">
                <QRCodeSVG value={previewMember.qrToken} size={160} level="M" />
              </div>
              <p className="text-sm font-bold text-[var(--gf-text)]">{previewMember.fullName}</p>
              <p className="text-xs font-mono-tabular text-[var(--gf-text-muted)]">{previewMember.qrToken}</p>
              <ClayButton
                size="sm"
                onClick={() => {
                  handleQrCheckIn(previewMember.qrToken);
                  setQrModalOpen(false);
                }}
              >
                Simulate QR Scan Check-In
              </ClayButton>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
