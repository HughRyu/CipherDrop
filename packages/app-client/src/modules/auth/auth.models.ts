export {
  getUploadLimitBytesFromAccessToken,
  isAccessTokenExpired,
  parseAccessTokenPayload,
};

function parseAccessTokenPayload({ accessToken }: { accessToken?: string | null }): Record<string, unknown> | null {
  if (!accessToken) {
    return null;
  }

  try {
    const [, payloadPart] = accessToken.split('.');

    if (!payloadPart) {
      return null;
    }

    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
    const paddedBase64 = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload = JSON.parse(atob(paddedBase64));

    return payload && typeof payload === 'object' ? payload as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

function isAccessTokenExpired({ accessToken }: { accessToken?: string | null }) {
  const token = parseAccessTokenPayload({ accessToken });

  if (!token || typeof token.sub !== 'string' || !token.sub || typeof token.exp !== 'number') {
    return true;
  }

  return token.exp < Date.now() / 1000;
}

function getUploadLimitBytesFromAccessToken({ accessToken }: { accessToken?: string | null }): number | undefined {
  const token = parseAccessTokenPayload({ accessToken });
  const uploadLimitBytes = token?.uploadLimitBytes;

  if (typeof uploadLimitBytes !== 'number' || !Number.isSafeInteger(uploadLimitBytes) || uploadLimitBytes <= 0) {
    return undefined;
  }

  return uploadLimitBytes;
}
