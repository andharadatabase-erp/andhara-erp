import { NextResponse } from 'next/server';
import { sendWhatsAppMessage, getDeliveryLogs, WhatsAppSendPayload } from '@/lib/whatsappGateway';
import { requireServerAuth } from '@/lib/serverAuthGuard';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const authError = requireServerAuth(request, {
      customMessage: 'Akses Ditolak: Riwayat pengiriman pesan WhatsApp dilindungi.'
    });
    if (authError) return authError;

    const logs = getDeliveryLogs();
    return NextResponse.json({ success: true, logs });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal mengambil riwayat pesan' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const authError = requireServerAuth(request, {
      customMessage: 'Akses Ditolak: Anda tidak memiliki izin untuk mengirim pesan WhatsApp.'
    });
    if (authError) return authError;

    const payload: WhatsAppSendPayload = await request.json();
    if (!payload.target || !payload.message) {
      return NextResponse.json(
        { success: false, message: 'Target nomor telepon dan isi pesan wajib diisi' },
        { status: 400 }
      );
    }

    const result = await sendWhatsAppMessage(payload);
    return NextResponse.json({
      success: result.success,
      message: result.detail,
      data: result,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || 'Gagal memproses pesan gateway' },
      { status: 500 }
    );
  }
}
