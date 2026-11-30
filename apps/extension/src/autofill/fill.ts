import type { BookingPassenger, BookingSheet } from '@vault/shared';
import { checkRadio, findOption, findRadio, hasValue, isEditable, isFormElement, setSelectValue, setTextValue } from './dom.js';
import type { FieldResult, FieldStatus, FillOptions, FillReport, SiteConfig } from './types.js';
import { expandSelector, resolveValue } from './values.js';

const STATUSES: FieldStatus[] = [
  'filled',
  'dry-run',
  'skipped-empty-value',
  'skipped-has-value',
  'skipped-not-editable',
  'element-not-found',
  'option-not-found',
  'error',
];
/** Statuses that mean something the person should look at. */
const PROBLEMS: FieldStatus[] = ['element-not-found', 'option-not-found', 'error'];

function safeQuery(root: ParentNode, selector: string): Element[] {
  try {
    return Array.from(root.querySelectorAll(selector));
  } catch {
    throw new Error(`"${selector}" is not a valid selector`);
  }
}

function fillOne(
  root: ParentNode,
  passenger: BookingPassenger,
  config: SiteConfig,
  ruleIndex: number,
  options: FillOptions,
): FieldResult {
  const rule = config.fields[ruleIndex]!;
  const selector = expandSelector(rule.selector, passenger);
  const base = { passengerNumber: passenger.number, field: rule.field, selector };
  const missing: FieldStatus = 'element-not-found';

  try {
    const value = resolveValue(passenger, rule);
    if (value === undefined) return { ...base, status: 'skipped-empty-value' };

    const matches = safeQuery(root, selector);
    if (matches.length === 0) {
      return rule.optional ? { ...base, status: 'skipped-empty-value', value, detail: 'optional field not on page' } : { ...base, status: missing, value };
    }
    const kind = rule.kind ?? 'text';

    if (kind === 'radio') {
      const radios = matches.filter((m): m is HTMLInputElement => m.tagName === 'INPUT' && (m as HTMLInputElement).type === 'radio');
      if (radios.length === 0) return { ...base, status: missing, value, detail: 'no radio buttons matched' };
      if (radios.every((r) => r.disabled)) return { ...base, status: 'skipped-not-editable', value };
      if (!options.overwrite && radios.some((r) => r.checked)) return { ...base, status: 'skipped-has-value', value };
      const radio = findRadio(radios, value);
      if (!radio) return rule.optional ? { ...base, status: 'skipped-empty-value', value } : { ...base, status: 'option-not-found', value };
      if (options.dryRun) return { ...base, status: 'dry-run', value };
      checkRadio(radio);
      return { ...base, status: 'filled', value };
    }

    const el = matches[0]!;
    if (!isFormElement(el)) return { ...base, status: 'error', value, detail: `<${el.tagName.toLowerCase()}> is not a form field` };
    if (!isEditable(el)) return { ...base, status: 'skipped-not-editable', value };
    if (!options.overwrite && hasValue(el)) return { ...base, status: 'skipped-has-value', value };

    if (kind === 'select' || el.tagName === 'SELECT') {
      if (el.tagName !== 'SELECT') return { ...base, status: 'error', value, detail: 'rule says select but element is not a <select>' };
      const option = findOption(el as HTMLSelectElement, value);
      if (!option) return rule.optional ? { ...base, status: 'skipped-empty-value', value } : { ...base, status: 'option-not-found', value };
      if (options.dryRun) return { ...base, status: 'dry-run', value };
      setSelectValue(el as HTMLSelectElement, option);
      return { ...base, status: 'filled', value };
    }

    if (el.tagName === 'SELECT') return { ...base, status: 'error', value, detail: 'element is a <select>; set kind to "select"' };
    if (options.dryRun) return { ...base, status: 'dry-run', value };
    setTextValue(el as HTMLInputElement | HTMLTextAreaElement, value);
    return { ...base, status: 'filled', value };
  } catch (error) {
    return { ...base, status: 'error', detail: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * Fill a booking page from a booking sheet. Never submits a form and never navigates.
 * Existing values are kept unless `overwrite` is set.
 */
export function fillBookingForm(
  root: Document | HTMLElement,
  config: SiteConfig,
  sheet: BookingSheet,
  options: FillOptions = {},
): FillReport {
  const results: FieldResult[] = [];

  for (const passenger of sheet.passengers) {
    let scope: ParentNode = root;
    if (config.passengerScope) {
      const scopeSelector = expandSelector(config.passengerScope, passenger);
      let found: Element | null = null;
      try {
        found = root.querySelector(scopeSelector);
      } catch {
        found = null;
      }
      if (!found) {
        config.fields.forEach((rule) =>
          results.push({
            passengerNumber: passenger.number,
            field: rule.field,
            selector: scopeSelector,
            status: 'element-not-found',
            detail: 'passenger section not on page',
          }),
        );
        continue;
      }
      scope = found;
    }
    for (let i = 0; i < config.fields.length; i++) {
      results.push(fillOne(scope, passenger, config, i, options));
    }
  }

  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<FieldStatus, number>;
  for (const r of results) counts[r.status] += 1;

  return {
    siteId: config.id,
    dryRun: options.dryRun === true,
    results,
    counts,
    complete: !PROBLEMS.some((status) => counts[status] > 0),
  };
}
