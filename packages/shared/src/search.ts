import { MONTH_NAMES, isISODate, parseISODate } from './dates.js';
import { normalizeText, tokenize } from './text.js';
import type { ISODate } from './types.js';

/** Shortest and longest word start that is stored, so half-typed words match. */
export const MIN_PREFIX_LENGTH = 2;
export const MAX_PREFIX_LENGTH = 8;

export interface SearchWordsInput {
  travellerNames: string[];
  destinations: string[];
  travelDate?: ISODate;
  familyName?: string;
  leadContactName?: string;
  leadContactPhone?: string;
}

function addWord(words: Set<string>, word: string): void {
  words.add(word);
  if (!/^\p{L}/u.test(word)) return;
  const chars = Array.from(word);
  const longest = Math.min(chars.length, MAX_PREFIX_LENGTH);
  for (let length = MIN_PREFIX_LENGTH; length <= longest; length += 1) {
    words.add(chars.slice(0, length).join(''));
  }
}

/**
 * The words stored on a trip so it can be found by any name, destination or month,
 * in any order, including half-typed words. The result is sorted and has no duplicates.
 */
export function buildSearchWords(input: SearchWordsInput): string[] {
  const words = new Set<string>();

  const texts = [
    ...input.travellerNames,
    ...input.destinations,
    input.familyName,
    input.leadContactName,
  ];
  for (const text of texts) {
    if (!text) continue;
    for (const token of tokenize(text)) addWord(words, token);
  }

  if (input.travelDate && isISODate(input.travelDate)) {
    const { year, month } = parseISODate(input.travelDate);
    addWord(words, normalizeText(MONTH_NAMES[month - 1] as string));
    words.add(String(year));
  }

  const digits = (input.leadContactPhone ?? '').replace(/\D+/g, '');
  for (const length of [4, 5, 6]) {
    if (digits.length >= length) words.add(digits.slice(-length));
  }

  return [...words].sort();
}

/**
 * Turn what ops typed into the words a trip must contain. Every returned word must match.
 * One-letter words and short numbers are ignored, long words are cut to the stored prefix
 * length, and long numbers keep their last six digits (a phone number without country code).
 */
export function queryWords(query: string): string[] {
  const out = new Set<string>();
  for (const token of tokenize(query)) {
    if (/^\d+$/.test(token)) {
      if (token.length >= 4) out.add(token.length > 6 ? token.slice(-6) : token);
      continue;
    }
    const chars = Array.from(token);
    if (chars.length < MIN_PREFIX_LENGTH) continue;
    out.add(chars.slice(0, MAX_PREFIX_LENGTH).join(''));
  }
  return [...out];
}

/** True when every query word is among the stored words. An empty query matches nothing. */
export function matchesQuery(storedWords: readonly string[], query: string): boolean {
  const wanted = queryWords(query);
  if (wanted.length === 0) return false;
  const stored = new Set(storedWords);
  return wanted.every((word) => stored.has(word));
}
