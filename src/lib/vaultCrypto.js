// Client-side encryption for the shared access vault. The server (and localStorage) only ever
// sees { iv, ct } blobs; the key is derived from the team's master password and lives in memory.
const enc = new TextEncoder();
const dec = new TextDecoder();
const ITERATIONS = 600000; // OWASP recommendation for PBKDF2-SHA256

const b64 = (bytes) => {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s);
};
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export const newSalt = () => b64(crypto.getRandomValues(new Uint8Array(16)));

export async function deriveKey(password, saltB64, iterations = ITERATIONS) {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: unb64(saltB64), iterations, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function seal(key, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(value)));
  return { iv: b64(iv), ct: b64(ct) };
}

// Throws if the key is wrong or the blob was tampered with (AES-GCM is authenticated).
export async function unseal(key, { iv, ct }) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(ct));
  return JSON.parse(dec.decode(pt));
}

// Meta stored next to the items: the salt plus a sealed marker used to check the password.
export async function createVaultMeta(password) {
  const salt = newSalt();
  const key = await deriveKey(password, salt);
  return { meta: { v: 1, salt, iterations: ITERATIONS, check: await seal(key, { ok: true }) }, key };
}

export async function unlockVault(password, meta) {
  const key = await deriveKey(password, meta.salt, meta.iterations || ITERATIONS);
  await unseal(key, meta.check); // throws on a wrong password
  return key;
}

export function generatePassword(length = 20) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*-_=+?';
  // 256 % 70 != 0 would bias a byte; 2^32 % 70 bias is negligible.
  return Array.from(crypto.getRandomValues(new Uint32Array(length)), (r) => chars[r % chars.length]).join('');
}
