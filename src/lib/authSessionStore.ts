/**
 * authSessionStore.ts (SERVER ONLY)
 * Penyimpanan sesi login server-side. Token acak dikirim ke browser via cookie HttpOnly,
 * di server hanya disimpan hash SHA-256-nya (token mentah tidak pernah tersimpan di disk).
 * Disimpan di file terpisah (.data/auth_sessions.json) agar tidak ikut backup/broadcast realtime.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export const SESSION_COOKIE_NAME = 'armey_sid';
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 jam

export interface AuthSessionRecord {
  id: string;          // sha256(token)
  employeeId: string;
  createdAt: number;
  expiresAt: number;
  userAgent?: string;
  ip?: string;
}

const DATA_DIR = path.join(process.cwd(), '.data');
const SESSION_FILE = path.join(DATA_DIR, 'auth_sessions.json');

const g = globalThis as unknown as {
  __armey_auth_sessions?: AuthSessionRecord[];
  __armey_auth_sessions_mtime?: number;
};

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function load(): AuthSessionRecord[] {
  try {
    if (!fs.existsSync(SESSION_FILE)) {
      g.__armey_auth_sessions = g.__armey_auth_sessions || [];
      return g.__armey_auth_sessions;
    }
    const mtime = fs.statSync(SESSION_FILE).mtimeMs;
    if (g.__armey_auth_sessions && g.__armey_auth_sessions_mtime === mtime) {
      return g.__armey_auth_sessions;
    }
    const parsed = JSON.parse(fs.readFileSync(SESSION_FILE, 'utf-8'));
    g.__armey_auth_sessions = Array.isArray(parsed) ? parsed : [];
    g.__armey_auth_sessions_mtime = mtime;
    return g.__armey_auth_sessions;
  } catch (e) {
    console.warn('[AuthSession] Gagal membaca file sesi:', e);
    return g.__armey_auth_sessions || [];
  }
}

function persist(list: AuthSessionRecord[]): void {
  g.__armey_auth_sessions = list;
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = `${SESSION_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(tmp, JSON.stringify(list), 'utf-8');
    fs.renameSync(tmp, SESSION_FILE);
    g.__armey_auth_sessions_mtime = fs.statSync(SESSION_FILE).mtimeMs;
  } catch (e) {
    console.warn('[AuthSession] Gagal menyimpan file sesi:', e);
  }
}

export function createAuthSession(employeeId: string, meta?: { userAgent?: string; ip?: string }): { token: string; record: AuthSessionRecord } {
  const now = Date.now();
  const token = crypto.randomBytes(32).toString('base64url');
  const record: AuthSessionRecord = {
    id: hashToken(token),
    employeeId,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
    userAgent: meta?.userAgent?.slice(0, 200),
    ip: meta?.ip?.slice(0, 64),
  };
  const active = load().filter((s) => s.expiresAt > now);
  active.push(record);
  persist(active);
  return { token, record };
}

export function getAuthSession(token?: string | null): AuthSessionRecord | null {
  if (!token || token.length < 20 || token.length > 200) return null;
  const id = hashToken(token);
  const found = load().find((s) => s.id === id);
  if (!found) return null;
  if (found.expiresAt <= Date.now()) {
    deleteAuthSession(token);
    return null;
  }
  return found;
}

export function deleteAuthSession(token?: string | null): void {
  if (!token) return;
  const id = hashToken(token);
  const list = load();
  const next = list.filter((s) => s.id !== id);
  if (next.length !== list.length) persist(next);
}

/** Cabut seluruh sesi milik karyawan tertentu (mis. saat password diganti / akun dinonaktifkan). */
export function revokeSessionsForEmployee(employeeId: string, exceptToken?: string): void {
  const exceptId = exceptToken ? hashToken(exceptToken) : '';
  const list = load();
  const next = list.filter((s) => s.employeeId !== employeeId || s.id === exceptId);
  if (next.length !== list.length) persist(next);
}

/** Ambil token sesi dari cookie HttpOnly atau header Authorization: Bearer. */
export function readSessionToken(request: Request): string {
  const cookieHeader = request.headers.get('cookie') || '';
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE_NAME}=([^;]+)`));
  if (match) {
    try {
      return decodeURIComponent(match[1].trim());
    } catch {
      return match[1].trim();
    }
  }
  const authHeader = request.headers.get('authorization') || '';
  if (authHeader.startsWith('Bearer ')) return authHeader.slice(7).trim();
  return '';
}

export function isSecureRequest(request: Request): boolean {
  const proto = request.headers.get('x-forwarded-proto');
  if (proto) return proto.split(',')[0].trim() === 'https';
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return false;
  }
}
