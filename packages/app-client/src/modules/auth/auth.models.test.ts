import { Buffer } from 'node:buffer';
import { describe, expect, test } from 'vitest';
import { getUploadLimitBytesFromAccessToken, isAccessTokenExpired, parseAccessTokenPayload } from './auth.models';

function makeToken(payload: Record<string, unknown>) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.signature`;
}

describe('auth models', () => {
  describe('parseAccessTokenPayload', () => {
    test('decodes base64url payloads', () => {
      const token = makeToken({ sub: 'pub@hugh.fun', exp: 9999999999, uploadLimitBytes: 128 });
      expect(parseAccessTokenPayload({ accessToken: token })).toMatchObject({ sub: 'pub@hugh.fun', uploadLimitBytes: 128 });
    });

    test('returns null for missing or malformed tokens', () => {
      expect(parseAccessTokenPayload({ accessToken: undefined })).toBeNull();
      expect(parseAccessTokenPayload({ accessToken: 'invalid' })).toBeNull();
      expect(parseAccessTokenPayload({ accessToken: 'a.!!!.c' })).toBeNull();
    });
  });

  describe('isAccessTokenExpired', () => {
    test('accepts a non-expired token that identifies an account', () => {
      const token = makeToken({ sub: 'pub@hugh.fun', exp: Math.floor(Date.now() / 1000) + 300 });
      expect(isAccessTokenExpired({ accessToken: token })).toBe(false);
    });

    test.each([
      ['expired', { sub: 'pub@hugh.fun', exp: Math.floor(Date.now() / 1000) - 1 }],
      ['missing sub', { exp: Math.floor(Date.now() / 1000) + 300 }],
      ['missing exp', { sub: 'pub@hugh.fun' }],
    ])('rejects a token that is %s', (_name, payload) => {
      expect(isAccessTokenExpired({ accessToken: makeToken(payload) })).toBe(true);
    });

    test('rejects missing or invalid tokens', () => {
      expect(isAccessTokenExpired({ accessToken: null })).toBe(true);
      expect(isAccessTokenExpired({ accessToken: 'not-a-token' })).toBe(true);
    });
  });

  describe('getUploadLimitBytesFromAccessToken', () => {
    test('returns the signed limit claim when valid', () => {
      const token = makeToken({ sub: 'pub@hugh.fun', exp: 9999999999, uploadLimitBytes: 128 * 1024 * 1024 });
      expect(getUploadLimitBytesFromAccessToken({ accessToken: token })).toBe(128 * 1024 * 1024);
    });

    test.each([undefined, 0, -1, 1.5, '128mb'])('ignores invalid upload limit claim %j', (uploadLimitBytes) => {
      const token = makeToken({ sub: 'pub@hugh.fun', exp: 9999999999, uploadLimitBytes });
      expect(getUploadLimitBytesFromAccessToken({ accessToken: token })).toBeUndefined();
    });
  });
});
