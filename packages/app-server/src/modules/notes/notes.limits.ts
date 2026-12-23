import { z } from 'zod';

export {
  getMaxEncryptedPayloadLengthForRawUpload,
  parseByteSize,
  parseUserUploadLimits,
  SERIALIZATION_OVERHEAD_ALLOWANCE_BYTES,
};

// Room for CBOR array headers, note text encoding, file names, MIME types, and metadata.
// The raw upload limit itself is enforced against note text UTF-8 bytes + attachment bytes.
const SERIALIZATION_OVERHEAD_ALLOWANCE_BYTES = 256 * 1024;
const BASE64URL_IV_LENGTH = 16; // 12 random bytes, unpadded base64url
const AES_GCM_TAG_BYTES = 16;
const PAYLOAD_SEPARATOR_LENGTH = 1; // ":"

const BYTE_UNITS = {
  b: 1,
  kb: 1024,
  mb: 1024 ** 2,
  gb: 1024 ** 3,
} as const;

function parseByteSize(value: string): number {
  const match = /^(\d+(?:\.\d+)?)\s*(b|kb|mb|gb)?$/i.exec(value.trim());

  if (!match) {
    throw new Error('Size must look like 128mb, 512kb, 2gb, or a byte count');
  }

  const amount = Number(match[1]);
  const unit = (match[2]?.toLowerCase() ?? 'b') as keyof typeof BYTE_UNITS;
  const bytes = Math.round(amount * BYTE_UNITS[unit]);

  if (!Number.isSafeInteger(bytes) || bytes <= 0) {
    throw new Error('Size must be a positive whole number of bytes');
  }

  return bytes;
}

function parseUserUploadLimits({ raw }: { raw: string }): Record<string, number> {
  const limits: Record<string, number> = {};

  for (const entry of raw.split(',')) {
    const trimmedEntry = entry.trim();

    if (!trimmedEntry) {
      continue;
    }

    const separatorIndex = trimmedEntry.indexOf('=');
    const email = trimmedEntry.slice(0, separatorIndex).trim().toLowerCase();
    const size = trimmedEntry.slice(separatorIndex + 1).trim();

    if (separatorIndex <= 0 || !z.string().email().safeParse(email).success) {
      throw new Error(`notes.userUploadLimits: invalid entry "${trimmedEntry}", expected email=size`);
    }

    if (!size) {
      throw new Error(`notes.userUploadLimits: missing upload size for ${email}`);
    }

    try {
      limits[email] = parseByteSize(size);
    } catch (error) {
      throw new Error(`notes.userUploadLimits: invalid upload size for ${email}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  return limits;
}

function getMaxEncryptedPayloadLengthForRawUpload({ rawUploadBytes }: { rawUploadBytes: number }): number {
  if (!Number.isSafeInteger(rawUploadBytes) || rawUploadBytes <= 0) {
    throw new Error('rawUploadBytes must be a positive integer');
  }

  const plaintextBytes = rawUploadBytes + SERIALIZATION_OVERHEAD_ALLOWANCE_BYTES;
  const ciphertextBytes = plaintextBytes + AES_GCM_TAG_BYTES;
  const base64UrlCiphertextLength = Math.ceil((ciphertextBytes * 4) / 3);

  return BASE64URL_IV_LENGTH + PAYLOAD_SEPARATOR_LENGTH + base64UrlCiphertextLength;
}
