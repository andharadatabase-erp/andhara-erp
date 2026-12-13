/**
 * passwordHash.ts (SERVER ONLY)
 * Hashing kata sandi karyawan memakai scrypt bawaan Node.js (tanpa dependensi tambahan).
 * Format tersimpan: scrypt$<N>$<r>$<p>$<saltBase64url>$<hashBase64url>
 */
import crypto from 'crypto';

const PREFIX = 'scrypt';
const N = 16384;
const R = 8;
const P = 1;
const KEY_LEN = 64;
const SALT_LEN = 16;

export function isPasswordHashed(stored?: string | null): boolean {
  return typeof stored === 'string' && stored.startsWith(`${PREFIX}$`);
}

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(SALT_LEN);
  const hash = crypto.scryptSync(plain, salt, KEY_LEN, { N, r: R, p: P, maxmem: 64 * 1024 * 1024 });
  return [PREFIX, N, R, P, salt.toString('base64url'), hash.toString('base64url')].join('$');
}

function safeEqual(a: Buffer, b: Buffer): boolean {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Verifikasi password. Mendukung data lama (plaintext) agar migrasi berjalan mulus.
 * `needsRehash` = true jika data tersimpan masih plaintext dan perlu di-hash ulang.
 */
export function verifyPassword(plain: string, stored?: string | null): { ok: boolean; needsRehash: boolean } {
  if (!plain || !stored) return { ok: false, needsRehash: false };

  if (isPasswordHashed(stored)) {
    const parts = stored.split('$');
    if (parts.length !== 6) return { ok: false, needsRehash: false };
    const [, nStr, rStr, pStr, saltB64, hashB64] = parts;
    try {
      const salt = Buffer.from(saltB64, 'base64url');
      const expected = Buffer.from(hashB64, 'base64url');
      const actual = crypto.scryptSync(plain, salt, expected.length, {
        N: Number(nStr),
        r: Number(rStr),
        p: Number(pStr),
        maxmem: 64 * 1024 * 1024,
      });
      return { ok: safeEqual(actual, expected), needsRehash: false };
    } catch {
      return { ok: false, needsRehash: false };
    }
  }

  // Legacy plaintext (dibandingkan constant-time via digest)
  const a = crypto.createHash('sha256').update(plain).digest();
  const b = crypto.createHash('sha256').update(stored).digest();
  const ok = safeEqual(a, b);
  return { ok, needsRehash: ok };
}
