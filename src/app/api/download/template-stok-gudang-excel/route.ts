import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') || 'xlsx';

    // Buat Workbook Baru
    const wb = XLSX.utils.book_new();

    // Data Baris Sheet 1: DATA_STOK_BAHAN
    const headers = [
      'SKU / Kode Bahan (Opsional)',
      'Barcode (Opsional)',
      'Nama Bahan Baku *',
      'Kategori * (Kain/Aksesoris/Kancing/Resleting/Benang/Rib/Packaging)',
      'Warna / Keterangan Warna',
      'Kode Warna / Lot',
      'Tipe Beli (ROLAN/ECERAN/PACK/DUS/GROSS/LUSIN)',
      'Satuan * (Kg/Rol/Yard/Meter/Pcs/Lusin/Gross/Cones/Pack)',
      'Total Masuk / Beli (Qty) *',
      'Terpakai (Cut Qty)',
      'Sisa Stok Gudang (Qty) *',
      'Harga Beli Satuan (Rp) *',
      'Batas Stok Minimum',
      'Nama Toko / Supplier',
      'Alokasi SPK (Opsional)',
      'Catatan Bahan'
    ];

    const sampleRows = [
      [
        'KB-DRYF-30940',
        '8997264430940',
        'dry fit microcoll kartex',
        'Kain',
        'Sesuai Design/Mockup',
        'Putih',
        'ECERAN',
        'Kg',
        13,
        0,
        13,
        74000,
        5,
        'Kartex',
        'SPK-202611-045-U057',
        'Kain jersey dryfit microcoll printing'
      ],
      [
        'KB-TAKA-00590',
        '899838208590',
        'Takamuradrill',
        'Kain',
        'Kode 171',
        '171',
        'ECERAN',
        'Yard',
        175,
        0,
        175,
        21500,
        10,
        'PBC',
        'SPK-202611-051-S053',
        'Bahan drill seragam kemeja kerja'
      ],
      [
        'KB-BAHA-57400',
        '899678657400',
        'Bahan Japandril Shinzoku',
        'Kain',
        'Biru',
        'Biru 392, abu 216',
        'ECERAN',
        'Meter',
        560,
        0,
        560,
        26500,
        25,
        'PT Panca Bintang Cemerlang',
        'SPK-202611-047-5HJD',
        'Bahan kemeja dinas Pemda'
      ],
      [
        'KB-BAHA-62630',
        '899882662630',
        'Bahan Taslan RJN',
        'Kain',
        'DEEP MAROON',
        'Deep maroon',
        'ROLAN',
        'Yard',
        100,
        0,
        100,
        19250,
        10,
        'Pelita Abadi',
        'SPK-202611-049-9J62',
        'Bahan jaket bomber taslan anti-air'
      ],
      [
        'AKS-KANC-44210',
        '899442100012',
        'Kancing Kemeja 4 Lubang 18L',
        'Kancing',
        'Hitam Mengkilap',
        '-',
        'GROSS',
        'Gross',
        20,
        0,
        20,
        22000,
        5,
        'Toko Aksesoris Bandung',
        'Stok Umum',
        '1 Gross = 144 pcs kancing kemeja'
      ],
      [
        'BNG-ASTR-55120',
        '899551200045',
        'Benang Jahit Astra 5000 Yard',
        'Benang',
        'Hitam',
        '#99',
        'ECERAN',
        'Cones',
        36,
        0,
        36,
        17500,
        6,
        'Astra Thread Supplier',
        'Stok Umum',
        'Benang obras & jahit utama konveksi'
      ],
      [
        'AKS-RES-33100',
        '899331000078',
        'Resleting Besi YKK Gigi Logam No. 5',
        'Resleting',
        'Antique Brass',
        '-',
        'ECERAN',
        'Pcs',
        150,
        0,
        150,
        8500,
        20,
        'YKK Distributor Resmi',
        'Stok Umum',
        'Resleting jaket & rompi premium'
      ]
    ];

    const wsData = [headers, ...sampleRows];
    const ws = XLSX.utils.aoa_to_sheet(wsData);

    // Atur Lebar Kolom agar Rapi saat dibuka di Microsoft Excel
    ws['!cols'] = [
      { wch: 26 }, // SKU
      { wch: 22 }, // Barcode
      { wch: 34 }, // Nama Bahan Baku
      { wch: 22 }, // Kategori
      { wch: 24 }, // Warna
      { wch: 22 }, // Kode Warna
      { wch: 22 }, // Tipe Beli
      { wch: 18 }, // Satuan
      { wch: 24 }, // Total Masuk
      { wch: 20 }, // Terpakai
      { wch: 24 }, // Sisa Stok
      { wch: 24 }, // Harga Satuan
      { wch: 20 }, // Min Stok
      { wch: 28 }, // Supplier
      { wch: 24 }, // Alokasi SPK
      { wch: 35 }, // Catatan Bahan
    ];

    XLSX.utils.book_append_sheet(wb, ws, 'DATA_STOK_BAHAN');

    // Sheet 2: PANDUAN PENGISIAN
    const guideData = [
      ['PANDUAN & PETUNJUK PENGISIAN TEMPLATE STOK GUDANG BAHAN BAKU ARMEY ERP'],
      [''],
      ['1. KETENTUAN PENGISIAN KOLOM:'],
      ['- SKU / Kode Bahan: Boleh dikosongkan. Jika kosong, sistem otomatis membuat SKU resmi berformat KB-XXXX-YYYY.'],
      ['- Barcode: Boleh dikosongkan. Jika kosong, sistem otomatis membuat nomor barcode EAN-13 (899xxxxxxx) untuk scan barcode.'],
      ['- Nama Bahan Baku: Wajib diisi dengan nama kain atau aksesoris spesifik (cth: dry fit microcoll, American Drill 1919).'],
      ['- Kategori: Wajib diisi dengan salah satu kategori resmi berikut:'],
      ['    * Kain        : Seluruh kain kaos, kemeja, jaket, jersey, celana, dll.'],
      ['    * Aksesoris   : Tali kur, stopper, velcro, label woven, hangtag, dll.'],
      ['    * Kancing     : Kancing kemeja, kancing jepret, kancing jas, dll.'],
      ['    * Resleting   : Zipper YKK, resleting coil, resleting besi, dll.'],
      ['    * Benang      : Benang jahit, benang obras, benang bordir polyester, dll.'],
      ['    * Rib         : Rib leher kaos, rib jaket salur, karet manset, dll.'],
      ['    * Packaging   : Plastik opp, polybag sablon, kardus box packing, dll.'],
      [''],
      ['2. KETENTUAN SATUAN BAHAN:'],
      ['- Satuan wajib diisi sesuai karakteristik bahan:'],
      ['    * Kg     : Standar kain kaos / jersey kiloan (cotton combed, dryfit, pe, cvc).'],
      ['    * Rol    : Kain gulungan rolan utuh.'],
      ['    * Yard   : Standar kain drill, taslan, parasut, micro, fleece meteran/yard.'],
      ['    * Meter  : Kain meteran lokal atau pita/karet.'],
      ['    * Pcs    : Satuan satuan bijian (resleting, stopper, emblem, dll).'],
      ['    * Lusin  : Satuan per 12 pcs.'],
      ['    * Gross  : Satuan per 144 pcs (khusus kancing kemeja).'],
      ['    * Cones  : Satuan per gulungan benang.'],
      ['    * Pack   : Kemasan pack bungkus.'],
      [''],
      ['3. KETENTUAN TIPE BELI & HARGA:'],
      ['- Tipe Beli: ROLAN, ECERAN, PACK, DUS, GROSS, atau LUSIN.'],
      ['- Total Masuk (Qty): Jumlah kuantitas stok yang dibeli atau dimasukkan ke gudang.'],
      ['- Sisa Stok (Qty): Jumlah sisa fisik bahan yang saat ini ada di rak gudang.'],
      ['- Harga Beli Satuan (Rp): Harga per satuan beli (tanpa titik/koma, contoh: 74000).'],
      [''],
      ['4. CARA MENGUNGGAH KE SISTEM (IMPORT MASAL):'],
      ['- Masukkan data stok bahan baku Anda mulai dari baris 2 pada sheet "DATA_STOK_BAHAN".'],
      ['- Baris contoh dapat dihapus atau ditimpa dengan data stok bahan asli gudang Anda.'],
      ['- Simpan file (format .xlsx atau .csv).'],
      ['- Buka menu Gudang & Stok di aplikasi ARMEY ERP, klik tombol "Unggah / Import Excel".'],
      ['- Sistem akan menampilkan pratinjau data stok sebelum disimpan secara permanen ke database gudang.']
    ];

    const wsGuide = XLSX.utils.aoa_to_sheet(guideData);
    wsGuide['!cols'] = [{ wch: 85 }];
    XLSX.utils.book_append_sheet(wb, wsGuide, 'PANDUAN_PENGISIAN');

    if (format === 'csv') {
      const csv = XLSX.utils.sheet_to_csv(ws);
      return new NextResponse('\uFEFF' + csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="TEMPLATE_STOK_GUDANG_ARMEY_ERP.csv"',
          'Cache-Control': 'no-cache',
        },
      });
    }

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="TEMPLATE_STOK_GUDANG_ARMEY_ERP.xlsx"',
        'Cache-Control': 'no-cache',
      },
    });
  } catch (err: any) {
    console.error('[API template-stok-gudang-excel] Gagal:', err);
    return NextResponse.json({ success: false, message: 'Gagal membuat template Excel stok gudang' }, { status: 500 });
  }
}
