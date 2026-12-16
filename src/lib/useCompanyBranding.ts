'use client';

import { useState, useEffect } from 'react';
import { 
  SystemSettingsConfig, 
  DEFAULT_SYSTEM_SETTINGS, 
  getSystemSettingsClient 
} from './systemSettings';

export interface CompanyBranding {
  brandName: string;
  legalName: string;
  tagline: string;
  logoUrl?: string;
  stampUrl?: string;
  address: string;
  city: string;
  province: string;
  postalCode: string;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  settings: SystemSettingsConfig;
}

let inFlightBrandingSync: Promise<SystemSettingsConfig | null> | null = null;
let lastBrandingSyncTs = 0;
let lastFullSettingsSyncTs = 0;
let cachedSyncedSettings: SystemSettingsConfig | null = null;
const brandingSubscribers = new Set<(settings: SystemSettingsConfig) => void>();

function applyDocumentBranding(b: CompanyBranding) {
  if (typeof document === 'undefined') return;
  document.title = `${b.brandName} ERP - ${b.tagline || 'Workshop & Garment Management'}`;
  if (b.logoUrl) {
    const iconLinks = document.querySelectorAll<HTMLLinkElement>("link[rel*='icon']");
    iconLinks.forEach((link) => {
      link.href = b.logoUrl!;
    });
  }
}

function getAuthSessionInfo() {
  if (typeof window === 'undefined') return { token: '', role: '' };
  const token =
    sessionStorage.getItem('armey_authenticated_employee_id') ||
    localStorage.getItem('armey_authenticated_employee_id') ||
    '';
  const role = (
    sessionStorage.getItem('armey_auth_division') ||
    localStorage.getItem('armey_session_role') ||
    ''
  ).toLowerCase();
  return { token, role };
}

