import {
  DEFAULT_AGE_RULES,
  addMonths,
  ageBand,
  ageOnDate,
  compareDates,
  formatDate,
  isISODate,
  type AgeRules,
} from './dates.js';
import type { AgeBand, ISODate, LeadContact, Traveller, Trip } from './types.js';

/** Age group, or `unknown` when the date of birth is missing or unusable. */
export type PassengerBand = AgeBand | 'unknown';

/** Order passengers appear in on booking forms: adults, then children, then infants. */
export const BAND_ORDER: readonly PassengerBand[] = ['adult', 'child', 'infant', 'unknown'];

export const BOOKING_FIELDS = [
  'band',
  'title',
  'givenNames',
  'surname',
  'fullName',
  'dateOfBirth',
  'gender',
  'nationality',
  'phone',
  'email',
  'passportNumber',
  'passportIssueDate',
  'passportExpiryDate',
  'passportPlaceOfIssue',
  'panNumber',
] as const;

export type BookingField = (typeof BOOKING_FIELDS)[number];

/** Fields whose value is a date in YYYY-MM-DD form. */
export const DATE_FIELDS: readonly BookingField[] = [
  'dateOfBirth',
  'passportIssueDate',
  'passportExpiryDate',
];

export interface BookingPassenger {
  /** 1-based position in the whole sheet. */
  number: number;
  /** 1-based position within the passenger's band (adult 1, adult 2, child 1 ...). */
  bandNumber: number;
  band: PassengerBand;
  ageOnTravelDate?: number;
  travellerId: string;
  title?: string;
  givenNames: string;
  surname?: string;
  fullName: string;
  dateOfBirth?: ISODate;
  gender?: string;
  nationality?: string;
  phone?: string;
  email?: string;
  passportNumber?: string;
  passportIssueDate?: ISODate;
  passportExpiryDate?: ISODate;
  passportPlaceOfIssue?: string;
  panNumber?: string;
  /** Things ops should look at before using these details. */
  warnings: string[];
}

export interface BookingSheet {
  tripId: string;
  destinations: string[];
  travelDate: ISODate;
  returnDate?: ISODate;
  leadContact?: LeadContact;
  passengers: BookingPassenger[];
}

export interface BookingSheetOptions {
  /** Only these travellers go this time. Defaults to everyone on the trip. */
  travellingIds?: readonly string[];
  ageRules?: AgeRules;
  /** Warn when a passport has less validity than this at the travel date. Default 6. */
  passportMinValidityMonths?: number;
}

export function fullName(traveller: Pick<Traveller, 'givenNames' | 'surname'>): string {
  return [traveller.givenNames, traveller.surname]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(' ');
}

function bandOf(
  traveller: Traveller,
  travelDate: ISODate,
  rules: AgeRules,
  warnings: string[],
): { band: PassengerBand; age?: number } {
  const dob = traveller.dateOfBirth;
  if (!dob) {
    warnings.push('Date of birth missing');
    return { band: 'unknown' };
  }
  if (!isISODate(dob)) {
    warnings.push('Date of birth is not a valid date');
    return { band: 'unknown' };
  }
  const age = ageOnDate(dob, travelDate);
  if (age < 0) {
    warnings.push('Date of birth is after the travel date');
    return { band: 'unknown' };
  }
  return { band: ageBand(dob, travelDate, rules), age };
}

function passportWarnings(
  traveller: Traveller,
  trip: Trip,
  minMonths: number,
  warnings: string[],
): void {
  const passport = traveller.passport;
  if (!passport) {
    warnings.push('Passport missing');
    return;
  }
  const expiry = passport.expiryDate;
  if (!isISODate(expiry)) {
    warnings.push('Passport expiry date is not a valid date');
    return;
  }
  if (compareDates(expiry, trip.travelDate) < 0) {
    warnings.push('Passport expires before the travel date');
  } else if (trip.returnDate && isISODate(trip.returnDate) && compareDates(expiry, trip.returnDate) < 0) {
    warnings.push('Passport expires before the return date');
  } else if (compareDates(expiry, addMonths(trip.travelDate, minMonths)) < 0) {
    warnings.push(`Passport valid for less than ${minMonths} months at the travel date`);
  }
}

/**
 * Turn a trip and its travellers into the ordered list booking forms ask for.
 * Passengers are ordered adults, children, infants, then unknown, keeping the order they
 * were added to the trip within each group. Nothing is guessed: missing data stays missing
 * and shows up as a warning.
 */
