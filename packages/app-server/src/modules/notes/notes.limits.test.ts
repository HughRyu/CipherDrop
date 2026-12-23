import { describe, expect, test } from 'vitest';
import { getMaxEncryptedPayloadLengthForRawUpload, parseByteSize, parseUserUploadLimits, SERIALIZATION_OVERHEAD_ALLOWANCE_BYTES } from './notes.limits';

describe('notes limits', () => {
  describe('parseByteSize', () => {
    test.each([
      ['128mb', 128 * 1024 * 1024],
      ['512KB', 512 * 1024],
      ['2gb', 2 * 1024 * 1024 * 1024],
      ['4096', 4096],
      ['1.5mb', 1.5 * 1024 * 1024],
    ])('parses %s', (value, expected) => {
      expect(parseByteSize(value)).toBe(expected);
    });

    test.each(['', '0mb', '-1mb', '128xb', 'many'])('rejects invalid size %j', (value) => {
      expect(() => parseByteSize(value)).toThrow();
    });
  });

  describe('parseUserUploadLimits', () => {
    test('parses comma-separated email=size entries and normalizes emails', () => {
      expect(parseUserUploadLimits({ raw: 'pub@hugh.fun=128mb, Team@Example.com = 512KB,,' })).toEqual({
        'pub@hugh.fun': 128 * 1024 * 1024,
        'team@example.com': 512 * 1024,
      });
    });

    test('returns an empty map for blank input', () => {
      expect(parseUserUploadLimits({ raw: '   ' })).toEqual({});
    });

    test.each(['pub@hugh.fun', 'bad=10mb', 'pub@hugh.fun=', 'pub@hugh.fun=nope'])('rejects invalid entry %j', (raw) => {
      expect(() => parseUserUploadLimits({ raw })).toThrow('notes.userUploadLimits');
    });
  });

  describe('getMaxEncryptedPayloadLengthForRawUpload', () => {
    test('accounts for CBOR overhead, GCM tag, IV prefix, and base64url expansion', () => {
      const raw = 128 * 1024 * 1024;
      const expected = 16 + 1 + Math.ceil(((raw + SERIALIZATION_OVERHEAD_ALLOWANCE_BYTES + 16) * 4) / 3);

      expect(getMaxEncryptedPayloadLengthForRawUpload({ rawUploadBytes: raw })).toBe(expected);
      expect(getMaxEncryptedPayloadLengthForRawUpload({ rawUploadBytes: raw })).toBeGreaterThan(128 * 1024 * 1024);
    });

    test.each([0, -1, 1.5])('rejects invalid raw upload byte count %s', (rawUploadBytes) => {
      expect(() => getMaxEncryptedPayloadLengthForRawUpload({ rawUploadBytes })).toThrow();
    });
  });
});
