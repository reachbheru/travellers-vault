import { buildBookingSheet } from '@vault/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fillBookingForm, findSiteConfig, matchesHost, permissionPatterns, validateSiteConfig } from '../src/autofill/index.js';
import type { SiteConfig } from '../src/autofill/index.js';
import { demoSite } from '../src/demo/demo-site.js';
import { sampleTrip, sampleTravellers } from '../src/demo/sample-trip.js';
import { demoFormHtml } from './demo-form.js';

const sheet = buildBookingSheet(sampleTrip, sampleTravellers);

function field<T extends HTMLElement>(n: number, name: string): T {
  return document.querySelector(`section[data-passenger='${n}'] [name='${name}']`) as T;
}
const val = (n: number, name: string) => field<HTMLInputElement>(n, name).value;
const checkedGender = (n: number) =>
  (document.querySelector(`section[data-passenger='${n}'] input[name^='gender']:checked`) as HTMLInputElement | null)?.value;
const withConfig = (patch: Partial<SiteConfig>): SiteConfig => ({ ...demoSite, ...patch });

beforeEach(() => {
  document.body.innerHTML = demoFormHtml();
});

describe('sheet ordering used by the form', () => {
  it('puts adults first and the child third', () => {
    expect(sheet.passengers.map((p) => `${p.number}:${p.band}:${p.givenNames}`)).toEqual([
      '1:adult:Rahul',
      '2:adult:Priya',
      '3:child:Aarav',
      '4:infant:Meera',
    ]);
  });
});

