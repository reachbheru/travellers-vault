import type { Traveller, Trip } from '../src/index.js';

/** Synthetic people only. Never put real documents in tests. */
export const rahul: Traveller = {
  id: 't1',
  title: 'Mr',
  givenNames: 'Rahul',
  surname: 'Sharma',
  dateOfBirth: '1988-05-12',
  gender: 'male',
  nationality: 'Indian',
  phone: '+91 98765 54321',
  passport: {
    number: 'N1234567',
    issueDate: '2019-03-01',
    expiryDate: '2029-02-28',
    placeOfIssue: 'Mumbai',
  },
  pan: { number: 'ABCPS1234D' },
};

export const priya: Traveller = {
  id: 't2',
  title: 'Mrs',
  givenNames: 'Priya',
  surname: 'Sharma',
  dateOfBirth: '1990-09-30',
  gender: 'female',
  nationality: 'Indian',
  passport: { number: 'P7654321', expiryDate: '2028-11-15' },
  pan: { number: 'BCDPS2345E' },
};

/** Nine years old on the Dubai trip, so a child. Passport has under six months left. */
export const aarav: Traveller = {
  id: 't3',
  title: 'Mstr',
  givenNames: 'Aarav',
  surname: 'Sharma',
  dateOfBirth: '2017-01-20',
  gender: 'male',
  nationality: 'Indian',
  passport: { number: 'R1111111', expiryDate: '2027-01-19' },
};

/** One year old on the Dubai trip, so an infant. */
export const meera: Traveller = {
  id: 't4',
  givenNames: 'Meera',
  surname: 'Sharma',
  dateOfBirth: '2025-06-01',
  gender: 'female',
  nationality: 'Indian',
  passport: { number: 'S2222222', expiryDate: '2030-06-01' },
};

export const allTravellers: Traveller[] = [rahul, priya, aarav, meera];

/** The child is listed first on purpose, to check that the sheet reorders passengers. */
export const dubaiTrip: Trip = {
  id: 'trip1',
  destinations: ['Dubai'],
  travelDate: '2026-12-12',
  returnDate: '2026-12-19',
  familyName: 'Sharma family',
  leadContact: { name: 'Rahul Sharma', phone: '+91 98765 54321' },
  travellerIds: ['t3', 't1', 't4', 't2'],
};
