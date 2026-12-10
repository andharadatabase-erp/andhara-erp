'use client';

import React from 'react';
import { useCompanyBranding } from '@/lib/useCompanyBranding';

interface OfficialKopSuratLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  customLogoUrl?: string;
}

/**
 * OfficialKopSuratLogo
 * Komponen resmi lambang perusahaan untuk Kop Surat Resmi (Invoice, SPK, Surat Jalan):
 * Otomatis menampilkan logo resmi perusahaan dari Pengaturan Profil jika telah diunggah,
 * atau fallback ke lambang resmi bawaan.
 */
export const OfficialKopSuratLogo: React.FC<OfficialKopSuratLogoProps> = ({
  size = 'md',
  className = '',
  customLogoUrl,
}) => {
  const branding = useCompanyBranding();
  const effectiveLogo = customLogoUrl || branding.logoUrl || '/armey-official-emblem-transparent.png';
  const isCustomUploaded = Boolean(customLogoUrl || branding.logoUrl);

  const sizeMap: Record<string, { className: string; style: React.CSSProperties }> = {
    sm: {
      className: 'w-10 h-10 p-1.5 rounded-xl',
      style: { width: '40px', height: '40px', minWidth: '40px', minHeight: '40px', maxWidth: '40px', maxHeight: '40px' },
    },
    md: {
      className: 'w-12 h-12 sm:w-14 sm:h-14 p-2 sm:p-2.5 rounded-2xl',
      style: { width: '48px', height: '48px', minWidth: '48px', minHeight: '48px', maxWidth: '56px', maxHeight: '56px' },
    },
    lg: {
      className: 'w-16 h-16 p-3 rounded-2xl',
      style: { width: '64px', height: '64px', minWidth: '64px', minHeight: '64px', maxWidth: '64px', maxHeight: '64px' },
    },
    xl: {
      className: 'w-20 h-20 p-3.5 rounded-3xl',
      style: { width: '80px', height: '80px', minWidth: '80px', minHeight: '80px', maxWidth: '80px', maxHeight: '80px' },
    },
  };

  const config = sizeMap[size] || sizeMap.md;

  if (isCustomUploaded) {
    return (
      <div
        className={`relative shrink-0 flex items-center justify-center overflow-hidden bg-white border border-slate-200 shadow-xs select-none ${config.className} ${className}`}
        style={{
          ...config.style,
          WebkitPrintColorAdjust: 'exact',
          printColorAdjust: 'exact',
        }}
      >
        <img
          src={effectiveLogo}
          alt={`Logo Resmi ${branding.brandName}`}
          className="w-full h-full max-w-full max-h-full object-contain pointer-events-none"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative shrink-0 flex items-center justify-center overflow-hidden bg-gradient-to-br from-violet-500 via-purple-600 to-indigo-600 border border-white/20 shadow-md shadow-purple-600/30 select-none ${config.className} ${className}`}
      style={{
        ...config.style,
        WebkitPrintColorAdjust: 'exact',
        printColorAdjust: 'exact',
      }}
    >
      <img
        src="/armey-official-emblem-transparent.png"
        alt={`Logo Resmi ${branding.brandName}`}
        className="w-full h-full max-w-full max-h-full object-contain filter contrast-125 brightness-110 drop-shadow-xs pointer-events-none"
        style={{
          imageRendering: 'crisp-edges',
        }}
      />
    </div>
  );
};
