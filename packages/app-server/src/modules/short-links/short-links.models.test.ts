import { describe, expect, test } from 'vitest';
import {
  buildNoteBaseUrl,
  buildSinkCreateUrl,
  DEFAULT_SHORT_SLUG_LENGTH,
  generateShortSlug,
  isValidShortSlug,
  normalizeShortSlug,
  SHORT_SLUG_ALPHABET,
} from './short-links.models';

describe('short-links models', () => {
  describe('buildNoteBaseUrl', () => {
    test('builds the long note URL without a fragment', () => {
      expect(buildNoteBaseUrl({
        instanceUrl: 'https://cipherdrop.example.com',
        viewNotePathPrefix: '/',
        noteId: '01abcdef',
      })).toBe('https://cipherdrop.example.com/01abcdef');
    });

    test('handles trailing slashes, view prefixes, and instance subpaths', () => {
      expect(buildNoteBaseUrl({
        instanceUrl: 'https://example.com/enclosed/',
        viewNotePathPrefix: '/notes/view/',
        noteId: '01abcdef',
      })).toBe('https://example.com/enclosed/notes/view/01abcdef');

      expect(buildNoteBaseUrl({
        instanceUrl: 'https://example.com/',
        viewNotePathPrefix: '',
        noteId: '01abcdef',
      })).toBe('https://example.com/01abcdef');
    });
  });

  test('builds the Sink create endpoint from a base URL', () => {
    expect(buildSinkCreateUrl({ sinkBaseUrl: 'https://sink.example.com/' })).toBe('https://sink.example.com/api/link/create');
    expect(buildSinkCreateUrl({ sinkBaseUrl: 'https://sink.example.com' })).toBe('https://sink.example.com/api/link/create');
  });

  describe('normalizeShortSlug', () => {
    test('trims whitespace and surrounding slashes and lowercases', () => {
      expect(normalizeShortSlug('  /My-Note/  ')).toBe('my-note');
      expect(normalizeShortSlug(undefined)).toBe('');
    });
  });

  describe('isValidShortSlug', () => {
    test('accepts short slugs with letters, digits, and single hyphens', () => {
      expect(isValidShortSlug('ab2k')).toBe(true);
      expect(isValidShortSlug('my-note-2')).toBe(true);
      expect(isValidShortSlug('a')).toBe(true);
    });

    test.each(['', 'ab cd', '-note', 'note-', 'two--hyphens', 'under_score', 'ümlaut', 'a'.repeat(65), 'dashboard', 'api'])('rejects invalid or reserved slug %j', (slug) => {
      expect(isValidShortSlug(slug)).toBe(false);
    });
  });

  describe('generateShortSlug', () => {
    test('defaults to four characters from the Sink-safe alphabet', () => {
      const slug = generateShortSlug();

      expect(slug).toHaveLength(DEFAULT_SHORT_SLUG_LENGTH);
      expect(slug).toHaveLength(4);
      expect([...slug].every(char => SHORT_SLUG_ALPHABET.includes(char))).toBe(true);
    });

    test('maps random bytes deterministically and skips rejected bytes', () => {
      let call = 0;
      const slug = generateShortSlug({
        fillRandomValues: (bytes) => {
          call++;
          bytes.set([255, 0, 1, 2, 3, 4, 5, 6]);
          return bytes;
        },
      });

      expect(slug).toBe('2345');
      expect(call).toBe(1);
    });
  });
});
