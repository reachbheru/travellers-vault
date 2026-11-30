import { describe, expect, it } from 'vitest';
import {
  buildBookingSheet,
  fullName,
  passengerValue,
  sheetToText,
  type Traveller,
  type Trip,
} from '../src/index.js';
import { aarav, allTravellers, dubaiTrip, meera, priya, rahul } from './fixtures.js';

describe('buildBookingSheet', () => {
  const sheet = buildBookingSheet(dubaiTrip, allTravellers);

  it('orders adults, then children, then infants, keeping trip order inside a group', () => {
    expect(sheet.passengers.map((p) => p.travellerId)).toEqual(['t1', 't2', 't3', 't4']);
    expect(sheet.passengers.map((p) => p.band)).toEqual(['adult', 'adult', 'child', 'infant']);
  });

  it('numbers passengers overall and within their group', () => {
    expect(sheet.passengers.map((p) => p.number)).toEqual([1, 2, 3, 4]);
    expect(sheet.passengers.map((p) => p.bandNumber)).toEqual([1, 2, 1, 1]);
  });

  it('works out age on the travel date', () => {
    expect(sheet.passengers.map((p) => p.ageOnTravelDate)).toEqual([38, 36, 9, 1]);
  });

  it('copies trip facts onto the sheet', () => {
    expect(sheet).toMatchObject({
      tripId: 'trip1',
      destinations: ['Dubai'],
      travelDate: '2026-12-12',
      returnDate: '2026-12-19',
    });
  });

  it('carries each person\'s details', () => {
    expect(sheet.passengers[0]).toMatchObject({
      title: 'Mr',
      givenNames: 'Rahul',
      surname: 'Sharma',
      fullName: 'Rahul Sharma',
      dateOfBirth: '1988-05-12',
      gender: 'male',
      passportNumber: 'N1234567',
      passportIssueDate: '2019-03-01',
      passportExpiryDate: '2029-02-28',
      passportPlaceOfIssue: 'Mumbai',
      panNumber: 'ABCPS1234D',
    });
  });

  it('leaves missing details out instead of guessing', () => {
    const infant = sheet.passengers[3];
    expect(infant).toBeDefined();
    expect(infant && 'title' in infant).toBe(false);
    expect(infant && 'panNumber' in infant).toBe(false);
  });

  it('has no warnings for complete, valid travellers', () => {
    expect(sheet.passengers[0]?.warnings).toEqual([]);
    expect(sheet.passengers[1]?.warnings).toEqual([]);
    expect(sheet.passengers[3]?.warnings).toEqual([]);
  });

  it('warns when a passport has under six months left at the travel date', () => {
    expect(sheet.passengers[2]?.warnings).toEqual(['Passport valid for less than 6 months at the travel date']);
  });

  it('only includes the travellers who are going this time', () => {
    const partial = buildBookingSheet(dubaiTrip, allTravellers, { travellingIds: ['t1', 't4'] });
    expect(partial.passengers.map((p) => p.travellerId)).toEqual(['t1', 't4']);
    expect(partial.passengers.map((p) => p.number)).toEqual([1, 2]);
  });

  it('can use other airline age rules', () => {
    const strict = buildBookingSheet(dubaiTrip, allTravellers, {
      ageRules: { infantMaxAge: 0, childMaxAge: 8 },
    });
    expect(strict.passengers.map((p) => p.band)).toEqual(['adult', 'adult', 'adult', 'child']);
  });
});

