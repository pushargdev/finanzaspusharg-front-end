export function generatePassword(length = 20) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*-_=+?';
  // 256 % 70 != 0 would bias a byte; 2^32 % 70 bias is negligible.
  return Array.from(crypto.getRandomValues(new Uint32Array(length)), (r) => chars[r % chars.length]).join('');
}
