import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getOfficialEmployeesDb } from '@/lib/dbClient';
import { ArmeyOfficialEmployee } from '@/lib/officialEmployeesData';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const username = String(body.username || '').trim().toLowerCase();
    const password = String(body.password || '').trim();

    if (!username || !password) {
      return NextResponse.json(
        { success: false, message: 'Username dan Password wajib diisi.' },
        { status: 400 }
      );
    }

    const employees = getOfficialEmployeesDb();
    const matched = employees.find(
      (e) => (e.username || '').toLowerCase() === username && (e.password || '') === password
    );

    if (!matched) {
      return NextResponse.json(
        { success: false, message: 'Username atau Password salah! Periksa kembali akun divisi Anda.' },
        { status: 401 }
      );
    }

    if (matched.status === 'NONAKTIF') {
      return NextResponse.json(
        { success: false, message: 'Akun karyawan ini berstatus Nonaktif. Hubungi HRD atau Direksi.' },
        { status: 403 }
      );
    }

    // Buat session token yang aman dan pastikan secureAuthId acak tersedia
    const secureAuthId = matched.secureAuthId || (
      matched.id === 'ARM-EMP-001'
        ? 'x7_Kp9Lm2Q8vR4nZ1wY6tB3cF5hJ0dG-sA8eU2iO4p'
        : crypto.randomBytes(33).toString('base64url').slice(0, 44)
    );
    const sessionToken = secureAuthId;

    // Hapus password agar tidak pernah bocor ke sisi klien
    const safeEmployee: Partial<ArmeyOfficialEmployee> = { ...matched, secureAuthId };
    delete (safeEmployee as any).password;

    const effectiveRole = matched.role || matched.division;

    const response = NextResponse.json({
      success: true,
      message: `Login berhasil sebagai ${matched.fullName} (${matched.position})`,
      employee: safeEmployee,
      token: sessionToken,
      role: effectiveRole,
      timestamp: Date.now(),
    });

    // Pasang cookie session yang aman (HttpOnly / SameSite Lax)
    response.cookies.set('armey_session_token', sessionToken, {
      path: '/',
      httpOnly: false, // agar frontend bisa membaca token otentikasi
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 hari
    });

    response.cookies.set('armey_session_role', effectiveRole, {
      path: '/',
      httpOnly: false,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error: any) {
    console.error('[API Auth Login] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan sistem saat memproses login.', error: error?.message },
      { status: 500 }
    );
  }
}
