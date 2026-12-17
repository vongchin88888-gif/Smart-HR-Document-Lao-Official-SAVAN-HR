import React, { useEffect, useState } from 'react';
import { Download, Network, Search } from 'lucide-react';
import { t } from '../../i18n/dictionary';
import {
  listEmployees,
  OFFICE_BRANCHES,
  ORGANIZATION_DEPARTMENTS,
} from '../../services/hr';
import { Employee, EmployeeStatus, Language, UserRole } from '../../types';
import { downloadCsv, getInitials, maskNationalId } from '../../utils/format';
import {
  DemoStateToolbar,
  EmptyState,
  ErrorState,
  LoadingState,
  NoPermissionState,
  ViewStateMode,
} from '../common/StateViews';

interface EmployeesScreenProps {
  lang: Language;
  role: UserRole;
  isTeamOnly?: boolean;
  onSelectEmployee: (empId: string) => void;
  onOpenOrgChart?: () => void;
}

export function renderEmployeeStatus(status: EmployeeStatus, lang: Language): React.ReactNode {
  switch (status) {
    case EmployeeStatus.ACTIVE:
      return (
        <span className="text-xs font-medium text-[#2E9E5B]">
          {lang === 'lo' ? 'ປະຈຳການ' : 'Active'}
        </span>
      );
    case EmployeeStatus.PROBATION:
      return (
        <span className="text-xs font-medium text-[#B7791F]">
          {lang === 'lo' ? 'ທົດລອງວຽກ' : 'Probation'}
        </span>
      );
    case EmployeeStatus.ON_LEAVE:
      return (
        <span className="text-xs font-medium text-[#0F7C80]">
          {lang === 'lo' ? 'ລາພັກ' : 'On Leave'}
        </span>
      );
    case EmployeeStatus.TERMINATED:
      return (
        <span className="text-xs font-medium text-slate-500">
          {lang === 'lo' ? 'ພົ້ນສະພາບ' : 'Separated'}
        </span>
      );
  }
}

