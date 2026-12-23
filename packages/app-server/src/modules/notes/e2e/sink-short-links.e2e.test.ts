import { afterEach, describe, expect, test, vi } from 'vitest';
import { overrideConfig } from '../../app/config/config.test-utils';
import { createServer } from '../../app/server';
import { createMemoryStorage } from '../../storage/factories/memory.storage';

const notePayload = {
  payload: '<encrypted-content>',
  deleteAfterReading: true,
  ttlInSeconds: 600,
  encryptionAlgorithm: 'aes-256-gcm',
  serializationFormat: 'cbor-array',
  noteHashFragment: 'pw:dar:test-key',
};

function createApp() {
  const { storage } = createMemoryStorage();
  const config = overrideConfig({
    public: {
      instanceUrl: 'https://cipherdrop.example.com',
      isShortLinkEnabled: true,
    },
    shortLink: {
      sink: {
        baseUrl: 'https://sink.example.com',
        siteToken: 'sink-site-token',
      },
    },
  });

  return createServer({ storageFactory: () => ({ storage }), config });
}

describe('e2e: Sink short links', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test('returns a clean four-character Sink short link whose target contains the note fragment and expiry', async () => {
    const fetchMock = vi.fn(async (_input: string | URL | Request, init?: RequestInit) => {
      const payload = JSON.parse(init?.body as string) as { slug: string; url: string };

      return new Response(JSON.stringify({
        shortLink: `https://s.example.com/${payload.slug}`,
      }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const { app } = createApp();
    const beforeRequest = Math.floor(Date.now() / 1000);
    const response = await app.request('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(notePayload),
    });
    const afterRequest = Math.floor(Date.now() / 1000);

    expect(response.status).toBe(200);

    const { noteId, shortLink, shortSlug, shortLinkRequestedSlugUnavailable } = await response.json<any>();

    expect(noteId).toMatch(/^[a-z0-9]{26}$/);
    expect(shortSlug).toMatch(/^[2-9a-hjkmnp-z]{4}$/);
    expect(shortLink).toBe(`https://s.example.com/${shortSlug}`);
    expect(shortLinkRequestedSlugUnavailable).toBe(false);
    expect(fetchMock).toHaveBeenCalledOnce();

    const [endpoint, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const requestPayload = JSON.parse(init.body as string) as { url: string; slug: string; tags: string[]; expiration?: number };

    expect(endpoint).toBe('https://sink.example.com/api/link/create');
    expect(init.headers).toMatchObject({ Authorization: 'Bearer sink-site-token' });
    expect(requestPayload).toMatchObject({
      url: `https://cipherdrop.example.com/${noteId}#pw:dar:test-key`,
      slug: shortSlug,
      tags: ['enclosed'],
    });
    expect(requestPayload.expiration).toBeGreaterThanOrEqual(beforeRequest + 600);
    expect(requestPayload.expiration).toBeLessThanOrEqual(afterRequest + 601);
    expect(shortLink).not.toContain('#');
  });

  test('uses a custom slug supplied with the note request', async () => {
    const fetchMock = vi.fn(async (_input: string | URL | Request, init?: RequestInit) => {
      const payload = JSON.parse(init?.body as string) as { slug: string };

      return new Response(JSON.stringify({ shortLink: `https://s.example.com/${payload.slug}` }), { status: 201 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const { app } = createApp();
    const response = await app.request('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...notePayload, shortSlug: '  My-Note  ' }),
    });

    expect(response.status).toBe(200);

    const body = await response.json<any>();

    expect(body.shortSlug).toBe('my-note');
    expect(body.shortLink).toBe('https://s.example.com/my-note');
    expect(body.shortLinkRequestedSlugUnavailable).toBe(false);
  });

  test('falls back to a generated slug when a custom slug is already taken', async () => {
    const fetchMock = vi.fn(async (_input: string | URL | Request, init?: RequestInit) => {
      const payload = JSON.parse(init?.body as string) as { slug: string };

      if (payload.slug === 'taken') {
        return new Response('Link already exists', { status: 409 });
      }

      return new Response(JSON.stringify({ shortLink: `https://s.example.com/${payload.slug}` }), { status: 201 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const { app } = createApp();
    const response = await app.request('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...notePayload, shortSlug: 'taken' }),
    });

    expect(response.status).toBe(200);

    const body = await response.json<any>();

    expect(body.shortSlug).toMatch(/^[2-9a-hjkmnp-z]{4}$/);
    expect(body.shortSlug).not.toBe('taken');
    expect(body.shortLinkRequestedSlugUnavailable).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test('rejects an invalid custom slug before saving the note', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const { app } = createApp();
    const response = await app.request('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...notePayload, shortSlug: 'bad slug!' }),
    });

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await response.json()).toMatchObject({ error: { code: 'server.invalid_request.body' } });
  });

  test('keeps the note when Sink fails and omits optional short-link metadata', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('unavailable', { status: 503 })));

    const { app } = createApp();
    const response = await app.request('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(notePayload),
    });

    expect(response.status).toBe(200);

    const body = await response.json<any>();

    expect(body.noteId).toMatch(/^[a-z0-9]{26}$/);
    expect(body.shortLink).toBeUndefined();
    expect(body.shortSlug).toBeUndefined();
    expect(body.shortLinkRequestedSlugUnavailable).toBeUndefined();

    const viewResponse = await app.request(`/api/notes/${body.noteId}`);
    expect(viewResponse.status).toBe(200);
  });
});
