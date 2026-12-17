import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info } from 'lucide-react';
import { t } from '../../i18n/dictionary';
import {
  getExecutiveAggregates,
  getPayrollRun,
  listApprovals,
  listEmployees,
} from '../../services/hr';
import {
  ApprovalRequest,
  ApprovalStatus,
  Employee,
  EmployeeStatus,
  Language,
  PayrollRun,
  UserRole,
} from '../../types';
import { daysUntil, formatDateDDMMYYYY, formatKip } from '../../utils/format';
import {
  DemoStateToolbar,
  ErrorState,
  LoadingState,
  NoPermissionState,
  ViewStateMode,
} from '../common/StateViews';

interface RoleDashboardScreenProps {
  lang: Language;
  useBE: boolean;
  role: UserRole;
}

const KpiCard: React.FC<{
  label: string;
  value: string | number;
  formula: string;
  accent?: string;
}> = ({ label, value, formula, accent = 'text-[#0B2A4A]' }) => (
  <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-1.5" title={formula}>
    <div className="flex items-start justify-between gap-2">
      <p className="text-xs font-medium text-slate-500 lao-prose">{label}</p>
      <span
        title={formula}
        aria-label={formula}
        className="text-slate-400 hover:text-[#0F7C80] cursor-help shrink-0"
      >
        <Info className="w-3.5 h-3.5" />
      </span>
    </div>
    <p className={`text-2xl font-bold tabular-nums ${accent}`}>{value}</p>
    <p className="text-[11px] text-slate-400 lao-prose">{formula}</p>
  </div>
);

