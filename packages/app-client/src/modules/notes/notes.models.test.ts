import { describe, expect, test } from 'vitest';
import { buildShortNoteUrl, buildViewNotePagePath, getRawUploadSizeBytes, getShortSlugValidationError, normalizeShortSlug, SHORT_SLUG_MAX_LENGTH } from './notes.models';

describe('notes models', () => {
  describe('getRawUploadSizeBytes', () => {
    test('counts UTF-8 note content plus all attachment byte sizes', () => {
      expect(getRawUploadSizeBytes({ content: 'héllo', files: [{ size: 10 }, { size: 20 }] })).toBe(36);
      expect(getRawUploadSizeBytes({ content: '你好', files: [] })).toBe(6);
      expect(getRawUploadSizeBytes({ content: '', files: [] })).toBe(0);
    });
  });

  describe('short slug validation', () => {
    test('normalizes custom slugs to lowercase without surrounding spaces or slashes', () => {
      expect(normalizeShortSlug('  /My-Note/  ')).toBe('my-note');
      expect(normalizeShortSlug(undefined)).toBe('');
    });

    test('accepts empty or valid custom slugs', () => {
      expect(getShortSlugValidationError('')).toBeNull();
      expect(getShortSlugValidationError('   ')).toBeNull();
      expect(getShortSlugValidationError('team-update-2')).toBeNull();
      expect(getShortSlugValidationError('abcd')).toBeNull();
    });

    test.each([
      ['ab cd', 'invalid'],
      ['-note', 'invalid'],
      ['note-', 'invalid'],
      ['two--hyphens', 'invalid'],
      ['under_score', 'invalid'],
      ['dashboard', 'reserved'],
      ['API', 'reserved'],
      ['a'.repeat(SHORT_SLUG_MAX_LENGTH + 1), 'too-long'],
    ])('reports %j as %s', (slug, error) => {
      expect(getShortSlugValidationError(slug)).toBe(error);
    });
  });
  describe('buildShortNoteUrl', () => {
    test('uses the clean Sink short link as the complete displayed and copied URL', () => {
      expect(buildShortNoteUrl({
        noteUrl: 'https://enc.example.com/01abcdef#dar:secret-key',
        shortLink: 'https://s.example.com/56',
      })).toBe('https://s.example.com/56');
    });

    test('does not append a hash fragment to the short link', () => {
      expect(buildShortNoteUrl({
        noteUrl: 'https://enc.example.com/01abcdef#pw:dar:secret-key',
        shortLink: 'https://s.example.com/my-note',
      })).toBe('https://s.example.com/my-note');
    });

    test('falls back to the original full note URL when no usable short link is returned', () => {
      const noteUrl = 'https://enc.example.com/01abcdef#pw:dar:secret-key';

      expect(buildShortNoteUrl({ noteUrl })).toBe(noteUrl);
      expect(buildShortNoteUrl({ noteUrl, shortLink: '' })).toBe(noteUrl);
      expect(buildShortNoteUrl({ noteUrl, shortLink: 'not a url' })).toBe(noteUrl);
      expect(buildShortNoteUrl({ noteUrl, shortLink: 'javascript:alert(1)' })).toBe(noteUrl);
      expect(buildShortNoteUrl({ noteUrl, shortLink: 'https://s.example.com/56#unexpected' })).toBe(noteUrl);
    });
  });

  describe('buildViewNotePagePath', () => {
    describe('when self-hosting, user can configure a prefix for the view note page', () => {
      test('for nullish or empty prefix, the path is /:noteId', () => {
        expect(buildViewNotePagePath({ prefix: null })).toBe('/:noteId');
        expect(buildViewNotePagePath({ prefix: '' })).toBe('/:noteId');
        expect(buildViewNotePagePath({ prefix: '/' })).toBe('/:noteId');
        expect(buildViewNotePagePath({ prefix: undefined })).toBe('/:noteId');
        expect(buildViewNotePagePath({ })).toBe('/:noteId');
      });

      test('for a non-empty prefix, the prefix is prepended to the noteId param', () => {
        expect(buildViewNotePagePath({ prefix: 'test' })).toBe('/test/:noteId');
        expect(buildViewNotePagePath({ prefix: '/test' })).toBe('/test/:noteId');
        expect(buildViewNotePagePath({ prefix: 'test/' })).toBe('/test/:noteId');
        expect(buildViewNotePagePath({ prefix: '/test/' })).toBe('/test/:noteId');
        expect(buildViewNotePagePath({ prefix: 'test/prefix' })).toBe('/test/prefix/:noteId');
        expect(buildViewNotePagePath({ prefix: 'test/prefix/' })).toBe('/test/prefix/:noteId');
        expect(buildViewNotePagePath({ prefix: '/test/prefix' })).toBe('/test/prefix/:noteId');
        expect(buildViewNotePagePath({ prefix: '/test/prefix/' })).toBe('/test/prefix/:noteId');
      });
    });
  });
});
