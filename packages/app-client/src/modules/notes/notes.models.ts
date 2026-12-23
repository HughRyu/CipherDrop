import { joinUrlPaths } from '@corentinth/chisels';
import { sample, times } from 'lodash-es';

export { createRandomPassword, SHORT_SLUG_MAX_LENGTH };

const SHORT_SLUG_MAX_LENGTH = 64;
const SHORT_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RESERVED_SHORT_SLUGS = new Set(['dashboard', 'api', '_docs', '_assets']);

function createRandomPassword({ length = 16 }: { length?: number } = {}): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  const numbers = '0123456789';
  const specialChars = '!@#$%^&*()_+';

  const corpus = alphabet + alphabet.toUpperCase() + numbers + specialChars;

  return times(length, () => sample(corpus)).join('');
}

export function buildShortNoteUrl({ noteUrl, shortLink }: { noteUrl: string; shortLink?: string }): string {
  if (!shortLink) {
    return noteUrl;
  }

  try {
    const originalUrl = new URL(noteUrl);
    const shortUrl = new URL(shortLink);

    if (!['http:', 'https:'].includes(shortUrl.protocol) || shortUrl.hash || !originalUrl.hash) {
      return noteUrl;
    }

    return `${shortUrl.href}${originalUrl.hash}`;
  } catch {
    return noteUrl;
  }
}

export function getRawUploadSizeBytes({ content, files }: { content: string; files: { size: number }[] }): number {
  const contentBytes = new TextEncoder().encode(content).byteLength;
  const attachmentsBytes = files.reduce((total, file) => total + file.size, 0);

  return contentBytes + attachmentsBytes;
}

export function normalizeShortSlug(value?: string | null): string {
  return (value ?? '').trim().replace(/^\/+|\/+$/g, '').toLowerCase();
}

export function getShortSlugValidationError(value?: string | null): 'too-long' | 'invalid' | 'reserved' | null {
  const slug = normalizeShortSlug(value);

  if (!slug) {
    return null;
  }

  if (slug.length > SHORT_SLUG_MAX_LENGTH) {
    return 'too-long';
  }

  if (!SHORT_SLUG_REGEX.test(slug)) {
    return 'invalid';
  }

  if (RESERVED_SHORT_SLUGS.has(slug)) {
    return 'reserved';
  }

  return null;
}

export function buildViewNotePagePath({ prefix }: { prefix?: string | null }): string {
  const noteIdParam = '/:noteId';

  if (!prefix || prefix === '' || prefix === '/') {
    return noteIdParam;
  }

  return `/${joinUrlPaths(prefix, noteIdParam)}`;
}
