import React, { useEffect, useState } from 'react';
import { BarChart3, CalendarRange, Download, Eye, FileText, Printer, TrendingUp, X } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { t } from '../../i18n/dictionary';
import { getLeaveUtilizationAnalytics, getPayrollRun, listEmployees, REPORTS_CATALOG } from '../../services/hr';
import {
  DepartmentLeaveUtilization,
  Employee,
  Language,
  LeaveUtilizationAnalytics,
  MonthlyAbsencePeriod,
  PayrollRun,
  ReportDefinition,
  UserRole,
} from '../../types';
import {
  daysUntil,
  downloadCsv,
  EN_MONTHS,
  formatDateDDMMYYYY,
  formatKip,
  formatMonthLabel,
  maskNationalId,
} from '../../utils/format';
import { NoPermissionState } from '../common/StateViews';

interface ReportsScreenProps {
  lang: Language;
  useBE: boolean;
  role: UserRole;
}

const LAO_MONTH_SHORT = [
  'ມ.ກ.',
  'ກ.ພ.',
  'ມີ.ນ.',
  'ມ.ສ.',
  'ພ.ພ.',
  'ມິ.ຖ.',
  'ກ.ລ.',
  'ສ.ຫ.',
  'ກ.ຍ.',
  'ຕ.ລ.',
  'ພ.ຈ.',
  'ທ.ວ.',
];

interface DeptTooltipPayload {
  payload?: DepartmentLeaveUtilization;
}

interface AbsenceTooltipPayload {
  payload?: MonthlyAbsencePeriod & { shortMonth: string; fullMonthLabel: string };
}

