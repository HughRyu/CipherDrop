import { describe, expect, test, vi } from 'vitest';
import { overrideConfig } from '../app/config/config.test-utils';
import { createNoteShortLink, SINK_REQUEST_TIMEOUT_MS } from './short-links.services';

function createConfig() {
  return overrideConfig({
    public: {
      instanceUrl: 'https://cipherdrop.example.com',
      viewNotePathPrefix: 'notes',
      isShortLinkEnabled: true,
    },
    shortLink: {
      sink: {
        baseUrl: 'https://sink.example.com/',
        siteToken: 'sink-site-token',
      },
    },
  });
}

function createFetchMock(handler?: (payload: { url: string; slug: string; tags: string[] }) => Response) {
  return vi.fn(async (_input: string | URL | Request, init?: RequestInit) => {
    const payload = JSON.parse(init?.body as string) as { url: string; slug: string; tags: string[] };

    return handler?.(payload) ?? new Response(JSON.stringify({
      shortLink: `https://s.example.com/${payload.slug}`,
      link: { slug: payload.slug, url: payload.url },
      status: 'created',
    }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  });
}

describe('short-links services', () => {
  test('creates a four-character Sink link for a keyless target when no fragment is supplied', async () => {
    const fetchMock = createFetchMock();

    const result = await createNoteShortLink({
      noteId: '01abcdef',
      config: createConfig(),
      fetchImpl: fetchMock as unknown as typeof fetch,
      generateSlug: () => 'ab2k',
    });

    expect(result).toEqual({
      shortLink: 'https://s.example.com/ab2k',
      shortSlug: 'ab2k',
      shortLinkRequestedSlugUnavailable: false,
    });
    expect(fetchMock).toHaveBeenCalledOnce();

    const [endpoint, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const requestPayload = JSON.parse(init.body as string) as { url: string; slug: string; tags: string[] };

    expect(endpoint).toBe('https://sink.example.com/api/link/create');
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({
      'Accept': 'application/json',
      'Authorization': 'Bearer sink-site-token',
      'Content-Type': 'application/json',
    });
    expect(requestPayload).toEqual({
      url: 'https://cipherdrop.example.com/notes/01abcdef',
      slug: 'ab2k',
      tags: ['enclosed'],
    });
    expect(requestPayload.url).not.toContain('#');
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(SINK_REQUEST_TIMEOUT_MS).toBe(3_000);
  });

  test('embeds the full note fragment in the Sink target and synchronizes the note expiry', async () => {
    const fetchMock = createFetchMock();
    const expiresAt = new Date('2026-12-23T15:00:00.000Z');

    const result = await createNoteShortLink({
      noteId: '01abcdef',
      noteFragment: 'dar:secret-key',
      expiresAt,
      config: createConfig(),
      fetchImpl: fetchMock as unknown as typeof fetch,
      generateSlug: () => 'ab2k',
    });

    expect(result.shortLink).toBe('https://s.example.com/ab2k');
    expect(result.shortLink).not.toContain('#');

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const requestPayload = JSON.parse(init.body as string) as { url: string; expiration?: number };

    expect(requestPayload.url).toBe('https://cipherdrop.example.com/notes/01abcdef#dar:secret-key');
    expect(requestPayload.expiration).toBe(Math.ceil(expiresAt.getTime() / 1000));
  });

  test('uses a normalized custom slug when it is available', async () => {
    const fetchMock = createFetchMock();

    const result = await createNoteShortLink({
      noteId: '01abcdef',
      requestedSlug: '  /My-Note/  ',
      config: createConfig(),
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(result).toEqual({
      shortLink: 'https://s.example.com/my-note',
      shortSlug: 'my-note',
      shortLinkRequestedSlugUnavailable: false,
    });

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect((JSON.parse(init.body as string) as { slug: string }).slug).toBe('my-note');
  });

  test('falls back to a generated four-character slug when the requested slug is taken', async () => {
    const fetchMock = createFetchMock((payload) => {
      if (payload.slug === 'taken') {
        return new Response('Link already exists', { status: 409 });
      }

      return new Response(JSON.stringify({ shortLink: `https://s.example.com/${payload.slug}` }), { status: 201 });
    });

    const result = await createNoteShortLink({
      noteId: '01abcdef',
      requestedSlug: 'taken',
      config: createConfig(),
      fetchImpl: fetchMock as unknown as typeof fetch,
      generateSlug: () => '7k2m',
    });

    expect(result).toEqual({
      shortLink: 'https://s.example.com/7k2m',
      shortSlug: '7k2m',
      shortLinkRequestedSlugUnavailable: true,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test('retries generated slugs when Sink reports collisions', async () => {
    const generated = ['aaaa', 'bbbb', 'cccc'];
    let generatedIndex = 0;
    const fetchMock = createFetchMock((payload) => {
      if (payload.slug !== 'cccc') {
        return new Response('Link already exists', { status: 409 });
      }

      return new Response(JSON.stringify({ shortLink: 'https://s.example.com/cccc' }), { status: 201 });
    });

    const result = await createNoteShortLink({
      noteId: '01abcdef',
      config: createConfig(),
      fetchImpl: fetchMock as unknown as typeof fetch,
      generateSlug: () => generated[generatedIndex++]!,
    });

    expect(result).toEqual({
      shortLink: 'https://s.example.com/cccc',
      shortSlug: 'cccc',
      shortLinkRequestedSlugUnavailable: false,
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  test('rejects an invalid requested slug before calling Sink', async () => {
    const fetchMock = createFetchMock();

    await expect(createNoteShortLink({
      noteId: '01abcdef',
      requestedSlug: 'bad slug',
      config: createConfig(),
      fetchImpl: fetchMock as unknown as typeof fetch,
    })).rejects.toThrow('Invalid requested short slug');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('fails when Sink is not configured', async () => {
    await expect(createNoteShortLink({
      noteId: '01abcdef',
      config: overrideConfig({}),
      fetchImpl: vi.fn() as unknown as typeof fetch,
    })).rejects.toThrow('Sink short links are not configured');
  });

  test.each([
    { name: 'non-success status', response: new Response('denied', { status: 401 }), message: 'Sink returned HTTP 401' },
    { name: 'missing shortLink', response: new Response(JSON.stringify({ link: {} }), { status: 200 }), message: 'Sink response did not include a shortLink' },
    { name: 'non-URL shortLink', response: new Response(JSON.stringify({ shortLink: 'not-a-url' }), { status: 201 }), message: 'Invalid URL' },
    { name: 'shortLink with a fragment', response: new Response(JSON.stringify({ shortLink: 'https://s.example.com/ab2k#unexpected' }), { status: 201 }), message: 'Sink returned an invalid shortLink' },
    { name: 'shortLink for a different slug', response: new Response(JSON.stringify({ shortLink: 'https://s.example.com/other' }), { status: 201 }), message: 'Sink returned an invalid shortLink' },
  ])('rejects unsafe or incomplete Sink responses: $name', async ({ response, message }) => {
    const fetchImpl = vi.fn(async () => response.clone()) as unknown as typeof fetch;

    await expect(createNoteShortLink({
      noteId: '01abcdef',
      config: createConfig(),
      fetchImpl,
      generateSlug: () => 'ab2k',
    })).rejects.toThrow(message);
  });
});
