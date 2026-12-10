import { NextResponse } from 'next/server';
import { getCustomersDb, saveCustomerDb, bulkSaveCustomersDb, deleteCustomerDb, ManualCustomerRecord } from '@/lib/dbClient';
import { requireServerAuth } from '@/lib/serverAuthGuard';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const authError = requireServerAuth(request, {
      customMessage: 'Akses Ditolak: Database Pelanggan dilindungi oleh ARMEY CUSTOM ERP.'
    });
    if (authError) return authError;

    const customers = getCustomersDb();
    return NextResponse.json({
      success: true,
      data: customers,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: 'Gagal mengambil database konsumen', error: error?.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const authError = requireServerAuth(request, {
      customMessage: 'Akses Ditolak: Anda tidak memiliki izin untuk menyimpan data konsumen.'
    });
    if (authError) return authError;

    const body = await request.json();
    if (!body) {
      return NextResponse.json({ success: false, message: 'Payload data konsumen tidak boleh kosong' }, { status: 400 });
    }

    // Dukungan Import Masal (Bulk Array atau Objek { bulk: true, customers: [...] })
    if (Array.isArray(body) || (body.bulk && Array.isArray(body.customers))) {
      const customersToSave: ManualCustomerRecord[] = Array.isArray(body) ? body : body.customers;
      if (customersToSave.length === 0) {
        return NextResponse.json({ success: false, message: 'Daftar konsumen kosong' }, { status: 400 });
      }
      const result = bulkSaveCustomersDb(customersToSave);
      return NextResponse.json({
        success: true,
        count: result.count,
        data: result.saved,
        message: `Berhasil mengimpor ${result.count} data konsumen ke server pusat`,
      });
    }

    if (!body.name || !body.phone) {
      return NextResponse.json({ success: false, message: 'Nama dan nomor telepon wajib diisi' }, { status: 400 });
    }

    const saved = saveCustomerDb(body as ManualCustomerRecord);
    return NextResponse.json({
      success: true,
      data: saved,
      message: 'Data konsumen berhasil disimpan ke server',
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: 'Gagal menyimpan data konsumen', error: error?.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const authError = requireServerAuth(request, {
      requireOwnerOrAdmin: true,
      customMessage: 'Akses Ditolak: Hanya Owner atau Admin yang berhak menghapus data konsumen.'
    });
    if (authError) return authError;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id') || searchParams.get('key');
    if (!id) {
      return NextResponse.json({ success: false, message: 'ID/Key konsumen wajib disertakan' }, { status: 400 });
    }

    const ok = deleteCustomerDb(id);
    return NextResponse.json({
      success: ok,
      message: ok ? 'Konsumen berhasil dihapus dari server' : 'Konsumen tidak ditemukan',
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: 'Gagal menghapus data konsumen', error: error?.message }, { status: 500 });
  }
}
