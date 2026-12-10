export interface BankAccountConfig {
  id: string;
  bankName: string; // BCA, Mandiri, BRI, BNI, BSI, dll.
  accountNumber: string;
  accountHolder: string;
  branch?: string;
  isActive: boolean;
  isDefaultInvoice?: boolean;
}

export interface SystemSettingsConfig {
  company: {
    legalName: string;
    brandName: string;
    tagline: string;
    address: string;
    city: string;
    province: string;
    postalCode: string;
    phone: string;
    whatsapp: string;
    email: string;
    website: string;
    logoUrl?: string;
    stampUrl?: string;
  };
  banks: BankAccountConfig[];
  finance: {
    defaultDpPercent: number;
    defaultCreditTermsDays: number;
    targetProfitMarginPercent: number;
    marketingCommissionPercent: number;
    spkNumberPrefix: string;
    invoiceFooterNote: string;
    autoSyncPnl: boolean;
  };
  hrd: {
    workStartTime: string;
    workEndTime: string;
    overtimeRatePerHour: number;
    latePenaltyAmount: number;
    attendanceGpsRadiusMeters: number;
    officeLatitude: number;
    officeLongitude: number;
  };
  updatedAt?: string;
  updatedBy?: string;
}

export const DEFAULT_SYSTEM_SETTINGS: SystemSettingsConfig = {
  company: {
    legalName: 'CV ANDHARA GROUP',
    brandName: 'CV ANDHARA GROUP',
    tagline: 'Konveksi & Apparel Custom Solution • Workshop Terpadu',
    address: 'Kantor Pusat & Workshop CV ANDHARA GROUP',
    city: 'Kabupaten Cirebon',
    province: 'Jawa Barat',
    postalCode: '40222',
    phone: '0812-2000-0001',
    whatsapp: '628122000001',
    email: 'admin@andharagroup.com',
    website: 'https://andharagroup.my.id',
    logoUrl: '/uploads/branding/branding_1796282230633_logo-cv-andhara_3f6zem.jpg',
    stampUrl: '',
  },
  banks: [
    {
      id: 'bank-bca-01',
      bankName: 'BCA',
      accountNumber: '123-456-7890',
      accountHolder: 'CV ANDHARA GROUP',
      branch: 'Bandung',
      isActive: true,
      isDefaultInvoice: true,
    },
  ],
  finance: {
    defaultDpPercent: 50,
    defaultCreditTermsDays: 7,
    targetProfitMarginPercent: 30,
    marketingCommissionPercent: 3,
    spkNumberPrefix: 'SPK-ADH-',
    invoiceFooterNote: 'Pembayaran dianggap sah setelah dana efektif masuk ke rekening resmi CV ANDHARA GROUP.',
    autoSyncPnl: true,
  },
  hrd: {
    workStartTime: '08:00',
    workEndTime: '17:00',
    overtimeRatePerHour: 15000,
    latePenaltyAmount: 25000,
    attendanceGpsRadiusMeters: 50,
    officeLatitude: -6.7303698,
    officeLongitude: 108.5222118,
  },
  updatedAt: new Date().toISOString(),
  updatedBy: 'Sistem Inisial',
};

// Client-side Helper: Ambil Pengaturan dari LocalStorage / Default
export function getSystemSettingsClient(): SystemSettingsConfig {
  if (typeof window === 'undefined') {
    return DEFAULT_SYSTEM_SETTINGS;
  }
  try {
    const raw = localStorage.getItem('armey_system_settings');
    if (raw) {
      const parsed = JSON.parse(raw);
      const parsedHrd = { ...DEFAULT_SYSTEM_SETTINGS.hrd, ...(parsed.hrd || {}) };
      if (parsedHrd.officeLatitude === -6.9175 && parsedHrd.officeLongitude === 107.7123) {
        parsedHrd.officeLatitude = DEFAULT_SYSTEM_SETTINGS.hrd.officeLatitude;
        parsedHrd.officeLongitude = DEFAULT_SYSTEM_SETTINGS.hrd.officeLongitude;
      }
      return {
        ...DEFAULT_SYSTEM_SETTINGS,
        ...parsed,
        company: { ...DEFAULT_SYSTEM_SETTINGS.company, ...(parsed.company || {}) },
        banks: Array.isArray(parsed.banks) ? parsed.banks : DEFAULT_SYSTEM_SETTINGS.banks,
        finance: { ...DEFAULT_SYSTEM_SETTINGS.finance, ...(parsed.finance || {}) },
        hrd: parsedHrd,
      };
    }
  } catch (e) {
    console.warn('Gagal membaca armey_system_settings lokal:', e);
  }
  return DEFAULT_SYSTEM_SETTINGS;
}

// Client-side Helper: Simpan Pengaturan ke LocalStorage & Server
export async function saveSystemSettingsClient(settings: SystemSettingsConfig, updatedBy: string = 'Admin'): Promise<boolean> {
  const payload: SystemSettingsConfig = {
    ...settings,
    updatedAt: new Date().toISOString(),
    updatedBy,
  };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('armey_system_settings', JSON.stringify(payload));
      // Trigger reactive custom event across windows/tabs
      window.dispatchEvent(new CustomEvent('armey_settings_updated', { detail: payload }));
    } catch (e) {
      console.warn('Gagal menyimpan armey_system_settings ke localStorage:', e);
    }
  }

  try {
    let token = '';
    let role = (updatedBy || 'owner').toLowerCase();
    if (typeof window !== 'undefined') {
      token = sessionStorage.getItem('armey_authenticated_employee_id') || localStorage.getItem('armey_authenticated_employee_id') || '';
      const sessionRole = sessionStorage.getItem('armey_auth_division') || localStorage.getItem('armey_session_role');
      if (sessionRole) role = sessionRole.toLowerCase();
    }

    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'x-armey-client': 'andhara-erp-web',
        'x-armey-auth-role': role || 'owner',
        'x-armey-auth-token': token,
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return false;
    const json = await res.json().catch(() => null);
    return Boolean(json?.success);
  } catch (err) {
    console.warn('Gagal menyimpan armey_system_settings ke API server:', err);
    return false;
  }
}

export const getSystemSettings = getSystemSettingsClient;
