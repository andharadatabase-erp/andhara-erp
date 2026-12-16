import React from 'react';
import type { Metadata } from 'next';
import { PublicTrackingView } from '@/components/tracking/PublicTrackingView';
import { getOrderById, getSystemSettingsDb } from '@/lib/dbClient';
import { DEFAULT_SYSTEM_SETTINGS } from '@/lib/systemSettings';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface PageProps {
  params: {
    id: string;
  };
}

/**
 * Generate Metadata & Open Graph Image Khusus WhatsApp & Media Sosial
 * Memastikan HANYA foto Mockup Fix Pesanan yang tampil di Link Preview WhatsApp!
 */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const decodedId = decodeURIComponent(params.id || '');
  const order = getOrderById(decodedId);
  const settings = getSystemSettingsDb();
  const company = settings?.company || DEFAULT_SYSTEM_SETTINGS.company;
  const brandName = (company.brandName && company.brandName.trim()) || DEFAULT_SYSTEM_SETTINGS.company.brandName;
  const baseUrl = (company.website || DEFAULT_SYSTEM_SETTINGS.company.website).replace(/\/+$/, '');

  if (!order) {
    return {
      title: `Pelacakan Pesanan - ${brandName}`,
      description: `Lacak progres produksi dan lembar SPK pesanan workshop konveksi ${brandName}.`,
    };
  }

  // Ekstrak HANYA Foto Mockup Fix Pesanan (TIDAK PERNAH BUKTI TRANSFER DP / KEUANGAN)
  let mockupFixUrl = order.mockupUrl || order.items?.[0]?.mockupUrl || (order as any).mockupDesign;
  if (!mockupFixUrl) {
    const designPhoto = (order.progressPhotos || order.productionPhotos || []).find((p) => p.stage === 'WAITING_DESIGN');
    if (designPhoto?.photoUrl) {
      mockupFixUrl = designPhoto.photoUrl;
    }
  }

  // Format menjadi URL absolut agar WhatsApp Crawler dapat membaca gambar dengan sempurna
  let fullImageUrl = `${baseUrl}/icon-512.png`;
  if (mockupFixUrl && typeof mockupFixUrl === 'string') {
    if (mockupFixUrl.startsWith('http')) {
      fullImageUrl = mockupFixUrl;
    } else if (mockupFixUrl.startsWith('/')) {
      fullImageUrl = `${baseUrl}${mockupFixUrl}`;
    }
  }

  const productName = order.productType || 'Pakaian Custom';
  const qty = order.totalQty || order.quantity || 1;
  const clientName = order.customerName || 'Konsumen';

  const pageTitle = `Mockup Desain Fix: ${productName} (${qty} Pcs) - ${order.spkNumber}`;
  const pageDesc = `Halo Kak ${clientName}, berikut visual mockup fix & laporan progres pengerjaan pesanan Anda di ${brandName}.`;

  return {
    title: pageTitle,
    description: pageDesc,
    openGraph: {
      title: pageTitle,
      description: pageDesc,
      url: `${baseUrl}/track/${encodeURIComponent(order.spkNumber || order.id)}`,
      siteName: `${brandName} Workshop`,
      images: [
        {
          url: fullImageUrl,
          width: 1200,
          height: 630,
          alt: `Mockup Fix ${productName} - ${order.spkNumber}`,
        },
      ],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description: pageDesc,
      images: [fullImageUrl],
    },
  };
}

export default function PublicOrderTrackingPage({ params }: PageProps) {
  const decodedId = decodeURIComponent(params.id || '');
  const order = getOrderById(decodedId) || null;

  return (
    <PublicTrackingView 
      targetOrderId={decodedId} 
      initialOrder={order} 
    />
  );
}
