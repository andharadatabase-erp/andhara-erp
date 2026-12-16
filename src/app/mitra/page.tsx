import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { PartnerPortalClient } from '@/components/mitra/PartnerPortalClient';
import { getSystemSettingsDb } from '@/lib/dbClient';
import { DEFAULT_SYSTEM_SETTINGS } from '@/lib/systemSettings';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  const settings = getSystemSettingsDb();
  const brandName = (settings?.company?.brandName && settings.company.brandName.trim()) || DEFAULT_SYSTEM_SETTINGS.company.brandName;
  return {
    title: `Portal Mitra Produksi & Makloon - ${brandName}`,
    description: `Portal kerja sama mitra produksi konveksi, maklon sablon DTF, bordir komputer, dan CMT jahit ${brandName}.`,
  };
}

export default function PartnerPortalPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">Memuat Portal Mitra...</div>}>
      <PartnerPortalClient />
    </Suspense>
  );
}
