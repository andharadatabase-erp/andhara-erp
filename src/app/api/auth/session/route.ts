import { NextResponse } from 'next/server';
import { checkServerAuth, sanitizeEmployeeForClient } from '@/lib/serverAuthGuard';
import { getRolesDb } from '@/lib/dbClient';

export const dynamic = 'force-dynamic';

/**
 * GET /api/auth/session
 * Mengembalikan profil karyawan yang sedang login berdasarkan sesi server (cookie HttpOnly).
 * Dipakai frontend untuk memulihkan sesi setelah refresh halaman.
 */
export async function GET(request: Request) {
  const auth = checkServerAuth(request);
  if (!auth.isAuthenticated || !auth.employee) {
    return NextResponse.json(
      { success: false, error: 'NO_SESSION', message: 'Sesi login tidak ditemukan atau telah berakhir.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json(
    {
      success: true,
      employee: sanitizeEmployeeForClient(auth.employee),
      role: auth.employee.role || auth.employee.division,
      roles: getRolesDb(),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
