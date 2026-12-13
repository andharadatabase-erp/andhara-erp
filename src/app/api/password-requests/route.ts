import { NextResponse } from 'next/server';
import { 
  getPasswordRequests, 
  addPasswordRequest, 
  resolvePasswordRequest 
} from '@/lib/dbClient';
import { checkServerAuth, requireServerAuth } from '@/lib/serverAuthGuard';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const authError = requireServerAuth(request, {
      customMessage: 'Akses Ditolak: Tiket pemulihan password karyawan dilindungi oleh protokol keamanan ARMEY ERP.'
    });
    if (authError) return authError;

    const auth = checkServerAuth(request);
    const list = getPasswordRequests();

    // Jika bukan Owner atau HRD/Admin resmi, sensor petunjuk sandi demi kerahasiaan
    const sanitizedList = auth.isOwnerOrHrd 
      ? list 
      : list.map((r) => ({ ...r, passwordHint: r.passwordHint ? '*** (Disensor)' : '' }));

    return NextResponse.json({
      success: true,
      data: sanitizedList,
      pendingCount: list.filter((r) => r.status === 'PENDING').length,
      timestamp: Date.now(),
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'Pragma': 'no-cache',
      }
    });
  } catch (error: any) {
    console.error('[API Password Requests GET] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal memuat permintaan password', error: error?.message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = checkServerAuth(request);
    if (auth.isDirectBrowserAccess) {
      return NextResponse.json(
        { success: false, message: 'Akses Ditolak: Permintaan tidak valid.' },
        { status: 401 }
      );
    }

    const body = await request.json();

    if (body.action === 'resolve' && body.id) {
      if (!auth.isOwnerOrHrd) {
        return NextResponse.json(
          { success: false, message: 'Hanya Admin atau Owner yang berhak menyelesaikan tiket password.' },
          { status: 403 }
        );
      }
      const resolved = resolvePasswordRequest(body.id);
      return NextResponse.json({
        success: true,
        message: 'Permintaan bantuan password telah ditandai selesai',
        resolved,
      });
    }

    if (!body.employeeId || !body.division || !body.username) {
      return NextResponse.json(
        { success: false, message: 'Data divisi, employeeId, dan username wajib diisi' },
        { status: 400 }
      );
    }

    const created = addPasswordRequest({
      employeeId: body.employeeId,
      employeeName: body.employeeName || body.username,
      division: body.division,
      username: body.username,
      passwordHint: '', // Password tidak pernah dikirim / disimpan di tiket bantuan
      message: body.message || 'Lupa password login workstation',
    });

    return NextResponse.json({
      success: true,
      message: 'Permintaan bantuan password berhasil dikirim ke Admin & Keuangan',
      data: created,
    });
  } catch (error: any) {
    console.error('[API Password Requests POST] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal memproses permintaan password', error: error?.message },
      { status: 500 }
    );
  }
}
