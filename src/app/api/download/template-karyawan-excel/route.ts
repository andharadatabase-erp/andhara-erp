import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') || 'xlsx';

    // Buat Workbook Baru
    const wb = XLSX.utils.book_new();

    // Data Baris Sheet 1: DATA_KARYAWAN
    const headers = [
      'Nama Lengkap *',
      'NIK KTP (16 Digit)',
      'Divisi / Role *',
      'Jabatan Resmi',
      'No. WhatsApp / HP',
      'Alamat Domisili',
      'Skema Gaji (BULANAN/HARIAN/BORONGAN)',
      'Gaji Pokok / Tarif Harian (Rp)',
      'Uang Makan Per Hari (Rp)',
      'Tanggal Masuk (YYYY-MM-DD)',
      'Status Kontrak (TETAP/PKWT/BURUH_LEPAS)',
      'Masa Kontrak',
      'Nama Bank',
      'Nomor Rekening',
      'Nama Pemilik Rekening',
      'Username Login *',
      'Password Login *',
      'Kontak Darurat',
      'Email'
    ];

    const sampleRows = [
      [
        'Fariz Arsy, S.Ds',
        '3217150210950001',
        'desain',
        'Desain Grafis & Mockup',
        '081234567890',
        'Rancapanggung, Bandung Barat',
        'BULANAN',
        2500000,
        8500,
        '2026-01-10',
        'PKWT',
        '1 Tahun (PKWT)',
        'BCA',
        '8090407105',
        'Fariz Arsy',
        'fariz_desain',
        'corel2026!',
        '081299887700 (Ibu)',
        'fariz@armeycustom.com'
      ],
      [
        'Dinda Andani, S.E',
        '3205105608020003',
        'admin',
        'Admin Keuangan & Kasir',
        '082155443322',
        'Garut Kota',
        'BULANAN',
        2000000,
        8500,
        '2026-01-15',
        'PKWT',
        '1 Tahun (PKWT)',
        'BCA',
        '2833449761',
        'Dinda Andani',
        'dinda_admin',
        'minmey2026!',
        '085711223344 (Ayah)',
        'dinda@armeycustom.com'
      ],
      [
        'Pak Engkas Supriadi',
        '3212675382372929',
        'jahit',
        'Penjahit Borongan Kaos & Kemeja',
        '082118968023',
        'Cikajang, Garut',
        'BORONGAN',
        0,
        50000,
        '2026-02-01',
        'BURUH_LEPAS',
        'Borongan Sabtuan',
        'SEABANK',
        '901416742966',
        'ENGKAS',
        'engkas_jahit',
        'engkas2026!',
        '082233445566 (Istri)',
        ''
      ],
      [
        'Mufti Ali Alqorni',
        '3217120104600008',
        'content',
        'Content Creator & Video Editor',
        '083173103143',
        'Cijenuk, Bandung Barat',
        'HARIAN',
        85000,
        8500,
        '2026-02-15',
        'PKWT',
        '1 Tahun (PKWT)',
        'SEABANK',
        '901889303233',
        'Mufti Ali Alqorni',
        'mufti_konten',
        'capcut2026!',
        '',
        ''
      ]
    ];

    const wsData = [headers, ...sampleRows];
    const ws = XLSX.utils.aoa_to_sheet(wsData);

    // Atur Lebar Kolom agar Rapi saat dibuka di Microsoft Excel
    ws['!cols'] = [
      { wch: 26 }, // Nama Lengkap
      { wch: 22 }, // NIK KTP
      { wch: 18 }, // Divisi / Role
      { wch: 32 }, // Jabatan Resmi
      { wch: 20 }, // No. WhatsApp
      { wch: 28 }, // Alamat Domisili
      { wch: 34 }, // Skema Gaji
      { wch: 28 }, // Gaji Pokok
      { wch: 24 }, // Uang Makan
      { wch: 26 }, // Tanggal Masuk
      { wch: 36 }, // Status Kontrak
      { wch: 20 }, // Masa Kontrak
      { wch: 14 }, // Nama Bank
      { wch: 20 }, // Nomor Rekening
      { wch: 25 }, // Nama Pemilik Rekening
      { wch: 20 }, // Username Login
      { wch: 20 }, // Password Login
      { wch: 24 }, // Kontak Darurat
      { wch: 28 }, // Email
    ];

    XLSX.utils.book_append_sheet(wb, ws, 'DATA_KARYAWAN');

    // Sheet 2: PANDUAN PENGISIAN
    const guideData = [
      ['PANDUAN & PETUNJUK PENGISIAN TEMPLATE DATA KARYAWAN ARMEY ERP'],
      [''],
      ['1. KETENTUAN PENGISIAN KOLOM:'],
      ['- Nama Lengkap: Wajib diisi dengan nama lengkap staf / karyawan.'],
      ['- NIK KTP: Masukkan nomor NIK 16 digit sesuai identitas resmi.'],
      ['- Divisi / Role: Wajib diisi dengan salah satu kode divisi resmi berikut:'],
      ['    * admin              : Administrasi & Keuangan'],
      ['    * desain             : Studio Tim Desain Grafis & Mockup'],
      ['    * produksi           : Workshop & Manajemen Produksi'],
      ['    * jahit              : Penjahit Meja Kerja (Borongan)'],
      ['    * marketing          : Sales, CS & Marketing'],
      ['    * content            : Tim Kreator Konten & Live'],
      ['    * purchasing         : Pengadaan Bahan Baku & Gudang'],
      ['    * shipping           : Ekspedisi & Pengiriman'],
      ['    * owner              : Direktur / Pemilik'],
      [''],
      ['2. KETENTUAN SKEMA GAJI & UANG MAKAN:'],
      ['- Skema Gaji memiliki 3 opsi:'],
      ['    * BULANAN  : Staf tetap kantor (isi nominal gaji bulanan di kolom Gaji Pokok)'],
      ['    * HARIAN   : Staf harian (isi nominal tarif harian di kolom Gaji Pokok, cth: 85000)'],
      ['    * BORONGAN : Penjahit borongan (gaji pokok diisi 0, otomatis dihitung dari SPK)'],
      ['- Uang Makan Per Hari: Nilai default adalah 8500 (atau 50000 untuk borongan).'],
      [''],
      ['3. KREDENSIAL LOGIN & RBAC SISTEM:'],
      ['- Username: Gunakan huruf kecil, angka, atau tanda _ tanpa spasi (cth: budi_armey).'],
      ['- Password: Jika dikosongkan, sistem otomatis memberikan kata sandi default "armey2026".'],
      [''],
      ['4. CARA MENGUNGGAH KE SISTEM (IMPORT MASAL):'],
      ['- Isi seluruh karyawan baru Anda mulai dari baris 2 pada sheet "DATA_KARYAWAN".'],
      ['- Baris contoh dapat dihapus atau ditimpa dengan data karyawan asli Anda.'],
      ['- Simpan file (format .xlsx atau .csv).'],
      ['- Buka menu HRD / Database Karyawan di aplikasi ARMEY ERP, klik tombol "Import dari Excel".'],
      ['- Sistem akan menampilkan pratinjau data sebelum disimpan secara permanen ke server.']
    ];

    const wsGuide = XLSX.utils.aoa_to_sheet(guideData);
    wsGuide['!cols'] = [{ wch: 85 }];
    XLSX.utils.book_append_sheet(wb, wsGuide, 'PANDUAN_PENGISIAN');

    if (format === 'csv') {
      const csv = XLSX.utils.sheet_to_csv(ws);
      return new NextResponse('\uFEFF' + csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="TEMPLATE_DATA_KARYAWAN_ARMEY_ERP.csv"',
          'Cache-Control': 'no-cache',
        },
      });
    }

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="TEMPLATE_DATA_KARYAWAN_ARMEY_ERP.xlsx"',
        'Cache-Control': 'no-cache',
      },
    });
  } catch (err: any) {
    console.error('[API template-karyawan-excel] Gagal:', err);
    return NextResponse.json({ success: false, message: 'Gagal membuat template Excel' }, { status: 500 });
  }
}
