import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle,
  Clock,
  CreditCard,
  Download,
  Fingerprint,
  Home,
  LogOut,
  MapPin,
  RefreshCw,
  User,
  WifiOff,
} from 'lucide-react';
import { t } from '../../i18n/dictionary';
import {
  calculateDistanceMeters,
  createLeaveRequest,
  getEmployeeLeaveBalances,
  listAttendanceLogs,
  OFFICE_GEOFENCE_ZONE,
  recordAttendancePunch,
  syncPendingAttendanceLogs,
} from '../../services/hr';
import {
  AttendanceLogEntry,
  AttendanceMethod,
  AttendancePunchType,
  EmployeeLeaveBalanceSummary,
  HrScreen,
  Language,
  LeaveCategory,
} from '../../types';
import { downloadCsv, formatDateDDMMYYYY, formatKip } from '../../utils/format';
import { LeaveRequestModal } from './LeaveRequestModal';

interface EmployeeHomeScreenProps {
  lang: Language;
  useBE: boolean;
  employeeId: string;
  activeTab: 'home' | 'attendance' | 'leave';
  isOffline: boolean;
  onNavigateHr: (screen: HrScreen) => void;
}

export const EmployeeHomeScreen: React.FC<EmployeeHomeScreenProps> = ({
  lang,
  useBE,
  employeeId,
  activeTab,
  isOffline,
  onNavigateHr,
}) => {
  const [checkedInTime, setCheckedInTime] = useState<string | null>(null);
  const [pendingSync, setPendingSync] = useState(false);
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveSubmitted, setLeaveSubmitted] = useState(false);

  // Biometric & Geo-fence Attendance state
  const [liveTime, setLiveTime] = useState<string>(() => new Date().toTimeString().slice(0, 8));
  const [method, setMethod] = useState<AttendanceMethod>('BIOMETRIC');
  const [biometricScanning, setBiometricScanning] = useState(false);
  const [biometricVerified, setBiometricVerified] = useState(false);
  const [distanceMeters, setDistanceMeters] = useState<number>(38);
  const [locatingGps, setLocatingGps] = useState(false);
  const [attendanceError, setAttendanceError] = useState<string | null>(null);
  const [logs, setLogs] = useState<AttendanceLogEntry[]>([]);
  const [leaveSummary, setLeaveSummary] = useState<EmployeeLeaveBalanceSummary | null>(null);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveModalCategory, setLeaveModalCategory] = useState<LeaveCategory>('ANNUAL');
  const [quickLeaveNotice, setQuickLeaveNotice] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setLiveTime(new Date().toTimeString().slice(0, 8));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    (async () => {
      const [loadedLogs, balances] = await Promise.all([
        listAttendanceLogs(employeeId),
        getEmployeeLeaveBalances(employeeId),
      ]);
      setLogs(loadedLogs);
      setLeaveSummary(balances);
    })();
  }, [employeeId]);

  const withinGeofence = distanceMeters <= OFFICE_GEOFENCE_ZONE.radiusMeters;

  const handleBiometricScan = () => {
    setAttendanceError(null);
    setBiometricScanning(true);
    setTimeout(() => {
      setBiometricScanning(false);
      setBiometricVerified(true);
    }, 550);
  };

  const handleDetectGps = () => {
    setAttendanceError(null);
    if (!navigator.geolocation) {
      setDistanceMeters(38);
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const dist = calculateDistanceMeters(
          pos.coords.latitude,
          pos.coords.longitude,
          OFFICE_GEOFENCE_ZONE.lat,
          OFFICE_GEOFENCE_ZONE.lng
        );
        setDistanceMeters(dist);
        setLocatingGps(false);
      },
      () => {
        // Graceful fallback in sandboxed preview environments
        setDistanceMeters(38);
        setLocatingGps(false);
      },
      { timeout: 4000 }
    );
  };

  const handlePunch = async (punchType: AttendancePunchType) => {
    setAttendanceError(null);

    if (activeTab === 'attendance') {
      if (method === 'BIOMETRIC' && !biometricVerified) {
        setAttendanceError(t(lang, 'biometricRequiredError'));
        return;
      }
      if (method === 'GEOFENCE' && !withinGeofence) {
        setAttendanceError(`${t(lang, 'geofenceOutsideError')} (${distanceMeters} m)`);
        return;
      }
    }

    const nowTime = new Date().toTimeString().slice(0, 8);
    const todayIso = '2026-12-16';
    const created = await recordAttendancePunch({
      employeeId,
      date: todayIso,
      time: nowTime,
      punchType,
      method: activeTab === 'home' ? 'GEOFENCE' : method,
      zoneNameLo:
        method === 'BIOMETRIC' && activeTab === 'attendance'
          ? 'ອຸປະກອນມືຖື (ຢືນຢັນຊີວະມິຕິ)'
          : OFFICE_GEOFENCE_ZONE.nameLo,
      zoneNameEn:
        method === 'BIOMETRIC' && activeTab === 'attendance'
          ? 'Mobile Biometric'
          : OFFICE_GEOFENCE_ZONE.nameEn,
      distanceMeters:
        method === 'GEOFENCE' || activeTab === 'home' ? distanceMeters : undefined,
      withinGeofence:
        method === 'GEOFENCE' || activeTab === 'home' ? withinGeofence : undefined,
      biometricVerified: method === 'BIOMETRIC' ? biometricVerified : undefined,
      syncStatus: isOffline ? 'PENDING_SYNC' : 'SYNCED',
    });

    setLogs((prev) => [created, ...prev]);
    setCheckedInTime(nowTime.slice(0, 5));
    setPendingSync(isOffline);
    if (method === 'BIOMETRIC') {
      setBiometricVerified(false);
    }
  };

  const handleSyncPending = async () => {
    if (isOffline) return;
    const updated = await syncPendingAttendanceLogs(employeeId);
    setLogs(updated);
    setPendingSync(false);
  };

  const handleExportLogsCsv = () => {
    downloadCsv(
      `attendance-log-${employeeId}.csv`,
      [
        t(lang, 'colDate'),
        t(lang, 'colTime'),
        t(lang, 'colPunchType'),
        t(lang, 'colMethod'),
        t(lang, 'colLocationZone'),
        t(lang, 'colSyncStatus'),
      ],
      logs.map((l) => [
        formatDateDDMMYYYY(l.date, useBE),
        l.time,
        l.punchType === 'CHECK_IN' ? t(lang, 'punchTypeCheckIn') : t(lang, 'punchTypeCheckOut'),
        l.method === 'BIOMETRIC'
          ? t(lang, 'attendanceMethodBiometric')
          : t(lang, 'attendanceMethodGeofence'),
        `${lang === 'lo' ? l.zoneNameLo : l.zoneNameEn}${l.distanceMeters !== undefined ? ` (${l.distanceMeters} m)` : ''}`,
        l.syncStatus === 'SYNCED' ? t(lang, 'syncedLabel') : t(lang, 'pendingSyncBadge'),
      ])
    );
  };

  const openLeaveModal = (category: LeaveCategory = 'ANNUAL') => {
    setLeaveModalCategory(category);
    setLeaveModalOpen(true);
  };

  const handleQuickModalSubmitted = async () => {
    setLeaveSummary(await getEmployeeLeaveBalances(employeeId));
    setLeaveModalOpen(false);
    setQuickLeaveNotice(t(lang, 'leaveQuickSubmitSuccess'));
    setTimeout(() => setQuickLeaveNotice(null), 5000);
  };

  const handleLeaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveReason.trim()) return;
    await createLeaveRequest({
      employeeId,
      leaveCategory: 'ANNUAL',
      days: 1,
      detailsLo: leaveReason.trim(),
      detailsEn: leaveReason.trim(),
    });
    setLeaveSummary(await getEmployeeLeaveBalances(employeeId));
    setLeaveReason('');
    setLeaveSubmitted(true);
    setTimeout(() => setLeaveSubmitted(false), 2500);
  };

  const hasPendingLogs = logs.some((l) => l.syncStatus === 'PENDING_SYNC');

  return (
    <div className="space-y-5 pb-20 md:pb-4">
      {activeTab === 'home' && (
        <>
          <h1 className="text-xl font-bold text-[#0B2A4A] lao-prose">{t(lang, 'empHomeHeading')}</h1>

          {/* Primary Quick Actions (>=44px touch target) */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handlePunch('CHECK_IN')}
                className="w-full min-h-[48px] px-5 py-3 rounded-lg bg-[#0F7C80] text-white font-semibold text-base hover:bg-[#0c6569] transition-colors flex items-center justify-center gap-2"
              >
                <Clock className="w-5 h-5" />
                <span>{t(lang, 'checkInButton')}</span>
              </button>
              <button
                type="button"
                onClick={() => openLeaveModal('ANNUAL')}
                className="w-full min-h-[48px] px-5 py-3 rounded-lg border border-[#0B2A4A] bg-white text-[#0B2A4A] font-semibold text-base hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
              >
                <Calendar className="w-5 h-5 text-[#0F7C80]" />
                <span>{t(lang, 'requestLeaveButton')}</span>
              </button>
            </div>

            {checkedInTime && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm pt-1">
                <span className="text-[#2E9E5B] font-medium inline-flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4" />
                  {pendingSync ? t(lang, 'checkedInQueued') : t(lang, 'checkedInSuccess')} ({checkedInTime})
                </span>
                {pendingSync && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B7791F]">
                    <WifiOff className="w-3.5 h-3.5" />
                    {t(lang, 'pendingSyncBadge')}
                  </span>
                )}
              </div>
            )}

            {quickLeaveNotice && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm pt-1 border-t border-slate-100">
                <span className="text-[#2E9E5B] font-medium inline-flex items-center gap-1.5 lao-prose">
                  <CheckCircle className="w-4 h-4 shrink-0" />
                  {quickLeaveNotice}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateHr('requests')}
                  className="text-xs font-semibold text-[#0F7C80] hover:underline whitespace-nowrap"
                >
                  {t(lang, 'viewMyRequestsBtn')}
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Quick-glance Leave Balances Summary Card */}
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#0F7C80] shrink-0" />
                  <h2 className="text-sm font-semibold text-[#0B2A4A] lao-prose">
                    {t(lang, 'leaveBalanceCard')}
                  </h2>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-slate-500 tabular-nums">
                    {t(lang, 'leaveTotalRemaining')}:{' '}
                    <strong className="text-[#0B2A4A]">
                      {leaveSummary?.totalRemainingDays ?? 43} {t(lang, 'daysUnit')}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => openLeaveModal('ANNUAL')}
                    className="font-semibold text-[#0F7C80] hover:underline whitespace-nowrap"
                  >
                    {t(lang, 'requestLeaveButton')}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  leaveSummary?.items ?? [
                    { type: 'ANNUAL', remainingDays: 12, entitledDays: 15, usedDays: 3, pendingDays: 0, carryOverDays: 0 },
                    { type: 'SICK', remainingDays: 28, entitledDays: 30, usedDays: 2, pendingDays: 0, carryOverDays: 0 },
                    { type: 'PERSONAL', remainingDays: 3, entitledDays: 5, usedDays: 2, pendingDays: 0, carryOverDays: 0 },
                  ]
                ).map((item) => {
                  const label =
                    item.type === 'ANNUAL'
                      ? t(lang, 'annualLeave')
                      : item.type === 'SICK'
                        ? t(lang, 'sickLeave')
                        : t(lang, 'personalLeave');
                  const barHex =
                    item.type === 'ANNUAL'
                      ? '#0F7C80'
                      : item.type === 'SICK'
                        ? '#0B2A4A'
                        : '#B7791F';
                  const numColor =
                    item.type === 'ANNUAL'
                      ? 'text-[#0F7C80]'
                      : item.type === 'SICK'
                        ? 'text-[#0B2A4A]'
                        : 'text-[#B7791F]';
                  const remainingPct =
                    item.entitledDays > 0
                      ? Math.min(100, Math.round((item.remainingDays / item.entitledDays) * 100))
                      : 0;

                  return (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => openLeaveModal(item.type)}
                      className="text-left border border-slate-200 hover:border-[#0F7C80] rounded-md p-3 bg-slate-50/50 hover:bg-teal-50/20 transition-colors space-y-2 cursor-pointer"
                    >
                      <p className="text-xs font-medium text-slate-600 lao-prose">{label}</p>
                      <div className="flex items-baseline gap-1.5">
                        <span className={`text-2xl font-bold tabular-nums leading-none ${numColor}`}>
                          {item.remainingDays}
                        </span>
                        <span className="text-xs text-slate-500">
                          {t(lang, 'daysUnit')} · {t(lang, 'leaveOfTotal')} {item.entitledDays}
                        </span>
                      </div>
                      <svg
                        className="w-full h-1.5 rounded-full overflow-hidden block"
                        viewBox="0 0 100 6"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                      >
                        <rect x="0" y="0" width="100" height="6" fill="#e2e8f0" />
                        <rect x="0" y="0" width={remainingPct} height="6" fill={barHex} />
                      </svg>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 tabular-nums">
                        <span>
                          {t(lang, 'leaveUsedLabel')}: {item.usedDays}
                        </span>
                        {item.pendingDays > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#B7791F] font-medium">
                              {t(lang, 'leavePendingLabel')}: {item.pendingDays}
                            </span>
                          </>
                        )}
                        {item.carryOverDays > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              {t(lang, 'leaveCarryOverIncluded')}: +{item.carryOverDays}
                            </span>
                          </>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Next Payday card */}
            <div className="lg:col-span-3 bg-white border border-slate-200 rounded-lg p-4 sm:p-5 flex flex-col justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#0B2A4A]">{t(lang, 'nextPaydayCard')}</h2>
              <p className="text-lg font-bold text-[#0F7C80] tabular-nums">
                {t(lang, 'daysUntilPayday')}
              </p>
            </div>

            {/* Latest Payslip card */}
            <div className="lg:col-span-3 bg-white border border-slate-200 rounded-lg p-4 sm:p-5 flex flex-col justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#0B2A4A]">{t(lang, 'latestPayslipCard')}</h2>
                <p className="text-lg font-bold text-[#975A16] tabular-nums mt-1">
                  {formatKip(4_500_000)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateHr('payslip')}
                className="min-h-[44px] px-4 py-2 text-xs font-semibold rounded-md border border-[#0F7C80] text-[#0F7C80] hover:bg-[#0F7C80]/5"
              >
                {t(lang, 'openPayslip')}
              </button>
            </div>
          </div>
        </>
      )}

      {activeTab === 'attendance' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h1 className="text-xl font-bold text-[#0B2A4A] lao-prose">
              {t(lang, 'hrNavAttendance')}
            </h1>
            <div className="font-mono-num text-lg font-bold text-[#0F7C80] bg-white border border-slate-200 rounded-md px-3.5 py-1.5 self-start sm:self-auto">
              {liveTime}
            </div>
          </div>

          {/* Biometric & Geo-fence Verification Panel */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
            {/* Method Switcher */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg border border-slate-200 max-w-md">
              <button
                type="button"
                onClick={() => {
                  setMethod('BIOMETRIC');
                  setAttendanceError(null);
                }}
                className={`min-h-[44px] px-3 py-2 text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 transition-colors ${
                  method === 'BIOMETRIC'
                    ? 'bg-white text-[#0B2A4A] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Fingerprint className="w-4 h-4 text-[#0F7C80]" />
                <span>{t(lang, 'attendanceMethodBiometric')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMethod('GEOFENCE');
                  setAttendanceError(null);
                }}
                className={`min-h-[44px] px-3 py-2 text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 transition-colors ${
                  method === 'GEOFENCE'
                    ? 'bg-white text-[#0B2A4A] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MapPin className="w-4 h-4 text-[#0F7C80]" />
                <span>{t(lang, 'attendanceMethodGeofence')}</span>
              </button>
            </div>

            {method === 'BIOMETRIC' && (
              <div className="border border-slate-200 bg-slate-50/70 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#0B2A4A] lao-prose">
                    {t(lang, 'biometricPromptTitle')}
                  </p>
                  {biometricVerified ? (
                    <p className="text-xs font-semibold text-[#2E9E5B] inline-flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4" />
                      {t(lang, 'biometricVerifiedLabel')}
                    </p>
                  ) : (
                    <p className="text-xs text-slate-500">WebAuthn / Device Biometric</p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={biometricScanning}
                  onClick={handleBiometricScan}
                  className={`min-h-[44px] px-4 py-2 text-xs font-semibold rounded-md inline-flex items-center justify-center gap-2 whitespace-nowrap ${
                    biometricVerified
                      ? 'bg-[#2E9E5B] text-white'
                      : 'bg-[#0B2A4A] text-white hover:bg-[#09213a]'
                  }`}
                >
                  <Fingerprint className={`w-4 h-4 ${biometricScanning ? 'animate-pulse' : ''}`} />
                  <span>
                    {biometricScanning
                      ? t(lang, 'biometricScanning')
                      : biometricVerified
                        ? t(lang, 'biometricVerifiedLabel')
                        : t(lang, 'biometricScanBtn')}
                  </span>
                </button>
              </div>
            )}

            {method === 'GEOFENCE' && (
              <div className="border border-slate-200 bg-slate-50/70 rounded-lg p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#0B2A4A] lao-prose">
                      {lang === 'lo' ? OFFICE_GEOFENCE_ZONE.nameLo : OFFICE_GEOFENCE_ZONE.nameEn}
                    </p>
                    <p className="text-xs text-slate-600">{t(lang, 'geofenceZoneLabel')}</p>
                    <p
                      className={`text-xs font-semibold inline-flex items-center gap-1.5 tabular-nums ${
                        withinGeofence ? 'text-[#2E9E5B]' : 'text-[#C62828]'
                      }`}
                    >
                      {withinGeofence ? (
                        <CheckCircle className="w-4 h-4" />
                      ) : (
                        <AlertTriangle className="w-4 h-4" />
                      )}
                      {withinGeofence ? t(lang, 'geofenceInsideLabel') : t(lang, 'geofenceOutsideLabel')}{' '}
                      ({distanceMeters} m / {OFFICE_GEOFENCE_ZONE.radiusMeters} m)
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={locatingGps}
                    onClick={handleDetectGps}
                    className="min-h-[44px] px-4 py-2 text-xs font-semibold rounded-md border border-[#0F7C80] text-[#0F7C80] bg-white hover:bg-[#0F7C80]/5 inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <MapPin className="w-4 h-4" />
                    <span>{t(lang, 'geofenceLocateBtn')}</span>
                  </button>
                </div>

                {/* Prototype Test Location Presets */}
                <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-500">{t(lang, 'geofenceTestPresetLabel')}:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setDistanceMeters(38);
                      setAttendanceError(null);
                    }}
                    className={`px-2.5 py-1 rounded border ${
                      distanceMeters === 38
                        ? 'border-[#2E9E5B] bg-emerald-50 text-[#2E9E5B] font-semibold'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {t(lang, 'geofenceInsideLabel')} (38 m)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDistanceMeters(420);
                      setAttendanceError(null);
                    }}
                    className={`px-2.5 py-1 rounded border ${
                      distanceMeters === 420
                        ? 'border-[#C62828] bg-red-50 text-[#C62828] font-semibold'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {t(lang, 'geofenceOutsideLabel')} (420 m)
                  </button>
                </div>
              </div>
            )}

            {attendanceError && (
              <div className="bg-red-50 border border-red-200 text-[#C62828] rounded-md px-3.5 py-2.5 text-xs font-medium lao-prose">
                {attendanceError}
              </div>
            )}

            {/* Check In / Check Out Buttons (>=44px touch targets) */}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handlePunch('CHECK_IN')}
                className="flex-1 min-w-[160px] min-h-[48px] px-5 py-2.5 rounded-lg bg-[#0F7C80] text-white font-semibold text-sm hover:bg-[#0c6569] inline-flex items-center justify-center gap-2"
              >
                <Clock className="w-4 h-4" />
                <span>{t(lang, 'checkInButton')}</span>
              </button>
              <button
                type="button"
                onClick={() => handlePunch('CHECK_OUT')}
                className="flex-1 min-w-[160px] min-h-[48px] px-5 py-2.5 rounded-lg bg-[#0B2A4A] text-white font-semibold text-sm hover:bg-[#09213a] inline-flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span>{t(lang, 'checkOutButton')}</span>
              </button>
            </div>
          </div>

          {/* Attendance Time Log Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#0B2A4A] lao-prose">
                {t(lang, 'timeLogHeading')}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {hasPendingLogs && !isOffline && (
                  <button
                    type="button"
                    onClick={handleSyncPending}
                    className="px-3 py-1.5 text-xs font-semibold rounded bg-[#B7791F] text-white hover:bg-[#975A16] inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {t(lang, 'syncNowBtn')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleExportLogsCsv}
                  disabled={logs.length === 0}
                  className="px-3 py-1.5 text-xs font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t(lang, 'exportCsv')}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5">{t(lang, 'colDate')}</th>
                    <th className="px-4 py-2.5">{t(lang, 'colTime')}</th>
                    <th className="px-4 py-2.5">{t(lang, 'colPunchType')}</th>
                    <th className="px-4 py-2.5">{t(lang, 'colMethod')}</th>
                    <th className="px-4 py-2.5">{t(lang, 'colLocationZone')}</th>
                    <th className="px-4 py-2.5">{t(lang, 'colSyncStatus')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((entry) => (
                    <tr key={entry.id}>
                      <td className="px-4 py-2.5 tabular-nums whitespace-nowrap">
                        {formatDateDDMMYYYY(entry.date, useBE)}
                      </td>
                      <td className="px-4 py-2.5 font-mono-num font-semibold text-[#0B2A4A] whitespace-nowrap">
                        {entry.time}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            entry.punchType === 'CHECK_IN' ? 'text-[#2E9E5B]' : 'text-[#0B2A4A]'
                          }`}
                        >
                          {entry.punchType === 'CHECK_IN'
                            ? t(lang, 'punchTypeCheckIn')
                            : t(lang, 'punchTypeCheckOut')}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        {entry.method === 'BIOMETRIC'
                          ? t(lang, 'attendanceMethodBiometric')
                          : t(lang, 'attendanceMethodGeofence')}
                      </td>
                      <td className="px-4 py-2.5 lao-prose">
                        {lang === 'lo' ? entry.zoneNameLo : entry.zoneNameEn}
                        {entry.distanceMeters !== undefined && (
                          <span className="font-mono-num text-slate-500 ml-1">
                            ({entry.distanceMeters} m)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span
                          className={`font-medium ${
                            entry.syncStatus === 'SYNCED' ? 'text-[#2E9E5B]' : 'text-[#B7791F]'
                          }`}
                        >
                          {entry.syncStatus === 'SYNCED'
                            ? t(lang, 'syncedLabel')
                            : t(lang, 'pendingSyncBadge')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'leave' && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4 max-w-xl">
          <h1 className="text-xl font-bold text-[#0B2A4A]">{t(lang, 'hrNavLeave')}</h1>
          <form onSubmit={handleLeaveSubmit} className="space-y-3">
            <textarea
              rows={3}
              value={leaveReason}
              onChange={(e) => setLeaveReason(e.target.value)}
              placeholder={t(lang, 'reqTypeLeave')}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F7C80] text-white text-sm font-semibold"
            >
              {t(lang, 'requestLeaveButton')}
            </button>
            {leaveSubmitted && (
              <p className="text-sm text-[#2E9E5B]">{t(lang, 'savedIndicator')}</p>
            )}
          </form>
        </div>
      )}

      {/* Mobile Bottom Navigation (5 items, >=44px touch targets) */}
      <nav
        aria-label="Employee mobile navigation"
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 grid grid-cols-5"
      >
        <button
          type="button"
          onClick={() => onNavigateHr('home')}
          className={`min-h-[52px] flex flex-col items-center justify-center text-[11px] ${
            activeTab === 'home' ? 'text-[#0F7C80] font-semibold' : 'text-slate-600'
          }`}
        >
          <Home className="w-4 h-4 mb-0.5" />
          <span>{lang === 'lo' ? 'ໜ້າຫຼັກ' : 'Home'}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigateHr('attendance')}
          className={`min-h-[52px] flex flex-col items-center justify-center text-[11px] ${
            activeTab === 'attendance' ? 'text-[#0F7C80] font-semibold' : 'text-slate-600'
          }`}
        >
          <Clock className="w-4 h-4 mb-0.5" />
          <span>{lang === 'lo' ? 'ເຂົ້າວຽກ' : 'Attend'}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigateHr('leave')}
          className={`min-h-[52px] flex flex-col items-center justify-center text-[11px] ${
            activeTab === 'leave' ? 'text-[#0F7C80] font-semibold' : 'text-slate-600'
          }`}
        >
          <Calendar className="w-4 h-4 mb-0.5" />
          <span>{lang === 'lo' ? 'ການລາ' : 'Leave'}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigateHr('payslip')}
          className="min-h-[52px] flex flex-col items-center justify-center text-[11px] text-slate-600"
        >
          <CreditCard className="w-4 h-4 mb-0.5" />
          <span>{lang === 'lo' ? 'ເງິນເດືອນ' : 'Payslip'}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigateHr('profile')}
          className="min-h-[52px] flex flex-col items-center justify-center text-[11px] text-slate-600"
        >
          <User className="w-4 h-4 mb-0.5" />
          <span>{lang === 'lo' ? 'ໂປຣໄຟລ໌' : 'Profile'}</span>
        </button>
      </nav>

      <LeaveRequestModal
        isOpen={leaveModalOpen}
        lang={lang}
        useBE={useBE}
        employeeId={employeeId}
        initialCategory={leaveModalCategory}
        leaveSummary={leaveSummary}
        onClose={() => setLeaveModalOpen(false)}
        onSubmitted={handleQuickModalSubmitted}
      />
    </div>
  );
};
