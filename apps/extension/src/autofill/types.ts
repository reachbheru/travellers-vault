import type { BookingField } from '@vault/shared';

export type FieldKind = 'text' | 'select' | 'radio';
export type Transform = 'upper' | 'lower' | 'title';

/**
 * One field on a booking page.
 *
 * `selector` may contain placeholders that are filled in per passenger:
 *   {n}  1-based position in the whole sheet
 *   {i}  0-based position in the whole sheet
 *   {band} adult | child | infant | unknown
 *   {bn} 1-based position within the band (adult 1, adult 2, child 1 ...)
 */
export interface FieldRule {
  field: BookingField;
  selector: string;
  kind?: FieldKind;
  /** Date pattern such as DD/MM/YYYY. Only for date fields. Use one rule per part for split day/month/year selects. */
  format?: string;
  transform?: Transform;
  /** Rewrites the value, for example { male: 'M', adult: 'ADT' }. Keys are matched case-insensitively. */
  valueMap?: Record<string, string>;
  /** When true, a missing element or option is reported as skipped rather than as a problem. */
  optional?: boolean;
}

/** Everything the engine needs to know about one booking site. Plain JSON, so it can be stored and shared. */
export interface SiteConfig {
  id: string;
  name: string;
  /** Host names this config applies to. A leading "*." matches any subdomain. */
  hosts: string[];
  /** Optional container for one passenger. Field selectors are then looked up inside it. Accepts the same placeholders. */
  passengerScope?: string;
  fields: FieldRule[];
}

export interface FillOptions {
  /** Report what would happen without touching the page. */
  dryRun?: boolean;
  /** Replace values that are already filled in. Off by default. */
  overwrite?: boolean;
}

export type FieldStatus =
  | 'filled'
  | 'dry-run'
  | 'skipped-empty-value'
  | 'skipped-has-value'
  | 'skipped-not-editable'
  | 'element-not-found'
  | 'option-not-found'
  | 'error';

export interface FieldResult {
  passengerNumber: number;
  field: BookingField;
  selector: string;
  status: FieldStatus;
  value?: string;
  detail?: string;
}

export interface FillReport {
  siteId: string;
  dryRun: boolean;
  results: FieldResult[];
  counts: Record<FieldStatus, number>;
  /** True when nothing was missing or failed. Skips for empty values or existing values do not count against it. */
  complete: boolean;
}