export const EmployeesScreen: React.FC<EmployeesScreenProps> = ({
  lang,
  role,
  isTeamOnly = false,
  onSelectEmployee,
  onOpenOrgChart,
}) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<EmployeeStatus | 'ALL'>('ALL');
  const [deptFilter, setDeptFilter] = useState<string>('ALL');
  const [branchFilter, setBranchFilter] = useState<string>('ALL');
  const [visibleCount, setVisibleCount] = useState(6);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<ViewStateMode>('normal');
  const [loading, setLoading] = useState(true);

  const hasPermission =
    role === UserRole.HR_OFFICER || role === UserRole.MANAGER || role === UserRole.ADMIN;

  useEffect(() => {
    (async () => {
      setLoading(true);
      const list = await listEmployees(isTeamOnly ? UserRole.MANAGER : role);
      setEmployees(list);
      setLoading(false);
    })();
  }, [role, isTeamOnly]);

  if (!hasPermission) {
    return <NoPermissionState lang={lang} />;
  }

  const departmentOrder = new Map(ORGANIZATION_DEPARTMENTS.map((d, i) => [d.code, i]));
  const departmentMap = new Map<string, { code: string; nameLo: string; nameEn: string }>();
  employees.forEach((e) => {
    if (!departmentMap.has(e.departmentCode)) {
      departmentMap.set(e.departmentCode, {
        code: e.departmentCode,
        nameLo: e.departmentLo,
        nameEn: e.departmentEn,
      });
    }
  });
  const departments = Array.from(departmentMap.values()).sort(
    (a, b) => (departmentOrder.get(a.code) ?? 99) - (departmentOrder.get(b.code) ?? 99)
  );

  const filtered = employees.filter((e) => {
    if (statusFilter !== 'ALL' && e.status !== statusFilter) return false;
    if (deptFilter !== 'ALL' && e.departmentCode !== deptFilter) return false;
    if (branchFilter !== 'ALL' && e.branchCode !== branchFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        e.nameLo.toLowerCase().includes(q) ||
        e.nameEn.toLowerCase().includes(q) ||
        e.staffId.toLowerCase().includes(q) ||
        e.departmentLo.toLowerCase().includes(q) ||
        e.departmentEn.toLowerCase().includes(q) ||
        e.positionLo.toLowerCase().includes(q) ||
        (e.positionEn ?? '').toLowerCase().includes(q) ||
        (e.branchLo ?? '').toLowerCase().includes(q) ||
        (e.branchEn ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const visibleRows = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === visibleRows.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(visibleRows.map((e) => e.id));
    }
  };

  const handleExportCsv = () => {
    const headers = [
      t(lang, 'colStaffId'),
      t(lang, 'colName'),
      t(lang, 'colDepartment'),
      t(lang, 'colPosition'),
      t(lang, 'orgBranchLabel'),
      t(lang, 'colStatus'),
      t(lang, 'colNationalId'),
    ];
    const rows = filtered.map((e) => [
      e.staffId,
      lang === 'lo' ? e.nameLo : e.nameEn,
      lang === 'lo' ? e.departmentLo : e.departmentEn,
      lang === 'lo' ? e.positionLo : e.positionEn,
      lang === 'lo' ? (e.branchLo ?? '') : (e.branchEn ?? ''),
      e.status,
      maskNationalId(e.nationalId),
    ]);
    downloadCsv('employees-directory.csv', headers, rows);
  };

  const effectiveMode: ViewStateMode = loading
    ? 'loading'
    : viewMode !== 'normal'
      ? viewMode
      : filtered.length === 0
        ? 'empty'
        : 'normal';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0B2A4A] lao-prose">
            {isTeamOnly || role === UserRole.MANAGER
              ? t(lang, 'teamHeading')
              : t(lang, 'employeesHeading')}
          </h1>
          <p className="text-xs text-slate-500">
            {t(lang, 'moduleHr')} · {filtered.length} {lang === 'lo' ? 'ຄົນ' : 'employees'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DemoStateToolbar lang={lang} mode={viewMode} onChange={setViewMode} />
          {onOpenOrgChart && (
            <button
              type="button"
              onClick={onOpenOrgChart}
              className="px-3 py-2 text-xs font-medium rounded-md border border-[#0F7C80] text-[#0F7C80] bg-white hover:bg-[#0F7C80]/5 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Network className="w-3.5 h-3.5" />
              {t(lang, 'hrNavOrgChart')}
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="px-3.5 py-2 text-xs font-medium rounded-md bg-[#0F7C80] text-white hover:bg-[#0c6569] disabled:opacity-45 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            {t(lang, 'exportCsv')}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(lang, 'searchPlaceholder')}
            className="w-full border border-slate-300 rounded-md pl-9 pr-3 py-1.5 text-sm"
          />
        </div>
        <select
          aria-label={t(lang, 'filterStatus')}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as EmployeeStatus | 'ALL')}
          className="border border-slate-300 rounded-md px-3 py-1.5 text-sm bg-white"
        >
          <option value="ALL">{t(lang, 'filterStatus')}: {t(lang, 'allOption')}</option>
          <option value={EmployeeStatus.ACTIVE}>{lang === 'lo' ? 'ປະຈຳການ' : 'Active'}</option>
          <option value={EmployeeStatus.PROBATION}>{lang === 'lo' ? 'ທົດລອງວຽກ' : 'Probation'}</option>
          <option value={EmployeeStatus.ON_LEAVE}>{lang === 'lo' ? 'ລາພັກ' : 'On Leave'}</option>
          <option value={EmployeeStatus.TERMINATED}>{lang === 'lo' ? 'ພົ້ນສະພາບ' : 'Separated'}</option>
        </select>
        <select
          aria-label={t(lang, 'filterDepartment')}
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="border border-slate-300 rounded-md px-3 py-1.5 text-sm bg-white"
        >
          <option value="ALL">{t(lang, 'filterDepartment')}: {t(lang, 'allOption')}</option>
          {departments.map((d) => (
            <option key={d.code} value={d.code}>
              {d.code} · {lang === 'lo' ? d.nameLo : d.nameEn}
            </option>
          ))}
        </select>
        <select
          aria-label={t(lang, 'orgFilterBranch')}
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          className="border border-slate-300 rounded-md px-3 py-1.5 text-sm bg-white"
        >
          <option value="ALL">{t(lang, 'orgFilterBranch')}: {t(lang, 'allOption')}</option>
          {OFFICE_BRANCHES.map((b) => (
            <option key={b.code} value={b.code}>
              {lang === 'lo' ? b.nameLo : b.nameEn}
            </option>
          ))}
        </select>
      </div>

      {selectedIds.length > 0 && (
        <div className="bg-teal-50 border border-teal-200 text-teal-900 rounded-lg px-4 py-2.5 text-sm flex items-center justify-between gap-3">
          <span>
            <strong className="tabular-nums">{selectedIds.length}</strong> {t(lang, 'bulkActionPreview')}
          </span>
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            className="text-xs font-medium text-[#0F7C80] hover:underline"
          >
            {t(lang, 'cancel')}
          </button>
        </div>
      )}

      {effectiveMode === 'loading' && <LoadingState lang={lang} />}
      {effectiveMode === 'error' && <ErrorState lang={lang} onRetry={() => setViewMode('normal')} />}
      {effectiveMode === 'empty' && (
        <EmptyState
          lang={lang}
          actionLabel={t(lang, 'resetState')}
          onAction={() => {
            setViewMode('normal');
            setSearch('');
            setStatusFilter('ALL');
            setDeptFilter('ALL');
            setBranchFilter('ALL');
          }}
        />
      )}

      {effectiveMode === 'normal' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 w-10">
                    <input
                      type="checkbox"
                      aria-label="Select all"
                      checked={visibleRows.length > 0 && selectedIds.length === visibleRows.length}
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th className="px-4 py-2.5 font-semibold">{t(lang, 'colName')}</th>
                  <th className="px-4 py-2.5 font-semibold whitespace-nowrap">{t(lang, 'colStaffId')}</th>
                  <th className="px-4 py-2.5 font-semibold">{t(lang, 'colDepartment')}</th>
                  <th className="px-4 py-2.5 font-semibold">{t(lang, 'colPosition')}</th>
                  <th className="px-4 py-2.5 font-semibold">{t(lang, 'orgBranchLabel')}</th>
                  <th className="px-4 py-2.5 font-semibold whitespace-nowrap">{t(lang, 'colStatus')}</th>
                  <th className="px-4 py-2.5 font-semibold whitespace-nowrap">{t(lang, 'colNationalId')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleRows.map((emp) => (
                  <tr
                    key={emp.id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="px-3 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(emp.id)}
                        onChange={() => toggleSelect(emp.id)}
                        aria-label={emp.nameLo}
                      />
                    </td>
                    <td
                      className="px-4 py-3 cursor-pointer"
                      onClick={() => onSelectEmployee(emp.id)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#0B2A4A] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                          {getInitials(emp.nameEn)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[#0B2A4A] hover:text-[#0F7C80] lao-name">
                            {lang === 'lo' ? emp.nameLo : emp.nameEn}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono-num text-xs text-slate-700 whitespace-nowrap">
                      {emp.staffId}
                    </td>
                    <td className="px-4 py-3 text-slate-700 lao-prose">
                      {lang === 'lo' ? emp.departmentLo : emp.departmentEn}
                    </td>
                    <td className="px-4 py-3 text-slate-700 lao-prose">
                      {lang === 'lo' ? emp.positionLo : emp.positionEn}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 lao-prose">
                      {lang === 'lo' ? emp.branchLo : emp.branchEn}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {renderEmployeeStatus(emp.status, lang)}
                    </td>
                    <td className="px-4 py-3 font-mono-num text-xs text-slate-600 whitespace-nowrap">
                      {maskNationalId(emp.nationalId)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {hasMore && (
            <div className="p-3 border-t border-slate-100 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 6)}
                className="px-4 py-2 text-xs font-medium text-[#0F7C80] border border-[#0F7C80] rounded-md hover:bg-[#0F7C80]/5"
              >
                {t(lang, 'loadMore')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
