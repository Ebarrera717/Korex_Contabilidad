/**
 * Helper universal (Edge + Node.js) para firmar y verificar tokens de sesión HMAC-SHA256.
 * Usa Web Crypto API (crypto.subtle) para compatibilidad total con Next.js Middleware y Route Handlers.
 */

export interface SessionTokenPayload {
  id: number | string;
  name: string;
  email: string;
  role: string;
  timestamp: number;
  exp: number;
}

function getSessionSecret(): string {
  const secret = process.env.APP_SECRET || process.env.ENCRYPTION_KEY;
  if (!secret) {
    throw new Error('APP_SECRET o ENCRYPTION_KEY no configurada en el entorno');
  }
  return secret;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signSessionToken(
  payload: Omit<SessionTokenPayload, 'exp'>,
  ttlSeconds = 60 * 60 * 24 * 7
): Promise<string> {
  const fullPayload: SessionTokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const enc = new TextEncoder();
  const payloadB64 = toBase64Url(enc.encode(JSON.stringify(fullPayload)));
  const key = await importHmacKey(getSessionSecret());
  const sigBuffer = await crypto.subtle.sign('HMAC', key, enc.encode(payloadB64));
  const sigB64 = toBase64Url(new Uint8Array(sigBuffer));
  return `korex-v2.${payloadB64}.${sigB64}`;
}

export async function verifySessionToken(token: string): Promise<SessionTokenPayload | null> {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'korex-v2') {
    return null;
  }

  try {
    const [, payloadB64, sigB64] = parts;
    const enc = new TextEncoder();
    const key = await importHmacKey(getSessionSecret());
    const sigBytes = fromBase64Url(sigB64);
    const sigCopy = new Uint8Array(sigBytes.length);
    sigCopy.set(sigBytes);
    const valid = await crypto.subtle.verify('HMAC', key, sigCopy, enc.encode(payloadB64));
    if (!valid) return null;

    const payloadJson = new TextDecoder().decode(fromBase64Url(payloadB64));
    const parsed = JSON.parse(payloadJson) as SessionTokenPayload;
    if (!parsed || typeof parsed.exp !== 'number') return null;
    if (Math.floor(Date.now() / 1000) > parsed.exp) return null;

    return parsed;
  } catch {
    return null;
  }
}