export const ReportsScreen: React.FC<ReportsScreenProps> = ({ lang, useBE, role }) => {
  const [previewReport, setPreviewReport] = useState<ReportDefinition | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [payrollRun, setPayrollRun] = useState<PayrollRun | null>(null);
  const [leaveAnalytics, setLeaveAnalytics] = useState<LeaveUtilizationAnalytics | null>(null);
  const [deptMetricView, setDeptMetricView] = useState<'days' | 'pct'>('days');
  const [generatedAt, setGeneratedAt] = useState<string>('');
  const [pdfHintVisible, setPdfHintVisible] = useState<boolean>(false);

  const canAccessReports = role !== UserRole.EMPLOYEE;

  useEffect(() => {
    (async () => {
      const [emps, run, leaveData] = await Promise.all([
        listEmployees(role),
        role === UserRole.PAYROLL_OFFICER || role === UserRole.FINANCE
          ? getPayrollRun()
          : Promise.resolve(null),
        getLeaveUtilizationAnalytics(role),
      ]);
      setEmployees(emps);
      setPayrollRun(run);
      setLeaveAnalytics(leaveData);
    })();
  }, [role]);

  if (!canAccessReports) {
    return <NoPermissionState lang={lang} />;
  }

  const openPreview = (rep: ReportDefinition) => {
    setPdfHintVisible(false);
    setGeneratedAt(new Date().toISOString().replace('T', ' ').slice(0, 19));
    setPreviewReport(rep);
  };

  const handleExportCsv = (rep: ReportDefinition) => {
    if (!rep.allowedRoles.includes(role)) return;

    if (rep.id === 'rep-headcount') {
      downloadCsv(
        'hr-headcount-report.csv',
        [
          t(lang, 'colStaffId'),
          t(lang, 'colName'),
          t(lang, 'colDepartment'),
          t(lang, 'colPosition'),
          t(lang, 'colStatus'),
          t(lang, 'colNationalId'),
          t(lang, 'contractEndLabel'),
        ],
        employees.map((emp) => [
          emp.staffId,
          lang === 'lo' ? emp.nameLo : emp.nameEn,
          lang === 'lo' ? emp.departmentLo : emp.departmentEn,
          lang === 'lo' ? emp.positionLo : emp.positionEn,
          emp.status,
          maskNationalId(emp.nationalId),
          formatDateDDMMYYYY(emp.contractEndDate, useBE),
        ])
      );
      return;
    }

    if (rep.id === 'rep-contracts') {
      downloadCsv(
        'hr-contract-expiry-report.csv',
        [
          t(lang, 'colStaffId'),
          t(lang, 'colName'),
          t(lang, 'colDepartment'),
          t(lang, 'colNationalId'),
          t(lang, 'hireDateLabel'),
          t(lang, 'contractEndLabel'),
          t(lang, 'daysRemainingLabel'),
        ],
        employees.map((emp) => [
          emp.staffId,
          lang === 'lo' ? emp.nameLo : emp.nameEn,
          lang === 'lo' ? emp.departmentLo : emp.departmentEn,
          maskNationalId(emp.nationalId),
          formatDateDDMMYYYY(emp.hireDate, useBE),
          formatDateDDMMYYYY(emp.contractEndDate, useBE),
          daysUntil(emp.contractEndDate),
        ])
      );
      return;
    }

    if (rep.id === 'rep-payroll-summary' && payrollRun) {
      downloadCsv(
        `payroll-summary-${payrollRun.period}.csv`,
        [
          t(lang, 'colStaffId'),
          t(lang, 'colName'),
          t(lang, 'colDepartment'),
          t(lang, 'grossPayLabel'),
          t(lang, 'colEmpSS5'),
          t(lang, 'colEmprSS6'),
          t(lang, 'pitLabel'),
          t(lang, 'netPayLabel'),
        ],
        payrollRun.payslips.map((p) => [
          p.staffId,
          lang === 'lo' ? p.employeeNameLo : p.employeeNameEn,
          lang === 'lo' ? p.departmentLo : p.departmentEn,
          p.grossPay,
          p.employeeSS,
          p.employerSS,
          p.pit,
          p.netPay,
        ])
      );
      return;
    }

    if (rep.id === 'rep-pit-ss' && payrollRun) {
      downloadCsv(
        `pit-ss-report-${payrollRun.period}.csv`,
        [
          t(lang, 'colStaffId'),
          t(lang, 'colName'),
          t(lang, 'grossPayLabel'),
          t(lang, 'colEmpSS5'),
          t(lang, 'colEmprSS6'),
          t(lang, 'pitLabel'),
        ],
        payrollRun.payslips.map((p) => [
          p.staffId,
          lang === 'lo' ? p.employeeNameLo : p.employeeNameEn,
          p.grossPay,
          p.employeeSS,
          p.employerSS,
          p.pit,
        ])
      );
    }
  };

  const handleExportPdf = (rep: ReportDefinition) => {
    if (!rep.allowedRoles.includes(role)) return;
    setGeneratedAt(new Date().toISOString().replace('T', ' ').slice(0, 19));
    setPreviewReport(rep);
    setPdfHintVisible(true);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const handleExportLeaveCsv = () => {
    if (!leaveAnalytics) return;
    downloadCsv(
      `leave-utilization-${leaveAnalytics.year}.csv`,
      [
        t(lang, 'colDeptShort'),
        t(lang, 'colHeadcount'),
        t(lang, 'annualLeave'),
        t(lang, 'sickLeave'),
        t(lang, 'personalLeave'),
        t(lang, 'leavePendingLabel'),
        t(lang, 'colUsedEntitled'),
        t(lang, 'colUtilizationPct'),
      ],
      leaveAnalytics.byDepartment.map((d) => [
        `${d.departmentCode} · ${lang === 'lo' ? d.departmentLo : d.departmentEn}`,
        d.headcount,
        d.annualDays,
        d.sickDays,
        d.personalDays,
        d.pendingDays,
        `${d.totalUsedDays} / ${d.entitledDays}`,
        `${d.utilizationPct}%`,
      ])
    );
  };

  const monthlyChartRows =
    leaveAnalytics?.monthlyAbsences.map((m) => {
      const monthIdx = Math.max(0, Math.min(11, parseInt(m.monthKey.split('-')[1] ?? '1', 10) - 1));
      return {
        ...m,
        shortMonth: lang === 'lo' ? LAO_MONTH_SHORT[monthIdx] : EN_MONTHS[monthIdx].slice(0, 3),
        fullMonthLabel: formatMonthLabel(m.monthKey, lang, useBE),
      };
    }) ?? [];

  const peakPeriods = monthlyChartRows.filter((m) => m.isPeak);

  const payrollTotals = payrollRun
    ? payrollRun.payslips.reduce(
        (acc, p) => ({
          gross: acc.gross + p.grossPay,
          empSS: acc.empSS + p.employeeSS,
          emprSS: acc.emprSS + p.employerSS,
          pit: acc.pit + p.pit,
          net: acc.net + p.netPay,
        }),
        { gross: 0, empSS: 0, emprSS: 0, pit: 0, net: 0 }
      )
    : null;

  return (
    <div className="space-y-5">
      <div className="no-print">
        <h1 className="text-xl font-bold text-[#0B2A4A] lao-prose">{t(lang, 'reportsCatalogTitle')}</h1>
      </div>

      {pdfHintVisible && (
        <div className="no-print bg-teal-50 border border-teal-200 text-teal-900 rounded-lg px-4 py-2.5 text-xs">
          {t(lang, 'pdfHint')}
        </div>
      )}

      {/* Leave Utilization & Peak Absence Analytics */}
      {leaveAnalytics && (
        <section className="no-print bg-white border border-slate-200 rounded-lg p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#0F7C80]" />
                <h2 className="text-base font-bold text-[#0B2A4A] lao-prose">
                  {t(lang, 'leaveAnalyticsTitle')}
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 lao-prose">{t(lang, 'leaveAnalyticsDesc')}</p>
            </div>
            <button
              type="button"
              onClick={handleExportLeaveCsv}
              className="self-start sm:self-auto px-3 py-1.5 text-xs font-medium rounded border border-slate-300 bg-white text-[#0B2A4A] hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-[#0F7C80]" />
              {t(lang, 'exportLeaveAnalyticsCsv')}
            </button>
          </div>

          {/* 4-Metric Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="border border-slate-200 rounded-lg px-4 py-3 bg-slate-50/70">
              <p className="text-xs text-slate-500 lao-prose">{t(lang, 'totalLeaveDaysUsedLabel')}</p>
              <p className="text-xl font-bold text-[#0B2A4A] tabular-nums mt-1">
                {leaveAnalytics.summary.totalLeaveDays}{' '}
                <span className="text-xs font-medium text-slate-500">{t(lang, 'daysUnit')}</span>
              </p>
            </div>
            <div className="border border-slate-200 rounded-lg px-4 py-3 bg-slate-50/70">
              <p className="text-xs text-slate-500 lao-prose">{t(lang, 'avgUtilizationLabel')}</p>
              <p className="text-xl font-bold text-[#0F7C80] tabular-nums mt-1">
                {leaveAnalytics.summary.avgUtilizationPct}%
              </p>
            </div>
            <div className="border border-slate-200 rounded-lg px-4 py-3 bg-slate-50/70">
              <p className="text-xs text-slate-500 lao-prose">{t(lang, 'highestUtilDeptLabel')}</p>
              <p className="text-sm font-bold text-[#0B2A4A] mt-1 truncate">
                {leaveAnalytics.summary.topDepartmentCode} ·{' '}
                <span className="text-[#B7791F] tabular-nums">
                  {leaveAnalytics.summary.topDepartmentPct}%
                </span>
              </p>
              <p className="text-xs text-slate-500 truncate lao-prose">
                {lang === 'lo'
                  ? leaveAnalytics.summary.topDepartmentLo
                  : leaveAnalytics.summary.topDepartmentEn}
              </p>
            </div>
            <div className="border border-slate-200 rounded-lg px-4 py-3 bg-slate-50/70">
              <p className="text-xs text-slate-500 lao-prose">{t(lang, 'peakAbsenceMonthLabel')}</p>
              <p className="text-sm font-bold text-[#C62828] tabular-nums mt-1">
                {formatMonthLabel(leaveAnalytics.summary.peakMonthKey, lang, useBE)} ·{' '}
                {leaveAnalytics.summary.peakAbsenceRatePct}%
              </p>
              <p className="text-xs text-slate-500 tabular-nums">
                {leaveAnalytics.summary.peakMonthDays} {t(lang, 'daysUnit')}
              </p>
            </div>
          </div>

          {/* 2 Visual Charts Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Chart 1: Department Leave Utilization */}
            <div className="xl:col-span-6 border border-slate-200 rounded-lg p-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#0B2A4A] lao-prose">
                    {t(lang, 'deptLeaveUtilTitle')}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 lao-prose">
                    {t(lang, 'deptLeaveUtilDesc')}
                  </p>
                </div>
                <div className="inline-flex rounded border border-slate-200 bg-slate-50 p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDeptMetricView('days')}
                    className={`px-2.5 py-1 text-xs font-medium rounded ${
                      deptMetricView === 'days'
                        ? 'bg-[#0B2A4A] text-white'
                        : 'text-slate-600 hover:text-[#0B2A4A]'
                    }`}
                  >
                    {t(lang, 'leaveMetricDaysView')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeptMetricView('pct')}
                    className={`px-2.5 py-1 text-xs font-medium rounded ${
                      deptMetricView === 'pct'
                        ? 'bg-[#0B2A4A] text-white'
                        : 'text-slate-600 hover:text-[#0B2A4A]'
                    }`}
                  >
                    {t(lang, 'leaveMetricPctView')}
                  </button>
                </div>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {deptMetricView === 'days' ? (
                    <BarChart
                      data={leaveAnalytics.byDepartment}
                      margin={{ top: 10, right: 12, left: -8, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="departmentCode"
                        tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }}
                      />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip
                        content={({ active, payload }) => {
                          const item = (payload?.[0] as DeptTooltipPayload | undefined)?.payload;
                          if (!active || !item) return null;
                          return (
                            <div className="bg-white border border-slate-200 rounded-md shadow-md px-3 py-2 text-xs space-y-1">
                              <p className="font-bold text-[#0B2A4A] lao-prose">
                                {item.departmentCode} ·{' '}
                                {lang === 'lo' ? item.departmentLo : item.departmentEn}
                              </p>
                              <p className="text-slate-500 tabular-nums">
                                {t(lang, 'colHeadcount')}: {item.headcount} · {t(lang, 'colUtilizationPct')}:{' '}
                                <span className="font-semibold text-[#0F7C80]">{item.utilizationPct}%</span>
                              </p>
                              <div className="pt-1 border-t border-slate-100 space-y-0.5 tabular-nums">
                                <p className="text-[#0F7C80]">
                                  {t(lang, 'annualLeave')}: {item.annualDays} {t(lang, 'daysUnit')}
                                </p>
                                <p className="text-[#0B2A4A]">
                                  {t(lang, 'sickLeave')}: {item.sickDays} {t(lang, 'daysUnit')}
                                </p>
                                <p className="text-[#B7791F]">
                                  {t(lang, 'personalLeave')}: {item.personalDays} {t(lang, 'daysUnit')}
                                </p>
                                {item.pendingDays > 0 && (
                                  <p className="text-slate-600">
                                    {t(lang, 'leavePendingLabel')}: {item.pendingDays} {t(lang, 'daysUnit')}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar
                        dataKey="annualDays"
                        stackId="leave"
                        name={t(lang, 'annualLeave')}
                        fill="#0F7C80"
                      />
                      <Bar
                        dataKey="sickDays"
                        stackId="leave"
                        name={t(lang, 'sickLeave')}
                        fill="#0B2A4A"
                      />
                      <Bar
                        dataKey="personalDays"
                        stackId="leave"
                        name={t(lang, 'personalLeave')}
                        fill="#B7791F"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  ) : (
                    <BarChart
                      data={leaveAnalytics.byDepartment}
                      margin={{ top: 10, right: 12, left: -8, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="departmentCode"
                        tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }}
                      />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip
                        content={({ active, payload }) => {
                          const item = (payload?.[0] as DeptTooltipPayload | undefined)?.payload;
                          if (!active || !item) return null;
                          return (
                            <div className="bg-white border border-slate-200 rounded-md shadow-md px-3 py-2 text-xs space-y-1">
                              <p className="font-bold text-[#0B2A4A] lao-prose">
                                {item.departmentCode} ·{' '}
                                {lang === 'lo' ? item.departmentLo : item.departmentEn}
                              </p>
                              <p className="text-slate-700 tabular-nums">
                                {t(lang, 'colUtilizationPct')}:{' '}
                                <span className="font-bold text-[#0F7C80]">{item.utilizationPct}%</span>
                              </p>
                              <p className="text-slate-500 tabular-nums">
                                {t(lang, 'colUsedEntitled')}: {item.totalUsedDays} / {item.entitledDays}{' '}
                                {t(lang, 'daysUnit')}
                              </p>
                            </div>
                          );
                        }}
                      />
                      <Bar
                        dataKey="utilizationPct"
                        name={t(lang, 'colUtilizationPct')}
                        radius={[4, 4, 0, 0]}
                      >
                        {leaveAnalytics.byDepartment.map((entry) => (
                          <Cell
                            key={entry.departmentCode}
                            fill={entry.utilizationPct >= 55 ? '#B7791F' : '#0F7C80'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>

              {/* Department Breakdown Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border border-slate-200">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-2.5 py-2 font-semibold">{t(lang, 'colDeptShort')}</th>
                      <th className="px-2.5 py-2 font-semibold text-right">{t(lang, 'colHeadcount')}</th>
                      <th className="px-2.5 py-2 font-semibold text-right">{t(lang, 'colUsedEntitled')}</th>
                      <th className="px-2.5 py-2 font-semibold text-right">{t(lang, 'colUtilizationPct')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {leaveAnalytics.byDepartment.map((dept) => (
                      <tr key={dept.departmentCode} className="hover:bg-slate-50">
                        <td className="px-2.5 py-2">
                          <span className="font-mono-num font-semibold text-[#0B2A4A]">
                            {dept.departmentCode}
                          </span>{' '}
                          <span className="text-slate-600 lao-prose">
                            {lang === 'lo' ? dept.departmentLo : dept.departmentEn}
                          </span>
                        </td>
                        <td className="px-2.5 py-2 text-right tabular-nums text-slate-700">
                          {dept.headcount}
                        </td>
                        <td className="px-2.5 py-2 text-right tabular-nums text-slate-700">
                          {dept.totalUsedDays} / {dept.entitledDays} {t(lang, 'daysShortUnit')}
                        </td>
                        <td className="px-2.5 py-2 text-right tabular-nums font-semibold">
                          <span
                            className={
                              dept.utilizationPct >= 55 ? 'text-[#B7791F]' : 'text-[#0F7C80]'
                            }
                          >
                            {dept.utilizationPct}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Chart 2: Peak Absence Periods */}
            <div className="xl:col-span-6 border border-slate-200 rounded-lg p-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-[#C62828]" />
                    <h3 className="text-sm font-semibold text-[#0B2A4A] lao-prose">
                      {t(lang, 'peakAbsenceTitle')}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 lao-prose">
                    {t(lang, 'peakAbsenceDesc')}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-600 shrink-0">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#C62828] inline-block" />
                    {t(lang, 'peakHighlightLegend')}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#0F7C80] inline-block" />
                    {t(lang, 'normalMonthLegend')}
                  </span>
                </div>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={monthlyChartRows}
                    margin={{ top: 10, right: 8, left: -10, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="shortMonth"
                      tick={{ fontSize: 10, fill: '#475569' }}
                      interval={0}
                    />
                    <YAxis
                      yAxisId="rate"
                      unit="%"
                      tick={{ fontSize: 11, fill: '#475569' }}
                    />
                    <YAxis
                      yAxisId="days"
                      orientation="right"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#0B2A4A' }}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        const item = (payload?.[0] as AbsenceTooltipPayload | undefined)?.payload;
                        if (!active || !item) return null;
                        return (
                          <div className="bg-white border border-slate-200 rounded-md shadow-md px-3 py-2 text-xs space-y-1 max-w-xs">
                            <p className="font-bold text-[#0B2A4A]">{item.fullMonthLabel}</p>
                            <p className="tabular-nums text-slate-700">
                              {t(lang, 'absenceRateLabel')}:{' '}
                              <span
                                className={`font-bold ${
                                  item.isPeak ? 'text-[#C62828]' : 'text-[#0F7C80]'
                                }`}
                              >
                                {item.absenceRatePct}%
                              </span>{' '}
                              · {item.totalDays} {t(lang, 'daysUnit')}
                            </p>
                            <p className="text-slate-500 tabular-nums">
                              {t(lang, 'annualLeave')} {item.annualDays} · {t(lang, 'sickLeave')}{' '}
                              {item.sickDays} · {t(lang, 'personalLeave')} {item.personalDays}
                            </p>
                            {item.isPeak && (item.peakReasonLo || item.peakReasonEn) && (
                              <p className="text-[#C62828] font-medium pt-1 border-t border-slate-100 lao-prose">
                                {lang === 'lo' ? item.peakReasonLo : item.peakReasonEn}
                              </p>
                            )}
                          </div>
                        );
                      }}
                    />
                    <ReferenceLine yAxisId="rate" y={5.5} stroke="#B7791F" strokeDasharray="4 4" />
                    <Bar
                      yAxisId="rate"
                      dataKey="absenceRatePct"
                      name={t(lang, 'absenceRateLabel')}
                      radius={[4, 4, 0, 0]}
                    >
                      {monthlyChartRows.map((entry) => (
                        <Cell
                          key={entry.monthKey}
                          fill={entry.isPeak ? '#C62828' : '#0F7C80'}
                        />
                      ))}
                    </Bar>
                    <Line
                      yAxisId="days"
                      type="monotone"
                      dataKey="totalDays"
                      name={t(lang, 'totalLeaveDaysUsedLabel')}
                      stroke="#0B2A4A"
                      strokeWidth={2}
                      dot={{ r: 3, fill: '#0B2A4A' }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              {/* Identified Peak Absence Windows Callout List (zero pills, clean tabular rows) */}
              <div className="border border-slate-200 rounded-md overflow-hidden">
                <div className="bg-slate-50 px-3 py-2 border-b border-slate-200 flex items-center gap-1.5">
                  <CalendarRange className="w-3.5 h-3.5 text-[#C62828]" />
                  <span className="text-xs font-semibold text-[#0B2A4A] lao-prose">
                    {t(lang, 'peakPeriodsCalloutTitle')}
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  {peakPeriods.map((peak) => (
                    <div
                      key={peak.monthKey}
                      className="px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-[#0B2A4A] tabular-nums">
                          {peak.fullMonthLabel}
                        </span>
                        {(peak.peakReasonLo || peak.peakReasonEn) && (
                          <span className="text-slate-500 lao-prose">
                            {' '}
                            · {lang === 'lo' ? peak.peakReasonLo : peak.peakReasonEn}
                          </span>
                        )}
                      </div>
                      <div className="shrink-0 font-mono-num tabular-nums text-right">
                        <span className="font-bold text-[#C62828]">{peak.absenceRatePct}%</span>
                        <span className="text-slate-500">
                          {' '}
                          · {peak.totalDays} {t(lang, 'daysShortUnit')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Reports Catalog Table */}
      <div className="no-print bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-semibold">{t(lang, 'colSubject')}</th>
                <th className="px-4 py-2.5 font-semibold">{t(lang, 'filterType')}</th>
                <th className="px-4 py-2.5 font-semibold">{t(lang, 'colFormats')}</th>
                <th className="px-4 py-2.5 font-semibold">{t(lang, 'colAllowedRoles')}</th>
                <th className="px-4 py-2.5 font-semibold text-right">{t(lang, 'actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {REPORTS_CATALOG.map((rep) => {
                const allowed = rep.allowedRoles.includes(role);
                return (
                  <tr key={rep.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#0B2A4A] lao-prose">
                        {lang === 'lo' ? rep.nameLo : rep.nameEn}
                      </p>
                      <p className="text-xs text-slate-500 lao-prose">
                        {lang === 'lo' ? rep.descriptionLo : rep.descriptionEn}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                      {lang === 'lo' ? rep.categoryLo : rep.categoryEn}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono-num text-slate-600 whitespace-nowrap">
                      {rep.formats.join(' / ')}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {rep.allowedRoles.join(', ')}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {allowed ? (
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openPreview(rep)}
                            className="px-2.5 py-1.5 text-xs font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            {t(lang, 'previewReportBtn')}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportCsv(rep)}
                            className="px-2.5 py-1.5 text-xs font-medium rounded bg-[#0F7C80] text-white hover:bg-[#0c6569] inline-flex items-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5" />
                            CSV
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportPdf(rep)}
                            className="px-2.5 py-1.5 text-xs font-medium rounded bg-[#0B2A4A] text-white hover:bg-[#09213a] inline-flex items-center gap-1"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            PDF
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">{t(lang, 'noPermission')}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Print Preview Surface with Confidential Footer, Page Number, and Timestamp */}
      {previewReport && (
        <div className="bg-white border border-slate-300 rounded-lg shadow-sm overflow-hidden print-only-container print-report-page">
          <div className="no-print bg-slate-100 px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#0B2A4A]">
              {t(lang, 'previewReportBtn')}: {lang === 'lo' ? previewReport.nameLo : previewReport.nameEn}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleExportCsv(previewReport)}
                className="px-3 py-1.5 text-xs font-medium rounded bg-[#0F7C80] text-white hover:bg-[#0c6569] inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                {t(lang, 'exportCsv')}
              </button>
              <button
                type="button"
                onClick={() => handleExportPdf(previewReport)}
                className="px-3 py-1.5 text-xs font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                {t(lang, 'exportPdf')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPdfHintVisible(false);
                  window.print();
                }}
                className="px-3 py-1.5 text-xs font-medium rounded bg-[#0B2A4A] text-white inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                {t(lang, 'print')}
              </button>
              <button
                type="button"
                onClick={() => setPreviewReport(null)}
                className="p-1 text-slate-500 hover:text-slate-800"
                aria-label={t(lang, 'close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <div className="border-b border-slate-300 pb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <p className="text-xs text-[#0F7C80] font-semibold">{t(lang, 'companyNameSample')}</p>
                <h2 className="text-lg font-bold text-[#0B2A4A] lao-prose">
                  {lang === 'lo' ? previewReport.nameLo : previewReport.nameEn}
                </h2>
                {payrollRun &&
                  (previewReport.id === 'rep-payroll-summary' || previewReport.id === 'rep-pit-ss') && (
                    <p className="text-xs text-slate-600 tabular-nums">
                      {t(lang, 'payPeriodLabel')}: {formatMonthLabel(payrollRun.period, lang, useBE)}
                    </p>
                  )}
              </div>
              <p className="text-xs font-mono-num text-slate-500">
                {t(lang, 'generatedAtLabel')}: {generatedAt}
              </p>
            </div>

            {(previewReport.id === 'rep-headcount' || previewReport.id === 'rep-contracts') && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border border-slate-200">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2 border-b">{t(lang, 'colStaffId')}</th>
                      <th className="px-3 py-2 border-b">{t(lang, 'colName')}</th>
                      <th className="px-3 py-2 border-b">{t(lang, 'colDepartment')}</th>
                      <th className="px-3 py-2 border-b">{t(lang, 'colNationalId')}</th>
                      <th className="px-3 py-2 border-b">{t(lang, 'contractEndLabel')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {employees.map((emp) => (
                      <tr key={emp.id}>
                        <td className="px-3 py-2 font-mono-num">{emp.staffId}</td>
                        <td className="px-3 py-2 lao-name">{lang === 'lo' ? emp.nameLo : emp.nameEn}</td>
                        <td className="px-3 py-2">{lang === 'lo' ? emp.departmentLo : emp.departmentEn}</td>
                        <td className="px-3 py-2 font-mono-num">{maskNationalId(emp.nationalId)}</td>
                        <td className="px-3 py-2 tabular-nums">
                          {formatDateDDMMYYYY(emp.contractEndDate, useBE)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {(previewReport.id === 'rep-payroll-summary' || previewReport.id === 'rep-pit-ss') &&
              payrollRun && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#B7791F]">{t(lang, 'payrollBannerTestRate')}</p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left border border-slate-200">
                      <thead className="bg-slate-50 text-slate-600">
                        <tr>
                          <th className="px-3 py-2 border-b">{t(lang, 'colStaffId')}</th>
                          <th className="px-3 py-2 border-b">{t(lang, 'colName')}</th>
                          <th className="px-3 py-2 border-b text-right">{t(lang, 'grossPayLabel')}</th>
                          <th className="px-3 py-2 border-b text-right">{t(lang, 'colEmpSS5')}</th>
                          <th className="px-3 py-2 border-b text-right">{t(lang, 'colEmprSS6')}</th>
                          <th className="px-3 py-2 border-b text-right">{t(lang, 'pitLabel')}</th>
                          <th className="px-3 py-2 border-b text-right">{t(lang, 'netPayLabel')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {payrollRun.payslips.map((p) => (
                          <tr key={p.employeeId}>
                            <td className="px-3 py-2 font-mono-num">{p.staffId}</td>
                            <td className="px-3 py-2 lao-name">
                              {lang === 'lo' ? p.employeeNameLo : p.employeeNameEn}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">{formatKip(p.grossPay)}</td>
                            <td className="px-3 py-2 text-right tabular-nums">{formatKip(p.employeeSS)}</td>
                            <td className="px-3 py-2 text-right tabular-nums">{formatKip(p.employerSS)}</td>
                            <td className="px-3 py-2 text-right tabular-nums">{formatKip(p.pit)}</td>
                            <td className="px-3 py-2 text-right tabular-nums font-semibold">
                              {formatKip(p.netPay)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      {payrollTotals && (
                        <tfoot className="bg-slate-50 font-bold border-t border-slate-300 text-[#0B2A4A]">
                          <tr>
                            <td className="px-3 py-2" colSpan={2}>
                              {t(lang, 'totalRowLabel')} ({payrollRun.payslips.length})
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {formatKip(payrollTotals.gross)}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {formatKip(payrollTotals.empSS)}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {formatKip(payrollTotals.emprSS)}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {formatKip(payrollTotals.pit)}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {formatKip(payrollTotals.net)}
                            </td>
                          </tr>
                        </tfoot>
                      )}
                    </table>
                  </div>
                </div>
              )}

            {/* Confidential Footer (visible on screen preview AND print) */}
            <footer className="print-report-footer border-t border-slate-300 pt-3 mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>{t(lang, 'confidentialFooter')}</span>
              <span className="font-mono-num">
                {t(lang, 'generatedAtLabel')}: {generatedAt} · {t(lang, 'pageNumberLabel')}
              </span>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
};
