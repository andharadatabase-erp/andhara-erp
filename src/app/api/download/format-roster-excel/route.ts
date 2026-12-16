import { NextResponse } from 'next/server';
import { generateBlankRosterExcelHtml, generateBlankRosterCsv } from '@/lib/shippingCalculator';
import { getSystemSettingsDb } from '@/lib/dbClient';
import { DEFAULT_SYSTEM_SETTINGS } from '@/lib/systemSettings';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') || 'excel';
    const settings = getSystemSettingsDb();
    const brandName = (settings?.company?.brandName && settings.company.brandName.trim()) || DEFAULT_SYSTEM_SETTINGS.company.brandName;
    const safeBrand = brandName.toUpperCase().replace(/[^A-Z0-9]+/g, '_');

    if (format === 'csv') {
      const csvData = generateBlankRosterCsv();
      // Tambahkan UTF-8 BOM (\uFEFF) agar Microsoft Excel otomatis memisahkan koma ke kolom A s/d I
      const csvWithBom = '\uFEFF' + csvData;
      return new NextResponse(csvWithBom, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="FORMAT_DATA_NAMA_UKURAN_SERAGAM_${safeBrand}.csv"`,
          'Cache-Control': 'no-cache',
        },
      });
    }

    // Default: Format Excel XML / HTML Spreadsheet (.xls) dengan garis tabel lengkap dan kop resmi
    const htmlTable = generateBlankRosterExcelHtml();
    return new NextResponse(htmlTable, {
      headers: {
        'Content-Type': 'application/vnd.ms-excel; charset=utf-8',
        'Content-Disposition': `attachment; filename="FORMAT_DATA_NAMA_UKURAN_SERAGAM_${safeBrand}.xls"`,
        'Cache-Control': 'no-cache',
      },
    });
  } catch (err: any) {
    console.error('[API download-roster-excel] Gagal:', err);
    return NextResponse.json({ success: false, message: 'Gagal mengunduh template roster' }, { status: 500 });
  }
}