export function buildBookingSheet(
  trip: Trip,
  travellers: readonly Traveller[],
  options: BookingSheetOptions = {},
): BookingSheet {
  if (!isISODate(trip.travelDate)) {
    throw new RangeError(`Trip ${trip.id} has an invalid travel date: ${trip.travelDate}`);
  }
  const rules = options.ageRules ?? DEFAULT_AGE_RULES;
  const minMonths = options.passportMinValidityMonths ?? 6;
  const byId = new Map(travellers.map((traveller) => [traveller.id, traveller]));
  const travelling = options.travellingIds ? new Set(options.travellingIds) : undefined;

  const entries: { passenger: BookingPassenger; order: number }[] = [];
  trip.travellerIds.forEach((id, order) => {
    if (travelling && !travelling.has(id)) return;
    const traveller = byId.get(id);
    if (!traveller) throw new Error(`Traveller ${id} is on trip ${trip.id} but was not provided`);

    const warnings: string[] = [];
    const { band, age } = bandOf(traveller, trip.travelDate, rules, warnings);
    passportWarnings(traveller, trip, minMonths, warnings);
    if (band === 'adult' && !traveller.pan) warnings.push('PAN missing');
    if (!traveller.surname?.trim()) {
      warnings.push('Single name: check how the booking site wants it entered');
    }

    const passport = traveller.passport;
    const passenger: BookingPassenger = {
      number: 0,
      bandNumber: 0,
      band,
      travellerId: traveller.id,
      givenNames: traveller.givenNames,
      fullName: fullName(traveller),
      warnings,
    };
    if (age !== undefined) passenger.ageOnTravelDate = age;
    if (traveller.title) passenger.title = traveller.title;
    if (traveller.surname?.trim()) passenger.surname = traveller.surname.trim();
    if (traveller.dateOfBirth) passenger.dateOfBirth = traveller.dateOfBirth;
    if (traveller.gender) passenger.gender = traveller.gender;
    if (traveller.nationality) passenger.nationality = traveller.nationality;
    if (traveller.phone) passenger.phone = traveller.phone;
    if (traveller.email) passenger.email = traveller.email;
    if (passport) {
      passenger.passportNumber = passport.number;
      passenger.passportExpiryDate = passport.expiryDate;
      if (passport.issueDate) passenger.passportIssueDate = passport.issueDate;
      if (passport.placeOfIssue) passenger.passportPlaceOfIssue = passport.placeOfIssue;
    }
    if (traveller.pan) passenger.panNumber = traveller.pan.number;
    entries.push({ passenger, order });
  });

  entries.sort(
    (a, b) =>
      BAND_ORDER.indexOf(a.passenger.band) - BAND_ORDER.indexOf(b.passenger.band) ||
      a.order - b.order,
  );

  const countPerBand = new Map<PassengerBand, number>();
  const passengers = entries.map(({ passenger }, index) => {
    const next = (countPerBand.get(passenger.band) ?? 0) + 1;
    countPerBand.set(passenger.band, next);
    passenger.number = index + 1;
    passenger.bandNumber = next;
    return passenger;
  });

  const sheet: BookingSheet = {
    tripId: trip.id,
    destinations: [...trip.destinations],
    travelDate: trip.travelDate,
    passengers,
  };
  if (trip.returnDate) sheet.returnDate = trip.returnDate;
  if (trip.leadContact) sheet.leadContact = trip.leadContact;
  return sheet;
}

/** The value of one field for a passenger, or undefined when it is empty. */
export function passengerValue(passenger: BookingPassenger, field: BookingField): string | undefined {
  const value = passenger[field];
  if (value === undefined || value === null) return undefined;
  const text = String(value).trim();
  return text === '' ? undefined : text;
}

const TEXT_FIELDS: readonly { field: BookingField; label: string }[] = [
  { field: 'fullName', label: 'Name' },
  { field: 'givenNames', label: 'Given names' },
  { field: 'surname', label: 'Surname' },
  { field: 'dateOfBirth', label: 'Date of birth' },
  { field: 'gender', label: 'Gender' },
  { field: 'nationality', label: 'Nationality' },
  { field: 'passportNumber', label: 'Passport number' },
  { field: 'passportIssueDate', label: 'Passport issued' },
  { field: 'passportExpiryDate', label: 'Passport expires' },
  { field: 'passportPlaceOfIssue', label: 'Passport place of issue' },
  { field: 'panNumber', label: 'PAN' },
  { field: 'phone', label: 'Phone' },
  { field: 'email', label: 'Email' },
];

/** Plain text of the whole sheet, for a one-click copy. Dates are written like 12 May 1990. */
export function sheetToText(sheet: BookingSheet): string {
  const where = sheet.destinations.length > 0 ? sheet.destinations.join(' + ') : 'destination not set';
  const lines = [`Trip to ${where} on ${formatDate(sheet.travelDate, 'DD MMM YYYY')}`];

  for (const passenger of sheet.passengers) {
    lines.push('', `Passenger ${passenger.number} (${passenger.band})`);
    for (const { field, label } of TEXT_FIELDS) {
      const value = passengerValue(passenger, field);
      if (value === undefined) continue;
      const shown = DATE_FIELDS.includes(field) && isISODate(value) ? formatDate(value, 'DD MMM YYYY') : value;
      lines.push(`  ${label}: ${shown}`);
    }
    for (const warning of passenger.warnings) lines.push(`  Warning: ${warning}`);
  }
  return lines.join('\n');
}
