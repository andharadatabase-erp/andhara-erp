import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { PartnerPortalClient } from '@/components/mitra/PartnerPortalClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = {
  title: 'Portal Mitra Produksi & Makloon - ARMEY CUSTOM Workshop',
  description: 'Portal kerja sama mitra produksi konveksi, maklon sablon DTF, bordir komputer, dan CMT jahit ARMEY CUSTOM.',
};

export default function PartnerPortalPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">Memuat Portal Mitra...</div>}>
      <PartnerPortalClient />
    </Suspense>
  );
}
