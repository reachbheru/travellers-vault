import type { AgeBand, ISODate } from './types.js';

export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export interface AgeRules {
  /** Oldest age (in completed years) still counted as an infant. */
  infantMaxAge: number;
  /** Oldest age (in completed years) still counted as a child. */
  childMaxAge: number;
}

/**
 * Common airline bands: infant under 2, child 2 to 11, adult 12 and over.
 * Airlines set their own bands, so callers can pass different rules.
 */
export const DEFAULT_AGE_RULES: AgeRules = { infantMaxAge: 1, childMaxAge: 11 };

export const MONTH_NAMES = [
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
] as const;

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const PATTERN_TOKENS = /YYYY|YY|MMMM|MMM|MM|M|DD|D/g;

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError(`Invalid month: ${month}`);
  }
  if (month === 2 && isLeapYear(year)) return 29;
  return DAYS_IN_MONTH[month - 1] as number;
}

/** Strictly parse YYYY-MM-DD. Throws on anything that is not a real calendar date. */
export function parseISODate(value: string): DateParts {
  const match = ISO_DATE.exec(value);
  if (!match) throw new RangeError(`Invalid date: ${value}`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    throw new RangeError(`Invalid date: ${value}`);
  }
  return { year, month, day };
}

export function isISODate(value: string): boolean {
  try {
    parseISODate(value);
    return true;
  } catch {
    return false;
  }
}

function toISO(year: number, month: number, day: number): ISODate {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Completed years of age on a given day. Negative when the birth date is after that day.
 * A person born on 29 February has their birthday on 1 March in non-leap years.
 */
export function ageOnDate(dateOfBirth: ISODate, on: ISODate): number {
  const dob = parseISODate(dateOfBirth);
  const ref = parseISODate(on);
  let age = ref.year - dob.year;
  if (ref.month < dob.month || (ref.month === dob.month && ref.day < dob.day)) age -= 1;
  return age;
}

/** Age group on the travel date. Throws if the birth date is after it. */
export function ageBand(
  dateOfBirth: ISODate,
  travelDate: ISODate,
  rules: AgeRules = DEFAULT_AGE_RULES,
): AgeBand {
  const age = ageOnDate(dateOfBirth, travelDate);
  if (age < 0) throw new RangeError('Date of birth is after the travel date');
  if (age <= rules.infantMaxAge) return 'infant';
  if (age <= rules.childMaxAge) return 'child';
  return 'adult';
}

/** Add whole months, keeping the day where possible and clamping to the month's last day. */
export function addMonths(value: ISODate, months: number): ISODate {
  const { year, month, day } = parseISODate(value);
  const total = year * 12 + (month - 1) + months;
  const newYear = Math.floor(total / 12);
  const newMonth = (((total % 12) + 12) % 12) + 1;
  return toISO(newYear, newMonth, Math.min(day, daysInMonth(newYear, newMonth)));
}

/** ISO dates sort correctly as plain strings. */
export function compareDates(a: ISODate, b: ISODate): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Format a date with a pattern made of YYYY, YY, MMMM (January), MMM (Jan),
 * MM, M, DD and D, plus separators such as / - . , and spaces.
 */
export function formatDate(value: ISODate, pattern: string): string {
  const { year, month, day } = parseISODate(value);
  const monthName = MONTH_NAMES[month - 1] as string;
  return pattern.replace(PATTERN_TOKENS, (token) => {
    switch (token) {
      case 'YYYY':
        return String(year).padStart(4, '0');
      case 'YY':
        return String(year % 100).padStart(2, '0');
      case 'MMMM':
        return monthName;
      case 'MMM':
        return monthName.slice(0, 3);
      case 'MM':
        return String(month).padStart(2, '0');
      case 'M':
        return String(month);
      case 'DD':
        return String(day).padStart(2, '0');
      default:
        return String(day);
    }
  });
}

/** True when the pattern has at least one date token and only plain separators around them. */
export function isValidDatePattern(pattern: string): boolean {
  if (!PATTERN_TOKENS.test(pattern)) return false;
  PATTERN_TOKENS.lastIndex = 0;
  return /^[\s/.,:-]*$/.test(pattern.replace(PATTERN_TOKENS, ''));
}
