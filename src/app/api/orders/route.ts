import { NextResponse } from 'next/server';
import { getOrders, saveOrder, deleteOrder, clearAllOrders, getDb } from '@/lib/dbClient';
import { MockOrder } from '@/lib/mockData';
import { sanitizePayload, checkRateLimit } from '@/lib/security';
import { requireServerAuth } from '@/lib/serverAuthGuard';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const authError = requireServerAuth(request, {
      customMessage: 'Akses Ditolak: Database SPK & Pesanan dilindungi oleh ARMEY CUSTOM ERP.'
    });
    if (authError) return authError;

    const db = getDb();
    const orders = db.orders || [];
    return NextResponse.json(
      { 
        success: true, 
        data: orders, 
        version: db.version || Date.now(),
        deletedOrderIds: db.deletedOrderIds || [] 
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
          'Pragma': 'no-cache',
          'Expires': '0',
        }
      }
    );
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal mengambil data pesanan' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for') || 'local';
    const rateCheck = checkRateLimit(`orders_${ip}`, 600, 60000);
    if (!rateCheck.allowed) {
      return NextResponse.json({ success: false, message: 'Terlalu banyak permintaan (Rate limit exceeded)' }, { status: 429 });
    }

    const rawBody: MockOrder = await request.json();
    const body: MockOrder = sanitizePayload(rawBody);

    if (!body.customerName || !body.productType) {
      return NextResponse.json({ success: false, message: 'Nama pelanggan dan produk wajib diisi' }, { status: 400 });
    }

    const saved = saveOrder(body);

    // Background Web Push Notification (Muncul di HP meski aplikasi ditutup)
    try {
      const { sendPushNotificationToAll } = await import('@/lib/webPushServer');
      sendPushNotificationToAll({
        title: `Order Baru: ${saved.spkNumber}! 🎉`,
        body: `${saved.customerName} - ${saved.productType} (${saved.totalQty} Pcs)`,
        type: 'order',
        orderId: saved.id,
        url: `/?tab=orders`,
      }).catch(() => {});
    } catch {}

    const db = getDb();
    return NextResponse.json(
      { 
        success: true, 
        message: 'Pesanan berhasil disimpan secara permanen', 
        data: saved,
        version: db.version || Date.now(),
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
          'Pragma': 'no-cache',
          'Expires': '0',
        }
      }
    );
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal menyimpan pesanan' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const authError = requireServerAuth(request, {
      requireOwnerOrAdmin: true,
      customMessage: 'Akses Ditolak: Hanya Owner atau Admin yang berhak menghapus pesanan.'
    });
    if (authError) return authError;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const all = searchParams.get('all');

    if (all === 'true') {
      clearAllOrders();
      return NextResponse.json({ success: true, message: 'Semua data pesanan bawaan berhasil dibersihkan' });
    }

    if (!id) {
      return NextResponse.json({ success: false, message: 'ID pesanan wajib disertakan' }, { status: 400 });
    }

    const deleted = deleteOrder(id);
    return NextResponse.json({ 
      success: deleted, 
      message: deleted ? 'Pesanan berhasil dihapus secara permanen' : 'Pesanan tidak ditemukan' 
    });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal menghapus pesanan' }, { status: 500 });
  }
}
