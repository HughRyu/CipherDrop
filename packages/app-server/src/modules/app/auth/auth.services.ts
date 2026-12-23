import bcrypt from 'bcryptjs';
import { sign, verify } from 'hono/jwt';

export { arePasswordsMatching, createJwtToken, isJwtValid, verifyJwtToken };

async function arePasswordsMatching({ password, passwordHash }: { password: string; passwordHash: string }) {
  return await bcrypt.compare(password, passwordHash);
}

async function createJwtToken({ jwtSecret, durationSec, email, uploadLimitBytes }: { jwtSecret: string; durationSec?: number; email: string; uploadLimitBytes?: number }) {
  const token = await sign(
    {
      sub: email,
      ...(uploadLimitBytes ? { uploadLimitBytes } : {}),
      ...(durationSec ? { exp: Math.floor(Date.now() / 1000) + durationSec } : {}),
    },
    jwtSecret,
    'HS256',
  );

  return {
    token,
  };
}

async function verifyJwtToken({ token, jwtSecret }: { token: string; jwtSecret: string }) {
  try {
    const payload = await verify(token, jwtSecret, 'HS256');

    return { isValid: true, payload };
  } catch (_error) {
    return { isValid: false, payload: null };
  }
}

async function isJwtValid({ token, jwtSecret }: { token: string; jwtSecret: string }) {
  const { isValid } = await verifyJwtToken({ token, jwtSecret });
  return isValid;
}
