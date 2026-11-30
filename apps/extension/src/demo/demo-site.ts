import type { SiteConfig } from '../autofill/index.js';

/**
 * Config for the demo booking form used in tests (test/demo-form.ts).
 * It shows every feature: scoped passengers, text, select, radio, split dates and value maps.
 * A real site gets its own small config like this one.
 */
export const demoSite: SiteConfig = {
  id: 'demo',
  name: 'Demo booking form',
  hosts: ['demo.example.com', '*.demo.example.org'],
  passengerScope: "section[data-passenger='{n}']",
  fields: [
    { field: 'band', selector: "select[name='ptype']", kind: 'select', valueMap: { adult: 'ADT', child: 'CHD', infant: 'INF' } },
    { field: 'title', selector: "select[name='title']", kind: 'select', optional: true },
    { field: 'givenNames', selector: "input[name='given']", transform: 'upper' },
    { field: 'surname', selector: "input[name='surname']", transform: 'upper' },
    { field: 'gender', selector: "input[name^='gender']", kind: 'radio', valueMap: { male: 'M', female: 'F' } },
    { field: 'dateOfBirth', selector: "select[name='dob_day']", kind: 'select', format: 'DD' },
    { field: 'dateOfBirth', selector: "select[name='dob_month']", kind: 'select', format: 'MMM' },
    { field: 'dateOfBirth', selector: "input[name='dob_year']", format: 'YYYY' },
    { field: 'passportNumber', selector: "input[name='passport']", transform: 'upper' },
    { field: 'passportExpiryDate', selector: "input[name='passport_expiry']", format: 'DD/MM/YYYY' },
    { field: 'panNumber', selector: "input[name='pan']", optional: true },
  ],
};