describe('warnings', () => {
  const trip = (travellerIds: string[], extra: Partial<Trip> = {}): Trip => ({
    id: 'tripX',
    destinations: [],
    travelDate: '2026-12-12',
    travellerIds,
    ...extra,
  });
  const build = (traveller: Traveller, tripExtra: Partial<Trip> = {}) =>
    buildBookingSheet(trip([traveller.id], tripExtra), [traveller]).passengers[0];

  it('flags a missing passport', () => {
    const { passport: _passport, ...noPassport } = rahul;
    expect(build(noPassport)?.warnings).toContain('Passport missing');
  });

  it('flags a passport that expires before travel', () => {
    const traveller = { ...rahul, passport: { number: 'X1', expiryDate: '2026-12-01' } };
    expect(build(traveller)?.warnings).toEqual(['Passport expires before the travel date']);
  });

  it('flags a passport that expires before the return date', () => {
    const traveller = { ...rahul, passport: { number: 'X1', expiryDate: '2026-12-15' } };
    expect(build(traveller, { returnDate: '2026-12-19' })?.warnings).toEqual([
      'Passport expires before the return date',
    ]);
  });

  it('flags an invalid passport expiry date', () => {
    const traveller = { ...rahul, passport: { number: 'X1', expiryDate: '2029-02-30' } };
    expect(build(traveller)?.warnings).toEqual(['Passport expiry date is not a valid date']);
  });

  it('asks for a PAN only for adults', () => {
    const { pan: _pan, ...noPan } = rahul;
    expect(build(noPan)?.warnings).toEqual(['PAN missing']);
    expect(build(aarav)?.warnings).not.toContain('PAN missing');
  });

  it('puts people without a date of birth in an unknown group at the end', () => {
    const { dateOfBirth: _dob, ...noDob } = priya;
    const sheet = buildBookingSheet(
      { id: 'tripY', destinations: [], travelDate: '2026-12-12', travellerIds: ['t2', 't1'] },
      [noDob, rahul],
    );
    expect(sheet.passengers.map((p) => [p.travellerId, p.band])).toEqual([
      ['t1', 'adult'],
      ['t2', 'unknown'],
    ]);
    expect(sheet.passengers[1]?.warnings).toContain('Date of birth missing');
  });

  it('flags a birth date after the travel date', () => {
    const traveller = { ...rahul, dateOfBirth: '2030-01-01' };
    const passenger = build(traveller);
    expect(passenger?.band).toBe('unknown');
    expect(passenger?.warnings).toContain('Date of birth is after the travel date');
  });

  it('flags an invalid birth date', () => {
    const passenger = build({ ...rahul, dateOfBirth: '1988-13-40' });
    expect(passenger?.band).toBe('unknown');
    expect(passenger?.warnings).toContain('Date of birth is not a valid date');
  });

  it('flags single-name travellers and leaves the surname out', () => {
    const { surname: _surname, ...single } = { ...rahul, givenNames: 'Mahesh' };
    const passenger = build(single);
    expect(passenger?.fullName).toBe('Mahesh');
    expect(passenger && 'surname' in passenger).toBe(false);
    expect(passenger?.warnings).toContain('Single name: check how the booking site wants it entered');
  });
});

describe('errors', () => {
  it('throws when the trip date is invalid', () => {
    expect(() => buildBookingSheet({ ...dubaiTrip, travelDate: '2026-02-30' }, allTravellers)).toThrow(RangeError);
  });

  it('throws when a traveller on the trip was not provided', () => {
    expect(() => buildBookingSheet(dubaiTrip, [rahul, priya, aarav])).toThrow(/t4/);
  });
});

describe('fullName and passengerValue', () => {
  it('joins given names and surname, trimming gaps', () => {
    expect(fullName({ givenNames: ' Rahul ', surname: ' Sharma ' })).toBe('Rahul Sharma');
    expect(fullName({ givenNames: 'Mahesh' })).toBe('Mahesh');
  });

  it('returns undefined for empty values', () => {
    const [first] = buildBookingSheet(dubaiTrip, allTravellers).passengers;
    expect(first && passengerValue(first, 'givenNames')).toBe('Rahul');
    expect(first && passengerValue(first, 'band')).toBe('adult');
    const infant = buildBookingSheet(dubaiTrip, [rahul, priya, aarav, { ...meera, title: '  ' }]).passengers[3];
    expect(infant && passengerValue(infant, 'title')).toBeUndefined();
    expect(infant && passengerValue(infant, 'panNumber')).toBeUndefined();
  });
});

describe('sheetToText', () => {
  const text = sheetToText(buildBookingSheet(dubaiTrip, allTravellers));

  it('starts with the trip', () => {
    expect(text.split('\n')[0]).toBe('Trip to Dubai on 12 Dec 2026');
  });

  it('lists each passenger with readable dates', () => {
    expect(text).toContain('Passenger 1 (adult)');
    expect(text).toContain('  Name: Rahul Sharma');
    expect(text).toContain('  Date of birth: 12 May 1988');
    expect(text).toContain('Passenger 4 (infant)');
  });

  it('includes warnings', () => {
    expect(text).toContain('  Warning: Passport valid for less than 6 months at the travel date');
  });

  it('says so when the destination is not set', () => {
    const sheet = buildBookingSheet({ ...dubaiTrip, destinations: [] }, allTravellers);
    expect(sheetToText(sheet).split('\n')[0]).toBe('Trip to destination not set on 12 Dec 2026');
  });
});
