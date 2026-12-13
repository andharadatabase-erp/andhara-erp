import { NextResponse } from 'next/server';
import { deleteAuthSession, readSessionToken, isSecureRequest, SESSION_COOKIE_NAME } from '@/lib/authSessionStore';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    deleteAuthSession(readSessionToken(request));
  } catch (e) {
    console.warn('[API Auth Logout] Gagal mencabut sesi:', e);
  }

  const response = NextResponse.json({ success: true, message: 'Logout berhasil.' });
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureRequest(request),
    maxAge: 0,
  });
  response.cookies.set('armey_session_token', '', { path: '/', maxAge: 0 });
  response.cookies.set('armey_session_role', '', { path: '/', maxAge: 0 });
  return response;
}
