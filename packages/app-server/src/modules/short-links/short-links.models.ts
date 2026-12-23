export {
  buildNoteBaseUrl,
  buildSinkCreateUrl,
  DEFAULT_SHORT_SLUG_LENGTH,
  generateShortSlug,
  isValidShortSlug,
  normalizeShortSlug,
  SHORT_SLUG_ALPHABET,
  SHORT_SLUG_MAX_LENGTH,
  SHORT_SLUG_REGEX,
};

const DEFAULT_SHORT_SLUG_LENGTH = 4;
const SHORT_SLUG_MAX_LENGTH = 64;
const SHORT_SLUG_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';
const SHORT_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RESERVED_SHORT_SLUGS = new Set(['dashboard', 'api', '_docs', '_assets']);

function normalizeShortSlug(value?: string | null): string {
  return (value ?? '').trim().replace(/^\/+|\/+$/g, '').toLowerCase();
}

function isValidShortSlug(slug: string): boolean {
  return slug.length > 0
    && slug.length <= SHORT_SLUG_MAX_LENGTH
    && SHORT_SLUG_REGEX.test(slug)
    && !RESERVED_SHORT_SLUGS.has(slug);
}

function generateShortSlug({
  length = DEFAULT_SHORT_SLUG_LENGTH,
  fillRandomValues = (bytes: Uint8Array) => crypto.getRandomValues(bytes),
}: {
  length?: number;
  fillRandomValues?: (bytes: Uint8Array) => Uint8Array;
} = {}): string {
  const limit = 256 - (256 % SHORT_SLUG_ALPHABET.length);
  let slug = '';

  while (slug.length < length) {
    const bytes = new Uint8Array(Math.max(8, (length - slug.length) * 2));
    fillRandomValues(bytes);

    for (const byte of bytes) {
      if (byte >= limit) {
        continue;
      }

      slug += SHORT_SLUG_ALPHABET[byte % SHORT_SLUG_ALPHABET.length];

      if (slug.length === length) {
        break;
      }
    }
  }

  return slug;
}

function buildNoteBaseUrl({
  instanceUrl,
  viewNotePathPrefix,
  noteId,
}: {
  instanceUrl: string;
  viewNotePathPrefix?: string;
  noteId: string;
}): string {
  const baseUrl = instanceUrl.replace(/\/+$/, '');
  const prefix = (viewNotePathPrefix ?? '').replace(/^\/+|\/+$/g, '');

  return `${baseUrl}/${prefix ? `${prefix}/` : ''}${encodeURIComponent(noteId)}`;
}

function buildSinkCreateUrl({ sinkBaseUrl }: { sinkBaseUrl: string }): string {
  return `${sinkBaseUrl.replace(/\/+$/, '')}/api/link/create`;
}
