import React, { useEffect, useState } from 'react';
import { Calendar, Check, Plus, Settings2, Trash2 } from 'lucide-react';
import { t } from '../../i18n/dictionary';
import {
  getAdminAuditLog,
  getHrSettings,
  ROLE_USER_PROFILE,
  saveCustomHolidays,
  saveLeaveCarryOverRules,
} from '../../services/hr';
import {
  AdminAuditEntry,
  Language,
  LeaveCarryOverRules,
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
  const [newHolidayDate, setNewHolidayDate] = useState('2027-02-16');
  const [newHolidayNameLo, setNewHolidayNameLo] = useState('');
  const [newHolidayNameEn, setNewHolidayNameEn] = useState('');
  const [holidayError, setHolidayError] = useState<string | null>(null);
  const [holidaySaved, setHolidaySaved] = useState(false);

  const [carryOver, setCarryOver] = useState<LeaveCarryOverRules>({
    enabled: true,
    maxCarryOverDays: 5,
    expiryCutoffDate: '2027-03-31',
    requireManagerApproval: true,
    forfeitUnused: true,
    proRataForNewHires: false,
  });
  const [carryOverError, setCarryOverError] = useState<string | null>(null);
  const [carryOverSaved, setCarryOverSaved] = useState(false);

  const [auditLogs, setAuditLogs] = useState<AdminAuditEntry[]>([]);
  const [viewMode, setViewMode] = useState<ViewStateMode>('normal');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    const [settings, logs] = await Promise.all([getHrSettings(), getAdminAuditLog()]);
    setCustomHolidays(settings.customHolidays);
    setCarryOver(settings.leaveCarryOver);
    setAuditLogs(logs);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [section]);

  if (role !== UserRole.ADMIN) {
    return <NoPermissionState lang={lang} />;
  }

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    setHolidayError(null);
    if (!newHolidayDate || !newHolidayNameLo.trim()) {
      setHolidayError(t(lang, 'holidayRequiredError'));
      return;
    }
    const isFixed = FIXED_LAO_HOLIDAYS.some((h) => newHolidayDate.endsWith(h.monthDay));
    const isDup = customHolidays.some((h) => h.date === newHolidayDate);
    if (isFixed || isDup) {
      setHolidayError(t(lang, 'holidayDuplicateError'));
      return;
    }

    const updated = [
      ...customHolidays,
      {
        id: `lh-${Date.now()}`,
        date: newHolidayDate,
        nameLo: newHolidayNameLo.trim(),
        nameEn: newHolidayNameEn.trim() || newHolidayNameLo.trim(),
      },
    ].sort((a, b) => a.date.localeCompare(b.date));

    const saved = await saveCustomHolidays(updated, role);
    setCustomHolidays(saved);
    setAuditLogs(await getAdminAuditLog());
    setNewHolidayNameLo('');
    setNewHolidayNameEn('');
    setHolidaySaved(true);
    setTimeout(() => setHolidaySaved(false), 2200);
  };

  const handleRemoveHoliday = async (id: string) => {
    const next = customHolidays.filter((h) => h.id !== id);
    const saved = await saveCustomHolidays(next, role);
    setCustomHolidays(saved);
    setAuditLogs(await getAdminAuditLog());
    setHolidaySaved(true);
    setTimeout(() => setHolidaySaved(false), 2200);
  };

  const handleSaveCarryOver = async (e: React.FormEvent) => {
    e.preventDefault();
    setCarryOverError(null);
    try {
      const saved = await saveLeaveCarryOverRules(carryOver, role);
      setCarryOver(saved);
      setAuditLogs(await getAdminAuditLog());
      setCarryOverSaved(true);
      setTimeout(() => setCarryOverSaved(false), 2200);
    } catch {
      setCarryOverError(t(lang, 'maxDaysRangeError'));
    }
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
        <DemoStateToolbar lang={lang} mode={viewMode} onChange={setViewMode} />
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
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-semibold text-[#0B2A4A] flex items-center gap-2 lao-prose">
                  <Calendar className="w-4 h-4 text-[#0F7C80]" />
                  {t(lang, 'holidayScheduleTitle')}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 lao-prose">
                  {t(lang, 'holidayScheduleDesc')}
                </p>
              </div>
              {holidaySaved && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2E9E5B]">
                  <Check className="w-3.5 h-3.5" />
                  {t(lang, 'savedIndicator')}
                </span>
              )}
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
                          <td className="px-3 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveHoliday(h.id)}
                              className="p-1 text-slate-400 hover:text-[#C62828]"
                              aria-label={t(lang, 'remove')}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Add Custom Holiday Form */}
              <form
                onSubmit={handleAddHoliday}
                className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-1 items-end"
              >
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t(lang, 'holidayDateLabel')}
                  </label>
                  <input
                    type="date"
                    value={newHolidayDate}
                    onChange={(e) => {
                      setNewHolidayDate(e.target.value);
                      setHolidayError(null);
                    }}
                    className="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t(lang, 'holidayNameLoLabel')}
                  </label>
                  <input
                    type="text"
                    value={newHolidayNameLo}
                    onChange={(e) => {
                      setNewHolidayNameLo(e.target.value);
                      setHolidayError(null);
                    }}
                    placeholder={t(lang, 'holidayNameLoLabel')}
                    className="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t(lang, 'holidayNameEnLabel')}
                  </label>
                  <input
                    type="text"
                    value={newHolidayNameEn}
                    onChange={(e) => setNewHolidayNameEn(e.target.value)}
                    placeholder={t(lang, 'holidayNameEnLabel')}
                    className="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-md bg-[#0F7C80] text-white hover:bg-[#0c6569] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t(lang, 'addLunarHoliday')}
                </button>
              </form>
              {holidayError && <p className="text-xs text-[#C62828]">{holidayError}</p>}
            </div>
          </section>

          {/* 2. Annual Leave Carry-Over Rules */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-semibold text-[#0B2A4A] flex items-center gap-2 lao-prose">
                  <Settings2 className="w-4 h-4 text-[#0F7C80]" />
                  {t(lang, 'leaveCarryOverTitle')}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 lao-prose">
                  {t(lang, 'leaveCarryOverDesc')}
                </p>
              </div>
              {carryOverSaved && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2E9E5B]">
                  <Check className="w-3.5 h-3.5" />
                  {t(lang, 'savedIndicator')}
                </span>
              )}
            </div>

            <form onSubmit={handleSaveCarryOver} className="space-y-4 text-sm">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={carryOver.enabled}
                  onChange={(e) => setCarryOver({ ...carryOver, enabled: e.target.checked })}
                  className="rounded border-slate-300"
                />
                <span className="font-medium text-slate-800 lao-prose">
                  {t(lang, 'enableCarryOverLabel')}
                </span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t(lang, 'maxCarryOverDaysLabel')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    disabled={!carryOver.enabled}
                    value={carryOver.maxCarryOverDays}
                    onChange={(e) => {
                      setCarryOver({
                        ...carryOver,
                        maxCarryOverDays: parseInt(e.target.value || '0', 10),
                      });
                      setCarryOverError(null);
                    }}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm tabular-nums disabled:bg-slate-50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t(lang, 'carryOverExpiryLabel')}
                  </label>
                  <input
                    type="date"
                    disabled={!carryOver.enabled}
                    value={carryOver.expiryCutoffDate}
                    onChange={(e) =>
                      setCarryOver({ ...carryOver, expiryCutoffDate: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm disabled:bg-slate-50"
                  />
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {formatDateDDMMYYYY(carryOver.expiryCutoffDate, useBE)}
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2.5 cursor-pointer text-xs text-slate-700">
                  <input
                    type="checkbox"
                    disabled={!carryOver.enabled}
                    checked={carryOver.requireManagerApproval}
                    onChange={(e) =>
                      setCarryOver({ ...carryOver, requireManagerApproval: e.target.checked })
                    }
                  />
                  <span className="lao-prose">{t(lang, 'requireManagerApprovalLabel')}</span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer text-xs text-slate-700">
                  <input
                    type="checkbox"
                    disabled={!carryOver.enabled}
                    checked={carryOver.forfeitUnused}
                    onChange={(e) =>
                      setCarryOver({ ...carryOver, forfeitUnused: e.target.checked })
                    }
                  />
                  <span className="lao-prose">{t(lang, 'forfeitUnusedLabel')}</span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer text-xs text-slate-700">
                  <input
                    type="checkbox"
                    disabled={!carryOver.enabled}
                    checked={carryOver.proRataForNewHires}
                    onChange={(e) =>
                      setCarryOver({ ...carryOver, proRataForNewHires: e.target.checked })
                    }
                  />
                  <span className="lao-prose">{t(lang, 'proRataNewHireLabel')}</span>
                </label>
              </div>

              {carryOverError && <p className="text-xs text-[#C62828]">{carryOverError}</p>}

              <div className="pt-2">
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-md bg-[#0B2A4A] text-white hover:bg-[#09213a]"
                >
                  {t(lang, 'saveSettingsBtn')}
                </button>
              </div>
            </form>
          </section>

          {/* 3. Offline Debug Setting */}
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
    </div>
  );
};
