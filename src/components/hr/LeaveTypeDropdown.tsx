import React, { useEffect, useRef, useState } from 'react';
import {
  Baby,
  Briefcase,
  Calendar,
  CalendarOff,
  Check,
  ChevronDown,
  Heart,
  HeartPulse,
  Palmtree,
  Plus,
  Sparkles,
} from 'lucide-react';
import { t } from '../../i18n/dictionary';
import { saveLeaveType } from '../../services/hr';
import { Language, LeaveBalanceItem, LeaveCategory, LeaveIconKey } from '../../types';

interface LeaveTypeDropdownProps {
  lang: Language;
  value: LeaveCategory;
  items: LeaveBalanceItem[];
  onChange: (category: LeaveCategory) => void;
  onLeaveTypeAdded?: (newCode: string) => Promise<void> | void;
  allowCustomAdd?: boolean;
  id?: string;
}

export const LEAVE_ICON_REGISTRY: Record<
  LeaveIconKey,
  {
    Icon: React.ComponentType<{ className?: string }>;
    iconClass: string;
    boxClass: string;
  }
> = {
  PALMTREE: {
    Icon: Palmtree,
    iconClass: 'text-[#0F7C80]',
    boxClass: 'bg-teal-50 border border-teal-200/80',
  },
  HEART_PULSE: {
    Icon: HeartPulse,
    iconClass: 'text-[#0B2A4A]',
    boxClass: 'bg-slate-100 border border-slate-200',
  },
  BRIEFCASE: {
    Icon: Briefcase,
    iconClass: 'text-[#B7791F]',
    boxClass: 'bg-amber-50 border border-amber-200/80',
  },
  BABY: {
    Icon: Baby,
    iconClass: 'text-[#0F7C80]',
    boxClass: 'bg-cyan-50 border border-cyan-200/80',
  },
  HEART: {
    Icon: Heart,
    iconClass: 'text-rose-600',
    boxClass: 'bg-rose-50 border border-rose-200/80',
  },
  SPARKLES: {
    Icon: Sparkles,
    iconClass: 'text-[#B7791F]',
    boxClass: 'bg-amber-50 border border-amber-200/80',
  },
  CALENDAR_OFF: {
    Icon: CalendarOff,
    iconClass: 'text-slate-600',
    boxClass: 'bg-slate-100 border border-slate-300/80',
  },
  CALENDAR: {
    Icon: Calendar,
    iconClass: 'text-[#0F7C80]',
    boxClass: 'bg-teal-50 border border-teal-200/80',
  },
};

export const LEAVE_ICON_CHOICES: LeaveIconKey[] = [
  'CALENDAR',
  'PALMTREE',
  'HEART_PULSE',
  'BRIEFCASE',
  'BABY',
  'HEART',
  'SPARKLES',
  'CALENDAR_OFF',
];

export function resolveLeaveIconKey(item?: Partial<LeaveBalanceItem>): LeaveIconKey {
  if (item?.iconKey && LEAVE_ICON_REGISTRY[item.iconKey]) return item.iconKey;
  switch (item?.type) {
    case 'ANNUAL':
      return 'PALMTREE';
    case 'SICK':
    case 'BEREAVEMENT':
      return 'HEART_PULSE';
    case 'PERSONAL':
      return 'BRIEFCASE';
    case 'MATERNITY':
    case 'PATERNITY':
      return 'BABY';
    case 'MARRIAGE':
      return 'HEART';
    case 'ORDINATION':
      return 'SPARKLES';
    case 'UNPAID':
      return 'CALENDAR_OFF';
    default:
      return 'CALENDAR';
  }
}

export function resolveLeaveTypeName(
  lang: Language,
  cat: LeaveCategory,
  item?: Partial<LeaveBalanceItem>
): string {
  if (item?.nameLo || item?.nameEn) {
    return (lang === 'lo' ? item.nameLo : item.nameEn) || item.nameLo || item.nameEn || cat;
  }
  switch (cat) {
    case 'ANNUAL':
      return t(lang, 'annualLeave');
    case 'SICK':
      return t(lang, 'sickLeave');
    case 'PERSONAL':
      return t(lang, 'personalLeave');
    case 'MATERNITY':
      return t(lang, 'maternityLeave');
    case 'PATERNITY':
      return t(lang, 'paternityLeave');
    case 'MARRIAGE':
      return t(lang, 'marriageLeave');
    case 'BEREAVEMENT':
      return t(lang, 'bereavementLeave');
    case 'ORDINATION':
      return t(lang, 'ordinationLeave');
    case 'UNPAID':
      return t(lang, 'unpaidLeave');
    default:
      return cat;
  }
}

