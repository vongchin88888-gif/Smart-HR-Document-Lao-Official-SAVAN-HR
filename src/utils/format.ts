import { Language, LunarHoliday } from '../types';

export const LAO_MONTHS = [
  'ມັງກອນ',
  'ກຸມພາ',
  'ມີນາ',
  'ເມສາ',
  'ພຶດສະພາ',
  'ມິຖຸນາ',
  'ກໍລະກົດ',
  'ສິງຫາ',
  'ກັນຍາ',
  'ຕຸລາ',
  'ພະຈິກ',
  'ທັນວາ',
];

export const EN_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const LAO_WEEKDAYS = [
  'ວັນອາທິດ',
  'ວັນຈັນ',
  'ວັນອັງຄານ',
  'ວັນພຸດ',
  'ວັນພະຫັດ',
  'ວັນສຸກ',
  'ວັນເສົາ',
];

const EN_WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const FIXED_LAO_HOLIDAYS: Array<{ monthDay: string; nameLo: string; nameEn: string }> = [
  { monthDay: '01-01', nameLo: 'ວັນຂຶ້ນປີໃໝ່ສາກົນ', nameEn: 'International New Year' },
  { monthDay: '03-08', nameLo: 'ວັນແມ່ຍິງສາກົນ', nameEn: "International Women's Day" },
  { monthDay: '04-14', nameLo: 'ບຸນປີໃໝ່ລາວ (ມື້ທີ 1)', nameEn: 'Lao New Year (Day 1)' },
  { monthDay: '04-15', nameLo: 'ບຸນປີໃໝ່ລາວ (ມື້ທີ 2)', nameEn: 'Lao New Year (Day 2)' },
  { monthDay: '04-16', nameLo: 'ບຸນປີໃໝ່ລາວ (ມື້ທີ 3)', nameEn: 'Lao New Year (Day 3)' },
  { monthDay: '05-01', nameLo: 'ວັນກຳມະກອນສາກົນ', nameEn: 'International Labour Day' },
  { monthDay: '12-02', nameLo: 'ວັນຊາດ 2 ທັນວາ', nameEn: 'Lao National Day' },
];

export function toDisplayYear(year: number, useBE: boolean): number {
  return useBE ? year + 543 : year;
}

export function formatDateDDMMYYYY(isoDate: string | undefined, useBE: boolean): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = parseInt(parts[0], 10);
  const month = parts[1];
  const day = parts[2];
  if (Number.isNaN(year)) return isoDate;
  return `${day}/${month}/${toDisplayYear(year, useBE)}`;
}

export function formatOfficialDateline(
  isoDate: string | undefined,
  location: string,
  lang: Language,
  useBE: boolean
): string {
  if (!isoDate) return `${location}, [TO CONFIRM]`;
  const parts = isoDate.split('-');
  if (parts.length !== 3) return `${location}, ${isoDate}`;
  const year = parseInt(parts[0], 10);
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (Number.isNaN(year) || monthIdx < 0 || monthIdx > 11 || Number.isNaN(day)) {
    return `${location}, ${isoDate}`;
  }
  const displayYear = toDisplayYear(year, useBE);
  if (lang === 'lo') {
    return `${location}, ວັນທີ ${day} ${LAO_MONTHS[monthIdx]} ${displayYear}`;
  }
  return `${location}, ${day} ${EN_MONTHS[monthIdx]} ${displayYear}`;
}

export function formatMonthLabel(ym: string, lang: Language, useBE: boolean): string {
  const [yStr, mStr] = ym.split('-');
  const y = parseInt(yStr, 10);
  const m = parseInt(mStr, 10) - 1;
  if (Number.isNaN(y) || Number.isNaN(m) || m < 0 || m > 11) return ym;
  const dy = toDisplayYear(y, useBE);
  return lang === 'lo' ? `${LAO_MONTHS[m]} ${dy}` : `${EN_MONTHS[m]} ${dy}`;
}

export interface DateWarningResult {
  isWeekend: boolean;
  holidayNameLo?: string;
  holidayNameEn?: string;
  weekdayLo: string;
  weekdayEn: string;
}

export function checkDateWarnings(isoDate: string | undefined, lunarHolidays: LunarHoliday[]): DateWarningResult | null {
  if (!isoDate) return null;
  const parts = isoDate.split('-');
  if (parts.length !== 3) return null;
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  const dt = new Date(y, m, d);
  if (Number.isNaN(dt.getTime())) return null;

  const dayOfWeek = dt.getDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  const monthDay = `${parts[1]}-${parts[2]}`;
  const fixed = FIXED_LAO_HOLIDAYS.find((h) => h.monthDay === monthDay);
  const lunar = lunarHolidays.find((h) => h.date === isoDate);

  if (!isWeekend && !fixed && !lunar) return null;

  return {
    isWeekend,
    holidayNameLo: fixed?.nameLo || lunar?.nameLo,
    holidayNameEn: fixed?.nameEn || lunar?.nameEn,
    weekdayLo: LAO_WEEKDAYS[dayOfWeek],
    weekdayEn: EN_WEEKDAYS[dayOfWeek],
  };
}

export function formatKip(amount: number): string {
  const rounded = Math.round(amount);
  const absFormatted = Math.abs(rounded).toLocaleString('en-US');
  return `${rounded < 0 ? '-' : ''}${absFormatted} ₭`;
}

export function maskNationalId(id: string): string {
  if (!id) return '***-***-****';
  const clean = id.replace(/\s+/g, '');
  const last4 = clean.slice(-4);
  return `***-***-${last4}`;
}

export function countSentences(text: string | undefined): number {
  if (!text || !text.trim()) return 0;
  const segments = text
    .split(/[.!?。\u0EAF]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return segments.length;
}

export function getInitials(name: string): string {
  const cleaned = name
    .replace(/^(ທ່ານ ນາງ|ທ່ານ|ທ້າວ|ນາງ|Mr\.|Ms\.|Mrs\.)\s*/i, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function daysUntil(isoDate: string, referenceDate = '2026-12-16'): number {
  const target = new Date(isoDate);
  const ref = new Date(referenceDate);
  if (Number.isNaN(target.getTime()) || Number.isNaN(ref.getTime())) return 999;
  const diffMs = target.getTime() - ref.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

const CSV_FORMULA_PREFIX = /^[=+\-@\t\r]/;

/**
 * Neutralize spreadsheet formula injection for string cells while keeping
 * finite numeric values (such as negative reversal amounts) intact.
 */
export function formatCsvCell(cell: string | number | null | undefined): string {
  if (typeof cell === 'number') {
    return Number.isFinite(cell) ? String(cell) : '';
  }
  const raw = String(cell ?? '');
  const safe = CSV_FORMULA_PREFIX.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildCsvContent(
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>
): string {
  return (
    '\uFEFF' +
    [headers.map(formatCsvCell).join(','), ...rows.map((r) => r.map(formatCsvCell).join(','))].join(
      '\n'
    )
  );
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>
): void {
  const csvContent = buildCsvContent(headers, rows);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

