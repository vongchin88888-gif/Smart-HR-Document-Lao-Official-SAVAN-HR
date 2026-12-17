import React, { useEffect, useState } from 'react';
import { Calendar, Check, Palmtree, Pencil, Plus, Settings2, Trash2 } from 'lucide-react';
import { t } from '../../i18n/dictionary';
import {
  getAdminAuditLog,
  getHrSettings,
  removeLeaveType,
  ROLE_USER_PROFILE,
  saveCustomHolidays,
} from '../../services/hr';
import { HrSettingsModal, HrSettingsModalTab } from './HrSettingsModal';
import { LeaveTypeBadgeIcon } from './LeaveTypeDropdown';
import {
  AdminAuditEntry,
  Language,
  LeaveCarryOverRules,
  LeaveTypeDefinition,
  LunarHoliday,
  UserRole,
} from '../../types';
import { FIXED_LAO_HOLIDAYS, formatDateDDMMYYYY } from '../../utils/format';
import {
  DemoStateToolbar,
  ErrorState,
  LoadingState,
  NoPermissionState,
  ViewStateMode,
} from '../common/StateViews';

interface AdminScreenProps {
  lang: Language;
  useBE: boolean;
  role: UserRole;
  section: 'admin_users' | 'admin_audit' | 'admin_settings';
  isOffline: boolean;
  onToggleOffline: () => void;
}

