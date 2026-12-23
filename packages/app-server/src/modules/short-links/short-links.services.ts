import type { Config } from '../app/config/config.types';
import {
  buildNoteBaseUrl,
  buildSinkCreateUrl,
  generateShortSlug,
  isValidShortSlug,
  normalizeShortSlug,
} from './short-links.models';

export { createNoteShortLink, SINK_REQUEST_TIMEOUT_MS };

const SINK_REQUEST_TIMEOUT_MS = 3_000;
const MAX_GENERATED_SLUG_ATTEMPTS = 5;

async function requestSinkCreate({
  targetUrl,
  slug,
  sink,
  fetchImpl,
}: {
  targetUrl: string;
  slug: string;
  sink: Config['shortLink']['sink'];
  fetchImpl: typeof fetch;
}): Promise<{ ok: true; shortLink: string } | { ok: false; conflict: true }> {
  const endpoint = buildSinkCreateUrl({ sinkBaseUrl: sink.baseUrl });

  const response = await fetchImpl(endpoint, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Authorization': `Bearer ${sink.siteToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      url: targetUrl,
      slug,
      tags: ['enclosed'],
    }),
    signal: AbortSignal.timeout(SINK_REQUEST_TIMEOUT_MS),
  });

  if (response.status === 409) {
    return { ok: false, conflict: true };
  }

  if (!response.ok) {
    throw new Error(`Sink returned HTTP ${response.status}`);
  }

  const payload = await response.json() as { shortLink?: unknown };

  if (typeof payload.shortLink !== 'string' || !payload.shortLink) {
    throw new Error('Sink response did not include a shortLink');
  }

  const shortLink = new URL(payload.shortLink);

  if (!['http:', 'https:'].includes(shortLink.protocol) || shortLink.hash || shortLink.pathname !== `/${slug}`) {
    throw new Error('Sink returned an invalid shortLink');
  }

  return { ok: true, shortLink: shortLink.href };
}

async function createNoteShortLink({
  noteId,
  requestedSlug,
  config,
  fetchImpl = fetch,
  generateSlug = generateShortSlug,
}: {
  noteId: string;
  requestedSlug?: string;
  config: Config;
  fetchImpl?: typeof fetch;
  generateSlug?: () => string;
}): Promise<{
    shortLink: string;
    shortSlug: string;
    shortLinkRequestedSlugUnavailable: boolean;
  }> {
  const { sink } = config.shortLink;
  const { instanceUrl, viewNotePathPrefix } = config.public;

  if (!sink.baseUrl || !sink.siteToken || !instanceUrl) {
    throw new Error('Sink short links are not configured');
  }

  const targetUrl = buildNoteBaseUrl({ instanceUrl, viewNotePathPrefix, noteId });
  const normalizedRequestedSlug = normalizeShortSlug(requestedSlug);

  if (normalizedRequestedSlug && !isValidShortSlug(normalizedRequestedSlug)) {
    throw new Error('Invalid requested short slug');
  }

  let shortLinkRequestedSlugUnavailable = false;

  if (normalizedRequestedSlug) {
    const result = await requestSinkCreate({
      targetUrl,
      slug: normalizedRequestedSlug,
      sink,
      fetchImpl,
    });

    if (result.ok) {
      return {
        shortLink: result.shortLink,
        shortSlug: normalizedRequestedSlug,
        shortLinkRequestedSlugUnavailable: false,
      };
    }

    shortLinkRequestedSlugUnavailable = true;
  }

  for (let attempt = 0; attempt < MAX_GENERATED_SLUG_ATTEMPTS; attempt++) {
    const slug = normalizeShortSlug(generateSlug());

    if (!isValidShortSlug(slug)) {
      continue;
    }

    const result = await requestSinkCreate({
      targetUrl,
      slug,
      sink,
      fetchImpl,
    });

    if (result.ok) {
      return {
        shortLink: result.shortLink,
        shortSlug: slug,
        shortLinkRequestedSlugUnavailable,
      };
    }
  }

  throw new Error('Unable to find an available Sink slug');
}
