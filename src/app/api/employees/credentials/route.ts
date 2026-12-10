import { NextResponse } from 'next/server';
import { getOfficialEmployeesDb } from '@/lib/dbClient';
import { checkServerAuth } from '@/lib/serverAuthGuard';

export const dynamic = 'force-dynamic';

/**
 * Endpoint khusus Owner / Direksi / HRD / Admin untuk membaca & menyalin kata sandi login karyawan
 * di menu Database SDM agar dapat dibagikan atau diperbarui, tanpa menyimpannya ke localStorage.
 */
export async function GET(request: Request) {
  try {
    const auth = checkServerAuth(request);

    if (auth.isDirectBrowserAccess || !auth.isAuthenticated || !auth.isOwnerOrHrd) {
      return NextResponse.json(
        {
          success: false,
          error: 'UNAUTHORIZED_ACCESS',
          message: 'Akses Ditolak: Hanya Owner, Direksi, HRD, atau Admin terotentikasi yang dapat melihat kredensial login karyawan.',
        },
        {
          status: 401,
          headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' },
        }
      );
    }

    const headers = request.headers;
    const customToken = (headers.get('x-armey-auth-token') || '').trim();
    const cookieHeader = headers.get('cookie') || '';
    const matchToken = cookieHeader.match(/armey_session_token=([^;]+)/);
    const cookieToken = matchToken ? matchToken[1].trim() : '';
    const token = customToken || cookieToken;

    if (!token || token.length < 20) {
      return NextResponse.json(
        {
          success: false,
          error: 'INVALID_SESSION_TOKEN',
          message: 'Token sesi login tidak valid untuk membuka kredensial.',
        },
        {
          status: 401,
          headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' },
        }
      );
    }

    const employees = getOfficialEmployeesDb();
    const callerByToken = employees.find((e) => e.secureAuthId === token);
    if (callerByToken) {
      const callerRole = (callerByToken.role || callerByToken.division || '').toLowerCase();
      if (
        callerByToken.status === 'NONAKTIF' ||
        !['owner', 'hrd', 'direktur', 'admin'].includes(callerRole)
      ) {
        return NextResponse.json(
          { success: false, error: 'FORBIDDEN', message: 'Role akun Anda tidak memiliki akses ke kredensial.' },
          { status: 403 }
        );
      }
    }

    const url = new URL(request.url);
    const targetId = url.searchParams.get('id');

    if (targetId) {
      const emp = employees.find((e) => e.id === targetId);
      return NextResponse.json(
        {
          success: true,
          passwords: emp ? { [emp.id]: emp.password || '' } : {},
        },
        { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
      );
    }

    const passwords: Record<string, string> = {};
    employees.forEach((emp) => {
      if (emp.id) {
        passwords[emp.id] = emp.password || '';
      }
    });

    return NextResponse.json(
      {
        success: true,
        passwords,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
          Pragma: 'no-cache',
        },
      }
    );
  } catch (error: any) {
    console.error('[API Employees Credentials GET] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal memuat kredensial login dari server', error: error?.message },
      { status: 500 }
    );
  }
}
