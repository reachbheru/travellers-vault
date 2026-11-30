import { describe, expect, it } from 'vitest';
import { buildSearchWords, matchesQuery, queryWords } from '../src/index.js';

const dubai = buildSearchWords({
  travellerNames: ['Rahul Sharma', 'Priya Sharma', 'Aarav Sharma', 'Meera Sharma'],
  destinations: ['Dubai'],
  travelDate: '2026-12-12',
  familyName: 'Sharma family',
  leadContactName: 'Rahul Sharma',
  leadContactPhone: '+91 98765 54321',
});

describe('buildSearchWords', () => {
  it('contains every name, destination, month, year and family word', () => {
    for (const word of ['rahul', 'priya', 'aarav', 'meera', 'sharma', 'family', 'dubai', 'december', '2026']) {
      expect(dubai).toContain(word);
    }
  });

  it('contains word starts from two letters, but never one letter or a bare prefix of a number', () => {
    expect(dubai).toContain('ra');
    expect(dubai).toContain('rah');
    expect(dubai).toContain('dec');
    expect(dubai).not.toContain('r');
    expect(dubai).not.toContain('20');
  });

  it('stops prefixes at eight letters but keeps the whole word', () => {
    const words = buildSearchWords({ travellerNames: [], destinations: ['Visakhapatnam'], });
    expect(words).toContain('visakhap');
    expect(words).toContain('visakhapatnam');
    expect(words).not.toContain('visakhapa-');
    expect(words).not.toContain('visakhapat');
  });

  it('stores the last 4, 5 and 6 digits of the lead contact phone', () => {
    expect(dubai).toEqual(expect.arrayContaining(['4321', '54321', '554321']));
    expect(dubai).not.toContain('987654321');
  });

  it('is sorted and has no duplicates', () => {
    expect([...dubai].sort()).toEqual(dubai);
    expect(new Set(dubai).size).toBe(dubai.length);
  });

  it('works without a destination or date', () => {
    const words = buildSearchWords({ travellerNames: ['Rahul Sharma'], destinations: [] });
    expect(words).toContain('rahul');
    expect(words.some((word) => /^\d{4}$/.test(word))).toBe(false);
  });

  it('ignores an invalid travel date', () => {
    const words = buildSearchWords({ travellerNames: ['Rahul'], destinations: [], travelDate: '2026-02-30' });
    expect(words).not.toContain('2026');
    expect(words).not.toContain('february');
  });

  it('lists every destination of a multi-city trip', () => {
    const words = buildSearchWords({ travellerNames: [], destinations: ['Singapore', 'Bali'] });
    expect(words).toEqual(expect.arrayContaining(['singapore', 'bali', 'sin', 'bal']));
  });

  it('keeps hyphenated names whole and split', () => {
    const words = buildSearchWords({ travellerNames: ['Anne-Marie Dubois'], destinations: [] });
    expect(words).toEqual(expect.arrayContaining(['anne-marie', 'anne-mar', 'anne', 'marie', 'dubois']));
  });

  it('removes accents', () => {
    expect(buildSearchWords({ travellerNames: ['Zoë Müller'], destinations: [] })).toEqual(
      expect.arrayContaining(['zoe', 'muller']),
    );
  });
});

describe('queryWords', () => {
  it('cleans and splits what was typed', () => {
    expect(queryWords('  Rahul   DUBAI ')).toEqual(['rahul', 'dubai']);
  });

  it('cuts long words to the stored prefix length', () => {
    expect(queryWords('hyderabadi')).toEqual(['hyderaba']);
  });

  it('ignores one-letter words and short numbers such as a day of the month', () => {
    expect(queryWords('r 12 dec')).toEqual(['dec']);
  });

  it('keeps years and phone fragments, and the last six digits of a full number', () => {
    expect(queryWords('2026')).toEqual(['2026']);
    expect(queryWords('9876554321')).toEqual(['554321']);
  });

  it('returns nothing for a blank query', () => {
    expect(queryWords('   ')).toEqual([]);
  });
});

describe('matchesQuery', () => {
  it.each([
    ['rahul', true],
    ['rah dub', true],
    ['dubai rahul', true],
    ['dec 2026', true],
    ['priya sharma', true],
    ['sharma family', true],
    ['4321', true],
    ['9876554321', true],
    ['rahl', false],
    ['dubai london', false],
    ['november', false],
    ['', false],
    ['r', false],
  ])('%j matches: %s', (query, expected) => {
    expect(matchesQuery(dubai, query)).toBe(expected);
  });
});
