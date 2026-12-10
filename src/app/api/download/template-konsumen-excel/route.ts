import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') || 'xlsx';

    // Inisialisasi Workbook Baru
    const wb = XLSX.utils.book_new();

    // =========================================================================
    // SHEET 1: DATA_KONSUMEN
    // =========================================================================
    const headers = [
      'Nama Lengkap Konsumen *',
      'No. WhatsApp / HP *',
      'Kategori Segmen Konsumen * (SD/SMP/SMA/UNIVERSITAS/OSIS_MPK/HIMA/BEM/KOMUNITAS/INDIVIDU/COMPANY/UMKM)',
      'Instansi / Organisasi / Sekolah / Perusahaan',
      'Alamat Domisili / Pengiriman',
      'Email Konsumen (Opsional)',
      'Status Klien (VIP / REGULAR / NEW)',
      'Catatan Klien / Kebutuhan Produk',
      'Sales Person / PIC Marketing (Opsional)'
    ];

    const sampleRows = [
      [
        'Yayasan Sasmita Jaya',
        '081283626227',
        'UNIVERSITAS',
        'Yayasan Sasmita Jaya (Universitas Pamulang)',
        'Jl. Surya Kencana No. 1 Pamulang Barat, Tangerang Selatan',
        'sekretariat@sasmitajaya.ac.id',
        'VIP',
        'Langganan seragam pengajar, batik institusi, dan jas almamater',
        'Sandi Pamungkas S.I.Kom'
      ],
      [
        'A Yudi YJS',
        '081395560660',
        'COMPANY',
        'Yayasan Sasmita Jaya',
        'Tangerang Selatan, Banten',
        'yudi@sasmitajaya.or.id',
        'VIP',
        'Kebutuhan kemeja dinas dan seragam operasional yayasan',
        'Sandi Pamungkas S.I.Kom'
      ],
      [
        'Ibu Rina',
        '081298450091',
        'SMA',
        'SMAN 3 Bandung',
        'Jl. Belitung No. 8, Merdeka, Kec. Sumur Bandung, Kota Bandung',
        'rina.sman3@gmail.com',
        'REGULAR',
        'Jaket angkatan kelas XII & kaos olahraga sekolah',
        'Rapi Adriansyah, S.Sos'
      ],
      [
        'Wila',
        '085721889012',
        'HIMA',
        'HIMA Manajemen Universitas Padjadjaran',
        'Kampus Unpad Jatinangor, Sumedang, Jawa Barat',
        'wila.himaunpad@gmail.com',
        'REGULAR',
        'Kemeja PDH organisasi bordir komputer 65 pcs',
        'Rapi Adriansyah, S.Sos'
      ],
      [
        'Fajar',
        '087822904511',
        'KOMUNITAS',
        'Bandung Runners Community',
        'Jl. LLRE Martadinata No. 45, Bandung',
        'fajar.brc@gmail.com',
        'NEW',
        'Jersey lari bahan dryfit microcoll full print sublimasi 40 pcs',
        'Owner Pabrik'
      ],
      [
        'PT Bio Farma Persero',
        '081122334455',
        'COMPANY',
        'PT Bio Farma (Persero)',
        'Jl. Pasteur No. 28, Sukajadi, Kota Bandung',
        'procurement@biofarma.co.id',
        'VIP',
        'Kemeja safari seragam teknisi laboratorium 250 pcs',
        'Sandi Pamungkas S.I.Kom'
      ],
      [
        'BEM Fakultas Teknik Universitas Pasundan',
        '085912345678',
        'BEM',
        'Universitas Pasundan',
        'Jl. Dr. Setiabudi No. 193, Gegerkalong, Kota Bandung',
        'bem.ft@unpas.ac.id',
        'REGULAR',
        'Jaket parka bomber angkatan 120 pcs',
        'Rapi Adriansyah, S.Sos'
      ]
    ];

    const wsData = [headers, ...sampleRows];
    const ws1 = XLSX.utils.aoa_to_sheet(wsData);

    // Styling & Lebar Kolom Sheet 1
    ws1['!cols'] = [
      { wch: 30 }, // Nama Lengkap
      { wch: 20 }, // WhatsApp/HP
      { wch: 28 }, // Kategori Segmen
      { wch: 40 }, // Instansi
      { wch: 50 }, // Alamat
      { wch: 30 }, // Email
      { wch: 18 }, // Status
      { wch: 45 }, // Catatan
      { wch: 28 }  // Sales Person
    ];

    XLSX.utils.book_append_sheet(wb, ws1, 'DATA_KONSUMEN');

    // =========================================================================
    // SHEET 2: PANDUAN_DAN_KATEGORI
    // =========================================================================
    const guideHeaders = ['KOLOM / VARIABEL', 'WAJIB / OPSIONAL', 'FORMAT & CONTOH NILAI', 'DESKRIPSI LENGKAP'];
    const guideRows = [
      [
        'Nama Lengkap Konsumen',
        'WAJIB (*)',
        'Contoh: Yayasan Sasmita Jaya, A Yudi YJS, Ibu Rina',
        'Nama individu pemesan atau perwakilan resmi instansi/klien pemesan pakaian.'
      ],
      [
        'No. WhatsApp / HP',
        'WAJIB (*)',
        'Contoh: 081283626227, 081395560660',
        'Nomor kontak aktif pelanggan. Sistem otomatis menstandarkan awalan angka ke format nomor Indonesia.'
      ],
      [
        'Kategori Segmen Konsumen',
        'WAJIB (*)',
        'PILIHAN VALID:\n- SD\n- SMP\n- SMA\n- UNIVERSITAS\n- OSIS_MPK\n- HIMA\n- BEM\n- KOMUNITAS\n- INDIVIDU\n- COMPANY\n- UMKM',
        'Kategori segmentasi pelanggan untuk keperluan filter, analitik CRM, dan strategi repeat order.'
      ],
      [
        'Instansi / Organisasi / Sekolah / Perusahaan',
        'Opsional',
        'Contoh: Universitas Pamulang, SMAN 3 Bandung, PT Bio Farma',
        'Nama lembaga, instansi, kampus, sekolah, atau entitas bisnis tempat konsumen bernaung.'
      ],
      [
        'Alamat Domisili / Pengiriman',
        'Opsional',
        'Contoh: Jl. Surya Kencana No. 1 Pamulang Barat',
        'Alamat fisik konsumen untuk keperluan pengiriman ekspedisi atau domisili kantor.'
      ],
      [
        'Email Konsumen',
        'Opsional',
        'Contoh: client@example.com',
        'Alamat email aktif konsumen untuk korespondensi invoice atau penawaran resmi.'
      ],
      [
        'Status Klien',
        'Opsional (Default: NEW)',
        'PILIHAN:\n- VIP (Pelanggan prioritas/omzet besar)\n- REGULAR (Pelanggan aktif)\n- NEW (Pelanggan prospek baru)',
        'Klasifikasi tier konsumen dalam CRM ARMEY CUSTOM.'
      ],
      [
        'Catatan Klien / Kebutuhan Produk',
        'Opsional',
        'Contoh: Langganan jas almamater tahunan & kaos reuni',
        'Catatan preferensi kain, kebiasaan order, atau histori komunikasi dengan klien.'
      ],
      [
        'Sales Person / PIC Marketing',
        'Opsional',
        'Contoh: Sandi Pamungkas S.I.Kom / Rapi Adriansyah, S.Sos / Owner Pabrik',
        'Nama staf marketing internal ARMEY CUSTOM yang menjadi penanggung jawab relasi konsumen.'
      ]
    ];

    const categorySummaryHeaders = ['KODE KATEGORI', 'NAMA SEGMEN', 'KETERANGAN'];
    const categorySummaryRows = [
      ['SD', 'Sekolah Dasar (SD/MI)', 'Seragam merah-putih, batik sekolah, kaos olahraga SD'],
      ['SMP', 'Sekolah Menengah Pertama (SMP/MTs)', 'Seragam biru-putih, batik, jaket angkatan SMP'],
      ['SMA', 'Sekolah Menengah Atas / Kejuruan (SMA/SMK/MA)', 'Jaket angkatan, hoodie, seragam abu-putih, kemeja praktek SMK'],
      ['UNIVERSITAS', 'Universitas / Institut / Politeknik', 'Jas almamater rektorat/fakultas, kemeja dosen, seminar kit'],
      ['OSIS_MPK', 'OSIS / MPK Sekolah', 'PDH kepengurusan OSIS/MPK, kaos event dies natalis sekolah'],
      ['HIMA', 'Himpunan Mahasiswa Jurusan (HIMA/HMJ)', 'Kemeja PDH HIMA, jaket bomber prodi, kaos makrab'],
      ['BEM', 'Badan Eksekutif Mahasiswa (BEM/DEMA/SEMA)', 'Jas BEM kabinet, kemeja PDH BEM universitas/fakultas'],
      ['KOMUNITAS', 'Komunitas / Klub / Organisasi Sosial', 'Jersey lari/gowes, apparel touring motor, kaos komunitas'],
      ['INDIVIDU', 'Individu / Pemesan Personal', 'Pesanan personal, jaket custom keluarga, sablon satuan/lusinan'],
      ['COMPANY', 'Perusahaan / Korporasi / BUMN / Kedinasan', 'Seragam kerja dinas/lapangan, polo shirt gathering, rompi safety'],
      ['UMKM', 'UMKM / Brand Fashion / Toko Distro', 'Maklon clothing line, kaos polos combed, hoodie brand lokal']
    ];

    const wsGuideData = [
      ['PANDUAN PENGISIAN TEMPLATE EXCEL DATABASE KONSUMEN - ARMEY CUSTOM ERP'],
      [''],
      ['1. PETUNJUK PENGISIAN KOLOM:'],
      guideHeaders,
      ...guideRows,
      [''],
      ['2. REFERENSI KODE KATEGORI SEGMEN KONSUMEN (HARAP TULIS SESUAI KODE):'],
      categorySummaryHeaders,
      ...categorySummaryRows,
      [''],
      ['3. KETENTUAN UPLOAD / IMPORT MASAL:'],
      ['- Sistem akan otomatis memeriksa duplikasi berdasarkan Nomor WhatsApp/HP dan Nama Konsumen.'],
      ['- Jika nomor HP sudah ada di sistem, pengguna dapat memilih opsi "Update/Perbarui Data" atau "Lewati Data Sama".'],
      ['- File yang didukung saat import: .xlsx, .xls, atau .csv.']
    ];

    const ws2 = XLSX.utils.aoa_to_sheet(wsGuideData);
    ws2['!cols'] = [
      { wch: 32 },
      { wch: 22 },
      { wch: 45 },
      { wch: 60 }
    ];

    XLSX.utils.book_append_sheet(wb, ws2, 'PANDUAN_DAN_KATEGORI');

    // Generate Buffer
    const buffer = XLSX.write(wb, {
      type: 'buffer',
      bookType: format === 'csv' ? 'csv' : 'xlsx'
    });

    const fileName = format === 'csv'
      ? 'TEMPLATE_DATABASE_KONSUMEN_ARMEY_ERP.csv'
      : 'TEMPLATE_DATABASE_KONSUMEN_ARMEY_ERP.xlsx';

    const contentType = format === 'csv'
      ? 'text/csv; charset=utf-8'
      : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

    return new Response(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'no-store, max-age=0'
      }
    });
  } catch (err: any) {
    console.error('[API template-konsumen-excel] Gagal:', err);
    return NextResponse.json(
      { success: false, message: 'Gagal membuat file template Excel konsumen: ' + (err?.message || 'Unknown error') },
      { status: 500 }
    );
  }
}