export const AdminScreen: React.FC<AdminScreenProps> = ({
  lang,
  useBE,
  role,
  section,
  isOffline,
  onToggleOffline,
}) => {
  const [customHolidays, setCustomHolidays] = useState<LunarHoliday[]>([]);
  const [holidaySaved, setHolidaySaved] = useState(false);

  const [carryOver, setCarryOver] = useState<LeaveCarryOverRules>({
    enabled: true,
    maxCarryOverDays: 5,
    expiryCutoffDate: '2027-03-31',
    requireManagerApproval: true,
    forfeitUnused: true,
    proRataForNewHires: false,
  });
  const [carryOverSaved, setCarryOverSaved] = useState(false);

  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeDefinition[]>([]);
  const [leaveTypeSaved, setLeaveTypeSaved] = useState(false);

  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [settingsModalTab, setSettingsModalTab] = useState<HrSettingsModalTab>('HOLIDAY');
  const [editingHoliday, setEditingHoliday] = useState<LunarHoliday | null>(null);
  const [editingLeaveType, setEditingLeaveType] = useState<LeaveTypeDefinition | null>(null);

  const [auditLogs, setAuditLogs] = useState<AdminAuditEntry[]>([]);
  const [viewMode, setViewMode] = useState<ViewStateMode>('normal');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    const [settings, logs] = await Promise.all([getHrSettings(), getAdminAuditLog()]);
    setCustomHolidays(settings.customHolidays);
    setCarryOver(settings.leaveCarryOver);
    setLeaveTypes(settings.leaveTypes);
    setAuditLogs(logs);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [section]);

  if (role !== UserRole.ADMIN) {
    return <NoPermissionState lang={lang} />;
  }

  const openHolidayAddModal = () => {
    setEditingHoliday(null);
    setEditingLeaveType(null);
    setSettingsModalTab('HOLIDAY');
    setSettingsModalOpen(true);
  };

  const openHolidayEditModal = (holiday: LunarHoliday) => {
    setEditingHoliday(holiday);
    setEditingLeaveType(null);
    setSettingsModalTab('HOLIDAY');
    setSettingsModalOpen(true);
  };

  const openCarryOverModal = () => {
    setEditingHoliday(null);
    setEditingLeaveType(null);
    setSettingsModalTab('CARRY_OVER');
    setSettingsModalOpen(true);
  };

  const openLeaveTypeAddModal = () => {
    setEditingHoliday(null);
    setEditingLeaveType(null);
    setSettingsModalTab('LEAVE_TYPES');
    setSettingsModalOpen(true);
  };

  const openLeaveTypeEditModal = (lt: LeaveTypeDefinition) => {
    setEditingHoliday(null);
    setEditingLeaveType(lt);
    setSettingsModalTab('LEAVE_TYPES');
    setSettingsModalOpen(true);
  };

  const handleRemoveHoliday = async (id: string) => {
    const next = customHolidays.filter((h) => h.id !== id);
    const saved = await saveCustomHolidays(next, role);
    setCustomHolidays(saved);
    setAuditLogs(await getAdminAuditLog());
    setHolidaySaved(true);
    setTimeout(() => setHolidaySaved(false), 2200);
  };

  const handleHolidaysSaved = async (updated: LunarHoliday[]) => {
    setCustomHolidays(updated);
    setAuditLogs(await getAdminAuditLog());
    setHolidaySaved(true);
    setTimeout(() => setHolidaySaved(false), 2200);
  };

  const handleCarryOverSaved = async (updated: LeaveCarryOverRules) => {
    setCarryOver(updated);
    setAuditLogs(await getAdminAuditLog());
    setCarryOverSaved(true);
    setTimeout(() => setCarryOverSaved(false), 2200);
  };

  const handleLeaveTypesSaved = async (updated: LeaveTypeDefinition[]) => {
    setLeaveTypes(updated);
    setAuditLogs(await getAdminAuditLog());
    setLeaveTypeSaved(true);
    setTimeout(() => setLeaveTypeSaved(false), 2200);
  };

  const handleRemoveLeaveType = async (code: string) => {
    const updated = await removeLeaveType(code, role);
    setLeaveTypes(updated);
    setAuditLogs(await getAdminAuditLog());
    setLeaveTypeSaved(true);
    setTimeout(() => setLeaveTypeSaved(false), 2200);
  };

  const effectiveMode: ViewStateMode = loading ? 'loading' : viewMode;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-[#0B2A4A] lao-prose">
          {section === 'admin_users'
            ? t(lang, 'hrNavAdminUsers')
            : section === 'admin_audit'
              ? t(lang, 'hrNavAdminAudit')
              : t(lang, 'adminSettingsTitle')}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          {section === 'admin_settings' && (
            <button
              type="button"
              onClick={openHolidayAddModal}
              className="px-3.5 py-2 text-xs font-semibold rounded-md bg-[#0F7C80] text-white hover:bg-[#0c6569] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>{t(lang, 'configureSettingsModalBtn')}</span>
            </button>
          )}
          <DemoStateToolbar lang={lang} mode={viewMode} onChange={setViewMode} />
        </div>
      </div>

      {effectiveMode === 'loading' && <LoadingState lang={lang} />}
      {effectiveMode === 'error' && <ErrorState lang={lang} onRetry={() => setViewMode('normal')} />}

      {effectiveMode === 'normal' && section === 'admin_users' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5">{t(lang, 'colName')}</th>
                <th className="px-4 py-2.5">{t(lang, 'roleLabel')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.entries(ROLE_USER_PROFILE).map(([roleKey, info]) => (
                <tr key={roleKey}>
                  <td className="px-4 py-3 lao-name">
                    {lang === 'lo' ? info.nameLo : info.nameEn}
                  </td>
                  <td className="px-4 py-3 font-mono-num text-xs text-[#0F7C80]">{roleKey}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {effectiveMode === 'normal' && section === 'admin_audit' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5">{t(lang, 'colTime')}</th>
                  <th className="px-4 py-2.5">{t(lang, 'colActor')}</th>
                  <th className="px-4 py-2.5">{t(lang, 'colAction')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-4 py-2.5 font-mono-num text-slate-500 whitespace-nowrap">
                      {entry.timestamp}
                    </td>
                    <td className="px-4 py-2.5 lao-name">
                      {lang === 'lo' ? entry.actorLo : entry.actorEn}
                    </td>
                    <td className="px-4 py-2.5 lao-prose text-slate-800">
                      {lang === 'lo' ? entry.actionLo : entry.actionEn}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {effectiveMode === 'normal' && section === 'admin_settings' && (
        <div className="space-y-6">
          {/* 1. Custom Lao Public Holiday Schedule */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-semibold text-[#0B2A4A] flex items-center gap-2 lao-prose">
                  <Calendar className="w-4 h-4 text-[#0F7C80]" />
                  {t(lang, 'holidayScheduleTitle')}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 lao-prose">
                  {t(lang, 'holidayScheduleDesc')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {holidaySaved && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2E9E5B]">
                    <Check className="w-3.5 h-3.5" />
                    {t(lang, 'savedIndicator')}
                  </span>
                )}
                <button
                  type="button"
                  onClick={openHolidayAddModal}
                  className="px-3 py-1.5 text-xs font-semibold rounded-md bg-[#0F7C80] text-white hover:bg-[#0c6569] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t(lang, 'addLunarHoliday')}</span>
                </button>
              </div>
            </div>

            {/* Fixed Statutory Lao Holidays (read-only reference) */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-600">
                {t(lang, 'fixedStatutoryHolidaysTitle')}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {FIXED_LAO_HOLIDAYS.map((fh) => (
                  <div
                    key={fh.monthDay}
                    className="border border-slate-200 bg-slate-50 rounded-md px-3 py-2 text-xs flex items-center justify-between gap-2"
                  >
                    <span className="text-slate-800 lao-prose">
                      {lang === 'lo' ? fh.nameLo : fh.nameEn}
                    </span>
                    <span className="font-mono-num text-slate-500 whitespace-nowrap">
                      {formatDateDDMMYYYY(`2026-${fh.monthDay}`, useBE)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Custom / Lunar Holidays Table */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-600">
                {t(lang, 'customHolidaysTableTitle')}
              </h3>
              <div className="overflow-x-auto border border-slate-200 rounded-md">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2 whitespace-nowrap">{t(lang, 'holidayDateLabel')}</th>
                      <th className="px-3 py-2">{t(lang, 'holidayNameLoLabel')}</th>
                      <th className="px-3 py-2">{t(lang, 'holidayNameEnLabel')}</th>
                      <th className="px-3 py-2 text-right">{t(lang, 'actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {customHolidays.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-3 py-4 text-center text-xs text-slate-500">
                          {t(lang, 'emptyText')}
                        </td>
                      </tr>
                    ) : (
                      customHolidays.map((h) => (
                        <tr key={h.id}>
                          <td className="px-3 py-2.5 font-mono-num text-xs text-slate-700 whitespace-nowrap">
                            {formatDateDDMMYYYY(h.date, useBE)}
                          </td>
                          <td className="px-3 py-2.5 text-slate-900 lao-prose">{h.nameLo}</td>
                          <td className="px-3 py-2.5 text-slate-700">{h.nameEn}</td>
                          <td className="px-3 py-2.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openHolidayEditModal(h)}
                                className="p-1.5 rounded text-slate-500 hover:text-[#0F7C80] hover:bg-slate-100"
                                aria-label={t(lang, 'editLabel')}
                                title={t(lang, 'editLabel')}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveHoliday(h.id)}
                                className="p-1.5 rounded text-slate-400 hover:text-[#C62828] hover:bg-red-50"
                                aria-label={t(lang, 'remove')}
                                title={t(lang, 'remove')}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* 2. Annual Leave Carry-Over Rules Summary + Modal Trigger */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-semibold text-[#0B2A4A] flex items-center gap-2 lao-prose">
                  <Settings2 className="w-4 h-4 text-[#0F7C80]" />
                  {t(lang, 'leaveCarryOverTitle')}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 lao-prose">
                  {t(lang, 'leaveCarryOverDesc')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {carryOverSaved && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2E9E5B]">
                    <Check className="w-3.5 h-3.5" />
                    {t(lang, 'savedIndicator')}
                  </span>
                )}
                <button
                  type="button"
                  onClick={openCarryOverModal}
                  className="px-3 py-1.5 text-xs font-semibold rounded-md border border-[#0B2A4A] text-[#0B2A4A] bg-white hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#0F7C80]" />
                  <span>{t(lang, 'editCarryOverBtn')}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
              <div className="border border-slate-200 rounded-md p-3 bg-slate-50/60">
                <p className="text-xs text-slate-500 lao-prose">{t(lang, 'enableCarryOverLabel')}</p>
                <p
                  className={`font-semibold mt-1 ${
                    carryOver.enabled ? 'text-[#2E9E5B]' : 'text-slate-500'
                  }`}
                >
                  {carryOver.enabled ? t(lang, 'enabledLabel') : t(lang, 'disabledLabel')}
                </p>
              </div>
              <div className="border border-slate-200 rounded-md p-3 bg-slate-50/60">
                <p className="text-xs text-slate-500 lao-prose">{t(lang, 'maxCarryOverDaysLabel')}</p>
                <p className="font-bold text-[#0B2A4A] tabular-nums mt-1">
                  {carryOver.maxCarryOverDays} {t(lang, 'daysUnit')}
                </p>
              </div>
              <div className="border border-slate-200 rounded-md p-3 bg-slate-50/60">
                <p className="text-xs text-slate-500 lao-prose">{t(lang, 'carryOverExpiryLabel')}</p>
                <p className="font-semibold text-[#0F7C80] font-mono-num mt-1">
                  {formatDateDDMMYYYY(carryOver.expiryCutoffDate, useBE)}
                </p>
              </div>
              <div className="border border-slate-200 rounded-md p-3 bg-slate-50/60">
                <p className="text-xs text-slate-500 lao-prose">{t(lang, 'requireManagerApprovalLabel')}</p>
                <p className="font-semibold text-slate-800 mt-1">
                  {carryOver.requireManagerApproval ? t(lang, 'yesLabel') : t(lang, 'noLabel')}
                </p>
              </div>
              <div className="border border-slate-200 rounded-md p-3 bg-slate-50/60">
                <p className="text-xs text-slate-500 lao-prose">{t(lang, 'forfeitUnusedLabel')}</p>
                <p className="font-semibold text-slate-800 mt-1">
                  {carryOver.forfeitUnused ? t(lang, 'yesLabel') : t(lang, 'noLabel')}
                </p>
              </div>
              <div className="border border-slate-200 rounded-md p-3 bg-slate-50/60">
                <p className="text-xs text-slate-500 lao-prose">{t(lang, 'proRataNewHireLabel')}</p>
                <p className="font-semibold text-slate-800 mt-1">
                  {carryOver.proRataForNewHires ? t(lang, 'yesLabel') : t(lang, 'noLabel')}
                </p>
              </div>
            </div>
          </section>

          {/* 3. Leave Types & Annual Quotas (Extensible) */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-semibold text-[#0B2A4A] flex items-center gap-2 lao-prose">
                  <Palmtree className="w-4 h-4 text-[#0F7C80]" />
                  {t(lang, 'leaveTypesSettingsTitle')}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 lao-prose">
                  {t(lang, 'leaveTypesSettingsDesc')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {leaveTypeSaved && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2E9E5B]">
                    <Check className="w-3.5 h-3.5" />
                    {t(lang, 'savedIndicator')}
                  </span>
                )}
                <button
                  type="button"
                  onClick={openLeaveTypeAddModal}
                  className="px-3 py-1.5 text-xs font-semibold rounded-md bg-[#0F7C80] text-white hover:bg-[#0c6569] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t(lang, 'addLeaveTypeBtn')}</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-md">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2">{t(lang, 'leaveTypeLabel')}</th>
                    <th className="px-3 py-2">{t(lang, 'legalReferenceCol')}</th>
                    <th className="px-3 py-2">{t(lang, 'leaveTypePaidLabel')}</th>
                    <th className="px-3 py-2 text-right">{t(lang, 'leaveTypeQuotaLabel')}</th>
                    <th className="px-3 py-2 text-right">{t(lang, 'actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leaveTypes.map((lt) => (
                    <tr key={lt.code}>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <LeaveTypeBadgeIcon iconKey={lt.iconKey} size="sm" />
                          <div>
                            <p className="text-sm font-medium text-[#0B2A4A] lao-prose">
                              {lang === 'lo' ? lt.nameLo : lt.nameEn}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              <span className="font-mono-num">{lt.code}</span> ·{' '}
                              {lang === 'lo' ? lt.nameEn : lt.nameLo}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-xs">
                        <p className="font-medium text-slate-700 lao-prose">
                          {(lang === 'lo' ? lt.legalRefLo : lt.legalRefEn) || '—'}
                        </p>
                        {(lang === 'lo' ? lt.legalNoteLo : lt.legalNoteEn) && (
                          <p className="text-[11px] text-slate-500 lao-prose mt-0.5 max-w-xs">
                            {lang === 'lo' ? lt.legalNoteLo : lt.legalNoteEn}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-xs whitespace-nowrap">
                        <span
                          className={
                            lt.paid ? 'text-[#2E9E5B] font-medium' : 'text-[#B7791F] font-medium'
                          }
                        >
                          {lt.paid ? t(lang, 'paidLeaveLabel') : t(lang, 'unpaidLeaveLabel')}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono-num text-xs font-semibold text-[#0B2A4A] whitespace-nowrap">
                        {lt.defaultQuotaDays} {t(lang, 'daysUnit')}
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openLeaveTypeEditModal(lt)}
                            className="p-1.5 rounded text-slate-500 hover:text-[#0F7C80] hover:bg-slate-100"
                            aria-label={t(lang, 'editLabel')}
                            title={t(lang, 'editLabel')}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {!lt.isSystem && (
                            <button
                              type="button"
                              onClick={() => handleRemoveLeaveType(lt.code)}
                              className="p-1.5 rounded text-slate-400 hover:text-[#C62828] hover:bg-red-50"
                              aria-label={t(lang, 'remove')}
                              title={t(lang, 'remove')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 4. Offline Debug Setting */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 text-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-[#0B2A4A]">{t(lang, 'offlineDebugLabel')}</p>
                <p className="text-xs text-slate-500">{t(lang, 'pendingSyncBadge')}</p>
              </div>
              <button
                type="button"
                onClick={onToggleOffline}
                className={`px-4 py-2 rounded-md text-xs font-semibold ${
                  isOffline ? 'bg-[#B7791F] text-white' : 'bg-slate-100 text-slate-800'
                }`}
              >
                {isOffline ? t(lang, 'offlineOn') : t(lang, 'offlineOff')}
              </button>
            </div>
          </section>
        </div>
      )}
      <HrSettingsModal
        isOpen={settingsModalOpen}
        lang={lang}
        useBE={useBE}
        role={role}
        initialTab={settingsModalTab}
        editingHoliday={editingHoliday}
        editingLeaveType={editingLeaveType}
        customHolidays={customHolidays}
        carryOverRules={carryOver}
        onClose={() => setSettingsModalOpen(false)}
        onHolidaysSaved={handleHolidaysSaved}
        onCarryOverSaved={handleCarryOverSaved}
        onLeaveTypesSaved={handleLeaveTypesSaved}
      />
    </div>
  );
};
