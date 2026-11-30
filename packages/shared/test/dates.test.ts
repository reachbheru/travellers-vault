import { describe, expect, it } from 'vitest';
import {
  addMonths,
  ageBand,
  ageOnDate,
  compareDates,
  formatDate,
  isISODate,
  isValidDatePattern,
  parseISODate,
} from '../src/index.js';

describe('parseISODate', () => {
  it('reads a valid date', () => {
    expect(parseISODate('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });
  });

  it.each(['2023-02-29', '2024-13-01', '2024-00-10', '2024-04-31', '24-01-01', '2024-1-1', '', '12/05/2024'])(
    'rejects %s',
    (value) => {
      expect(() => parseISODate(value)).toThrow(RangeError);
      expect(isISODate(value)).toBe(false);
    },
  );

  it('treats 1900 as not a leap year and 2000 as one', () => {
    expect(isISODate('1900-02-29')).toBe(false);
    expect(isISODate('2000-02-29')).toBe(true);
  });
});

describe('ageOnDate', () => {
  it('counts completed years only', () => {
    expect(ageOnDate('1990-05-12', '2026-05-11')).toBe(35);
    expect(ageOnDate('1990-05-12', '2026-05-12')).toBe(36);
    expect(ageOnDate('1990-05-12', '2026-12-31')).toBe(36);
  });

  it('puts a 29 February birthday on 1 March in a non-leap year', () => {
    expect(ageOnDate('2020-02-29', '2025-02-28')).toBe(4);
    expect(ageOnDate('2020-02-29', '2025-03-01')).toBe(5);
  });

  it('is negative when the birth date is after the reference day', () => {
    expect(ageOnDate('2030-01-01', '2026-12-12')).toBeLessThan(0);
  });
});

describe('ageBand', () => {
  const travel = '2026-12-12';

  it('uses infant under 2, child 2 to 11, adult 12 and over by default', () => {
    expect(ageBand('2026-06-01', travel)).toBe('infant'); // 0
    expect(ageBand('2025-12-13', travel)).toBe('infant'); // 0, a day short of 1
    expect(ageBand('2025-12-12', travel)).toBe('infant'); // exactly 1
    expect(ageBand('2024-12-13', travel)).toBe('infant'); // 1, a day short of 2
    expect(ageBand('2024-12-12', travel)).toBe('child'); // exactly 2
    expect(ageBand('2014-12-13', travel)).toBe('child'); // 11, a day short of 12
    expect(ageBand('2014-12-12', travel)).toBe('adult'); // exactly 12
  });

  it('accepts other airline rules', () => {
    expect(ageBand('2024-12-12', travel, { infantMaxAge: 2, childMaxAge: 11 })).toBe('infant');
  });

  it('throws when the birth date is after the travel date', () => {
    expect(() => ageBand('2027-01-01', travel)).toThrow(RangeError);
  });
});

describe('addMonths', () => {
  it('keeps the day when it exists', () => {
    expect(addMonths('2026-12-12', 6)).toBe('2027-06-12');
  });

  it('clamps to the last day of a shorter month', () => {
    expect(addMonths('2026-08-31', 6)).toBe('2027-02-28');
    expect(addMonths('2024-01-31', 1)).toBe('2024-02-29');
  });

  it('crosses year boundaries in both directions', () => {
    expect(addMonths('2026-11-15', 3)).toBe('2027-02-15');
    expect(addMonths('2026-02-15', -3)).toBe('2025-11-15');
    expect(addMonths('2026-01-10', -1)).toBe('2025-12-10');
  });
});

describe('formatDate', () => {
  it('formats with the common patterns', () => {
    expect(formatDate('1990-05-02', 'DD/MM/YYYY')).toBe('02/05/1990');
    expect(formatDate('1990-05-02', 'YYYY-MM-DD')).toBe('1990-05-02');
    expect(formatDate('1990-05-02', 'DD MMM YYYY')).toBe('02 May 1990');
    expect(formatDate('1990-05-02', 'D MMMM YY')).toBe('2 May 90');
    expect(formatDate('1990-12-25', 'M/D/YYYY')).toBe('12/25/1990');
  });

  it('throws for an invalid date', () => {
    expect(() => formatDate('1990-02-30', 'DD/MM/YYYY')).toThrow(RangeError);
  });
});

describe('isValidDatePattern', () => {
  it('accepts tokens with plain separators', () => {
    expect(isValidDatePattern('DD/MM/YYYY')).toBe(true);
    expect(isValidDatePattern('DD')).toBe(true);
    expect(isValidDatePattern('DD MMM, YYYY')).toBe(true);
  });

  it('rejects patterns with no token or with stray words', () => {
    expect(isValidDatePattern('')).toBe(false);
    expect(isValidDatePattern('/')).toBe(false);
    expect(isValidDatePattern('Day DD')).toBe(false);
  });
});

describe('compareDates', () => {
  it('orders ISO dates', () => {
    expect(compareDates('2026-01-01', '2026-01-02')).toBe(-1);
    expect(compareDates('2026-01-02', '2026-01-01')).toBe(1);
    expect(compareDates('2026-01-01', '2026-01-01')).toBe(0);
  });
});
