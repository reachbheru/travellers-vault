import { BOOKING_FIELDS, DATE_FIELDS, isValidDatePattern } from '@vault/shared';
import type { SiteConfig } from './types.js';

const KINDS = ['text', 'select', 'radio'];
const TRANSFORMS = ['upper', 'lower', 'title'];

/** Returns a list of problems. An empty list means the config is usable. */
export function validateSiteConfig(config: SiteConfig): string[] {
  const problems: string[] = [];
  if (!config.id?.trim()) problems.push('id is missing');
  if (!config.name?.trim()) problems.push('name is missing');
  if (!Array.isArray(config.hosts) || config.hosts.length === 0) {
    problems.push('at least one host is needed');
  } else {
    for (const host of config.hosts) {
      if (!/^(\*\.)?[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(host)) problems.push(`host "${host}" is not a valid host name`);
    }
  }
  if (!Array.isArray(config.fields) || config.fields.length === 0) problems.push('at least one field is needed');

  const probe = config.passengerScope;
  if (probe !== undefined && !probe.trim()) problems.push('passengerScope is empty');

  (config.fields ?? []).forEach((rule, index) => {
    const label = `field ${index + 1} (${rule.field})`;
    if (!(BOOKING_FIELDS as readonly string[]).includes(rule.field)) problems.push(`${label}: unknown field`);
    if (!rule.selector?.trim()) problems.push(`${label}: selector is missing`);
    if (rule.kind && !KINDS.includes(rule.kind)) problems.push(`${label}: unknown kind "${rule.kind}"`);
    if (rule.transform && !TRANSFORMS.includes(rule.transform)) problems.push(`${label}: unknown transform "${rule.transform}"`);
    const isDate = (DATE_FIELDS as readonly string[]).includes(rule.field);
    if (rule.format !== undefined) {
      if (!isDate) problems.push(`${label}: format only applies to date fields`);
      else if (!isValidDatePattern(rule.format)) problems.push(`${label}: "${rule.format}" is not a valid date pattern`);
    }
  });
  return problems;
}
