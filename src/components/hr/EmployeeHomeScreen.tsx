import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpenCheck,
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
  Search,
  User,
  WifiOff,
} from 'lucide-react';
import { t } from '../../i18n/dictionary';
import { getRegister, listSigners } from '../../services/documents';
import {
  calculateDistanceMeters,
  createLeaveRequest,
  getEmployeeLeaveBalances,
  getHrSettings,
  listAttendanceLogs,
  OFFICE_BRANCHES,
  OFFICE_GEOFENCE_ZONE,
  recordAttendancePunch,
  syncPendingAttendanceLogs,
} from '../../services/hr';
import {
  AttendanceLogEntry,
  AttendanceMethod,
  AttendancePunchType,
  DocumentType,
  EmployeeLeaveBalanceSummary,
  HrScreen,
  Language,
  LeaveCarryOverRules,
  LeaveCategory,
  OfficialDocument,
  Signer,
} from '../../types';
import { downloadCsv, formatDateDDMMYYYY, formatKip } from '../../utils/format';
import { EmptyState, LoadingState } from '../common/StateViews';
import { HrPolicyReaderCard } from '../documents/HrPolicyViewer';
import { LeavePolicyQuiz } from '../documents/LeavePolicyQuiz';
import { LeaveRequestModal } from './LeaveRequestModal';
import {
  LeaveTypeBadgeIcon,
  LeaveTypeDropdown,
  resolveLeaveIconKey,
  resolveLeaveTypeName,
} from './LeaveTypeDropdown';
import { OfficeGeofenceMap } from './OfficeGeofenceMap';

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
  const [leaveFormCategory, setLeaveFormCategory] = useState<LeaveCategory>('ANNUAL');
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveSubmitted, setLeaveSubmitted] = useState(false);

  // Biometric & Geo-fence Attendance state
  const [liveTime, setLiveTime] = useState<string>(() => new Date().toTimeString().slice(0, 8));
  const [method, setMethod] = useState<AttendanceMethod>('BIOMETRIC');
  const [biometricScanning, setBiometricScanning] = useState(false);
  const [biometricVerified, setBiometricVerified] = useState(false);
  const [distanceMeters, setDistanceMeters] = useState<number>(38);
  const [selectedBranchCode, setSelectedBranchCode] = useState<'VTE_HQ' | 'HONGSA_FAB'>('VTE_HQ');
  const [locatingGps, setLocatingGps] = useState(false);
  const [attendanceError, setAttendanceError] = useState<string | null>(null);
  const [logs, setLogs] = useState<AttendanceLogEntry[]>([]);
  const [leaveSummary, setLeaveSummary] = useState<EmployeeLeaveBalanceSummary | null>(null);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveModalCategory, setLeaveModalCategory] = useState<LeaveCategory>('ANNUAL');
  const [quickLeaveNotice, setQuickLeaveNotice] = useState<string | null>(null);

  // Employee Leave section tabs & Company Leave Policy Regulations state
  const [leaveSubTab, setLeaveSubTab] = useState<'request' | 'policy'>('request');
  const [policyViewMode, setPolicyViewMode] = useState<'reader' | 'quiz'>('reader');
  const [policyDocs, setPolicyDocs] = useState<OfficialDocument[]>([]);
  const [policySigners, setPolicySigners] = useState<Signer[]>([]);
  const [selectedPolicyId, setSelectedPolicyId] = useState<string | null>(null);
  const [policySearch, setPolicySearch] = useState('');
  const [policyLoading, setPolicyLoading] = useState(false);
  const [carryOverRules, setCarryOverRules] = useState<LeaveCarryOverRules | null>(null);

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

  useEffect(() => {
    if (activeTab !== 'leave') return;
    let active = true;
    (async () => {
      setPolicyLoading(true);
      const [docs, signersList, settings] = await Promise.all([
        getRegister({ type: DocumentType.HR_POLICY }),
        listSigners(),
        getHrSettings(),
      ]);
      if (!active) return;
      setPolicyDocs(docs);
      setPolicySigners(signersList);
      setCarryOverRules(settings.leaveCarryOver);
      setSelectedPolicyId((prev) =>
        prev && docs.some((d) => d.id === prev) ? prev : docs[0]?.id ?? null
      );
      setPolicyLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [activeTab]);

  const activeZone =
    OFFICE_BRANCHES.find((b) => b.code === selectedBranchCode) ?? OFFICE_GEOFENCE_ZONE;
  const withinGeofence = distanceMeters <= activeZone.radiusMeters;

  const handleBiometricScan = () => {
    setAttendanceError(null);
    setBiometricScanning(true);
    setTimeout(() => {
      setBiometricScanning(false);
      setBiometricVerified(true);
    }, 550);
  };

  const handleMapSelectBranch = useCallback((code: 'VTE_HQ' | 'HONGSA_FAB') => {
    setSelectedBranchCode(code);
    setAttendanceError(null);
  }, []);

  const handleMapLiveDistanceChange = useCallback(
    (code: 'VTE_HQ' | 'HONGSA_FAB', dist: number) => {
      if (code === selectedBranchCode) {
        setDistanceMeters(dist);
      }
    },
    [selectedBranchCode]
  );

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
          activeZone.lat,
          activeZone.lng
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
        setAttendanceError(
          `${t(lang, 'geofenceOutsideError')} (${distanceMeters} m / ${activeZone.radiusMeters} m)`
        );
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
          : activeZone.nameLo,
      zoneNameEn:
        method === 'BIOMETRIC' && activeTab === 'attendance'
          ? 'Mobile Biometric'
          : activeZone.nameEn,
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

  const refreshLeaveBalances = async () => {
    setLeaveSummary(await getEmployeeLeaveBalances(employeeId));
  };

  const handleQuickModalSubmitted = async () => {
    await refreshLeaveBalances();
    setLeaveModalOpen(false);
    setQuickLeaveNotice(t(lang, 'leaveQuickSubmitSuccess'));
    setTimeout(() => setQuickLeaveNotice(null), 5000);
  };

  const handleLeaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveReason.trim()) return;
    const allItems = leaveSummary?.items ?? [];
    const selectedItem = allItems.find((i) => i.type === leaveFormCategory);
    const labelLo = resolveLeaveTypeName('lo', leaveFormCategory, selectedItem);
    const labelEn = resolveLeaveTypeName('en', leaveFormCategory, selectedItem);
    await createLeaveRequest({
      employeeId,
      leaveCategory: leaveFormCategory,
      days: 1,
      detailsLo: `${labelLo}: ${leaveReason.trim()}`,
      detailsEn: `${labelEn}: ${leaveReason.trim()}`,
    });
    await refreshLeaveBalances();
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
                  leaveSummary?.items.filter((i) =>
                    ['ANNUAL', 'SICK', 'PERSONAL'].includes(i.type)
                  ) ?? [
                    { type: 'ANNUAL', remainingDays: 12, entitledDays: 15, usedDays: 3, pendingDays: 0, carryOverDays: 0 },
                    { type: 'SICK', remainingDays: 28, entitledDays: 30, usedDays: 2, pendingDays: 0, carryOverDays: 0 },
                    { type: 'PERSONAL', remainingDays: 2, entitledDays: 3, usedDays: 1, pendingDays: 0, carryOverDays: 0 },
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
                {/* Branch Geo-fence Zone Selector */}
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-slate-600">{t(lang, 'orgSelectBranchZone')}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {OFFICE_BRANCHES.map((branch) => {
                      const active = selectedBranchCode === branch.code;
                      return (
                        <button
                          key={branch.code}
                          type="button"
                          onClick={() => {
                            setSelectedBranchCode(branch.code);
                            setAttendanceError(null);
                          }}
                          className={`text-left px-3 py-2 rounded-md border text-xs transition-colors ${
                            active
                              ? 'border-[#0F7C80] bg-white text-[#0B2A4A] font-semibold ring-1 ring-[#0F7C80]/30'
                              : 'border-slate-200 bg-white/70 text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          <p className="lao-prose">{lang === 'lo' ? branch.nameLo : branch.nameEn}</p>
                          <p className="text-[11px] text-slate-500 font-mono-num mt-0.5">
                            {lang === 'lo' ? branch.provinceLo : branch.provinceEn} · {branch.radiusMeters} m
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#0B2A4A] lao-prose">
                      {lang === 'lo' ? activeZone.nameLo : activeZone.nameEn}
                    </p>
                    <p className="text-xs text-slate-600">
                      {lang === 'lo' ? activeZone.provinceLo : activeZone.provinceEn} · {activeZone.radiusMeters} m
                    </p>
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
                      ({distanceMeters} m / {activeZone.radiusMeters} m)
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

          {/* Live Real-Time Office Geo-fence Google Map */}
          <OfficeGeofenceMap
            compact
            lang={lang}
            selectedBranchCode={selectedBranchCode}
            onSelectBranch={handleMapSelectBranch}
            onLiveDistanceChange={handleMapLiveDistanceChange}
          />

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
        <div className="space-y-5">
          {/* Leave Section Header & Dedicated Tabs */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-[#0B2A4A] lao-prose">
                {t(lang, 'hrNavLeave')}
              </h1>
              <p className="text-xs text-slate-500 lao-prose mt-0.5">
                {t(lang, 'leaveSectionSubheading')}
              </p>
            </div>

            <div
              role="tablist"
              aria-label={t(lang, 'hrNavLeave')}
              className="inline-flex p-1 bg-slate-100 border border-slate-200 rounded-lg self-start"
            >
              <button
                type="button"
                role="tab"
                aria-selected={leaveSubTab === 'request'}
                onClick={() => setLeaveSubTab('request')}
                className={`min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  leaveSubTab === 'request'
                    ? 'bg-[#0F7C80] text-white'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>{t(lang, 'leaveTabRequest')}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={leaveSubTab === 'policy'}
                onClick={() => setLeaveSubTab('policy')}
                className={`min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  leaveSubTab === 'policy'
                    ? 'bg-[#0F7C80] text-white'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                <BookOpenCheck className="w-3.5 h-3.5 shrink-0" />
                <span>{t(lang, 'leaveTabPolicy')}</span>
              </button>
            </div>
          </div>

          {leaveSubTab === 'request' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Leave Balances Summary */}
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#0B2A4A] lao-prose">
                    {t(lang, 'leaveBalanceCard')}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setLeaveSubTab('policy')}
                    className="text-xs font-semibold text-[#0F7C80] hover:underline inline-flex items-center gap-1"
                  >
                    <BookOpenCheck className="w-3.5 h-3.5" />
                    <span>{t(lang, 'leaveTabPolicy')}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    leaveSummary?.items.filter((i) =>
                      ['ANNUAL', 'SICK', 'PERSONAL'].includes(i.type)
                    ) ?? [
                      { type: 'ANNUAL', remainingDays: 12, entitledDays: 15, usedDays: 3, pendingDays: 0, carryOverDays: 0 },
                      { type: 'SICK', remainingDays: 28, entitledDays: 30, usedDays: 2, pendingDays: 0, carryOverDays: 0 },
                      { type: 'PERSONAL', remainingDays: 2, entitledDays: 3, usedDays: 1, pendingDays: 0, carryOverDays: 0 },
                    ]
                  ).map((item) => {
                    const label = resolveLeaveTypeName(lang, item.type, item);
                    const legalRef = lang === 'lo' ? item.legalRefLo : item.legalRefEn;
                    const numColor =
                      item.type === 'ANNUAL'
                        ? 'text-[#0F7C80]'
                        : item.type === 'SICK'
                          ? 'text-[#0B2A4A]'
                          : 'text-[#B7791F]';
                    return (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => openLeaveModal(item.type)}
                        className="text-left border border-slate-200 hover:border-[#0F7C80] rounded-md p-3.5 bg-slate-50/50 hover:bg-teal-50/20 transition-colors space-y-1.5"
                      >
                        <div className="flex items-center gap-2">
                          <LeaveTypeBadgeIcon iconKey={resolveLeaveIconKey(item)} size="sm" />
                          <p className="text-xs font-medium text-slate-700 lao-prose">{label}</p>
                        </div>
                        <p className={`text-2xl font-bold tabular-nums leading-none ${numColor}`}>
                          {item.remainingDays}{' '}
                          <span className="text-xs font-normal text-slate-500">
                            {t(lang, 'daysUnit')} / {item.entitledDays}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          {t(lang, 'leaveUsedLabel')}: {item.usedDays}
                          {item.pendingDays > 0
                            ? ` · ${t(lang, 'leavePendingLabel')}: ${item.pendingDays}`
                            : ''}
                        </p>
                        {legalRef && (
                          <p className="text-[10px] text-slate-500 lao-prose truncate">{legalRef}</p>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Special & Custom Leave Categories */}
                {leaveSummary &&
                  leaveSummary.items.some(
                    (i) => !['ANNUAL', 'SICK', 'PERSONAL'].includes(i.type)
                  ) && (
                    <div className="pt-3 border-t border-slate-100 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-600 lao-prose">
                          {t(lang, 'specialLeaveBalancesTitle')}
                        </p>
                        <span className="text-[11px] text-[#0F7C80] font-medium lao-prose">
                          {t(lang, 'statutoryBadgeLabel')}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {leaveSummary.items
                          .filter((i) => !['ANNUAL', 'SICK', 'PERSONAL'].includes(i.type))
                          .map((item) => {
                            const legalRef = lang === 'lo' ? item.legalRefLo : item.legalRefEn;
                            return (
                              <button
                                key={item.type}
                                type="button"
                                onClick={() => openLeaveModal(item.type)}
                                className="text-left border border-slate-200 hover:border-[#0F7C80] rounded-md px-3 py-2.5 bg-white hover:bg-teal-50/20 transition-colors flex items-center justify-between gap-2.5"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <LeaveTypeBadgeIcon
                                    iconKey={resolveLeaveIconKey(item)}
                                    size="sm"
                                  />
                                  <div className="min-w-0">
                                    <p className="text-xs font-semibold text-[#0B2A4A] lao-prose truncate">
                                      {resolveLeaveTypeName(lang, item.type, item)}
                                    </p>
                                    <p className="text-[11px] text-slate-500 tabular-nums truncate">
                                      {item.paid === false
                                        ? t(lang, 'unpaidLeaveLabel')
                                        : t(lang, 'paidLeaveLabel')}
                                      {legalRef ? ` · ${legalRef}` : ''}
                                      {item.pendingDays > 0
                                        ? ` · ${t(lang, 'leavePendingLabel')}: ${item.pendingDays}`
                                        : ''}
                                    </p>
                                  </div>
                                </div>
                                <span className="text-sm font-bold text-[#0F7C80] tabular-nums shrink-0">
                                  {item.remainingDays}/{item.entitledDays} {t(lang, 'daysShortUnit')}
                                </span>
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}

                {quickLeaveNotice && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm pt-2 border-t border-slate-100">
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

              {/* Submit Leave Request Form */}
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#0B2A4A] lao-prose">
                    {t(lang, 'requestLeaveButton')}
                  </h2>
                  <button
                    type="button"
                    onClick={() => openLeaveModal(leaveFormCategory)}
                    className="text-xs font-semibold text-[#0F7C80] hover:underline whitespace-nowrap"
                  >
                    {t(lang, 'leaveModalTitle')}
                  </button>
                </div>

                <form onSubmit={handleLeaveSubmit} className="space-y-3">
                  <LeaveTypeDropdown
                    id="inline-leave-type-dropdown"
                    lang={lang}
                    value={leaveFormCategory}
                    items={
                      leaveSummary?.items ?? [
                        { type: 'ANNUAL', remainingDays: 12, entitledDays: 15, usedDays: 3, pendingDays: 0, carryOverDays: 0 },
                        { type: 'SICK', remainingDays: 28, entitledDays: 30, usedDays: 2, pendingDays: 0, carryOverDays: 0 },
                        { type: 'PERSONAL', remainingDays: 2, entitledDays: 3, usedDays: 1, pendingDays: 0, carryOverDays: 0 },
                      ]
                    }
                    onChange={setLeaveFormCategory}
                    onLeaveTypeAdded={refreshLeaveBalances}
                  />
                  <textarea
                    rows={3}
                    value={leaveReason}
                    onChange={(e) => setLeaveReason(e.target.value)}
                    placeholder={t(lang, 'leaveReasonPlaceholder')}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm lao-prose"
                  />
                  <button
                    type="submit"
                    className="w-full min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F7C80] text-white text-sm font-semibold hover:bg-[#0c6569] transition-colors"
                  >
                    {t(lang, 'requestLeaveButton')}
                  </button>
                  {leaveSubmitted && (
                    <p className="text-sm text-[#2E9E5B] inline-flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4" />
                      <span>{t(lang, 'savedIndicator')}</span>
                    </p>
                  )}
                </form>
              </div>
            </div>
          )}

          {leaveSubTab === 'policy' && (
            <div className="space-y-4">
              {/* Live HR Settings Carry-Over Summary & Policy Filter Toolbar */}
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                {carryOverRules && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 text-xs">
                    <div className="space-y-0.5">
                      <p className="font-semibold text-[#0B2A4A] lao-prose">
                        {t(lang, 'leaveLiveCarryOverSummary')}
                      </p>
                      <p className="text-slate-600 lao-prose tabular-nums">
                        {carryOverRules.enabled ? (
                          <>
                            {t(lang, 'enabledLabel')} · {t(lang, 'maxCarryOverDaysLabel')}:{' '}
                            <strong className="text-[#0F7C80]">
                              {carryOverRules.maxCarryOverDays} {t(lang, 'daysUnit')}
                            </strong>{' '}
                            · {t(lang, 'carryOverExpiryLabel')}:{' '}
                            <strong className="text-[#0B2A4A]">
                              {formatDateDDMMYYYY(carryOverRules.expiryCutoffDate, useBE)}
                            </strong>
                          </>
                        ) : (
                          t(lang, 'disabledLabel')
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openLeaveModal('ANNUAL')}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-md bg-[#0F7C80] text-white font-semibold hover:bg-[#0c6569] inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{t(lang, 'leaveApplyFromPolicyBtn')}</span>
                    </button>
                  </div>
                )}

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={policySearch}
                      onChange={(e) => setPolicySearch(e.target.value)}
                      placeholder={t(lang, 'hrPolicySearchPlaceholder')}
                      className="w-full border border-slate-300 rounded-md pl-9 pr-3 py-1.5 text-sm"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium">
                      <button
                        type="button"
                        onClick={() => setPolicyViewMode('reader')}
                        className={`px-3 py-1.5 rounded transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                          policyViewMode === 'reader'
                            ? 'bg-white text-[#0B2A4A] shadow-xs font-semibold'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <BookOpenCheck className="w-3.5 h-3.5" />
                        <span>{t(lang, 'viewerTabPolicyReader')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPolicyViewMode('quiz')}
                        className={`px-3 py-1.5 rounded transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                          policyViewMode === 'quiz'
                            ? 'bg-[#0F7C80] text-white shadow-xs font-semibold'
                            : 'text-slate-700 hover:text-slate-900'
                        }`}
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>{t(lang, 'viewerTabPolicyQuiz')}</span>
                      </button>
                    </div>

                    {policyDocs.length > 1 && policyViewMode === 'reader' && (
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="text-slate-500">{t(lang, 'leavePolicyDocCount')}:</span>
                        {policyDocs.map((pol) => {
                          const active = pol.id === (selectedPolicyId ?? policyDocs[0]?.id);
                          return (
                            <button
                              key={pol.id}
                              type="button"
                              onClick={() => setSelectedPolicyId(pol.id)}
                              className={`px-2.5 py-1.5 rounded-md border font-medium transition-colors ${
                                active
                                  ? 'border-[#0F7C80] bg-[#0F7C80]/10 text-[#0F7C80]'
                                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              {pol.policyCode || pol.documentNumber || pol.title}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {policyViewMode === 'quiz' ? (
                <LeavePolicyQuiz lang={lang} onBackToPolicy={() => setPolicyViewMode('reader')} />
              ) : policyLoading ? (
                <LoadingState lang={lang} />
              ) : policyDocs.length === 0 ? (
                <EmptyState lang={lang} />
              ) : (
                <div className="space-y-4">
                  <HrPolicyReaderCard
                    doc={
                      policyDocs.find((p) => p.id === selectedPolicyId) ?? policyDocs[0]
                    }
                    signers={policySigners}
                    lang={lang}
                    useBE={useBE}
                    searchQuery={policySearch}
                  />
                  <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="text-sm sm:text-base font-bold text-[#0B2A4A] lao-prose flex items-center gap-2">
                        <Award className="w-4 h-4 text-[#0F7C80] shrink-0" />
                        <span>{t(lang, 'quizStartFromPolicyTitle')}</span>
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 lao-prose">
                        {t(lang, 'quizStartFromPolicyDesc')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPolicyViewMode('quiz')}
                      className="min-h-[42px] px-4 py-2 text-xs font-semibold rounded-md bg-[#0F7C80] text-white hover:bg-[#0c6569] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Award className="w-4 h-4" />
                      <span>{t(lang, 'quizStartBtn')}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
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
        onLeaveTypesUpdated={refreshLeaveBalances}
      />
    </div>
  );
};
