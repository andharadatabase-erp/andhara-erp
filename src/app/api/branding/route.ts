import { NextResponse } from 'next/server';
import { getSystemSettingsDb } from '@/lib/dbClient';
import { DEFAULT_SYSTEM_SETTINGS } from '@/lib/systemSettings';

export const dynamic = 'force-dynamic';

/**
 * Endpoint publik read-only untuk sinkronisasi branding perusahaan (nama, tagline, logo)
 * ke halaman login maupun seluruh perangkat tanpa mengekspos data finansial/HRD sensitif.
 */
export async function GET() {
  try {
    const settings = getSystemSettingsDb();
    const company = settings?.company || DEFAULT_SYSTEM_SETTINGS.company;
    const banks = Array.isArray(settings?.banks) && settings.banks.length > 0
      ? settings.banks.filter((b: any) => b.isActive !== false)
      : DEFAULT_SYSTEM_SETTINGS.banks;

    return NextResponse.json(
      {
        success: true,
        data: {
          legalName: (company.legalName && company.legalName.trim()) || DEFAULT_SYSTEM_SETTINGS.company.legalName,
          brandName: (company.brandName && company.brandName.trim()) || DEFAULT_SYSTEM_SETTINGS.company.brandName,
          tagline: (company.tagline && company.tagline.trim()) || DEFAULT_SYSTEM_SETTINGS.company.tagline,
          logoUrl: company.logoUrl || '',
          address: company.address || DEFAULT_SYSTEM_SETTINGS.company.address,
          city: company.city || DEFAULT_SYSTEM_SETTINGS.company.city,
          province: company.province || DEFAULT_SYSTEM_SETTINGS.company.province,
          postalCode: company.postalCode || DEFAULT_SYSTEM_SETTINGS.company.postalCode,
          phone: company.phone || DEFAULT_SYSTEM_SETTINGS.company.phone,
          whatsapp: company.whatsapp || DEFAULT_SYSTEM_SETTINGS.company.whatsapp,
          email: company.email || DEFAULT_SYSTEM_SETTINGS.company.email,
          website: company.website || DEFAULT_SYSTEM_SETTINGS.company.website,
          banks,
          updatedAt: settings?.updatedAt || new Date().toISOString(),
        },
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
          'Pragma': 'no-cache',
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        data: {
          legalName: DEFAULT_SYSTEM_SETTINGS.company.legalName,
          brandName: DEFAULT_SYSTEM_SETTINGS.company.brandName,
          tagline: DEFAULT_SYSTEM_SETTINGS.company.tagline,
          logoUrl: DEFAULT_SYSTEM_SETTINGS.company.logoUrl || '',
          city: DEFAULT_SYSTEM_SETTINGS.company.city,
          province: DEFAULT_SYSTEM_SETTINGS.company.province,
          website: DEFAULT_SYSTEM_SETTINGS.company.website,
        },
      },
      { status: 200 }
    );
  }
}