export const LeaveTypeBadgeIcon: React.FC<{
  iconKey: LeaveIconKey;
  size?: 'sm' | 'md';
}> = ({ iconKey, size = 'md' }) => {
  const meta = LEAVE_ICON_REGISTRY[iconKey] ?? LEAVE_ICON_REGISTRY.CALENDAR;
  const IconComp = meta.Icon;
  const boxDim = size === 'sm' ? 'w-6 h-6' : 'w-7 h-7';
  const iconDim = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

  return (
    <span
      className={`${boxDim} rounded-md flex items-center justify-center shrink-0 ${meta.boxClass}`}
      aria-hidden="true"
    >
      <IconComp className={`${iconDim} ${meta.iconClass}`} />
    </span>
  );
};

export const LeaveTypeDropdown: React.FC<LeaveTypeDropdownProps> = ({
  lang,
  value,
  items,
  onChange,
  onLeaveTypeAdded,
  allowCustomAdd = true,
  id = 'leave-type-dropdown',
}) => {
  const [open, setOpen] = useState(false);
  const [addingCustom, setAddingCustom] = useState(false);
  const [customNameLo, setCustomNameLo] = useState('');
  const [customNameEn, setCustomNameEn] = useState('');
  const [customQuota, setCustomQuota] = useState(5);
  const [customPaid, setCustomPaid] = useState(true);
  const [customIcon, setCustomIcon] = useState<LeaveIconKey>('CALENDAR');
  const [customError, setCustomError] = useState<string | null>(null);
  const [savingCustom, setSavingCustom] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open && !addingCustom) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (addingCustom) {
          setAddingCustom(false);
          setCustomError(null);
        } else {
          setOpen(false);
        }
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open, addingCustom]);

  const activeItem = items.find((b) => b.type === value) ?? items[0];
  const activeIconKey = resolveLeaveIconKey(activeItem ?? { type: value });

  const handleCreateCustomType = async () => {
    setCustomError(null);
    if (!customNameLo.trim()) {
      setCustomError(t(lang, 'requiredError'));
      return;
    }
    if (Number.isNaN(customQuota) || customQuota < 1 || customQuota > 365) {
      setCustomError(t(lang, 'leaveTypeQuotaError'));
      return;
    }

    setSavingCustom(true);
    try {
      const updated = await saveLeaveType({
        nameLo: customNameLo.trim(),
        nameEn: customNameEn.trim() || customNameLo.trim(),
        defaultQuotaDays: customQuota,
        paid: customPaid,
        iconKey: customIcon,
      });
      const created = updated[updated.length - 1];
      if (onLeaveTypeAdded && created) {
        await onLeaveTypeAdded(created.code);
      }
      if (created) {
        onChange(created.code);
      }
      setCustomNameLo('');
      setCustomNameEn('');
      setCustomQuota(5);
      setCustomPaid(true);
      setCustomIcon('CALENDAR');
      setAddingCustom(false);
      setOpen(false);
    } catch (err) {
      if (err instanceof Error && err.message === 'LEAVE_TYPE_DUPLICATE') {
        setCustomError(t(lang, 'leaveTypeDuplicateError'));
      } else {
        setCustomError(t(lang, 'leaveTypeQuotaError'));
      }
    } finally {
      setSavingCustom(false);
    }
  };

  return (
    <div ref={containerRef} className="relative space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold text-slate-700 lao-prose">
        {t(lang, 'leaveTypeLabel')}
      </label>

      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full min-h-[46px] px-3 py-2 rounded-md border bg-white text-left flex items-center justify-between gap-3 transition-colors ${
          open
            ? 'border-[#0F7C80] ring-2 ring-[#0F7C80]/20'
            : 'border-slate-300 hover:border-slate-400'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <LeaveTypeBadgeIcon iconKey={activeIconKey} />
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-[#0B2A4A] lao-prose truncate">
              {resolveLeaveTypeName(lang, value, activeItem)}
            </span>
          </span>
        </span>

        <span className="flex items-center gap-2 shrink-0">
          {activeItem && (
            <span className="text-xs text-slate-500 tabular-nums">
              {t(lang, 'leaveAvailableLabel')}:{' '}
              <strong className="text-slate-800">
                {activeItem.remainingDays} {t(lang, 'daysUnit')}
              </strong>
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </span>
      </button>

      {activeItem && (activeItem.legalRefLo || activeItem.legalNoteLo) && (
        <div className="px-3 py-2 rounded-md border border-slate-200 bg-slate-50/80 text-[11px] text-slate-600 lao-prose leading-relaxed">
          <span className="font-semibold text-[#0B2A4A]">
            {lang === 'lo' ? activeItem.legalRefLo : activeItem.legalRefEn}
          </span>
          {(lang === 'lo' ? activeItem.legalNoteLo : activeItem.legalNoteEn) && (
            <span>
              {' — '}
              {lang === 'lo' ? activeItem.legalNoteLo : activeItem.legalNoteEn}
            </span>
          )}
        </div>
      )}

      {open && (
        <div className="absolute left-0 right-0 z-30 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
          <ul
            role="listbox"
            aria-labelledby={id}
            className="max-h-64 overflow-y-auto py-1 divide-y divide-slate-100"
          >
            {items.map((item) => {
              const selected = item.type === value;
              const iconKey = resolveLeaveIconKey(item);
              const legalRef = lang === 'lo' ? item.legalRefLo : item.legalRefEn;

              return (
                <li key={item.type} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(item.type);
                      setOpen(false);
                      setAddingCustom(false);
                    }}
                    className={`w-full px-3 py-2.5 text-left flex items-center justify-between gap-3 transition-colors ${
                      selected ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <LeaveTypeBadgeIcon iconKey={iconKey} />
                      <span className="min-w-0">
                        <span
                          className={`block text-sm font-semibold lao-prose truncate ${
                            selected ? 'text-[#0F7C80]' : 'text-[#0B2A4A]'
                          }`}
                        >
                          {resolveLeaveTypeName(lang, item.type, item)}
                        </span>
                        <span className="block text-[11px] text-slate-500 tabular-nums truncate">
                          {t(lang, 'leaveAvailableLabel')}: {item.remainingDays} / {item.entitledDays}{' '}
                          {t(lang, 'daysUnit')}
                          {item.paid === false && (
                            <span className="text-[#B7791F] font-medium">
                              {' '}
                              · {t(lang, 'unpaidLeaveLabel')}
                            </span>
                          )}
                          {legalRef && (
                            <span className="text-slate-500">
                              {' '}
                              · {legalRef}
                            </span>
                          )}
                        </span>
                      </span>
                    </span>

                    {selected && <Check className="w-4 h-4 text-[#0F7C80] shrink-0" />}
                  </button>
                </li>
              );
            })}
          </ul>

          {allowCustomAdd && (
            <div className="border-t border-slate-200 bg-slate-50/80 px-3 py-2">
              {!addingCustom ? (
                <button
                  type="button"
                  onClick={() => {
                    setAddingCustom(true);
                    setCustomError(null);
                  }}
                  className="w-full py-1.5 text-xs font-semibold text-[#0F7C80] hover:text-[#0B2A4A] inline-flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t(lang, 'addLeaveTypeBtn')}</span>
                </button>
              ) : (
                <div className="space-y-2.5 py-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#0B2A4A] lao-prose">
                      {t(lang, 'addLeaveTypeBtn')}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingCustom(false);
                        setCustomError(null);
                      }}
                      className="text-[11px] text-slate-500 hover:text-slate-800"
                    >
                      {t(lang, 'cancel')}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={customNameLo}
                      onChange={(e) => {
                        setCustomNameLo(e.target.value);
                        setCustomError(null);
                      }}
                      placeholder={t(lang, 'leaveTypeNameLoLabel')}
                      className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-xs bg-white lao-prose"
                    />
                    <input
                      type="text"
                      value={customNameEn}
                      onChange={(e) => {
                        setCustomNameEn(e.target.value);
                        setCustomError(null);
                      }}
                      placeholder={t(lang, 'leaveTypeNameEnLabel')}
                      className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-xs bg-white"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <label className="text-[11px] text-slate-600">{t(lang, 'daysUnit')}:</label>
                      <input
                        type="number"
                        min={1}
                        max={365}
                        value={customQuota}
                        onChange={(e) => setCustomQuota(parseInt(e.target.value || '1', 10))}
                        className="w-16 border border-slate-300 rounded px-2 py-1 text-xs bg-white tabular-nums"
                      />
                    </div>

                    <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={customPaid}
                        onChange={(e) => setCustomPaid(e.target.checked)}
                      />
                      <span>{t(lang, 'paidLeaveLabel')}</span>
                    </label>
                  </div>

                  {/* Icon Symbol Picker */}
                  <div className="space-y-1">
                    <p className="text-[11px] text-slate-600">{t(lang, 'leaveTypeIconLabel')}</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {LEAVE_ICON_CHOICES.map((iconKey) => (
                        <button
                          key={iconKey}
                          type="button"
                          onClick={() => setCustomIcon(iconKey)}
                          className={`p-0.5 rounded-md border transition-all ${
                            customIcon === iconKey
                              ? 'border-[#0F7C80] ring-2 ring-[#0F7C80]/25 bg-white'
                              : 'border-transparent hover:border-slate-300'
                          }`}
                        >
                          <LeaveTypeBadgeIcon iconKey={iconKey} size="sm" />
                        </button>
                      ))}
                    </div>
                  </div>

                  {customError && (
                    <p className="text-[11px] text-[#C62828] font-medium lao-prose">{customError}</p>
                  )}

                  <button
                    type="button"
                    disabled={savingCustom}
                    onClick={handleCreateCustomType}
                    className="w-full py-1.5 text-xs font-semibold rounded bg-[#0F7C80] text-white hover:bg-[#0c6569] disabled:opacity-50"
                  >
                    {t(lang, 'add')}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
