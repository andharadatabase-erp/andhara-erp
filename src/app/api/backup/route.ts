import { NextResponse } from 'next/server';
import { getDatabaseBackupJson, restoreDatabaseFromJson, createBackupFile } from '@/lib/dbClient';
import { checkServerAuth, requireServerAuth } from '@/lib/serverAuthGuard';

export const dynamic = 'force-dynamic';

// Secret Token Pengaman Cadangan Database Fisik
const BACKUP_SECURITY_TOKEN = process.env.BACKUP_SECURITY_TOKEN || 'ARMEY_OWNER_SECURE_KEY_2026';

export async function GET(request: Request) {
  try {
    const auth = checkServerAuth(request);
    const url = new URL(request.url);
    const authHeader = request.headers.get('authorization') || '';
    const customHeader = request.headers.get('x-armey-backup-token') || '';
    const queryToken = url.searchParams.get('token') || '';

    const hasSecretKey = 
      authHeader.includes(BACKUP_SECURITY_TOKEN) ||
      customHeader === BACKUP_SECURITY_TOKEN ||
      queryToken === BACKUP_SECURITY_TOKEN;

    // Hanya izinkan jika memiliki token secret atau user adalah Owner/Admin dari aplikasi resmi (bukan direct browser visit)
    const isAuthorized = hasSecretKey || (!auth.isDirectBrowserAccess && auth.isOwnerOrHrd);

    if (!isAuthorized) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Akses Ditolak (401 Unauthorized): Anda tidak memiliki izin untuk mengunduh database ARMEY ERP. Hanya Owner dan Admin resmi yang diizinkan.' 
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
    const url = new URL(request.url);
    const authHeader = request.headers.get('authorization') || '';
    const customHeader = request.headers.get('x-armey-backup-token') || '';
    const queryToken = url.searchParams.get('token') || '';

    const hasSecretKey = 
      authHeader.includes(BACKUP_SECURITY_TOKEN) ||
      customHeader === BACKUP_SECURITY_TOKEN ||
      queryToken === BACKUP_SECURITY_TOKEN;

    const isAuthorized = hasSecretKey || (!auth.isDirectBrowserAccess && auth.isOwnerOrHrd);

    if (!isAuthorized) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Akses Ditolak (401 Unauthorized): Membutuhkan otorisasi keamanan Owner resmi untuk memulihkan database.' 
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
      message: 'Database berhasil dipulihkan dari data backup!' 
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
