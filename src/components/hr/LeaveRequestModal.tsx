import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, X } from 'lucide-react';
import { t } from '../../i18n/dictionary';
import { listLunarHolidays } from '../../services/documents';
import { createLeaveRequest } from '../../services/hr';
import {
  EmployeeLeaveBalanceSummary,
  Language,
  LeaveCategory,
  LunarHoliday,
} from '../../types';
import { checkDateWarnings, formatDateDDMMYYYY } from '../../utils/format';

interface LeaveRequestModalProps {
  isOpen: boolean;
  lang: Language;
  useBE: boolean;
  employeeId: string;
  initialCategory?: LeaveCategory;
  leaveSummary: EmployeeLeaveBalanceSummary | null;
  onClose: () => void;
  onSubmitted: (category: LeaveCategory, days: number) => void;
}

function parseIsoDateLocal(iso: string): Date | null {
  const parts = iso.split('-');
  if (parts.length !== 3) return null;
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  const dt = new Date(y, m, d);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function toIsoLocal(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const LeaveRequestModal: React.FC<LeaveRequestModalProps> = ({
  isOpen,
  lang,
  useBE,
  employeeId,
  initialCategory = 'ANNUAL',
  leaveSummary,
  onClose,
  onSubmitted,
}) => {
  const [category, setCategory] = useState<LeaveCategory>(initialCategory);
  const [startDate, setStartDate] = useState<string>('2026-12-21');
  const [endDate, setEndDate] = useState<string>('2026-12-22');
  const [reason, setReason] = useState<string>('');
  const [lunarHolidays, setLunarHolidays] = useState<LunarHoliday[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setCategory(initialCategory);
    setError(null);
    (async () => {
      setLunarHolidays(await listLunarHolidays());
    })();
  }, [isOpen, initialCategory]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const balanceItems = leaveSummary?.items ?? [
    { type: 'ANNUAL' as const, remainingDays: 12, entitledDays: 15, usedDays: 3, pendingDays: 0, carryOverDays: 0 },
    { type: 'SICK' as const, remainingDays: 28, entitledDays: 30, usedDays: 2, pendingDays: 0, carryOverDays: 0 },
    { type: 'PERSONAL' as const, remainingDays: 3, entitledDays: 5, usedDays: 2, pendingDays: 0, carryOverDays: 0 },
  ];

  const activeBalance = balanceItems.find((b) => b.type === category) ?? balanceItems[0];

  const workingDaysCount = useMemo(() => {
    const start = parseIsoDateLocal(startDate);
    const end = parseIsoDateLocal(endDate);
    if (!start || !end || end < start) return 0;

    let count = 0;
    const cursor = new Date(start.getTime());
    let guard = 0;
    while (cursor <= end && guard < 90) {
      const iso = toIsoLocal(cursor);
      const warn = checkDateWarnings(iso, lunarHolidays);
      if (!warn) {
        count += 1;
      }
      cursor.setDate(cursor.getDate() + 1);
      guard += 1;
    }
    return count;
  }, [startDate, endDate, lunarHolidays]);

  const isDateOrderInvalid = Boolean(startDate && endDate && endDate < startDate);

  if (!isOpen) return null;

  const getCategoryLabel = (cat: LeaveCategory) => {
    if (cat === 'ANNUAL') return t(lang, 'annualLeave');
    if (cat === 'SICK') return t(lang, 'sickLeave');
    return t(lang, 'personalLeave');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isDateOrderInvalid || !startDate || !endDate) {
      setError(t(lang, 'leaveDateOrderError'));
      return;
    }
    if (workingDaysCount <= 0) {
      setError(t(lang, 'leaveNonWorkingDayWarning'));
      return;
    }
    if (workingDaysCount > activeBalance.remainingDays) {
      setError(t(lang, 'leaveInsufficientBalanceError'));
      return;
    }
    if (!reason.trim()) {
      setError(t(lang, 'requiredError'));
      return;
    }

    setSubmitting(true);
    try {
      const dateRangeDisplay = `${formatDateDDMMYYYY(startDate, useBE)} - ${formatDateDDMMYYYY(endDate, useBE)}`;
      const detailsLo = `${getCategoryLabel(category)} ${workingDaysCount} ວັນ (${dateRangeDisplay}): ${reason.trim()}`;
      const detailsEn = `${getCategoryLabel(category)} (${workingDaysCount}d, ${dateRangeDisplay}): ${reason.trim()}`;

      await createLeaveRequest({
        employeeId,
        leaveCategory: category,
        startDate,
        endDate,
        days: workingDaysCount,
        detailsLo,
        detailsEn,
      });

      setReason('');
      onSubmitted(category, workingDaysCount);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-leave-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-lg w-full max-w-lg overflow-hidden shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
          <div>
            <h2
              id="quick-leave-modal-title"
              className="text-base font-bold text-[#0B2A4A] lao-prose flex items-center gap-2"
            >
              <Calendar className="w-4 h-4 text-[#0F7C80] shrink-0" />
              <span>{t(lang, 'leaveModalTitle')}</span>
            </h2>
            <p className="text-xs text-slate-500 lao-prose mt-0.5">
              {t(lang, 'leaveModalSubtitle')}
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Leave Category Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              {t(lang, 'leaveTypeLabel')}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {balanceItems.map((item) => {
                const selected = item.type === category;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => {
                      setCategory(item.type);
                      setError(null);
                    }}
                    className={`text-left p-3 rounded-md border transition-colors min-h-[60px] ${
                      selected
                        ? 'border-[#0F7C80] bg-teal-50/60 ring-1 ring-[#0F7C80]/30'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <p
                      className={`text-xs font-semibold lao-prose ${
                        selected ? 'text-[#0F7C80]' : 'text-[#0B2A4A]'
                      }`}
                    >
                      {getCategoryLabel(item.type)}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums mt-1">
                      {t(lang, 'leaveAvailableLabel')}:{' '}
                      <strong className="text-slate-800">
                        {item.remainingDays} {t(lang, 'daysUnit')}
                      </strong>
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'leaveStartDateLabel')}
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setStartDate(val);
                  if (endDate && val > endDate) {
                    setEndDate(val);
                  }
                  setError(null);
                }}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm min-h-[42px]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, 'leaveEndDateLabel')}
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setError(null);
                }}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm min-h-[42px]"
                required
              />
            </div>
          </div>

          {/* Computed Working Days Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-md border border-slate-200 bg-slate-50 text-xs">
            <span className="text-slate-600 lao-prose">{t(lang, 'leaveDurationLabel')}</span>
            <span
              className={`font-bold tabular-nums ${
                workingDaysCount > activeBalance.remainingDays || workingDaysCount === 0
                  ? 'text-[#C62828]'
                  : 'text-[#0F7C80]'
              }`}
            >
              {workingDaysCount} {t(lang, 'daysUnit')} / {activeBalance.remainingDays}{' '}
              {t(lang, 'daysUnit')}
            </span>
          </div>

          {/* Reason */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t(lang, 'leaveReasonLabel')}
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError(null);
              }}
              placeholder={t(lang, 'leaveReasonPlaceholder')}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm lao-prose"
              required
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-[#C62828] rounded-md px-3 py-2 text-xs font-medium lao-prose">
              {error}
            </div>
          )}

          {/* Footer Actions */}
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
              disabled={submitting}
              className="min-h-[42px] px-4 py-2 text-xs font-semibold rounded-md bg-[#0F7C80] text-white hover:bg-[#0c6569] disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{t(lang, 'requestLeaveButton')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
