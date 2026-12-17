import React, { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, Mail, Network, Phone, ShieldAlert } from 'lucide-react';
import { t } from '../../i18n/dictionary';
import { getEmployeeById, ROLE_USER_PROFILE } from '../../services/hr';
import { Employee, Language, UserRole } from '../../types';
import {
  daysUntil,
  formatDateDDMMYYYY,
  formatKip,
  getInitials,
  maskNationalId,
} from '../../utils/format';
import { renderEmployeeStatus } from './EmployeesScreen';
import {
  DemoStateToolbar,
  ErrorState,
  LoadingState,
  NoPermissionState,
  ViewStateMode,
} from '../common/StateViews';

interface EmployeeProfileScreenProps {
  lang: Language;
  useBE: boolean;
  role: UserRole;
  employeeId: string;
  onBack?: () => void;
  onOpenOrgChart?: (empId: string) => void;
}

type ProfileTab =
  | 'general'
  | 'contract'
  | 'organization'
  | 'attendance'
  | 'payroll'
  | 'documents'
  | 'history';

export const EmployeeProfileScreen: React.FC<EmployeeProfileScreenProps> = ({
  lang,
  useBE,
  role,
  employeeId,
  onBack,
  onOpenOrgChart,
}) => {
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [manager, setManager] = useState<Employee | null>(null);
  const [activeTab, setActiveTab] = useState<ProfileTab>('general');
  const [viewMode, setViewMode] = useState<ViewStateMode>('normal');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const emp = await getEmployeeById(employeeId);
      setEmployee(emp);
      if (emp?.managerId) {
        const mgr = await getEmployeeById(emp.managerId);
        setManager(mgr);
      } else {
        setManager(null);
      }
      setLoading(false);
    })();
  }, [employeeId]);

  const canSeePayrollTab = role === UserRole.PAYROLL_OFFICER || role === UserRole.FINANCE;
  const isOwnProfile = ROLE_USER_PROFILE[role].employeeId === employeeId;
  const canSeeUnmaskedId =
    role === UserRole.HR_OFFICER || role === UserRole.ADMIN || isOwnProfile;

  const tabs: Array<{ id: ProfileTab; label: string }> = [
    { id: 'general', label: t(lang, 'tabGeneral') },
    { id: 'contract', label: t(lang, 'tabContract') },
    { id: 'organization', label: t(lang, 'tabOrganization') },
    { id: 'attendance', label: t(lang, 'tabAttendanceLeave') },
    { id: 'payroll', label: t(lang, 'tabPayroll') },
    { id: 'documents', label: t(lang, 'tabDocuments') },
    { id: 'history', label: t(lang, 'tabHistory') },
  ];

  const effectiveMode: ViewStateMode = loading ? 'loading' : viewMode;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-md bg-white hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t(lang, 'backToList')}
            </button>
          )}
          <h1 className="text-xl font-bold text-[#0B2A4A] lao-prose">
            {t(lang, 'profileHeading')}
          </h1>
        </div>
        <DemoStateToolbar lang={lang} mode={viewMode} onChange={setViewMode} />
      </div>

      {effectiveMode === 'loading' && <LoadingState lang={lang} />}
      {effectiveMode === 'error' && <ErrorState lang={lang} onRetry={() => setViewMode('normal')} />}

      {effectiveMode === 'normal' && employee && (
        <>
          {/* Profile Header */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-[#0F7C80] text-white text-lg font-bold flex items-center justify-center shrink-0">
                {getInitials(employee.nameEn)}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-lg font-bold text-[#0B2A4A] lao-name">
                    {lang === 'lo' ? employee.nameLo : employee.nameEn}
                  </h2>
                  {renderEmployeeStatus(employee.status, lang)}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                  <span className="font-mono-num font-semibold">{employee.staffId}</span>
                  <span aria-hidden="true">·</span>
                  <span>{lang === 'lo' ? employee.departmentLo : employee.departmentEn}</span>
                  <span aria-hidden="true">·</span>
                  <span>{lang === 'lo' ? employee.positionLo : employee.positionEn}</span>
                  <span aria-hidden="true">·</span>
                  <span>{lang === 'lo' ? employee.branchLo : employee.branchEn}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {t(lang, 'hireDateLabel')}: {formatDateDDMMYYYY(employee.hireDate, useBE)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="border-b border-slate-200 overflow-x-auto">
            <div className="flex gap-1 min-w-max">
              {tabs.map((tab) => {
                const isPayrollLocked = tab.id === 'payroll' && !canSeePayrollTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                      activeTab === tab.id
                        ? 'border-[#0F7C80] text-[#0F7C80]'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    } ${isPayrollLocked ? 'opacity-60' : ''}`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab Panels */}
          {activeTab === 'general' && (
            <div className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">{t(lang, 'colName')}</p>
                <p className="font-medium text-slate-900 lao-name">{employee.nameLo}</p>
                <p className="text-xs text-slate-500">{employee.nameEn}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{t(lang, 'colNationalId')}</p>
                <p className="font-mono-num font-medium text-slate-900">
                  {canSeeUnmaskedId ? employee.nationalId : maskNationalId(employee.nationalId)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-slate-400" />
                <span>{employee.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-slate-400" />
                <span className="font-mono-num">{employee.phone}</span>
              </div>
            </div>
          )}

          {activeTab === 'contract' && (
            <div className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">{t(lang, 'hireDateLabel')}</p>
                <p className="font-semibold tabular-nums">{formatDateDDMMYYYY(employee.hireDate, useBE)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{t(lang, 'contractEndLabel')}</p>
                <p className="font-semibold tabular-nums">{formatDateDDMMYYYY(employee.contractEndDate, useBE)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{t(lang, 'colStatus')}</p>
                <p className="mt-0.5">{renderEmployeeStatus(employee.status, lang)}</p>
              </div>
            </div>
          )}

          {activeTab === 'organization' && (
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-slate-500">{t(lang, 'colDepartment')}</p>
                  <p className="font-semibold text-[#0B2A4A]">
                    {lang === 'lo' ? employee.departmentLo : employee.departmentEn} ({employee.departmentCode})
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t(lang, 'colPosition')}</p>
                  <p className="font-medium">{lang === 'lo' ? employee.positionLo : employee.positionEn}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t(lang, 'orgBranchLabel')}</p>
                  <p className="font-medium text-slate-800 lao-prose">
                    {lang === 'lo' ? employee.branchLo : employee.branchEn}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t(lang, 'orgReportsToLabel')}</p>
                  <p className="font-medium text-[#0B2A4A] lao-name">
                    {manager
                      ? `${lang === 'lo' ? manager.nameLo : manager.nameEn} (${lang === 'lo' ? manager.positionLo : manager.positionEn})`
                      : t(lang, 'orgTopLevelRoot')}
                  </p>
                </div>
              </div>
              {onOpenOrgChart && (
                <div className="pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onOpenOrgChart(employee.id)}
                    className="px-3.5 py-2 text-xs font-medium rounded-md border border-[#0F7C80] text-[#0F7C80] hover:bg-[#0F7C80]/5 inline-flex items-center gap-1.5"
                  >
                    <Network className="w-3.5 h-3.5" />
                    <span>{t(lang, 'orgOpenInChart')}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'attendance' && (
            <div className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">{t(lang, 'annualLeave')}</p>
                <p className="text-lg font-bold text-[#0F7C80] tabular-nums">12 {t(lang, 'daysUnit')}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{t(lang, 'sickLeave')}</p>
                <p className="text-lg font-bold text-[#0B2A4A] tabular-nums">28 {t(lang, 'daysUnit')}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{t(lang, 'personalLeave')}</p>
                <p className="text-lg font-bold text-[#0B2A4A] tabular-nums">3 {t(lang, 'daysUnit')}</p>
              </div>
            </div>
          )}

          {activeTab === 'payroll' && (
            canSeePayrollTab ? (
              <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
                <div className="bg-amber-50 border border-amber-200 rounded px-3 py-2 text-xs text-amber-900">
                  {t(lang, 'payrollBannerTestRate')}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-slate-500">{t(lang, 'baseSalaryLabel')}</p>
                    <p className="font-semibold tabular-nums">{formatKip(employee.baseSalary)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">{t(lang, 'allowanceLabel')}</p>
                    <p className="font-semibold tabular-nums">{formatKip(employee.allowance)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">{t(lang, 'bankAccountLabel')}</p>
                    <p className="font-mono-num text-xs">
                      {employee.bankAccount ? `${employee.bankName} · ${employee.bankAccount}` : '—'}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <NoPermissionState lang={lang} />
            )
          )}

          {activeTab === 'documents' && (
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              {employee.documents.length === 0 ? (
                <p className="text-sm text-slate-500">{t(lang, 'emptyText')}</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {employee.documents.map((docItem) => {
                    const remaining = daysUntil(docItem.expiryDate);
                    const isExpired = remaining < 0;
                    const isExpiringSoon = remaining >= 0 && remaining <= 60;
                    return (
                      <div key={docItem.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-medium text-slate-900 lao-prose">
                            {lang === 'lo' ? docItem.nameLo : docItem.nameEn}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            {formatDateDDMMYYYY(docItem.expiryDate, useBE)}
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                            isExpired
                              ? 'text-[#C62828]'
                              : isExpiringSoon
                                ? 'text-[#B7791F]'
                                : 'text-[#2E9E5B]'
                          }`}
                        >
                          {(isExpired || isExpiringSoon) && <ShieldAlert className="w-3.5 h-3.5" />}
                          {isExpired
                            ? t(lang, 'expiredBadge')
                            : isExpiringSoon
                              ? `${t(lang, 'expirySoonBadge')} (${remaining}d)`
                              : t(lang, 'validBadge')}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              {employee.history.length === 0 ? (
                <p className="text-sm text-slate-500">{t(lang, 'emptyText')}</p>
              ) : (
                <ul className="space-y-4">
                  {employee.history.map((h) => (
                    <li key={h.id} className="flex items-start gap-3 text-sm">
                      <span className="font-mono-num text-xs text-slate-500 pt-0.5 whitespace-nowrap">
                        {formatDateDDMMYYYY(h.date, useBE)}
                      </span>
                      <div>
                        <p className="font-medium text-slate-900 lao-prose">
                          {lang === 'lo' ? h.actionLo : h.actionEn}
                        </p>
                        <p className="text-xs text-slate-500 lao-name">
                          {lang === 'lo' ? h.actorLo : h.actorEn}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
