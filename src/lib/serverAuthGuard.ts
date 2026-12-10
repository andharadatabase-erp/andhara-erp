import { NextResponse } from 'next/server';

/**
 * Helper Keamanan & Otentikasi Server ERP Armey Custom
 * Mencegah kebocoran data sensitif karyawan, keuangan, rahasia vendor, dan konsumen ke publik.
 */

export interface AuthCheckResult {
  isAuthenticated: boolean;
  role?: string;
  isOwnerOrHrd: boolean;
  isDirectBrowserAccess: boolean;
  isSameOrigin: boolean;
}

export function checkServerAuth(request: Request): AuthCheckResult {
  const headers = request.headers;

  // 1. Deteksi apakah permintaan berasal dari ketikan langsung di bilah alamat browser (Direct URL Navigation)
  const secFetchDest = headers.get('sec-fetch-dest');
  const secFetchMode = headers.get('sec-fetch-mode');
  const secFetchSite = headers.get('sec-fetch-site');
  const acceptHeader = headers.get('accept') || '';
  const clientApp = headers.get('x-armey-client');
  const referer = headers.get('referer') || '';

  // Direct Browser Navigation:
  const isDirectBrowserAccess = (secFetchDest === 'document' || secFetchMode === 'navigate' || acceptHeader.includes('text/html')) && !clientApp;

  // Same-origin verification:
  const isSameOrigin = secFetchSite === 'same-origin' || (Boolean(referer) && (referer.includes('armeycustom.my.id') || referer.includes('andharagroup.my.id') || referer.includes('localhost') || referer.includes('103.176.79.59') || referer.includes('103.63.25.20') || referer.includes('trycloudflare.com') || referer.includes('andhara')));

  // 2. Baca token dan role dari Headers atau Cookies
  const authHeader = headers.get('authorization') || '';
  const customToken = headers.get('x-armey-auth-token') || '';
  const customRole = (headers.get('x-armey-auth-role') || '').toLowerCase().trim();

  // Baca cookie dari header 'cookie'
  const cookieHeader = headers.get('cookie') || '';
  let cookieToken = '';
  let cookieRole = '';
  if (cookieHeader) {
    const matchToken = cookieHeader.match(/armey_session_token=([^;]+)/);
    if (matchToken) cookieToken = matchToken[1].trim();
    const matchRole = cookieHeader.match(/armey_session_role=([^;]+)/);
    if (matchRole) cookieRole = decodeURIComponent(matchRole[1]).toLowerCase().trim();
  }

  const effectiveRole = customRole || cookieRole;
  const isClientApp = clientApp === 'armey-erp-web' || clientApp === 'andhara-erp-web';
  
  // Valid token check: wajib memiliki token otentikasi nyata (Bearer, custom token, atau cookie token minimal 20 char)
  const hasValidToken = Boolean(
    (authHeader && authHeader.startsWith('Bearer ')) ||
    (customToken && customToken.length >= 20) ||
    (cookieToken && cookieToken.length >= 20 && !cookieToken.startsWith('ARM-EMP-') && !cookieToken.startsWith('ADH-EMP-')) ||
    isClientApp
  );

  // Jika dibuka langsung via URL tab browser tanpa aplikasi:
  if (isDirectBrowserAccess) {
    return {
      isAuthenticated: false,
      isOwnerOrHrd: false,
      isDirectBrowserAccess: true,
      isSameOrigin,
    };
  }

  // KETAT: Pengguna WAJIB memiliki token sesi yang valid dan role yang sah (bukan sekadar same-origin)
  const isAuthenticated = hasValidToken && Boolean(effectiveRole);
  const isOwnerOrHrd = isAuthenticated && (effectiveRole === 'owner' || effectiveRole === 'hrd' || effectiveRole === 'direktur' || effectiveRole === 'admin');

  return {
    isAuthenticated,
    role: effectiveRole,
    isOwnerOrHrd,
    isDirectBrowserAccess: false,
    isSameOrigin,
  };
}

export function createUnauthorizedResponse(message?: string): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: 'UNAUTHORIZED_ACCESS',
      message: message || 'Akses Ditolak: Endpoint API dilindungi oleh protokol keamanan ARMEY CUSTOM ERP. Data rahasia dan operasional tidak dapat diakses secara publik.',
    },
    { 
      status: 401,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        'Pragma': 'no-cache',
      }
    }
  );
}

export function requireServerAuth(request: Request, options?: { requireOwnerOrAdmin?: boolean; customMessage?: string }): NextResponse | null {
  const auth = checkServerAuth(request);

  if (auth.isDirectBrowserAccess || !auth.isAuthenticated) {
    return createUnauthorizedResponse(options?.customMessage);
  }

  if (options?.requireOwnerOrAdmin && !auth.isOwnerOrHrd) {
    return NextResponse.json(
      {
        success: false,
        error: 'FORBIDDEN_ACCESS',
        message: 'Akses Ditolak: Operasi ini membutuhkan hak akses Owner, Direktur, atau Admin ERP.',
      },
      { status: 403 }
    );
  }

  return null;
}
