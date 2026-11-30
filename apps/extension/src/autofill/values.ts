import { DATE_FIELDS, formatDate, passengerValue } from '@vault/shared';
import type { BookingPassenger } from '@vault/shared';
import type { FieldRule, Transform } from './types.js';

export const DEFAULT_DATE_FORMAT = 'DD/MM/YYYY';

function titleCase(text: string): string {
  return text.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_m, sep: string, ch: string) => sep + ch.toUpperCase());
}

function applyTransform(text: string, transform?: Transform): string {
  if (transform === 'upper') return text.toUpperCase();
  if (transform === 'lower') return text.toLowerCase();
  if (transform === 'title') return titleCase(text);
  return text;
}

/** The text that should go into the page for this passenger and rule, or undefined when the vault has nothing. */
export function resolveValue(passenger: BookingPassenger, rule: FieldRule): string | undefined {
  const raw = passengerValue(passenger, rule.field);
  if (raw === undefined) return undefined;

  let text = raw;
  if ((DATE_FIELDS as readonly string[]).includes(rule.field)) {
    text = formatDate(raw, rule.format ?? DEFAULT_DATE_FORMAT);
  }
  if (rule.valueMap) {
    const wanted = text.toLowerCase();
    for (const [key, mapped] of Object.entries(rule.valueMap)) {
      if (key.toLowerCase() === wanted) {
        text = mapped;
        break;
      }
    }
  }
  return applyTransform(text, rule.transform);
}

/** Fill {n}, {i}, {band} and {bn} in a selector. */
export function expandSelector(template: string, passenger: BookingPassenger): string {
  return template
    .replaceAll('{n}', String(passenger.number))
    .replaceAll('{i}', String(passenger.number - 1))
    .replaceAll('{band}', passenger.band)
    .replaceAll('{bn}', String(passenger.bandNumber));
}
