import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CalendarRange,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  RotateCcw,
  Search,
  Users,
  X,
} from 'lucide-react';
import { t } from '../../i18n/dictionary';
import {
  actOnApproval,
  getTeamLeaveCalendar,
  detectLeaveOverlaps,
  OFFICE_BRANCHES,
  ORGANIZATION_DEPARTMENTS,
  ROLE_USER_PROFILE,
} from '../../services/hr';
import {
  ApprovalStatus,
  Employee,
  Language,
  LeaveOverlapWarning,
  LunarHoliday,
  TeamLeaveCalendarEntry,
  UserRole,
} from '../../types';
import {
  checkDateWarnings,
  downloadCsv,
  formatDateDDMMYYYY,
  formatMonthLabel,
  getInitials,
} from '../../utils/format';
import {
  DemoStateToolbar,
  EmptyState,
  ErrorState,
  LoadingState,
  NoPermissionState,
  ViewStateMode,
} from '../common/StateViews';
import { ApprovalStatusBadge } from '../common/StatusBadges';
import { LeaveTypeBadgeIcon } from './LeaveTypeDropdown';

interface TeamLeaveCalendarScreenProps {
  lang: Language;
  useBE: boolean;
  role: UserRole;
  onSelectEmployee: (employeeId: string) => void;
}

type CalendarViewMode = 'month' | 'timeline';
type StatusFilter = 'ALL' | ApprovalStatus.APPROVED | ApprovalStatus.PENDING;

function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = parseInt(yStr, 10);
  const m = parseInt(mStr, 10) - 1;
  if (Number.isNaN(y) || Number.isNaN(m)) return '2026-12';
  const dt = new Date(y, m + delta, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

function buildMonthGridDays(monthKey: string): Array<{
  iso: string;
  dayNum: number;
  inCurrentMonth: boolean;
}> {
  const [yStr, mStr] = monthKey.split('-');
  const year = parseInt(yStr, 10);
  const monthIdx = parseInt(mStr, 10) - 1;
  const firstDay = new Date(year, monthIdx, 1);
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();

  // Monday = 0 ... Sunday = 6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const cells: Array<{ iso: string; dayNum: number; inCurrentMonth: boolean }> = [];

  const prevMonthDays = new Date(year, monthIdx, 0).getDate();
  for (let i = startOffset - 1; i >= 0; i -= 1) {
    const d = prevMonthDays - i;
    const prevDate = new Date(year, monthIdx - 1, d);
    const iso = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ iso, dayNum: d, inCurrentMonth: false });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const iso = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells.push({ iso, dayNum: day, inCurrentMonth: true });
  }

  const trailingCount = (7 - (cells.length % 7)) % 7;
  for (let day = 1; day <= trailingCount; day += 1) {
    const nextDate = new Date(year, monthIdx + 1, day);
    const iso = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells.push({ iso, dayNum: day, inCurrentMonth: false });
  }

  return cells;
}

