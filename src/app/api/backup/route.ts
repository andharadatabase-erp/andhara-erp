import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getDatabaseBackupJson, restoreDatabaseFromJson, createBackupFile } from '@/lib/dbClient';
import { checkServerAuth } from '@/lib/serverAuthGuard';

export const dynamic = 'force-dynamic';

/**
 * Token rahasia untuk akses backup otomatis (cron / script) WAJIB diatur lewat env BACKUP_SECURITY_TOKEN
 * (minimal 24 karakter). Tidak ada lagi nilai default yang tertanam di source code.
 */
function hasValidBackupSecret(request: Request): boolean {
  const secret = (process.env.BACKUP_SECURITY_TOKEN || '').trim();
  if (secret.length < 24) return false;

  const authHeader = request.headers.get('authorization') || '';
  const candidates = [
    authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '',
    (request.headers.get('x-armey-backup-token') || '').trim(),
  ].filter(Boolean);

  const secretBuf = crypto.createHash('sha256').update(secret).digest();
  return candidates.some((c) => crypto.timingSafeEqual(crypto.createHash('sha256').update(c).digest(), secretBuf));
}

function isAuthorizedForBackup(request: Request): boolean {
  if (hasValidBackupSecret(request)) return true;
  // Owner/Admin yang login (sesi server). Navigasi langsung (klik link unduh) diizinkan
  // karena cookie sesi HttpOnly SameSite=Lax tetap terkirim pada navigasi top-level same-site.
  const auth = checkServerAuth(request);
  return auth.isAuthenticated && auth.isOwnerOrHrd;
}

export async function GET(request: Request) {
  try {
    if (!isAuthorizedForBackup(request)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Akses Ditolak (401 Unauthorized): Anda tidak memiliki izin untuk mengunduh database ARMEY ERP. Hanya Owner dan Admin resmi yang diizinkan.',
        },
        { status: 401 }
      );
    }

    // Buat snapshot backup lokal sebelum diunduh
    createBackupFile();

    const json = getDatabaseBackupJson();
    const dateStr = new Date().toISOString().slice(0, 10);
    const filename = `armey_erp_backup_${dateStr}.json`;

    return new NextResponse(json, {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = checkServerAuth(request);
    const isAuthorized = hasValidBackupSecret(request) || (!auth.isDirectBrowserAccess && auth.isAuthenticated && auth.isOwnerOrHrd);

    if (!isAuthorized) {
      return NextResponse.json(
        {
          success: false,
          error: 'Akses Ditolak (401 Unauthorized): Membutuhkan otorisasi keamanan Owner resmi untuk memulihkan database.',
        },
        { status: 401 }
      );
    }

    const body = await request.text();
    if (!body || !body.trim()) {
      return NextResponse.json({ success: false, error: 'Data backup kosong' }, { status: 400 });
    }

    const success = restoreDatabaseFromJson(body);
    if (!success) {
      return NextResponse.json({ success: false, error: 'Format data backup tidak valid' }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: 'Database berhasil dipulihkan dari data backup!',
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
