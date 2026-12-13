import { NextResponse } from 'next/server';
import { 
  getDatabaseStatsDb, 
  resetCleanSlateDatabase,
  restoreDatabaseFromJson,
  getDatabaseBackupJson
} from '@/lib/dbClient';
import { checkServerAuth } from '@/lib/serverAuthGuard';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const auth = checkServerAuth(request);
    if (auth.isDirectBrowserAccess || !auth.isAuthenticated) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: Silakan login terlebih dahulu.' },
        { status: 401 }
      );
    }
    if (!auth.isOwnerOrHrd) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: Hanya Administrator atau Pemilik Sistem yang berwenang.' },
        { status: 403 }
      );
    }

    const stats = getDatabaseStatsDb();
    return NextResponse.json({ success: true, stats });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = checkServerAuth(request);
    if (auth.isDirectBrowserAccess || !auth.isAuthenticated) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: Silakan login terlebih dahulu.' },
        { status: 401 }
      );
    }
    if (!auth.isOwnerOrHrd) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: Operasi basis data hanya dapat dilakukan oleh Administrator atau Pemilik Sistem.' },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const action = body.action;

    if (action === 'RESET_CLEAN_SLATE') {
      // Verifikasi konfirmasi
      if (body.confirmationCode !== 'RESET-PRODUKSI') {
        return NextResponse.json(
          { success: false, error: 'Kode konfirmasi tidak valid. Harap masukkan teks "RESET-PRODUKSI" secara tepat.' },
          { status: 400 }
        );
      }
      const result = resetCleanSlateDatabase();
      const updatedStats = getDatabaseStatsDb();
      return NextResponse.json({ ...result, stats: updatedStats });
    }

    if (action === 'RESTORE_BACKUP') {
      const jsonContent = body.jsonContent;
      if (!jsonContent || typeof jsonContent !== 'string') {
        return NextResponse.json(
          { success: false, error: 'Isi berkas JSON cadangan tidak ditemukan atau tidak valid.' },
          { status: 400 }
        );
      }
      const success = restoreDatabaseFromJson(jsonContent);
      if (!success) {
        return NextResponse.json(
          { success: false, error: 'Format berkas JSON cadangan tidak sesuai dengan skema sistem ARMEY ERP.' },
          { status: 400 }
        );
      }
      const updatedStats = getDatabaseStatsDb();
      return NextResponse.json({
        success: true,
        message: 'Basis data berhasil dipulihkan dari cadangan.',
        stats: updatedStats
      });
    }

    return NextResponse.json(
      { success: false, error: 'Aksi tidak dikenali atau parameter tidak lengkap.' },
      { status: 400 }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