export const TeamLeaveCalendarScreen: React.FC<TeamLeaveCalendarScreenProps> = ({
  lang,
  useBE,
  role,
  onSelectEmployee,
}) => {
  const allowed =
    role === UserRole.MANAGER || role === UserRole.HR_OFFICER || role === UserRole.ADMIN;

  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [monthKey, setMonthKey] = useState<string>('2026-12');
  const [selectedDate, setSelectedDate] = useState<string>('2026-12-21');
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [viewState, setViewState] = useState<ViewStateMode>('normal');

  const [entries, setEntries] = useState<TeamLeaveCalendarEntry[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [holidays, setHolidays] = useState<LunarHoliday[]>([]);
  const [loading, setLoading] = useState(true);

  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const data = await getTeamLeaveCalendar(role);
    setEntries(data.entries);
    setEmployees(data.employees);
    setHolidays(data.holidays);
    setLoading(false);
  }, [role]);

  useEffect(() => {
    if (allowed) {
      void loadData();
    }
  }, [allowed, loadData]);

  const monthStart = `${monthKey}-01`;
  const monthDaysCount = useMemo(() => {
    const [yStr, mStr] = monthKey.split('-');
    return new Date(parseInt(yStr, 10), parseInt(mStr, 10), 0).getDate();
  }, [monthKey]);
  const monthEnd = `${monthKey}-${String(monthDaysCount).padStart(2, '0')}`;

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((emp) => {
      if (deptFilter !== 'ALL' && emp.departmentCode !== deptFilter) return false;
      if (branchFilter !== 'ALL' && emp.branchCode !== branchFilter) return false;
      if (!q) return true;
      return (
        emp.nameLo.toLowerCase().includes(q) ||
        emp.nameEn.toLowerCase().includes(q) ||
        emp.staffId.toLowerCase().includes(q)
      );
    });
  }, [employees, deptFilter, branchFilter, search]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((entry) => {
      if (deptFilter !== 'ALL' && entry.departmentCode !== deptFilter) return false;
      if (branchFilter !== 'ALL' && entry.branchCode !== branchFilter) return false;
      if (statusFilter !== 'ALL' && entry.status !== statusFilter) return false;
      if (!q) return true;
      return (
        entry.employeeNameLo.toLowerCase().includes(q) ||
        entry.employeeNameEn.toLowerCase().includes(q) ||
        entry.staffId.toLowerCase().includes(q)
      );
    });
  }, [entries, deptFilter, branchFilter, statusFilter, search]);

  const monthEntries = useMemo(
    () =>
      filteredEntries.filter(
        (entry) => entry.startDate <= monthEnd && entry.endDate >= monthStart
      ),
    [filteredEntries, monthStart, monthEnd]
  );

  const overlapWarnings: LeaveOverlapWarning[] = useMemo(
    () => detectLeaveOverlaps(filteredEntries, employees, holidays, monthKey),
    [filteredEntries, employees, holidays, monthKey]
  );

  const warningsByDate = useMemo(() => {
    const map = new Map<string, LeaveOverlapWarning[]>();
    overlapWarnings.forEach((w) => {
      const prev = map.get(w.date) ?? [];
      prev.push(w);
      map.set(w.date, prev);
    });
    return map;
  }, [overlapWarnings]);

  const calendarCells = useMemo(() => buildMonthGridDays(monthKey), [monthKey]);

  const monthWorkingDays = useMemo(() => {
    const list: Array<{
      iso: string;
      dayNum: number;
      weekdayIdx: number;
      warning: ReturnType<typeof checkDateWarnings>;
    }> = [];
    for (let d = 1; d <= monthDaysCount; d += 1) {
      const iso = `${monthKey}-${String(d).padStart(2, '0')}`;
      const [yy, mm, dd] = iso.split('-').map((n) => parseInt(n, 10));
      const dt = new Date(yy, mm - 1, dd);
      list.push({
        iso,
        dayNum: d,
        weekdayIdx: dt.getDay(),
        warning: checkDateWarnings(iso, holidays),
      });
    }
    return list;
  }, [monthKey, monthDaysCount, holidays]);

  const entriesByDate = useMemo(() => {
    const map = new Map<string, TeamLeaveCalendarEntry[]>();
    calendarCells.forEach((cell) => {
      const matches = filteredEntries.filter(
        (entry) => entry.startDate <= cell.iso && entry.endDate >= cell.iso
      );
      if (matches.length > 0) {
        map.set(cell.iso, matches);
      }
    });
    return map;
  }, [calendarCells, filteredEntries]);

  const selectedDayEntries = useMemo(
    () =>
      filteredEntries.filter(
        (entry) => entry.startDate <= selectedDate && entry.endDate >= selectedDate
      ),
    [filteredEntries, selectedDate]
  );

  const selectedDayWarnings = useMemo(
    () => overlapWarnings.filter((w) => w.date === selectedDate),
    [overlapWarnings, selectedDate]
  );

  const selectedDayHoliday = useMemo(
    () => checkDateWarnings(selectedDate, holidays),
    [selectedDate, holidays]
  );

  const summaryStats = useMemo(() => {
    const scheduledCount = monthEntries.length;
    const pendingCount = monthEntries.filter((e) => e.status === ApprovalStatus.PENDING).length;
    const deptOverlaps = overlapWarnings.filter((w) => w.kind === 'DEPARTMENT_OVERLAP').length;

    let peakDate = '';
    let peakCount = 0;
    for (let d = 1; d <= monthDaysCount; d += 1) {
      const iso = `${monthKey}-${String(d).padStart(2, '0')}`;
      if (checkDateWarnings(iso, holidays)) continue;
      const uniquePeople = new Set(
        monthEntries
          .filter((e) => e.startDate <= iso && e.endDate >= iso)
          .map((e) => e.employeeId)
      );
      if (uniquePeople.size > peakCount) {
        peakCount = uniquePeople.size;
        peakDate = iso;
      }
    }

    return {
      scheduledCount,
      pendingCount,
      overlapsCount: overlapWarnings.length,
      deptOverlaps,
      peakDate,
      peakCount,
    };
  }, [monthEntries, overlapWarnings, monthDaysCount, monthKey, holidays]);

  const canApproveInline = role === UserRole.MANAGER || role === UserRole.HR_OFFICER;
  const currentActorId = ROLE_USER_PROFILE[role].employeeId;

  const handleMonthStep = (delta: number) => {
    const next = shiftMonthKey(monthKey, delta);
    setMonthKey(next);
    setSelectedDate(`${next}-01`);
    setActionError(null);
    setRejectingId(null);
  };

  const handleResetDefaultMonth = () => {
    setMonthKey('2026-12');
    setSelectedDate('2026-12-21');
    setActionError(null);
    setRejectingId(null);
  };

  const handleInlineAct = async (
    requestId: string,
    action: 'APPROVE' | 'REJECT' | 'RETURN'
  ) => {
    setActionError(null);
    if (action === 'REJECT' && !rejectReason.trim()) {
      setActionError(t(lang, 'rejectReasonError'));
      return;
    }
    try {
      await actOnApproval(
        requestId,
        action,
        role,
        action === 'REJECT' ? rejectReason : undefined
      );
      setRejectingId(null);
      setRejectReason('');
      await loadData();
    } catch (err) {
      if (err instanceof Error && err.message === 'SELF_APPROVAL_BLOCKED') {
        setActionError(t(lang, 'selfApprovalError'));
      } else {
        setActionError(t(lang, 'rejectReasonError'));
      }
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `team-leave-calendar-${monthKey}.csv`,
      [
        t(lang, 'colStaffId'),
        t(lang, 'colName'),
        t(lang, 'colDepartment'),
        t(lang, 'orgBranchLabel'),
        t(lang, 'leaveTypeLabel'),
        t(lang, 'leaveStartDateLabel'),
        t(lang, 'leaveEndDateLabel'),
        t(lang, 'daysUnit'),
        t(lang, 'colStatus'),
      ],
      monthEntries.map((e) => [
        e.staffId,
        lang === 'lo' ? e.employeeNameLo : e.employeeNameEn,
        lang === 'lo' ? e.departmentLo : e.departmentEn,
        lang === 'lo' ? e.branchLo : e.branchEn,
        lang === 'lo' ? e.leaveNameLo : e.leaveNameEn,
        formatDateDDMMYYYY(e.startDate, useBE),
        formatDateDDMMYYYY(e.endDate, useBE),
        e.leaveDays,
        e.status === ApprovalStatus.APPROVED
          ? t(lang, 'approvalStatusApproved')
          : t(lang, 'approvalStatusPending'),
      ])
    );
  };

  if (!allowed) {
    return <NoPermissionState lang={lang} />;
  }

  const weekdayHeaders = [
    t(lang, 'weekdayMon'),
    t(lang, 'weekdayTue'),
    t(lang, 'weekdayWed'),
    t(lang, 'weekdayThu'),
    t(lang, 'weekdayFri'),
    t(lang, 'weekdaySat'),
    t(lang, 'weekdaySun'),
  ];

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0B2A4A] lao-prose">
            {t(lang, 'teamCalendarHeading')}
          </h1>
          <p className="text-xs text-slate-600 lao-prose mt-0.5">
            {t(lang, 'teamCalendarSubheading')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DemoStateToolbar lang={lang} mode={viewState} onChange={setViewState} />
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={monthEntries.length === 0}
            className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t(lang, 'exportCsv')}</span>
          </button>
        </div>
      </div>

      {viewState === 'loading' || loading ? (
        <LoadingState lang={lang} />
      ) : viewState === 'error' ? (
        <ErrorState lang={lang} onRetry={() => setViewState('normal')} />
      ) : viewState === 'empty' ? (
        <EmptyState lang={lang} />
      ) : (
        <>
          {/* Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            <div className="p-4 space-y-1">
              <p className="text-xs text-slate-500 lao-prose">
                {t(lang, 'teamCalendarScheduledCount')}
              </p>
              <p className="text-2xl font-bold text-[#0B2A4A] tabular-nums">
                {summaryStats.scheduledCount}
              </p>
              <p className="text-[11px] text-slate-500">{formatMonthLabel(monthKey, lang, useBE)}</p>
            </div>

            <div className="p-4 space-y-1">
              <p className="text-xs text-slate-500 lao-prose">
                {t(lang, 'teamCalendarOverlapsCount')}
              </p>
              <div className="flex items-center gap-2">
                <p
                  className={`text-2xl font-bold tabular-nums ${
                    summaryStats.overlapsCount > 0 ? 'text-[#C62828]' : 'text-[#2E9E5B]'
                  }`}
                >
                  {summaryStats.overlapsCount}
                </p>
                {summaryStats.overlapsCount > 0 && (
                  <AlertTriangle className="w-4 h-4 text-[#C62828] shrink-0" />
                )}
              </div>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {t(lang, 'teamCalendarDeptOverlapLabel')}: {summaryStats.deptOverlaps}
              </p>
            </div>

            <div className="p-4 space-y-1">
              <p className="text-xs text-slate-500 lao-prose">
                {t(lang, 'teamCalendarPeakDayLabel')}
              </p>
              <p className="text-2xl font-bold text-[#0F7C80] tabular-nums">
                {summaryStats.peakCount} {t(lang, 'teamCalendarStaffUnit')}
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {summaryStats.peakDate ? formatDateDDMMYYYY(summaryStats.peakDate, useBE) : '—'}
              </p>
            </div>

            <div className="p-4 space-y-1">
              <p className="text-xs text-slate-500 lao-prose">
                {t(lang, 'teamCalendarPendingCount')}
              </p>
              <p className="text-2xl font-bold text-[#B7791F] tabular-nums">
                {summaryStats.pendingCount}
              </p>
              <p className="text-[11px] text-slate-500 lao-prose">
                {t(lang, 'approvalStatusPending')}
              </p>
            </div>
          </div>

          {/* Filter & View Switcher Toolbar */}
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Month Navigator */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleMonthStep(-1)}
                  aria-label="Previous month"
                  className="p-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="min-w-[155px] text-center px-3 py-1.5 rounded-md border border-slate-200 bg-slate-50 text-sm font-bold text-[#0B2A4A] tabular-nums">
                  {formatMonthLabel(monthKey, lang, useBE)}
                </div>
                <button
                  type="button"
                  onClick={() => handleMonthStep(1)}
                  aria-label="Next month"
                  className="p-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                {monthKey !== '2026-12' && (
                  <button
                    type="button"
                    onClick={handleResetDefaultMonth}
                    className="px-2.5 py-1.5 text-xs font-semibold rounded-md border border-[#0F7C80] text-[#0F7C80] hover:bg-[#0F7C80]/5 whitespace-nowrap"
                  >
                    {t(lang, 'teamCalendarGoDefaultMonth')}
                  </button>
                )}
              </div>

              {/* View Mode Switcher */}
              <div className="inline-flex p-1 bg-slate-100 border border-slate-200 rounded-lg">
                <button
                  type="button"
                  onClick={() => setViewMode('month')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    viewMode === 'month'
                      ? 'bg-[#0F7C80] text-white'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  <CalendarDays className="w-3.5 h-3.5" />
                  <span>{t(lang, 'teamCalendarMonthView')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('timeline')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    viewMode === 'timeline'
                      ? 'bg-[#0F7C80] text-white'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  <CalendarRange className="w-3.5 h-3.5" />
                  <span>{t(lang, 'teamCalendarTimelineView')}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {/* Search */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t(lang, 'searchPlaceholder')}
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                />
              </div>

              {/* Department Filter */}
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                aria-label={t(lang, 'filterDepartment')}
                className="border border-slate-300 rounded-md px-2.5 py-1.5 text-xs bg-white text-slate-700"
              >
                <option value="ALL">{t(lang, 'teamCalendarAllDepts')}</option>
                {ORGANIZATION_DEPARTMENTS.map((d) => (
                  <option key={d.code} value={d.code}>
                    {lang === 'lo' ? d.nameLo : d.nameEn}
                  </option>
                ))}
              </select>

              {/* Branch Filter */}
              <select
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                aria-label={t(lang, 'orgFilterBranch')}
                className="border border-slate-300 rounded-md px-2.5 py-1.5 text-xs bg-white text-slate-700"
              >
                <option value="ALL">{t(lang, 'teamCalendarAllBranches')}</option>
                {OFFICE_BRANCHES.map((b) => (
                  <option key={b.code} value={b.code}>
                    {lang === 'lo' ? b.nameLo : b.nameEn}
                  </option>
                ))}
              </select>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                aria-label={t(lang, 'filterStatus')}
                className="border border-slate-300 rounded-md px-2.5 py-1.5 text-xs bg-white text-slate-700"
              >
                <option value="ALL">{t(lang, 'teamCalendarAllStatuses')}</option>
                <option value={ApprovalStatus.APPROVED}>{t(lang, 'approvalStatusApproved')}</option>
                <option value={ApprovalStatus.PENDING}>{t(lang, 'approvalStatusPending')}</option>
              </select>
            </div>
          </div>

          {/* Main 12-Column Workspace */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Calendar / Timeline Pane */}
            <div className="xl:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
              {viewMode === 'month' ? (
                <div>
                  {/* Weekday Headers */}
                  <div className="grid grid-cols-7 bg-slate-50 border-b border-slate-200">
                    {weekdayHeaders.map((label, idx) => (
                      <div
                        key={label}
                        className={`px-2 py-2.5 text-center text-xs font-semibold ${
                          idx >= 5 ? 'text-slate-400' : 'text-[#0B2A4A]'
                        }`}
                      >
                        {label}
                      </div>
                    ))}
                  </div>

                  {/* Calendar Grid */}
                  <div className="grid grid-cols-7 divide-x divide-y divide-slate-200 border-b border-slate-200">
                    {calendarCells.map((cell) => {
                      const dayEntries = entriesByDate.get(cell.iso) ?? [];
                      const dayWarnings = warningsByDate.get(cell.iso) ?? [];
                      const dateWarning = checkDateWarnings(cell.iso, holidays);
                      const isSelected = selectedDate === cell.iso;
                      const isToday = cell.iso === '2026-12-16';
                      const hasHighWarning = dayWarnings.some((w) => w.severity === 'HIGH');
                      const hasOverlap = dayWarnings.length > 0;

                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          onClick={() => {
                            setSelectedDate(cell.iso);
                            setActionError(null);
                            setRejectingId(null);
                          }}
                          className={`min-h-[104px] p-1.5 text-left flex flex-col justify-between transition-colors align-top ${
                            !cell.inCurrentMonth
                              ? 'bg-slate-50/70 text-slate-400'
                              : dateWarning
                                ? 'bg-slate-50/90'
                                : hasHighWarning
                                  ? 'bg-red-50/40'
                                  : hasOverlap
                                    ? 'bg-amber-50/40'
                                    : 'bg-white hover:bg-slate-50/70'
                          } ${isSelected ? 'ring-2 ring-inset ring-[#0F7C80]' : ''}`}
                        >
                          <div className="flex items-center justify-between gap-1 w-full">
                            <span
                              className={`text-xs font-bold tabular-nums inline-flex items-center justify-center w-6 h-6 rounded ${
                                isToday
                                  ? 'bg-[#0B2A4A] text-white'
                                  : isSelected
                                    ? 'bg-[#0F7C80] text-white'
                                    : cell.inCurrentMonth
                                      ? 'text-slate-800'
                                      : 'text-slate-400'
                              }`}
                            >
                              {cell.dayNum}
                            </span>

                            {hasOverlap && (
                              <span
                                className={`inline-flex items-center gap-0.5 text-[10px] font-bold tabular-nums ${
                                  hasHighWarning ? 'text-[#C62828]' : 'text-[#B7791F]'
                                }`}
                                title={t(lang, 'teamCalendarConflictAlert')}
                              >
                                <AlertTriangle className="w-3 h-3 shrink-0" />
                                <span>{dayEntries.length}</span>
                              </span>
                            )}
                          </div>

                          {/* Holiday marker if non-weekend holiday */}
                          {dateWarning && (dateWarning.holidayNameLo || dateWarning.holidayNameEn) && (
                            <p className="text-[10px] font-medium text-[#0F7C80] truncate mt-0.5 lao-prose">
                              {lang === 'lo' ? dateWarning.holidayNameLo : dateWarning.holidayNameEn}
                            </p>
                          )}

                          {/* Leave Entries */}
                          <div className="mt-1 space-y-1 w-full">
                            {dayEntries.slice(0, 3).map((entry) => {
                              const isPending = entry.status === ApprovalStatus.PENDING;
                              const shortName = (
                                lang === 'lo' ? entry.employeeNameLo : entry.employeeNameEn
                              )
                                .replace(/^(ທ່ານ ນາງ|ທ່ານ|ທ້າວ|ນາງ|Mr\.|Ms\.|Mrs\.)\s*/i, '')
                                .split(' ')[0];
                              return (
                                <div
                                  key={`${cell.iso}-${entry.requestId}`}
                                  className={`px-1.5 py-0.5 rounded text-[10px] leading-tight flex items-center gap-1 truncate ${
                                    isPending
                                      ? 'bg-amber-50 border border-dashed border-amber-300 text-[#975A16]'
                                      : 'bg-teal-50 border border-teal-200 text-[#0B2A4A]'
                                  }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                      isPending ? 'bg-[#B7791F]' : 'bg-[#2E9E5B]'
                                    }`}
                                    aria-hidden="true"
                                  />
                                  <span className="truncate font-medium lao-prose">
                                    {shortName} · {entry.departmentCode}
                                  </span>
                                </div>
                              );
                            })}
                            {dayEntries.length > 3 && (
                              <p className="text-[10px] font-semibold text-slate-500 pl-1 tabular-nums">
                                +{dayEntries.length - 3}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* Team Timeline Matrix */
                <div className="overflow-x-auto">
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/70">
                    <span className="text-xs font-semibold text-[#0B2A4A] lao-prose">
                      {t(lang, 'teamCalendarWorkingDaysHeader')} ·{' '}
                      {formatMonthLabel(monthKey, lang, useBE)}
                    </span>
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      {filteredEmployees.length} {t(lang, 'teamCalendarStaffUnit')}
                    </span>
                  </div>

                  {filteredEmployees.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500">
                      {t(lang, 'emptyText')}
                    </div>
                  ) : (
                    <table className="w-full text-[11px] border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50">
                          <th className="sticky left-0 z-10 bg-slate-50 px-3 py-2 text-left font-semibold text-[#0B2A4A] min-w-[190px] border-r border-slate-200">
                            {t(lang, 'teamCalendarEmployeeCol')}
                          </th>
                          {monthWorkingDays.map((d) => {
                            const hasWarn = (warningsByDate.get(d.iso)?.length ?? 0) > 0;
                            const isSel = selectedDate === d.iso;
                            return (
                              <th
                                key={d.iso}
                                className={`min-w-[28px] px-0.5 py-2 text-center tabular-nums border-r border-slate-100 ${
                                  d.warning
                                    ? 'bg-slate-100 text-slate-400'
                                    : hasWarn
                                      ? 'bg-red-50 text-[#C62828] font-bold'
                                      : 'text-slate-600'
                                } ${isSel ? 'ring-2 ring-inset ring-[#0F7C80]' : ''}`}
                              >
                                <button
                                  type="button"
                                  onClick={() => setSelectedDate(d.iso)}
                                  className="w-full h-full block"
                                >
                                  {d.dayNum}
                                </button>
                              </th>
                            );
                          })}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredEmployees.map((emp) => (
                          <tr key={emp.id} className="hover:bg-slate-50/60">
                            <td className="sticky left-0 z-10 bg-white px-3 py-2 border-r border-slate-200">
                              <button
                                type="button"
                                onClick={() => onSelectEmployee(emp.id)}
                                className="text-left group block w-full"
                              >
                                <p className="font-semibold text-[#0B2A4A] group-hover:text-[#0F7C80] truncate lao-prose">
                                  {lang === 'lo' ? emp.nameLo : emp.nameEn}
                                </p>
                                <p className="text-[10px] text-slate-500 tabular-nums truncate">
                                  {emp.staffId} · {emp.departmentCode}
                                </p>
                              </button>
                            </td>
                            {monthWorkingDays.map((d) => {
                              const match = filteredEntries.find(
                                (e) =>
                                  e.employeeId === emp.id &&
                                  e.startDate <= d.iso &&
                                  e.endDate >= d.iso
                              );
                              const isSel = selectedDate === d.iso;

                              return (
                                <td
                                  key={`${emp.id}-${d.iso}`}
                                  className={`p-0.5 text-center border-r border-slate-100 ${
                                    d.warning ? 'bg-slate-100/80' : ''
                                  } ${isSel ? 'bg-teal-50/40' : ''}`}
                                >
                                  {match ? (
                                    <button
                                      type="button"
                                      onClick={() => setSelectedDate(d.iso)}
                                      title={`${lang === 'lo' ? match.leaveNameLo : match.leaveNameEn} (${match.status})`}
                                      className={`w-full h-6 rounded text-[9px] font-bold flex items-center justify-center ${
                                        match.status === ApprovalStatus.PENDING
                                          ? 'bg-amber-100 border border-dashed border-amber-400 text-[#975A16]'
                                          : 'bg-[#0F7C80] text-white'
                                      }`}
                                    >
                                      {match.leaveCategory.slice(0, 1)}
                                    </button>
                                  ) : null}
                                </td>
                              );
                            })}
                          </tr>
                        ))}

                        {/* Daily Absence / Overlap Summary Row */}
                        <tr className="bg-slate-50 border-t border-slate-200 font-semibold">
                          <td className="sticky left-0 z-10 bg-slate-50 px-3 py-2 text-xs text-[#0B2A4A] border-r border-slate-200">
                            {t(lang, 'teamCalendarOverlapSummaryRow')}
                          </td>
                          {monthWorkingDays.map((d) => {
                            const count = (entriesByDate.get(d.iso) ?? []).length;
                            const hasWarn = (warningsByDate.get(d.iso)?.length ?? 0) > 0;
                            return (
                              <td
                                key={`sum-${d.iso}`}
                                className={`px-0.5 py-2 text-center tabular-nums border-r border-slate-100 ${
                                  hasWarn
                                    ? 'bg-red-50 text-[#C62828]'
                                    : count > 0
                                      ? 'text-[#0F7C80]'
                                      : 'text-slate-300'
                                }`}
                              >
                                {d.warning ? '·' : count > 0 ? count : '0'}
                              </td>
                            );
                          })}
                        </tr>
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {/* Compact Legend Bar */}
              <div className="px-4 py-2.5 bg-slate-50/70 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-teal-50 border border-teal-300 inline-block" />
                  <span>{t(lang, 'teamCalendarLegendApproved')}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-50 border border-dashed border-amber-400 inline-block" />
                  <span>{t(lang, 'teamCalendarLegendPending')}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-200 inline-block" />
                  <span>{t(lang, 'teamCalendarLegendHoliday')}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#C62828] font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{t(lang, 'teamCalendarLegendOverlap')}</span>
                </span>
              </div>
            </div>

            {/* Right Column: Overlap Warnings + Day Inspector */}
            <div className="xl:col-span-4 space-y-5">
              {/* Overlap Warnings Panel */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle
                      className={`w-4 h-4 shrink-0 ${
                        overlapWarnings.length > 0 ? 'text-[#C62828]' : 'text-[#2E9E5B]'
                      }`}
                    />
                    <h2 className="text-sm font-semibold text-[#0B2A4A] lao-prose">
                      {t(lang, 'teamCalendarOverlapsCount')}
                    </h2>
                  </div>
                  <span className="text-xs font-bold tabular-nums text-slate-600">
                    {overlapWarnings.length}
                  </span>
                </div>

                {overlapWarnings.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500 lao-prose">
                    {t(lang, 'teamCalendarNoOverlaps')}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-[300px] overflow-y-auto">
                    {overlapWarnings.map((warn) => {
                      const isHigh = warn.severity === 'HIGH';
                      const activeDate = warn.date === selectedDate;
                      return (
                        <button
                          key={warn.id}
                          type="button"
                          onClick={() => {
                            setSelectedDate(warn.date);
                            setActionError(null);
                            setRejectingId(null);
                          }}
                          className={`w-full text-left px-4 py-3 transition-colors space-y-1.5 ${
                            activeDate ? 'bg-teal-50/50' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                                isHigh ? 'text-[#C62828]' : 'text-[#B7791F]'
                              }`}
                            >
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {warn.kind === 'DEPARTMENT_OVERLAP'
                                  ? t(lang, 'teamCalendarDeptOverlapLabel')
                                  : t(lang, 'teamCalendarTeamPeakLabel')}
                              </span>
                            </span>
                            <span className="text-xs font-mono-num font-semibold text-[#0B2A4A]">
                              {formatDateDDMMYYYY(warn.date, useBE)}
                            </span>
                          </div>

                          <p className="text-xs text-slate-700 lao-prose">
                            {warn.kind === 'DEPARTMENT_OVERLAP' ? (
                              <>
                                <strong>{lang === 'lo' ? warn.departmentLo : warn.departmentEn}</strong>
                                <span className="text-slate-500 tabular-nums">
                                  {' · '}
                                  {warn.absentCount}/{warn.departmentHeadcount}{' '}
                                  {t(lang, 'teamCalendarStaffUnit')}
                                </span>
                              </>
                            ) : (
                              <span className="tabular-nums">
                                {warn.absentCount} {t(lang, 'teamCalendarStaffUnit')}
                              </span>
                            )}
                            {warn.hasPending && (
                              <span className="text-[#B7791F] font-medium">
                                {' · '}
                                {t(lang, 'approvalStatusPending')}
                              </span>
                            )}
                          </p>

                          <p className="text-[11px] text-slate-500 truncate lao-prose">
                            {warn.entries
                              .map((e) => (lang === 'lo' ? e.employeeNameLo : e.employeeNameEn))
                              .join(', ')}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Day Schedule & Overlap Inspector */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-[#0B2A4A] lao-prose">
                      {t(lang, 'teamCalendarInspectorTitle')}
                    </h2>
                    <span className="text-xs font-mono-num font-bold text-[#0F7C80]">
                      {formatDateDDMMYYYY(selectedDate, useBE)}
                    </span>
                  </div>
                  {selectedDayHoliday && (
                    <p className="text-[11px] text-[#0F7C80] font-medium lao-prose">
                      {lang === 'lo'
                        ? selectedDayHoliday.holidayNameLo || selectedDayHoliday.weekdayLo
                        : selectedDayHoliday.holidayNameEn || selectedDayHoliday.weekdayEn}
                    </p>
                  )}
                </div>

                {selectedDayWarnings.length > 0 && (
                  <div className="px-4 py-2.5 bg-amber-50/70 border-b border-amber-200 text-xs text-[#975A16] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-[#B7791F]" />
                    <span className="lao-prose font-medium">
                      {selectedDayWarnings[0].kind === 'DEPARTMENT_OVERLAP'
                        ? `${lang === 'lo' ? selectedDayWarnings[0].departmentLo : selectedDayWarnings[0].departmentEn} (${selectedDayWarnings[0].absentCount}/${selectedDayWarnings[0].departmentHeadcount})`
                        : `${selectedDayWarnings[0].absentCount} ${t(lang, 'teamCalendarStaffUnit')}`}
                    </span>
                  </div>
                )}

                {actionError && (
                  <div className="mx-4 mt-3 px-3 py-2 rounded border border-red-200 bg-red-50 text-xs text-[#C62828] lao-prose">
                    {actionError}
                  </div>
                )}

                {selectedDayEntries.length === 0 ? (
                  <div className="p-6 text-center space-y-2">
                    <Users className="w-6 h-6 text-slate-300 mx-auto" />
                    <p className="text-xs text-slate-500 lao-prose">
                      {t(lang, 'teamCalendarNoAbsencesDay')}
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {selectedDayEntries.map((entry) => {
                      const isPending = entry.status === ApprovalStatus.PENDING;
                      const isSelf = entry.employeeId === currentActorId;

                      return (
                        <div key={entry.requestId} className="p-4 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-8 h-8 rounded-md bg-slate-100 text-[#0B2A4A] text-xs font-bold flex items-center justify-center shrink-0">
                                {getInitials(
                                  lang === 'lo' ? entry.employeeNameLo : entry.employeeNameEn
                                )}
                              </span>
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => onSelectEmployee(entry.employeeId)}
                                  className="text-xs font-semibold text-[#0B2A4A] hover:text-[#0F7C80] hover:underline text-left lao-name block"
                                >
                                  {lang === 'lo' ? entry.employeeNameLo : entry.employeeNameEn}
                                </button>
                                <p className="text-[11px] text-slate-500 truncate lao-prose">
                                  {entry.staffId} ·{' '}
                                  {lang === 'lo' ? entry.departmentLo : entry.departmentEn}
                                </p>
                              </div>
                            </div>
                            <ApprovalStatusBadge status={entry.status} lang={lang} />
                          </div>

                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                              <LeaveTypeBadgeIcon iconKey={entry.iconKey} size="sm" />
                              <span className="lao-prose">
                                {lang === 'lo' ? entry.leaveNameLo : entry.leaveNameEn}
                              </span>
                            </span>
                            <span className="text-[11px] text-slate-500 tabular-nums inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatDateDDMMYYYY(entry.startDate, useBE)} –{' '}
                              {formatDateDDMMYYYY(entry.endDate, useBE)}
                            </span>
                          </div>

                          <p className="text-[11px] text-slate-600 lao-prose leading-relaxed">
                            {lang === 'lo' ? entry.detailsLo : entry.detailsEn}
                          </p>

                          {canApproveInline && isPending && (
                            <div className="pt-1 space-y-2">
                              {rejectingId === entry.requestId ? (
                                <div className="space-y-2">
                                  <input
                                    type="text"
                                    value={rejectReason}
                                    onChange={(e) => setRejectReason(e.target.value)}
                                    placeholder={t(lang, 'rejectReasonLabel')}
                                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-xs"
                                  />
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleInlineAct(entry.requestId, 'REJECT')}
                                      className="px-2.5 py-1 text-xs font-semibold rounded bg-[#C62828] text-white"
                                    >
                                      {t(lang, 'confirm')}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setRejectingId(null);
                                        setRejectReason('');
                                      }}
                                      className="px-2.5 py-1 text-xs rounded border border-slate-300 text-slate-600"
                                    >
                                      {t(lang, 'cancel')}
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isSelf}
                                    title={isSelf ? t(lang, 'selfApprovalError') : undefined}
                                    onClick={() => handleInlineAct(entry.requestId, 'APPROVE')}
                                    className="px-2.5 py-1 text-[11px] font-semibold rounded bg-[#2E9E5B] text-white hover:bg-[#25834b] disabled:opacity-40 inline-flex items-center gap-1"
                                  >
                                    <Check className="w-3 h-3" />
                                    <span>{t(lang, 'btnApprove')}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRejectingId(entry.requestId);
                                      setActionError(null);
                                    }}
                                    className="px-2.5 py-1 text-[11px] font-semibold rounded border border-red-200 text-[#C62828] hover:bg-red-50 inline-flex items-center gap-1"
                                  >
                                    <X className="w-3 h-3" />
                                    <span>{t(lang, 'btnReject')}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleInlineAct(entry.requestId, 'RETURN')}
                                    className="px-2.5 py-1 text-[11px] font-medium rounded border border-slate-300 text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                                  >
                                    <RotateCcw className="w-3 h-3" />
                                    <span>{t(lang, 'btnReturn')}</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