export const RoleDashboardScreen: React.FC<RoleDashboardScreenProps> = ({
  lang,
  useBE,
  role,
}) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [approvals, setApprovals] = useState<ApprovalRequest[]>([]);
  const [payrollRun, setPayrollRun] = useState<PayrollRun | null>(null);
  const [execData, setExecData] = useState<Awaited<ReturnType<typeof getExecutiveAggregates>> | null>(
    null
  );
  const [hrViewSwitch, setHrViewSwitch] = useState<'ops' | 'exec'>('ops');
  const [viewMode, setViewMode] = useState<ViewStateMode>('normal');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [emps, reqs, run, exec] = await Promise.all([
        listEmployees(role),
        listApprovals(role),
        role === UserRole.PAYROLL_OFFICER || role === UserRole.FINANCE
          ? getPayrollRun()
          : Promise.resolve(null),
        getExecutiveAggregates(),
      ]);
      setEmployees(emps);
      setApprovals(reqs);
      setPayrollRun(run);
      setExecData(exec);
      setLoading(false);
    })();
  }, [role]);

  if (role === UserRole.EMPLOYEE) {
    return <NoPermissionState lang={lang} />;
  }

  const effectiveMode: ViewStateMode = loading ? 'loading' : viewMode;

  const isPayrollRole = role === UserRole.PAYROLL_OFFICER || role === UserRole.FINANCE;
  const isManagerRole = role === UserRole.MANAGER;
  const isAdminOrHr = role === UserRole.HR_OFFICER || role === UserRole.ADMIN;

  // HR Operations data
  const pendingReqs = approvals.filter((r) => r.status === ApprovalStatus.PENDING);
  const probationsEnding = employees.filter(
    (e) => e.probationEndDate && daysUntil(e.probationEndDate) <= 30
  );
  const contractsExpiring = employees.filter((e) => daysUntil(e.contractEndDate) <= 60);
  const docExpiries = employees.flatMap((e) =>
    e.documents
      .filter((d) => daysUntil(d.expiryDate) <= 60)
      .map((d) => ({ emp: e, doc: d, days: daysUntil(d.expiryDate) }))
  );

  // Manager team heatmap sample (5 working days)
  const teamDays = ['10/12', '11/12', '12/12', '15/12', '16/12'];
  const teamMembers = employees.slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0B2A4A] lao-prose">
            {isPayrollRole
              ? t(lang, 'payrollDashTitle')
              : isManagerRole
                ? t(lang, 'managerDashTitle')
                : hrViewSwitch === 'exec'
                  ? t(lang, 'execDashTitle')
                  : t(lang, 'hrOpsDashTitle')}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isAdminOrHr && (
            <div className="flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => setHrViewSwitch('ops')}
                className={`px-3 py-1 rounded ${
                  hrViewSwitch === 'ops' ? 'bg-white font-semibold text-[#0B2A4A]' : 'text-slate-600'
                }`}
              >
                {lang === 'lo' ? 'ປະຕິບັດການ HR' : 'HR Ops'}
              </button>
              <button
                type="button"
                onClick={() => setHrViewSwitch('exec')}
                className={`px-3 py-1 rounded ${
                  hrViewSwitch === 'exec' ? 'bg-white font-semibold text-[#0B2A4A]' : 'text-slate-600'
                }`}
              >
                {lang === 'lo' ? 'ຜູ້ບໍລິຫານ' : 'Executive'}
              </button>
            </div>
          )}
          <DemoStateToolbar lang={lang} mode={viewMode} onChange={setViewMode} />
        </div>
      </div>

      {effectiveMode === 'loading' && <LoadingState lang={lang} />}
      {effectiveMode === 'error' && <ErrorState lang={lang} onRetry={() => setViewMode('normal')} />}

      {effectiveMode === 'normal' && (
        <>
          {/* PAYROLL & FINANCE DASHBOARD */}
          {isPayrollRole && payrollRun && (
            <div className="space-y-5">
              <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-2 text-xs font-semibold text-[#B7791F]">
                {t(lang, 'payrollBannerTestRate')}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <KpiCard
                  label={t(lang, 'colStatus')}
                  value={payrollRun.status}
                  formula={`${t(lang, 'formulaTooltipPrefix')} Current workflow state`}
                  accent="text-[#0F7C80]"
                />
                <KpiCard
                  label={t(lang, 'step4Exceptions')}
                  value={payrollRun.exceptions.length}
                  formula={`${t(lang, 'formulaTooltipPrefix')} Count(NEGATIVE_NET + MISSING_BANK_ACCOUNT)`}
                  accent="text-[#B7791F]"
                />
                <KpiCard
                  label={t(lang, 'netPayLabel')}
                  value={formatKip(payrollRun.payslips.reduce((s, p) => s + p.netPay, 0))}
                  formula={`${t(lang, 'formulaTooltipPrefix')} Σ(Gross - Emp SS - PIT - Loan)`}
                  accent="text-[#2E9E5B]"
                />
                <KpiCard
                  label={t(lang, 'pitLabel')}
                  value={formatKip(payrollRun.payslips.reduce((s, p) => s + p.pit, 0))}
                  formula={`${t(lang, 'formulaTooltipPrefix')} Σ Progressive PIT bands`}
                />
                <KpiCard
                  label={t(lang, 'ssReportTab')}
                  value={formatKip(
                    payrollRun.payslips.reduce((s, p) => s + p.employeeSS + p.employerSS, 0)
                  )}
                  formula={`${t(lang, 'formulaTooltipPrefix')} Σ(5% Emp + 6% Empr, cap 10M)`}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                  <h2 className="text-sm font-semibold text-[#0B2A4A]">
                    {t(lang, 'auditTrailTitle')}
                  </h2>
                  <ul className="space-y-2 text-xs">
                    {payrollRun.auditLog.slice(0, 5).map((item) => (
                      <li key={item.id} className="flex justify-between gap-2 border-b border-slate-100 pb-1.5">
                        <span className="lao-prose">{lang === 'lo' ? item.actionLo : item.actionEn}</span>
                        <span className="font-mono-num text-slate-500 whitespace-nowrap">
                          {item.timestamp}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                  <h2 className="text-sm font-semibold text-[#0B2A4A]">
                    {t(lang, 'bankFileTab')}
                  </h2>
                  <p className="text-sm text-slate-700 tabular-nums">
                    {payrollRun.payslips.filter((p) => p.bankAccount && p.netPay > 0).length} /{' '}
                    {payrollRun.payslips.length}{' '}
                    {lang === 'lo' ? 'ພະນັກງານພ້ອມໂອນ' : 'employees ready for bank transfer'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* MANAGER DASHBOARD (NO PAYROLL DATA) */}
          {isManagerRole && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard
                  label={lang === 'lo' ? 'ມາວຽກມື້ນີ້' : 'Present Today'}
                  value={employees.filter((e) => e.status === EmployeeStatus.ACTIVE || e.status === EmployeeStatus.PROBATION).length}
                  formula={`${t(lang, 'formulaTooltipPrefix')} Active + Probation checked-in`}
                  accent="text-[#2E9E5B]"
                />
                <KpiCard
                  label={lang === 'lo' ? 'ຂາດວຽກ' : 'Absent'}
                  value={0}
                  formula={`${t(lang, 'formulaTooltipPrefix')} Scheduled - Present - On Leave`}
                />
                <KpiCard
                  label={lang === 'lo' ? 'ລາພັກ' : 'On Leave'}
                  value={employees.filter((e) => e.status === EmployeeStatus.ON_LEAVE).length}
                  formula={`${t(lang, 'formulaTooltipPrefix')} Approved leave today`}
                  accent="text-[#0F7C80]"
                />
                <KpiCard
                  label={lang === 'lo' ? 'ລໍຖ້າອະນຸມັດ' : 'Pending Approvals'}
                  value={pendingReqs.length}
                  formula={`${t(lang, 'formulaTooltipPrefix')} Count(status = PENDING)`}
                  accent="text-[#B7791F]"
                />
              </div>

              {/* Team Heat Map (days by people) */}
              <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                <h2 className="text-sm font-semibold text-[#0B2A4A]">{t(lang, 'teamHeatmapTitle')}</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-slate-500 border-b border-slate-200">
                        <th className="py-2 text-left">{t(lang, 'colName')}</th>
                        {teamDays.map((d) => (
                          <th key={d} className="py-2 text-center font-mono-num">
                            {d}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {teamMembers.map((emp, rIdx) => (
                        <tr key={emp.id}>
                          <td className="py-2 pr-3 font-medium text-slate-800 lao-name">
                            {lang === 'lo' ? emp.nameLo : emp.nameEn}
                          </td>
                          {teamDays.map((d, cIdx) => {
                            const isLeave = emp.status === EmployeeStatus.ON_LEAVE && cIdx >= 3;
                            const isLate = (rIdx + cIdx) % 7 === 0 && !isLeave;
                            return (
                              <td key={d} className="py-2 text-center">
                                <span
                                  className={`inline-block px-2 py-1 rounded text-[11px] font-medium ${
                                    isLeave
                                      ? 'bg-amber-100 text-[#B7791F]'
                                      : isLate
                                        ? 'bg-slate-200 text-slate-700'
                                        : 'bg-emerald-100 text-[#2E9E5B]'
                                  }`}
                                >
                                  {isLeave ? (lang === 'lo' ? 'ລາ' : 'L') : isLate ? (lang === 'lo' ? 'ຊ້າ' : 'LT') : '✓'}
                                </span>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* HR OPERATIONS DASHBOARD */}
          {isAdminOrHr && hrViewSwitch === 'ops' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard
                  label={lang === 'lo' ? 'ຄຳຮ້ອງລໍຖ້າອະນຸມັດ' : 'Pending Requests'}
                  value={pendingReqs.length}
                  formula={`${t(lang, 'formulaTooltipPrefix')} Count(PENDING requests)`}
                  accent="text-[#0F7C80]"
                />
                <KpiCard
                  label={lang === 'lo' ? 'ທົດລອງວຽກສິ້ນສຸດ ≤30 ວັນ' : 'Probations Ending ≤30d'}
                  value={probationsEnding.length}
                  formula={`${t(lang, 'formulaTooltipPrefix')} Probation end <= 30 days`}
                  accent="text-[#B7791F]"
                />
                <KpiCard
                  label={lang === 'lo' ? 'ສັນຍາໝົດອາຍຸ ≤60 ວັນ' : 'Contracts Expiring ≤60d'}
                  value={contractsExpiring.length}
                  formula={`${t(lang, 'formulaTooltipPrefix')} Contract end <= 60 days`}
                  accent="text-[#B7791F]"
                />
                <KpiCard
                  label={lang === 'lo' ? 'ໜ້າວຽກຮັບພະນັກງານໃໝ່' : 'Open Onboarding Tasks'}
                  value={4}
                  formula={`${t(lang, 'formulaTooltipPrefix')} Active onboarding checklist items`}
                />
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                <h2 className="text-sm font-semibold text-[#0B2A4A]">
                  {lang === 'lo' ? 'ບັນຊີເອກະສານໃກ້ໝົດອາຍຸ ຫຼື ໝົດອາຍຸ' : 'Document Expiry Watchlist'}
                </h2>
                <div className="divide-y divide-slate-100 text-sm">
                  {docExpiries.map(({ emp, doc, days }) => (
                    <div key={doc.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="font-medium text-slate-900 lao-name">
                          {lang === 'lo' ? emp.nameLo : emp.nameEn} —{' '}
                          {lang === 'lo' ? doc.nameLo : doc.nameEn}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {formatDateDDMMYYYY(doc.expiryDate, useBE)}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-xs font-medium whitespace-nowrap ${
                          days < 0
                            ? 'border-red-200 bg-red-50 text-[#C62828]'
                            : 'border-amber-200 bg-amber-50 text-[#975A16]'
                        }`}
                      >
                        <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                          <span
                            className={`motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full opacity-70 ${
                              days < 0 ? 'bg-[#C62828]' : 'bg-[#B7791F]'
                            }`}
                          />
                          <span
                            className={`relative inline-flex rounded-full h-2 w-2 ${
                              days < 0 ? 'bg-[#C62828]' : 'bg-[#B7791F]'
                            }`}
                          />
                        </span>
                        <span>
                          {days < 0 ? t(lang, 'expiredBadge') : `${t(lang, 'expirySoonBadge')} (${days}d)`}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* EXECUTIVE DASHBOARD (AGGREGATES ONLY - NO INDIVIDUAL SALARY) */}
          {isAdminOrHr && hrViewSwitch === 'exec' && execData && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard
                  label={t(lang, 'headcountLabel')}
                  value={execData.headcount}
                  formula={`${t(lang, 'formulaTooltipPrefix')} Active + Probation + On Leave`}
                />
                <KpiCard
                  label={t(lang, 'turnoverRateLabel')}
                  value={`${execData.turnoverRate}%`}
                  formula={`${t(lang, 'formulaTooltipPrefix')} Leavers ÷ Avg Headcount × 100`}
                  accent="text-[#B7791F]"
                />
                <KpiCard
                  label={t(lang, 'monthlyPersonnelCostLabel')}
                  value={formatKip(execData.monthlyPersonnelCost)}
                  formula={`${t(lang, 'formulaTooltipPrefix')} Σ(Gross + Employer SS) aggregate`}
                  accent="text-[#0F7C80]"
                />
                <KpiCard
                  label={t(lang, 'absenceRateLabel')}
                  value={`${execData.absenceRate}%`}
                  formula={`${t(lang, 'formulaTooltipPrefix')} Absence days ÷ Working days × 100`}
                />
              </div>

              {/* Trend Chart + Companion Table */}
              <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-[#0B2A4A]">
                    {lang === 'lo' ? 'ທ່າອ່ຽງບຸກຄະລາກອນ ແລະ ຕົ້ນທຶນ 6 ເດືອນ' : '6-Month Headcount & Cost Trend'}
                  </h2>
                  <p className="text-xs text-slate-600 lao-prose">
                    {lang === 'lo'
                      ? 'ກຣາຟ ແລະ ຕາຕະລາງສະແດງການປ່ຽນແປງຈຳນວນພະນັກງານ ແລະ ຕົ້ນທຶນລວມລາຍເດືອນ (ບໍ່ສະແດງເງິນເດືອນລາຍບຸກຄົນ).'
                      : 'Trend chart and table showing aggregate headcount and monthly personnel cost in million kip with zero individual salary disclosure.'}
                  </p>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-7 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={execData.monthlyTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Line type="monotone" dataKey="costMillion" stroke="#0F7C80" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="lg:col-span-5 overflow-x-auto">
                    <table className="w-full text-xs border border-slate-200">
                      <thead className="bg-slate-50 text-slate-600">
                        <tr>
                          <th className="px-3 py-2 text-left">{t(lang, 'colMonth')}</th>
                          <th className="px-3 py-2 text-right">{t(lang, 'colHeadcount')}</th>
                          <th className="px-3 py-2 text-right">{t(lang, 'colCostMillion')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {execData.monthlyTrend.map((m) => (
                          <tr key={m.month}>
                            <td className="px-3 py-1.5 font-mono-num">{m.month}</td>
                            <td className="px-3 py-1.5 text-right tabular-nums">{m.headcount}</td>
                            <td className="px-3 py-1.5 text-right tabular-nums">{m.costMillion}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Department Distribution + Companion Table */}
              <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-[#0B2A4A]">
                    {lang === 'lo' ? 'ການແຈກຢາຍພະນັກງານແຍກຕາມພະແນກ' : 'Headcount Distribution by Department'}
                  </h2>
                  <p className="text-xs text-slate-600 lao-prose">
                    {lang === 'lo'
                      ? 'ສະແດງຈຳນວນພະນັກງານປັດຈຸບັນໃນແຕ່ລະພະແນກພາຍໃນອົງກອນ.'
                      : 'Shows current active headcount distributed across company departments.'}
                  </p>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-7 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={execData.byDepartment.map((d) => ({
                          name: lang === 'lo' ? d.departmentLo : d.departmentEn,
                          headcount: d.headcount,
                        }))}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="headcount" fill="#0B2A4A" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="lg:col-span-5 overflow-x-auto">
                    <table className="w-full text-xs border border-slate-200">
                      <thead className="bg-slate-50 text-slate-600">
                        <tr>
                          <th className="px-3 py-2 text-left">{t(lang, 'colDepartment')}</th>
                          <th className="px-3 py-2 text-right">{t(lang, 'countLabel')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {execData.byDepartment.map((d) => (
                          <tr key={d.departmentEn}>
                            <td className="px-3 py-1.5">{lang === 'lo' ? d.departmentLo : d.departmentEn}</td>
                            <td className="px-3 py-1.5 text-right tabular-nums font-semibold">
                              {d.headcount}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