describe('fillBookingForm', () => {
  it('fills every passenger section from the right traveller', () => {
    const report = fillBookingForm(document, demoSite, sheet);
    expect(report.complete).toBe(true);
    expect(val(1, 'given')).toBe('RAHUL');
    expect(val(2, 'given')).toBe('PRIYA');
    expect(val(3, 'given')).toBe('AARAV');
    expect(val(4, 'given')).toBe('MEERA');
    expect(val(3, 'surname')).toBe('SHARMA');
  });

  it('maps bands, gender and titles', () => {
    fillBookingForm(document, demoSite, sheet);
    expect(val(1, 'ptype')).toBe('ADT');
    expect(val(3, 'ptype')).toBe('CHD');
    expect(val(4, 'ptype')).toBe('INF');
    expect(checkedGender(1)).toBe('M');
    expect(checkedGender(2)).toBe('F');
    expect(checkedGender(4)).toBe('F');
    expect(val(2, 'title')).toBe('Mrs');
  });

  it('splits a date of birth across day, month and year fields', () => {
    fillBookingForm(document, demoSite, sheet);
    // Rahul 1988-05-12
    expect(val(1, 'dob_day')).toBe('12');
    expect(field<HTMLSelectElement>(1, 'dob_month').selectedOptions[0]!.text).toBe('May');
    expect(val(1, 'dob_year')).toBe('1988');
    // Meera 2025-06-01
    expect(val(4, 'dob_day')).toBe('01');
    expect(val(4, 'dob_year')).toBe('2025');
  });

  it('formats passport expiry and uppercases the passport number', () => {
    fillBookingForm(document, demoSite, sheet);
    expect(val(1, 'passport')).toBe('N1234567');
    expect(val(1, 'passport_expiry')).toBe('28/02/2029');
  });

  it('leaves PAN empty for people without one and does not count it as a problem', () => {
    const report = fillBookingForm(document, demoSite, sheet);
    expect(val(1, 'pan')).toBe('ABCPS1234D');
    expect(val(3, 'pan')).toBe('');
    const aaravPan = report.results.find((r) => r.passengerNumber === 3 && r.field === 'panNumber');
    expect(aaravPan?.status).toBe('skipped-empty-value');
  });

  it('dry run reports but changes nothing', () => {
    const report = fillBookingForm(document, demoSite, sheet, { dryRun: true });
    expect(report.dryRun).toBe(true);
    expect(report.counts.filled).toBe(0);
    expect(report.counts['dry-run']).toBeGreaterThan(20);
    expect(val(1, 'given')).toBe('');
    expect(checkedGender(1)).toBeUndefined();
  });

  it('keeps values that are already there unless overwrite is set', () => {
    field<HTMLInputElement>(1, 'given').value = 'TYPED BY OPS';
    field<HTMLSelectElement>(1, 'ptype').value = 'CHD';
    (document.querySelector("section[data-passenger='1'] input[value='F']") as HTMLInputElement).checked = true;

    const report = fillBookingForm(document, demoSite, sheet);
    expect(val(1, 'given')).toBe('TYPED BY OPS');
    expect(val(1, 'ptype')).toBe('CHD');
    expect(checkedGender(1)).toBe('F');
    expect(report.counts['skipped-has-value']).toBe(3);

    fillBookingForm(document, demoSite, sheet, { overwrite: true });
    expect(val(1, 'given')).toBe('RAHUL');
    expect(val(1, 'ptype')).toBe('ADT');
    expect(checkedGender(1)).toBe('M');
  });

  it('skips disabled and read-only fields', () => {
    field<HTMLInputElement>(1, 'given').disabled = true;
    field<HTMLInputElement>(1, 'surname').readOnly = true;
    const report = fillBookingForm(document, demoSite, sheet);
    expect(val(1, 'given')).toBe('');
    expect(val(1, 'surname')).toBe('');
    expect(report.counts['skipped-not-editable']).toBe(2);
    expect(report.complete).toBe(true);
  });

  it('reports a missing element and marks the run incomplete', () => {
    field<HTMLInputElement>(2, 'passport').remove();
    const report = fillBookingForm(document, demoSite, sheet);
    const miss = report.results.find((r) => r.passengerNumber === 2 && r.field === 'passportNumber');
    expect(miss?.status).toBe('element-not-found');
    expect(report.complete).toBe(false);
  });

  it('does not complain about optional fields that are not on the page', () => {
    document.querySelectorAll("select[name='title']").forEach((el) => el.remove());
    const report = fillBookingForm(document, demoSite, sheet);
    expect(report.complete).toBe(true);
  });

  it('reports an option that the dropdown does not offer', () => {
    field<HTMLSelectElement>(1, 'ptype').innerHTML = '<option value="">Select</option><option value="X">Other</option>';
    const report = fillBookingForm(document, demoSite, sheet);
    const res = report.results.find((r) => r.passengerNumber === 1 && r.field === 'band');
    expect(res?.status).toBe('option-not-found');
    expect(report.complete).toBe(false);
  });

  it('reports passengers whose section is not on the page', () => {
    document.body.innerHTML = demoFormHtml(2);
    const report = fillBookingForm(document, demoSite, sheet);
    const gone = report.results.filter((r) => r.passengerNumber > 2);
    expect(gone.length).toBe(demoSite.fields.length * 2);
    expect(gone.every((r) => r.status === 'element-not-found')).toBe(true);
    expect(val(2, 'given')).toBe('PRIYA');
    expect(report.complete).toBe(false);
  });

  it('turns a broken selector into an error instead of throwing', () => {
    const config = withConfig({ fields: [{ field: 'givenNames', selector: 'input[[' }] });
    const report = fillBookingForm(document, config, sheet);
    expect(report.counts.error).toBe(4);
    expect(report.complete).toBe(false);
  });

  it('works without a passenger scope using {n} in the selector', () => {
    const config: SiteConfig = {
      id: 'flat',
      name: 'Flat',
      hosts: ['flat.example.com'],
      fields: [{ field: 'givenNames', selector: "section[data-passenger='{n}'] input[name='given']" }],
    };
    fillBookingForm(document, config, sheet);
    expect(val(3, 'given')).toBe('Aarav');
  });

  it('supports {bn} and {band} placeholders', () => {
    document.body.innerHTML = `
      <input id="adult-1"/><input id="adult-2"/><input id="child-1"/><input id="infant-1"/>`;
    const config: SiteConfig = {
      id: 'ids',
      name: 'Ids',
      hosts: ['ids.example.com'],
      fields: [{ field: 'givenNames', selector: '#{band}-{bn}' }],
    };
    fillBookingForm(document, config, sheet);
    expect((document.getElementById('adult-2') as HTMLInputElement).value).toBe('Priya');
    expect((document.getElementById('child-1') as HTMLInputElement).value).toBe('Aarav');
    expect((document.getElementById('infant-1') as HTMLInputElement).value).toBe('Meera');
  });

  it('notifies the page like a person typing, so frameworks pick the value up', () => {
    const input = field<HTMLInputElement>(1, 'given');
    const seen: string[] = [];
    for (const type of ['input', 'change', 'blur']) input.addEventListener(type, () => seen.push(`${type}:${input.value}`));
    fillBookingForm(document, demoSite, sheet);
    expect(seen).toEqual(['input:RAHUL', 'change:RAHUL', 'blur:RAHUL']);
  });

  it('bypasses a value property that the page has overridden (React style)', () => {
    const input = field<HTMLInputElement>(1, 'given');
    const writes: string[] = [];
    Object.defineProperty(input, 'value', {
      configurable: true,
      get: () => (input.getAttribute('data-v') ?? ''),
      set: (v: string) => {
        writes.push(v);
      },
    });
    fillBookingForm(document, demoSite, sheet);
    expect(writes).toEqual([]); // the page's own setter was bypassed, the native one was used
  });

  it('never submits the form', () => {
    const onSubmit = vi.fn((e: Event) => e.preventDefault());
    document.getElementById('booking')!.addEventListener('submit', onSubmit);
    fillBookingForm(document, demoSite, sheet);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('counts add up to the number of results', () => {
    const report = fillBookingForm(document, demoSite, sheet);
    const total = Object.values(report.counts).reduce((a, b) => a + b, 0);
    expect(total).toBe(report.results.length);
    expect(report.results.length).toBe(demoSite.fields.length * sheet.passengers.length);
  });

  it('applies title-case and lower-case transforms', () => {
    const config = withConfig({
      fields: [
        { field: 'givenNames', selector: "input[name='given']", transform: 'lower' },
        { field: 'surname', selector: "input[name='surname']", transform: 'title' },
      ],
    });
    fillBookingForm(document, config, sheet);
    expect(val(1, 'given')).toBe('rahul');
    expect(val(1, 'surname')).toBe('Sharma');
  });
});

describe('host matching', () => {
  it('matches exact hosts and subdomain wildcards', () => {
    expect(matchesHost('demo.example.com', 'DEMO.example.com')).toBe(true);
    expect(matchesHost('demo.example.com', 'other.example.com')).toBe(false);
    expect(matchesHost('*.demo.example.org', 'a.demo.example.org')).toBe(true);
    expect(matchesHost('*.demo.example.org', 'demo.example.org')).toBe(false);
    expect(matchesHost('*.demo.example.org', 'evildemo.example.org')).toBe(false);
  });

  it('finds the config for a page URL', () => {
    expect(findSiteConfig([demoSite], 'https://demo.example.com/book?x=1')).toBe(demoSite);
    expect(findSiteConfig([demoSite], 'https://x.demo.example.org/')).toBe(demoSite);
    expect(findSiteConfig([demoSite], 'https://example.com/')).toBeUndefined();
    expect(findSiteConfig([demoSite], 'not a url')).toBeUndefined();
  });

  it('builds narrow permission patterns', () => {
    expect(permissionPatterns(demoSite)).toEqual(['https://demo.example.com/*', 'https://*.demo.example.org/*']);
  });
});

describe('validateSiteConfig', () => {
  it('accepts the demo config', () => {
    expect(validateSiteConfig(demoSite)).toEqual([]);
  });

  it('lists problems in a bad config', () => {
    const bad = {
      id: '',
      name: 'x',
      hosts: ['not a host'],
      fields: [
        { field: 'nope', selector: '' },
        { field: 'givenNames', selector: 'input', kind: 'dial', transform: 'shout' },
        { field: 'givenNames', selector: 'input', format: 'DD/MM/YYYY' },
        { field: 'dateOfBirth', selector: 'input', format: 'hello' },
      ],
    } as unknown as SiteConfig;
    const problems = validateSiteConfig(bad);
    expect(problems).toEqual(
      expect.arrayContaining([
        'id is missing',
        'host "not a host" is not a valid host name',
        'field 1 (nope): unknown field',
        'field 1 (nope): selector is missing',
        'field 2 (givenNames): unknown kind "dial"',
        'field 2 (givenNames): unknown transform "shout"',
        'field 3 (givenNames): format only applies to date fields',
        'field 4 (dateOfBirth): "hello" is not a valid date pattern',
      ]),
    );
  });

  it('needs hosts and fields', () => {
    const problems = validateSiteConfig({ id: 'a', name: 'b', hosts: [], fields: [] });
    expect(problems).toEqual(['at least one host is needed', 'at least one field is needed']);
  });
});