async function syncBrandingFromServer(): Promise<SystemSettingsConfig | null> {
  if (typeof window === 'undefined') return null;
  const now = Date.now();
  const { token, role } = getAuthSessionInfo();
  const isAuthed = Boolean(token && role);

  if (inFlightBrandingSync) return inFlightBrandingSync;
  // Jika sudah login tetapi belum pernah sync penuh /api/settings, jangan skip agar banks/finance langsung sinkron
  if (cachedSyncedSettings && now - lastBrandingSyncTs < 3000 && (!isAuthed || lastFullSettingsSyncTs > 0)) {
    return cachedSyncedSettings;
  }

  inFlightBrandingSync = (async () => {
    try {
      // 1. Jika user sudah login, ambil pengaturan lengkap (/api/settings) termasuk rekening bank resmi
      if (isAuthed && (now - lastFullSettingsSyncTs >= 3000 || lastFullSettingsSyncTs === 0)) {
        try {
          const settingsRes = await fetch('/api/settings?t=' + Date.now(), {
            cache: 'no-store',
            headers: {
              'x-armey-client': 'andhara-erp-web',
              'x-armey-auth-role': role,
              'x-armey-auth-token': token,
            },
          });
          if (settingsRes.ok) {
            const settingsJson = await settingsRes.json();
            if (settingsJson?.success && settingsJson?.data) {
              const d = settingsJson.data;
              const fullMerged: SystemSettingsConfig = {
                ...DEFAULT_SYSTEM_SETTINGS,
                ...d,
                company: { ...DEFAULT_SYSTEM_SETTINGS.company, ...(d.company || {}) },
                banks: Array.isArray(d.banks) ? d.banks : DEFAULT_SYSTEM_SETTINGS.banks,
                finance: { ...DEFAULT_SYSTEM_SETTINGS.finance, ...(d.finance || {}) },
                hrd: { ...DEFAULT_SYSTEM_SETTINGS.hrd, ...(d.hrd || {}) },
              };
              cachedSyncedSettings = fullMerged;
              lastBrandingSyncTs = Date.now();
              lastFullSettingsSyncTs = Date.now();
              try {
                localStorage.setItem('armey_system_settings', JSON.stringify(fullMerged));
              } catch {}
              brandingSubscribers.forEach((cb) => {
                try { cb(fullMerged); } catch {}
              });
              window.dispatchEvent(new CustomEvent('armey_settings_updated', { detail: fullMerged }));
              return fullMerged;
            }
          }
        } catch {}
      }

      // 2. Fallback / Halaman Login (sebelum login): ambil branding publik (/api/branding)
      const res = await fetch('/api/branding?t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) return null;
      const json = await res.json();
      if (!json?.success || !json?.data) return null;

      const current = cachedSyncedSettings || getSystemSettingsClient();
      const serverCompany = json.data;
      const merged: SystemSettingsConfig = {
        ...current,
        company: {
          ...current.company,
          legalName: serverCompany.legalName || current.company.legalName,
          brandName: serverCompany.brandName || current.company.brandName,
          tagline: serverCompany.tagline || current.company.tagline,
          logoUrl: serverCompany.logoUrl !== undefined ? serverCompany.logoUrl : current.company.logoUrl,
          address: serverCompany.address || current.company.address,
          city: serverCompany.city || current.company.city,
          province: serverCompany.province || current.company.province,
          postalCode: serverCompany.postalCode || current.company.postalCode,
          phone: serverCompany.phone || current.company.phone,
          whatsapp: serverCompany.whatsapp || current.company.whatsapp,
          email: serverCompany.email || current.company.email,
          website: serverCompany.website || current.company.website,
        },
        banks: Array.isArray(serverCompany.banks) && serverCompany.banks.length > 0
          ? serverCompany.banks
          : current.banks,
      };

      cachedSyncedSettings = merged;
      lastBrandingSyncTs = Date.now();

      try {
        localStorage.setItem('armey_system_settings', JSON.stringify(merged));
      } catch (e) {
        console.warn('Gagal menyinkronkan branding ke localStorage:', e);
      }

      brandingSubscribers.forEach((cb) => {
        try {
          cb(merged);
        } catch {}
      });
      window.dispatchEvent(new CustomEvent('armey_settings_updated', { detail: merged }));
      return merged;
    } catch {
      return null;
    } finally {
      inFlightBrandingSync = null;
    }
  })();

  return inFlightBrandingSync;
}

export function extractBranding(settings: SystemSettingsConfig): CompanyBranding {
  const company = settings?.company || DEFAULT_SYSTEM_SETTINGS.company;
  const brandName = (company.brandName && company.brandName.trim()) || DEFAULT_SYSTEM_SETTINGS.company.brandName;
  const legalName = (company.legalName && company.legalName.trim()) || DEFAULT_SYSTEM_SETTINGS.company.legalName;
  const tagline = (company.tagline && company.tagline.trim()) || DEFAULT_SYSTEM_SETTINGS.company.tagline;

  return {
    brandName,
    legalName,
    tagline,
    logoUrl: company.logoUrl || '',
    stampUrl: company.stampUrl || '',
    address: company.address || DEFAULT_SYSTEM_SETTINGS.company.address,
    city: company.city || DEFAULT_SYSTEM_SETTINGS.company.city,
    province: company.province || DEFAULT_SYSTEM_SETTINGS.company.province,
    postalCode: company.postalCode || DEFAULT_SYSTEM_SETTINGS.company.postalCode,
    phone: company.phone || DEFAULT_SYSTEM_SETTINGS.company.phone,
    whatsapp: company.whatsapp || DEFAULT_SYSTEM_SETTINGS.company.whatsapp,
    email: company.email || DEFAULT_SYSTEM_SETTINGS.company.email,
    website: company.website || DEFAULT_SYSTEM_SETTINGS.company.website,
    settings,
  };
}

/**
 * Hook reaktif untuk seluruh komponen ERP:
 * Menangkap perubahan profil, logo, & rekening bank perusahaan
 * secara langsung dari server maupun localStorage tanpa perlu reload halaman.
 */
export function useCompanyBranding(): CompanyBranding {
  const [branding, setBranding] = useState<CompanyBranding>(() => {
    return extractBranding(cachedSyncedSettings || DEFAULT_SYSTEM_SETTINGS);
  });

  useEffect(() => {
    let isMounted = true;

    const applyUpdate = (settingsPayload: SystemSettingsConfig) => {
      if (!isMounted) return;
      cachedSyncedSettings = settingsPayload;
      lastBrandingSyncTs = Date.now();
      lastFullSettingsSyncTs = Date.now();
      const updated = extractBranding(settingsPayload);
      setBranding(updated);
      applyDocumentBranding(updated);
    };

    const current = extractBranding(cachedSyncedSettings || getSystemSettingsClient());
    setBranding(current);
    applyDocumentBranding(current);

    const handleSettingsUpdated = (e: any) => {
      const payload: SystemSettingsConfig = e?.detail || getSystemSettingsClient();
      applyUpdate(payload);
    };

    brandingSubscribers.add(applyUpdate);
    window.addEventListener('armey_settings_updated', handleSettingsUpdated);
    window.addEventListener('storage', handleSettingsUpdated);

    syncBrandingFromServer().then((synced) => {
      if (synced && isMounted) {
        applyUpdate(synced);
      }
    });

    return () => {
      isMounted = false;
      brandingSubscribers.delete(applyUpdate);
      window.removeEventListener('armey_settings_updated', handleSettingsUpdated);
      window.removeEventListener('storage', handleSettingsUpdated);
    };
  }, []);

  return branding;
}

/**
 * Synchronous helper untuk SSR atau komponen yang memerlukan fallback instan
 */
export function getCompanyBrandingSync(): CompanyBranding {
  return extractBranding(cachedSyncedSettings || getSystemSettingsClient());
}
