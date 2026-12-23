import { describe, expect, test } from 'vitest';
import { getConfig } from './config';

describe('getConfig', () => {
  test('defaults are validated and transformed', () => {
    expect(getConfig()).toMatchObject({
      env: 'development',
      server: { port: 8787, useHttps: false, corsOrigins: [] },
      tasks: { deleteExpiredNotes: { isEnabled: true, runOnStartup: true } },
      public: { isAuthenticationRequired: false, defaultNoteTtlSeconds: 3600, instanceUrl: '', isShortLinkEnabled: false, shortLinkBaseUrl: '', shortLinkDefaultSlugLength: 4 },
      notes: { maxEncryptedPayloadLength: 50 * 1024 * 1024, userUploadLimitsRaw: '', userUploadLimits: {} },
      shortLink: { sink: { baseUrl: '', siteToken: '' } },
      authentication: { authUsers: [] },
    });
  });

  test('environment overrides are validated and transformed', () => {
    const config = getConfig({
      env: {
        PORT: '3000',
        SERVER_USE_HTTPS: ' TRUE ',
        SERVER_CORS_ORIGINS: 'https://enc.hugh.fun,https://example.com',
        PUBLIC_IS_AUTHENTICATION_REQUIRED: 'true',
        PUBLIC_INSTANCE_URL: 'https://cipherdrop.example.com',
        SHORT_LINK_SINK_BASE_URL: 'https://sink.example.com/',
        SHORT_LINK_SINK_SITE_TOKEN: 'sink-secret',
        NOTES_USER_UPLOAD_LIMITS: 'pub@hugh.fun=128mb, Team@Example.com = 512KB',
        AUTHENTICATION_USERS: 'user@example.com:password-hash',
      },
    });

    expect(config).toMatchObject({
      server: {
        port: 3000,
        useHttps: true,
        corsOrigins: ['https://enc.hugh.fun', 'https://example.com'],
      },
      public: {
        isAuthenticationRequired: true,
        instanceUrl: 'https://cipherdrop.example.com',
        isShortLinkEnabled: true,
        shortLinkBaseUrl: 'https://sink.example.com',
        shortLinkDefaultSlugLength: 4,
      },
      notes: {
        userUploadLimitsRaw: 'pub@hugh.fun=128mb, Team@Example.com = 512KB',
        userUploadLimits: { 'pub@hugh.fun': 128 * 1024 * 1024, 'team@example.com': 512 * 1024 },
      },
      shortLink: { sink: { baseUrl: 'https://sink.example.com/', siteToken: 'sink-secret' } },
      authentication: { authUsers: [{ email: 'user@example.com', passwordHash: 'password-hash' }] },
    });
  });

  test.each([
    { env: { PORT: 'invalid' }, path: 'server.port' },
    { env: { PUBLIC_DEFAULT_NOTE_TTL_SECONDS: '42' }, path: 'public.defaultNoteTtlSeconds' },
    { env: { AUTHENTICATION_USERS: 'invalid-email:password-hash' }, path: 'authentication.authUsers' },
    { env: { NOTES_USER_UPLOAD_LIMITS: 'not-an-email=128mb' }, path: 'notes.userUploadLimits' },
    { env: { NOTES_USER_UPLOAD_LIMITS: 'pub@hugh.fun=128xb' }, path: 'notes.userUploadLimits' },
    { env: { SHORT_LINK_SINK_BASE_URL: 'https://sink.example.com' }, path: 'shortLink.sink' },
    { env: { SHORT_LINK_SINK_SITE_TOKEN: 'sink-secret' }, path: 'shortLink.sink' },
    { env: { SHORT_LINK_SINK_BASE_URL: 'https://sink.example.com', SHORT_LINK_SINK_SITE_TOKEN: 'sink-secret' }, path: 'public.instanceUrl' },
  ])('invalid environment configuration is rejected: $path', ({ env, path }) => {
    expect(() => getConfig({ env })).toThrow(path);
  });
});
