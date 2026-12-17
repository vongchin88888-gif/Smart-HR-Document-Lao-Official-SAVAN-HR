import React, { useEffect, useState } from 'react';
import { Calendar, Check, Pencil, Plus, Settings2, X } from 'lucide-react';
import { t } from '../../i18n/dictionary';
import { saveCustomHolidays, saveLeaveCarryOverRules } from '../../services/hr';
import {
  Language,
  LeaveCarryOverRules,
  LunarHoliday,
  UserRole,
} from '../../types';
import { FIXED_LAO_HOLIDAYS, formatDateDDMMYYYY } from '../../utils/format';

export type HrSettingsModalTab = 'HOLIDAY' | 'CARRY_OVER';

interface HrSettingsModalProps {
  isOpen: boolean;
  lang: Language;
  useBE: boolean;
  role: UserRole;
  initialTab: HrSettingsModalTab;
  editingHoliday: LunarHoliday | null;
  customHolidays: LunarHoliday[];
  carryOverRules: LeaveCarryOverRules;
  onClose: () => void;
  onHolidaysSaved: (updated: LunarHoliday[]) => void;
  onCarryOverSaved: (updated: LeaveCarryOverRules) => void;
}

export const HrSettingsModal: React.FC<HrSettingsModalProps> = ({
  isOpen,
  lang,
  useBE,
  role,
  initialTab,
  editingHoliday,
  customHolidays,
  carryOverRules,
  onClose,
  onHolidaysSaved,
  onCarryOverSaved,
}) => {
  const [activeTab, setActiveTab] = useState<HrSettingsModalTab>(initialTab);

  // Holiday draft state
  const [holidayId, setHolidayId] = useState<string | null>(null);
  const [holidayDate, setHolidayDate] = useState('2027-02-16');
  const [holidayNameLo, setHolidayNameLo] = useState('');
  const [holidayNameEn, setHolidayNameEn] = useState('');
  const [holidayError, setHolidayError] = useState<string | null>(null);
  const [savingHoliday, setSavingHoliday] = useState(false);

  // Carry-over draft state
  const [draftRules, setDraftRules] = useState<LeaveCarryOverRules>(carryOverRules);
  const [carryOverError, setCarryOverError] = useState<string | null>(null);
  const [savingCarryOver, setSavingCarryOver] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setHolidayError(null);
    setCarryOverError(null);

    if (editingHoliday) {
      setHolidayId(editingHoliday.id);
      setHolidayDate(editingHoliday.date);
      setHolidayNameLo(editingHoliday.nameLo);
      setHolidayNameEn(editingHoliday.nameEn);
    } else {
      setHolidayId(null);
      setHolidayDate('2027-02-16');
      setHolidayNameLo('');
      setHolidayNameEn('');
    }

    setDraftRules({ ...carryOverRules });
  }, [isOpen, initialTab, editingHoliday, carryOverRules]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSaveHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    setHolidayError(null);

    if (!holidayDate || !holidayNameLo.trim()) {
      setHolidayError(t(lang, 'holidayRequiredError'));
      return;
    }

    const isFixed = FIXED_LAO_HOLIDAYS.some((fh) => holidayDate.endsWith(fh.monthDay));
    const isDuplicate = customHolidays.some(
      (h) => h.date === holidayDate && h.id !== holidayId
    );
    if (isFixed || isDuplicate) {
      setHolidayError(t(lang, 'holidayDuplicateError'));
      return;
    }

    setSavingHoliday(true);
    try {
      const nextEntry: LunarHoliday = {
        id: holidayId ?? `lh-${Date.now()}`,
        date: holidayDate,
        nameLo: holidayNameLo.trim(),
        nameEn: holidayNameEn.trim() || holidayNameLo.trim(),
      };

      const nextList = holidayId
        ? customHolidays.map((h) => (h.id === holidayId ? nextEntry : h))
        : [...customHolidays, nextEntry];

      nextList.sort((a, b) => a.date.localeCompare(b.date));
      const saved = await saveCustomHolidays(nextList, role);
      onHolidaysSaved(saved);
      onClose();
    } finally {
      setSavingHoliday(false);
    }
  };

  const handleSaveCarryOver = async (e: React.FormEvent) => {
    e.preventDefault();
    setCarryOverError(null);

    if (
      Number.isNaN(draftRules.maxCarryOverDays) ||
      draftRules.maxCarryOverDays < 0 ||
      draftRules.maxCarryOverDays > 30
    ) {
      setCarryOverError(t(lang, 'maxDaysRangeError'));
      return;
    }

    setSavingCarryOver(true);
    try {
      const saved = await saveLeaveCarryOverRules(draftRules, role);
      onCarryOverSaved(saved);
      onClose();
    } catch {
      setCarryOverError(t(lang, 'maxDaysRangeError'));
    } finally {
      setSavingCarryOver(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hr-settings-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-lg w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 sticky top-0 bg-white z-10">
          <div>
            <h2
              id="hr-settings-modal-title"
              className="text-base font-bold text-[#0B2A4A] lao-prose"
            >
              {t(lang, 'hrSettingsModalTitle')}
            </h2>
            <p className="text-xs text-slate-500 lao-prose mt-0.5">
              {activeTab === 'HOLIDAY'
                ? holidayId
                  ? t(lang, 'editHolidayTitle')
                  : t(lang, 'addLunarHoliday')
                : t(lang, 'leaveCarryOverTitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setActiveTab('HOLIDAY');
                setHolidayError(null);
              }}
              className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1.5 transition-colors ${
                activeTab === 'HOLIDAY'
                  ? 'bg-[#0F7C80] text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t(lang, 'holidayScheduleTitle')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('CARRY_OVER');
                setCarryOverError(null);
              }}
              className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1.5 transition-colors ${
                activeTab === 'CARRY_OVER'
                  ? 'bg-[#0F7C80] text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t(lang, 'leaveCarryOverTitle')}</span>
            </button>
          </div>
        </div>

        {/* Tab 1: Add / Edit Custom Lao Public Holiday */}
        {activeTab === 'HOLIDAY' && (
          <form onSubmit={handleSaveHoliday} className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-3 py-2">
              <span className="font-medium text-[#0B2A4A] inline-flex items-center gap-1.5">
                {holidayId ? <Pencil className="w-3.5 h-3.5 text-[#0F7C80]" /> : <Plus className="w-3.5 h-3.5 text-[#0F7C80]" />}
                <span>
                  {holidayId ? t(lang, 'editHolidayTitle') : t(lang, 'addLunarHoliday')}
                </span>
              </span>
              {holidayId && (
                <button
                  type="button"
                  onClick={() => {
                    setHolidayId(null);
                    setHolidayNameLo('');
                    setHolidayNameEn('');
                    setHolidayError(null);
                  }}
                  className="text-[#0F7C80] font-semibold hover:underline"
                >
                  + {t(lang, 'addLunarHoliday')}
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'holidayDateLabel')}
              </label>
              <input
                type="date"
                value={holidayDate}
                onChange={(e) => {
                  setHolidayDate(e.target.value);
                  setHolidayError(null);
                }}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm min-h-[42px]"
                required
              />
              <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                {formatDateDDMMYYYY(holidayDate, useBE)}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'holidayNameLoLabel')}
              </label>
              <input
                type="text"
                value={holidayNameLo}
                onChange={(e) => {
                  setHolidayNameLo(e.target.value);
                  setHolidayError(null);
                }}
                placeholder={t(lang, 'holidayNameLoLabel')}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm lao-prose min-h-[42px]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'holidayNameEnLabel')}
              </label>
              <input
                type="text"
                value={holidayNameEn}
                onChange={(e) => {
                  setHolidayNameEn(e.target.value);
                  setHolidayError(null);
                }}
                placeholder={t(lang, 'holidayNameEnLabel')}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm min-h-[42px]"
              />
            </div>

            {holidayError && (
              <div className="bg-red-50 border border-red-200 text-[#C62828] rounded-md px-3 py-2 text-xs font-medium lao-prose">
                {holidayError}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] px-4 py-2 text-xs font-semibold rounded-md border border-slate-300 text-slate-700 bg-white hover:bg-slate-50"
              >
                {t(lang, 'cancel')}
              </button>
              <button
                type="submit"
                disabled={savingHoliday}
                className="min-h-[42px] px-4 py-2 text-xs font-semibold rounded-md bg-[#0F7C80] text-white hover:bg-[#0c6569] disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>{t(lang, 'saveSettingsBtn')}</span>
              </button>
            </div>
          </form>
        )}

        {/* Tab 2: Edit Annual Leave Carry-Over Rules */}
        {activeTab === 'CARRY_OVER' && (
          <form onSubmit={handleSaveCarryOver} className="p-5 space-y-4 text-sm">
            <label className="flex items-center gap-2.5 cursor-pointer p-3 rounded-md border border-slate-200 bg-slate-50/70">
              <input
                type="checkbox"
                checked={draftRules.enabled}
                onChange={(e) =>
                  setDraftRules({ ...draftRules, enabled: e.target.checked })
                }
                className="rounded border-slate-300"
              />
              <span className="font-semibold text-[#0B2A4A] lao-prose">
                {t(lang, 'enableCarryOverLabel')}
              </span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t(lang, 'maxCarryOverDaysLabel')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  disabled={!draftRules.enabled}
                  value={draftRules.maxCarryOverDays}
                  onChange={(e) => {
                    setDraftRules({
                      ...draftRules,
                      maxCarryOverDays: parseInt(e.target.value || '0', 10),
                    });
                    setCarryOverError(null);
                  }}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm tabular-nums disabled:bg-slate-50 min-h-[42px]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t(lang, 'carryOverExpiryLabel')}
                </label>
                <input
                  type="date"
                  disabled={!draftRules.enabled}
                  value={draftRules.expiryCutoffDate}
                  onChange={(e) =>
                    setDraftRules({ ...draftRules, expiryCutoffDate: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm disabled:bg-slate-50 min-h-[42px]"
                />
                <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                  {formatDateDDMMYYYY(draftRules.expiryCutoffDate, useBE)}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="flex items-center gap-2.5 cursor-pointer text-xs text-slate-700">
                <input
                  type="checkbox"
                  disabled={!draftRules.enabled}
                  checked={draftRules.requireManagerApproval}
                  onChange={(e) =>
                    setDraftRules({
                      ...draftRules,
                      requireManagerApproval: e.target.checked,
                    })
                  }
                />
                <span className="lao-prose">{t(lang, 'requireManagerApprovalLabel')}</span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer text-xs text-slate-700">
                <input
                  type="checkbox"
                  disabled={!draftRules.enabled}
                  checked={draftRules.forfeitUnused}
                  onChange={(e) =>
                    setDraftRules({ ...draftRules, forfeitUnused: e.target.checked })
                  }
                />
                <span className="lao-prose">{t(lang, 'forfeitUnusedLabel')}</span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer text-xs text-slate-700">
                <input
                  type="checkbox"
                  disabled={!draftRules.enabled}
                  checked={draftRules.proRataForNewHires}
                  onChange={(e) =>
                    setDraftRules({
                      ...draftRules,
                      proRataForNewHires: e.target.checked,
                    })
                  }
                />
                <span className="lao-prose">{t(lang, 'proRataNewHireLabel')}</span>
              </label>
            </div>

            {carryOverError && (
              <div className="bg-red-50 border border-red-200 text-[#C62828] rounded-md px-3 py-2 text-xs font-medium lao-prose">
                {carryOverError}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] px-4 py-2 text-xs font-semibold rounded-md border border-slate-300 text-slate-700 bg-white hover:bg-slate-50"
              >
                {t(lang, 'cancel')}
              </button>
              <button
                type="submit"
                disabled={savingCarryOver}
                className="min-h-[42px] px-4 py-2 text-xs font-semibold rounded-md bg-[#0B2A4A] text-white hover:bg-[#09213a] disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>{t(lang, 'saveSettingsBtn')}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
