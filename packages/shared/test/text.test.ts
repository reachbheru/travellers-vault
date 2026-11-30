import { describe, expect, it } from 'vitest';
import { normalizeText, tokenize } from '../src/index.js';

describe('normalizeText', () => {
  it('lowercases, removes Latin accents and collapses spaces', () => {
    expect(normalizeText('  Zoë   MÜLLER ')).toBe('zoe muller');
  });

  it('keeps Devanagari vowel signs intact', () => {
    expect(normalizeText('राहुल शर्मा')).toBe('राहुल शर्मा');
  });

  it('handles an empty string', () => {
    expect(normalizeText('')).toBe('');
  });
});

describe('tokenize', () => {
  it('splits plain names', () => {
    expect(tokenize('Rahul Sharma')).toEqual(['rahul', 'sharma']);
  });

  it('keeps hyphenated names whole and also split', () => {
    expect(tokenize('Anne-Marie Dubois')).toEqual(['anne-marie', 'anne', 'marie', 'dubois']);
  });

  it('treats apostrophes like hyphens, including the curly one', () => {
    expect(tokenize("O'Brien")).toEqual(["o'brien", 'o', 'brien']);
    expect(tokenize('O’Brien')).toEqual(["o'brien", 'o', 'brien']);
  });

  it('keeps initials as one-letter words', () => {
    expect(tokenize('R. Kumar')).toEqual(['r', 'kumar']);
  });

  it('removes duplicates and stray punctuation', () => {
    expect(tokenize('- Rahul, rahul! -')).toEqual(['rahul']);
  });

  it('splits Devanagari names on spaces without dropping marks', () => {
    expect(tokenize('राहुल शर्मा')).toEqual(['राहुल', 'शर्मा']);
  });

  it('returns nothing for empty input', () => {
    expect(tokenize('   ')).toEqual([]);
  });
});
