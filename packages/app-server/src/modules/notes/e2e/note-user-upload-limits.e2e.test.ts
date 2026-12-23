import { describe, expect, test } from 'vitest';
import { createJwtToken } from '../../app/auth/auth.services';
import { overrideConfig } from '../../app/config/config.test-utils';
import { createServer } from '../../app/server';
import { createMemoryStorage } from '../../storage/factories/memory.storage';

const notePayload = {
  payload: 'a'.repeat(5000),
  deleteAfterReading: true,
  ttlInSeconds: 600,
  encryptionAlgorithm: 'aes-256-gcm',
  serializationFormat: 'cbor-array',
};

function createApp() {
  const { storage } = createMemoryStorage();
  const config = overrideConfig({
    public: { isAuthenticationRequired: true },
    authentication: {
      jwtSecret: 'test-secret',
      authUsers: [
        { email: 'pub@hugh.fun', passwordHash: 'hash' },
        { email: 'other@hugh.fun', passwordHash: 'hash' },
      ],
    },
    notes: {
      maxEncryptedPayloadLength: 100,
      userUploadLimits: { 'pub@hugh.fun': 16 },
    },
  });

  return createServer({ storageFactory: () => ({ storage }), config });
}

async function createToken(email: string) {
  const { token } = await createJwtToken({ jwtSecret: 'test-secret', email });
  return token;
}

describe('e2e: per-user upload limits', () => {
  test('allows the configured account to exceed the global payload limit', async () => {
    const { app } = createApp();
    const token = await createToken('pub@hugh.fun');

    const response = await app.request('/api/notes', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(notePayload),
    });

    expect(response.status).toBe(200);
  });

  test('keeps the global payload limit for accounts without an override', async () => {
    const { app } = createApp();
    const token = await createToken('other@hugh.fun');

    const response = await app.request('/api/notes', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(notePayload),
    });

    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({ error: { code: 'note.payload_too_large' } });
  });
});
