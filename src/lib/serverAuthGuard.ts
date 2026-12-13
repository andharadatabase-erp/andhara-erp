import { NextResponse } from 'next/server';
import { getOfficialEmployeesDb } from '@/lib/dbClient';
import { getAuthSession, readSessionToken } from '@/lib/authSessionStore';
import type { ArmeyOfficialEmployee } from '@/lib/officialEmployeesData';

/**
 * Helper Keamanan & Otentikasi Server ERP Armey Custom
 *
 * Identitas & role pengguna HANYA ditentukan dari sesi server-side (cookie HttpOnly `armey_sid`
 * atau header Authorization: Bearer <token>) yang diverifikasi ke penyimpanan sesi + database karyawan.
 * Header buatan klien seperti `x-armey-auth-role`, `x-armey-client`, atau cookie `armey_session_role`
 * TIDAK lagi dipercaya untuk menentukan autentikasi maupun role.
 */

export const ADMIN_LEVEL_ROLES = ['owner', 'hrd', 'direktur', 'admin'];

export interface AuthCheckResult {
  isAuthenticated: boolean;
  role?: string;
  isOwnerOrHrd: boolean;
  isDirectBrowserAccess: boolean;
  isSameOrigin: boolean;
  employeeId?: string;
  employee?: ArmeyOfficialEmployee;
  sessionToken?: string;
}

export function normalizeEmployeeRole(emp?: Partial<ArmeyOfficialEmployee> | null): string {
  return String(emp?.role || emp?.division || '').toLowerCase().trim();
}

/** Hapus seluruh field rahasia sebelum data karyawan dikirim ke browser. */
export function sanitizeEmployeeForClient<T extends Partial<ArmeyOfficialEmployee>>(emp: T): Omit<T, 'password' | 'webauthnPublicKey'> {
  const safe: any = { ...emp };
  delete safe.password;
  delete safe.webauthnPublicKey;
  return safe;
}

export function checkServerAuth(request: Request): AuthCheckResult {
  const headers = request.headers;

  // 1. Deteksi navigasi langsung via bilah alamat browser (bukan fetch dari aplikasi)
  const secFetchDest = headers.get('sec-fetch-dest');
  const secFetchMode = headers.get('sec-fetch-mode');
  const secFetchSite = headers.get('sec-fetch-site');
  const acceptHeader = headers.get('accept') || '';
  const clientApp = headers.get('x-armey-client');
  const isDirectBrowserAccess =
    (secFetchDest === 'document' || secFetchMode === 'navigate' || acceptHeader.includes('text/html')) && !clientApp;
  const isSameOrigin = secFetchSite === 'same-origin';

  // 2. Verifikasi sesi server-side
  const token = readSessionToken(request);
  const session = getAuthSession(token);

  let employee: ArmeyOfficialEmployee | undefined;
  if (session) {
    try {
      employee = getOfficialEmployeesDb().find((e) => e.id === session.employeeId);
    } catch (e) {
      console.warn('[serverAuthGuard] Gagal membaca data karyawan:', e);
    }
  }

  const isActive = Boolean(employee && employee.status !== 'NONAKTIF');
  const role = isActive ? normalizeEmployeeRole(employee) : '';
  const isAuthenticated = isActive && Boolean(role);
  const isOwnerOrHrd = isAuthenticated && ADMIN_LEVEL_ROLES.includes(role);

  return {
    isAuthenticated,
    role: role || undefined,
    isOwnerOrHrd,
    isDirectBrowserAccess,
    isSameOrigin,
    employeeId: isAuthenticated ? employee!.id : undefined,
    employee: isAuthenticated ? employee : undefined,
    sessionToken: isAuthenticated ? token : undefined,
  };
}

export function createUnauthorizedResponse(message?: string): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: 'UNAUTHORIZED_ACCESS',
      message: message || 'Akses Ditolak: Endpoint API dilindungi oleh protokol keamanan ARMEY CUSTOM ERP. Silakan login terlebih dahulu.',
    },
    {
      status: 401,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        'Pragma': 'no-cache',
      },
    }
  );
}

export function createForbiddenResponse(message?: string): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: 'FORBIDDEN_ACCESS',
      message: message || 'Akses Ditolak: Operasi ini membutuhkan hak akses Owner, Direktur, atau Admin ERP.',
    },
    { status: 403, headers: { 'Cache-Control': 'no-store' } }
  );
}

export function requireServerAuth(request: Request, options?: { requireOwnerOrAdmin?: boolean; customMessage?: string }): NextResponse | null {
  const auth = checkServerAuth(request);

  if (auth.isDirectBrowserAccess || !auth.isAuthenticated) {
    return createUnauthorizedResponse(options?.customMessage);
  }

  if (options?.requireOwnerOrAdmin && !auth.isOwnerOrHrd) {
    return createForbiddenResponse();
  }

  return null;
}
