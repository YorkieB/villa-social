const DM_KEY_SALT = 'villa-social-e2ee-v1:';
const DM_PREFIX = 'v1:';

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

async function deriveConversationKey(convId: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const seedBytes = encoder.encode(`${DM_KEY_SALT}${convId}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', seedBytes);
  return crypto.subtle.importKey(
    'raw',
    hashBuffer,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export function isEncryptedDm(payload?: string | null): boolean {
  return typeof payload === 'string' && payload.startsWith(DM_PREFIX);
}

/**
 * Encrypts a DM string using AES-256-GCM with a random 96-bit IV.
 * Output format: v1:<base64-iv>:<base64-ciphertext>
 */
export async function encryptDmText(
  plaintext: string,
  convId: string
): Promise<string> {
  if (
    !plaintext ||
    typeof window === 'undefined' ||
    !window.crypto?.subtle
  ) {
    return plaintext;
  }
  try {
    const key = await deriveConversationKey(convId);
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(plaintext);
    const cipherBuffer = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      encoded
    );
    return `${DM_PREFIX}${toBase64(iv)}:${toBase64(
      new Uint8Array(cipherBuffer)
    )}`;
  } catch {
    return plaintext;
  }
}

/**
 * Decrypts a v1:<iv>:<ciphertext> AES-GCM DM payload back to plaintext.
 * Legacy plaintext messages are returned unchanged.
 */
export async function decryptDmText(
  payload: string,
  convId: string
): Promise<string> {
  if (!isEncryptedDm(payload)) return payload;
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    return '🔒 Encrypted message';
  }
  try {
    const parts = payload.slice(DM_PREFIX.length).split(':');
    if (parts.length !== 2) return '🔒 Encrypted message';
    const iv = fromBase64(parts[0]);
    const cipherBytes = fromBase64(parts[1]);
    const key = await deriveConversationKey(convId);
    const plainBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      cipherBytes as BufferSource
    );
    return new TextDecoder().decode(plainBuffer);
  } catch {
    return '🔒 Encrypted message';
  }
}
