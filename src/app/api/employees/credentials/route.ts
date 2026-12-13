import { NextResponse } from 'next/server';
import { checkServerAuth } from '@/lib/serverAuthGuard';

export const dynamic = 'force-dynamic';

/**
 * Endpoint lama untuk membaca kata sandi karyawan.
 * Sejak password disimpan dalam bentuk hash scrypt, kata sandi asli TIDAK dapat (dan tidak boleh)
 * dibaca kembali. Untuk membantu karyawan yang lupa password, Owner/Admin cukup menetapkan password baru
 * melalui menu Pengaturan Sistem > Users.
 */
export async function GET(request: Request) {
  const auth = checkServerAuth(request);

  if (auth.isDirectBrowserAccess || !auth.isAuthenticated) {
    return NextResponse.json(
      { success: false, error: 'UNAUTHORIZED_ACCESS', message: 'Akses Ditolak: Silakan login terlebih dahulu.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (!auth.isOwnerOrHrd) {
    return NextResponse.json(
      { success: false, error: 'FORBIDDEN', message: 'Role akun Anda tidak memiliki akses ke kredensial.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json(
    {
      success: true,
      passwords: {},
      hashed: true,
      message: 'Password karyawan disimpan terenkripsi (hash) dan tidak dapat ditampilkan. Gunakan fitur ganti password untuk menetapkan password baru.',
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
