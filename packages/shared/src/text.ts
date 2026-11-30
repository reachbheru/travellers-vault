/**
 * Clean text for matching: lowercase, Latin accents removed, whitespace collapsed.
 * Only the Combining Diacritical Marks block is stripped, so scripts such as Devanagari
 * keep their vowel signs.
 */
export function normalizeText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/\s+/gu, ' ')
    .trim();
}

/**
 * Split text into words. Hyphenated and apostrophe names are kept whole and also split:
 * "Anne-Marie" gives "anne-marie", "anne", "marie". Initials stay as one-letter words.
 */
export function tokenize(input: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const push = (word: string): void => {
    if (word && !seen.has(word)) {
      seen.add(word);
      out.push(word);
    }
  };

  const text = normalizeText(input).replace(/’/gu, "'");
  for (const raw of text.split(/[^\p{L}\p{N}\p{M}'-]+/u)) {
    const word = raw.replace(/^['-]+|['-]+$/gu, '');
    if (!word) continue;
    push(word);
    if (/['-]/.test(word)) {
      for (const part of word.split(/['-]+/)) push(part);
    }
  }
  return out;
}
