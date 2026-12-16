import { Metadata } from 'next';
import { ResellerPortalClient } from '@/components/reseller/ResellerPortalClient';
import { getSystemSettingsDb } from '@/lib/dbClient';
import { DEFAULT_SYSTEM_SETTINGS } from '@/lib/systemSettings';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const settings = getSystemSettingsDb();
  const brandName = (settings?.company?.brandName && settings.company.brandName.trim()) || DEFAULT_SYSTEM_SETTINGS.company.brandName;
  return {
    title: `Portal Mitra Reseller & Dropship - ${brandName}`,
    description: `Portal mandiri mitra reseller dan dropshipper konveksi resmi ${brandName}. Akses harga modal pabrik, kalkulator profit, dan live tracking pesanan.`,
  };
}

export default function ResellerPage() {
  return <ResellerPortalClient />;
}
