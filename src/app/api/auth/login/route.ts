import { NextResponse } from 'next/server';
import { getOfficialEmployeesDb, saveOfficialEmployeesDb, getRolesDb } from '@/lib/dbClient';
import { verifyPassword, hashPassword } from '@/lib/passwordHash';
import { sanitizeEmployeeForClient } from '@/lib/serverAuthGuard';
import { checkRateLimit } from '@/lib/security';
import {
  createAuthSession,
  deleteAuthSession,
  readSessionToken,
  isSecureRequest,
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
} from '@/lib/authSessionStore';

export const dynamic = 'force-dynamic';

const GENERIC_FAIL = 'Username atau Password salah! Periksa kembali akun divisi Anda.';

function getClientIp(request: Request): string {
  return (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || request.headers.get('x-real-ip') || 'local';
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const body = await request.json().catch(() => ({}));
    const username = String(body.username || '').trim().toLowerCase();
    const password = String(body.password || '').trim();

    if (!username || !password) {
      return NextResponse.json(
        { success: false, message: 'Username dan Password wajib diisi.' },
        { status: 400 }
      );
    }

    // Rate limit anti brute-force: per IP dan per kombinasi IP+username (15 menit)
    const ipLimit = checkRateLimit(`login_ip_${ip}`, 30, 15 * 60 * 1000);
    const userLimit = checkRateLimit(`login_user_${ip}_${username}`, 8, 15 * 60 * 1000);
    if (!ipLimit.allowed || !userLimit.allowed) {
      return NextResponse.json(
        { success: false, message: 'Terlalu banyak percobaan login. Silakan coba lagi dalam 15 menit.' },
        { status: 429 }
      );
    }

    const employees = getOfficialEmployeesDb();
    const matched = employees.find((e) => (e.username || '').toLowerCase() === username);
    const check = matched ? verifyPassword(password, matched.password) : { ok: false, needsRehash: false };

    if (!matched || !check.ok) {
      return NextResponse.json({ success: false, message: GENERIC_FAIL }, { status: 401 });
    }

    if (matched.status === 'NONAKTIF') {
      return NextResponse.json(
        { success: false, message: 'Akun karyawan ini berstatus Nonaktif. Hubungi HRD atau Direksi.' },
        { status: 403 }
      );
    }

    // Migrasi otomatis password plaintext lama menjadi hash scrypt
    if (check.needsRehash) {
      try {
        const updated = employees.map((e) => (e.id === matched.id ? { ...e, password: hashPassword(password) } : e));
        saveOfficialEmployeesDb(updated);
      } catch (e) {
        console.warn('[API Auth Login] Gagal migrasi hash password:', e);
      }
    }

    // Cabut sesi lama di browser ini (jika ada) lalu buat sesi baru
    deleteAuthSession(readSessionToken(request));
    const { token } = createAuthSession(matched.id, {
      userAgent: request.headers.get('user-agent') || undefined,
      ip,
    });

    const effectiveRole = matched.role || matched.division;

    const response = NextResponse.json({
      success: true,
      message: `Login berhasil sebagai ${matched.fullName} (${matched.position})`,
      employee: sanitizeEmployeeForClient(matched),
      role: effectiveRole,
      roles: getRolesDb(),
      timestamp: Date.now(),
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: isSecureRequest(request),
      maxAge: Math.floor(SESSION_TTL_MS / 1000),
    });

    // Bersihkan cookie lama berbasis klien yang tidak lagi dipakai untuk autentikasi
    response.cookies.set('armey_session_token', '', { path: '/', maxAge: 0 });

    return response;
  } catch (error: any) {
    console.error('[API Auth Login] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan sistem saat memproses login.' },
      { status: 500 }
    );
  }
}
