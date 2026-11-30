/** A calendar date written as YYYY-MM-DD. It has no time zone on purpose. */
export type ISODate = string;

export type Gender = 'male' | 'female' | 'other';

/** Age group on the travel date. Fares and booking forms depend on it. */
export type AgeBand = 'adult' | 'child' | 'infant';

export interface PassportDetails {
  number: string;
  issueDate?: ISODate;
  expiryDate: ISODate;
  placeOfIssue?: string;
}

export interface PanDetails {
  number: string;
}

/**
 * One real person. Their details live once, whatever number of trips they join.
 * `passport` and `pan` hold the active documents as resolved for use in a booking.
 */
export interface Traveller {
  id: string;
  title?: string;
  givenNames: string;
  /** Left empty for people with a single name. */
  surname?: string;
  dateOfBirth?: ISODate;
  gender?: Gender;
  nationality?: string;
  phone?: string;
  email?: string;
  passport?: PassportDetails;
  pan?: PanDetails;
}

export interface LeadContact {
  name?: string;
  phone?: string;
  email?: string;
}

/** One booking effort: a destination and a date, with one or more travellers. */
export interface Trip {
  id: string;
  /** Zero (not decided yet), one, or several destinations. */
  destinations: string[];
  travelDate: ISODate;
  returnDate?: ISODate;
  familyName?: string;
  leadContact?: LeadContact;
  /** Traveller ids in the order they were added to the trip. */
  travellerIds: string[];
}
