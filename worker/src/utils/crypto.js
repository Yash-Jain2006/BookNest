import { sign, verify } from 'hono/jwt';

const DEFAULT_DEV_SECRET = 'booknest_dev_secret_replace_with_wrangler_secret';
const PBKDF2_ITERATIONS = 100000;

function toHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Hash a password using native WebCrypto PBKDF2-SHA256 (<1ms JS CPU).
 * Format: pbkdf2_sha256$<iterations>$<saltHex>$<hashHex>
 */
export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    keyMaterial,
    256
  );

  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${toHex(salt)}$${toHex(new Uint8Array(derivedBits))}`;
}

export async function verifyPassword(password, storedHash, plainFallback) {
  if (storedHash && storedHash.startsWith('pbkdf2_sha256$')) {
    const [, iterStr, saltHex, hashHex] = storedHash.split('$');
    const iterations = Number(iterStr);
    const salt = fromHex(saltHex);

    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );

    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt,
        iterations,
        hash: 'SHA-256'
      },
      keyMaterial,
      256
    );

    const candidateHex = toHex(new Uint8Array(derivedBits));
    return constantTimeEqual(candidateHex, hashHex);
  }

  if (plainFallback) {
    return constantTimeEqual(String(password), String(plainFallback));
  }

  return false;
}

export function getJwtSecret(env) {
  return env.JWT_SECRET || DEFAULT_DEV_SECRET;
}

export async function signAuthToken(user, env) {
  const now = Math.floor(Date.now() / 1000);
  return sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      iat: now,
      exp: now + 7 * 24 * 60 * 60
    },
    getJwtSecret(env),
    'HS256'
  );
}

export async function verifyAuthToken(token, env) {
  return verify(token, getJwtSecret(env), 'HS256');
}
