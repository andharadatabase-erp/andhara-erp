import { NextResponse } from 'next/server';
import { getWhatsappGatewayConfig, updateWhatsappGatewayConfig } from '@/lib/dbClient';
import { requireServerAuth } from '@/lib/serverAuthGuard';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const authError = requireServerAuth(request, {
      customMessage: 'Akses Ditolak: Kredensial dan konfigurasi WhatsApp Gateway dilindungi oleh sistem keamanan ARMEY ERP.'
    });
    if (authError) return authError;

    const config = getWhatsappGatewayConfig();
    return NextResponse.json({ success: true, config });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal mengambil konfigurasi gateway' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const authError = requireServerAuth(request, {
      requireOwnerOrAdmin: true,
      customMessage: 'Akses Ditolak: Hanya Owner atau Admin yang berhak memperbarui konfigurasi WhatsApp Gateway.'
    });
    if (authError) return authError;

    const body = await request.json();
    const updated = updateWhatsappGatewayConfig(body);
    return NextResponse.json({
      success: true,
      message: 'Konfigurasi WhatsApp Gateway berhasil disimpan ke database',
      config: updated,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: 'Gagal memperbarui konfigurasi gateway' }, { status: 500 });
  }
}
