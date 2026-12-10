'use client';

import { useState, useEffect, useMemo } from 'react';
import { getOfficialEmployees, ArmeyOfficialEmployee } from './officialEmployeesData';
import { useCompanyBranding } from './useCompanyBranding';

/**
 * Data Resmi Penandatangan Laporan & Dokumen Perusahaan
 * Terhubung dan tersinkronisasi sesuai divisi & karyawan aktif yang bertanggung jawab.
 */

export interface ReportSignatureParty {
  title: string;
  name: string;
  position: string;
  divisionName?: string;
  company?: string;
}

export interface OfficialSignerEntry {
  name: string;
  position: string;
  division: string;
  company: string;
}

export interface FinanceSignerOverride {
  name: string;
  position: string;
}

export const OFFICIAL_COMPANY_NAME = 'CV ANDHARA GROUP';

const FINANCE_SIGNER_STORAGE_KEY = 'armey_finance_signer_override';
const FINANCE_SIGNER_EVENT = 'armey_finance_signer_updated';

export const OFFICIAL_SIGNERS = {
  CEO: {
    name: 'Pimpinan Perusahaan',
    position: 'Direktur Utama (CEO)',
    division: 'Direksi Eksekutif',
    company: OFFICIAL_COMPANY_NAME,
  },
  FINANCE: {
    name: 'Finance & Accounting',
    position: 'Head of Finance & Accounting',
    division: 'Divisi Keuangan & Administrasi',
    company: OFFICIAL_COMPANY_NAME,
  },
  HRD: {
    name: 'HRD & Personalia',
    position: 'Head of HRD & Personalia',
    division: 'Divisi HRD & Personalia',
    company: OFFICIAL_COMPANY_NAME,
  },
  PRODUKSI: {
    name: 'Kepala Produksi',
    position: 'Kepala Produksi (Head of Production)',
    division: 'Divisi Produksi & Workshop',
    company: OFFICIAL_COMPANY_NAME,
  },
  DESAIN: {
    name: 'Tim Desain Grafis',
    position: 'Lead Graphic Designer',
    division: 'Divisi Desain Grafis',
    company: OFFICIAL_COMPANY_NAME,
  },
  PURCHASING_SHIPPING: {
    name: 'Purchasing & Logistik',
    position: 'Head of Purchasing & Shipping Logistik',
    division: 'Divisi Pengadaan & Logistik Pengiriman',
    company: OFFICIAL_COMPANY_NAME,
  },
  MARKETING: {
    name: 'Head of Marketing',
    position: 'Head of Marketing & Penjualan',
    division: 'Divisi Marketing & Sales',
    company: OFFICIAL_COMPANY_NAME,
  },
  DIGITAL_MARKETING: {
    name: 'Lead Digital Marketing',
    position: 'Lead Digital Marketing & Ads',
    division: 'Divisi Digital Marketing',
    company: OFFICIAL_COMPANY_NAME,
  },
};

export function getFinanceSignerOverride(): FinanceSignerOverride | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(FINANCE_SIGNER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && (parsed.name || parsed.position)) {
      return {
        name: String(parsed.name || '').trim(),
        position: String(parsed.position || '').trim(),
      };
    }
  } catch {}
  return null;
}

export function saveFinanceSignerOverride(override: FinanceSignerOverride): void {
  if (typeof window === 'undefined') return;
  try {
    const clean: FinanceSignerOverride = {
      name: String(override.name || '').trim(),
      position: String(override.position || '').trim(),
    };
    if (!clean.name && !clean.position) {
      localStorage.removeItem(FINANCE_SIGNER_STORAGE_KEY);
    } else {
      localStorage.setItem(FINANCE_SIGNER_STORAGE_KEY, JSON.stringify(clean));
    }
    window.dispatchEvent(new CustomEvent(FINANCE_SIGNER_EVENT, { detail: clean }));
  } catch (e) {
    console.warn('[OfficialSignatures] Gagal menyimpan penandatangan Finance:', e);
  }
}

export function resetFinanceSignerOverride(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(FINANCE_SIGNER_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(FINANCE_SIGNER_EVENT, { detail: null }));
  } catch {}
}

function findActiveEmployeeByMatcher(
  employees: ArmeyOfficialEmployee[],
  matcher: (emp: ArmeyOfficialEmployee) => boolean
): ArmeyOfficialEmployee | undefined {
  return employees.find((e) => e.status !== 'NONAKTIF' && matcher(e)) || employees.find(matcher);
}

/**
 * Mengambil penandatangan Finance langsung dari karyawan ber-role/divisi Keuangan/Finance
 */
export function resolveRoleFinanceEmployee(): ArmeyOfficialEmployee | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const employees = getOfficialEmployees();
    return (
      findActiveEmployeeByMatcher(employees, (e) => {
        const div = (e.division || '').toLowerCase();
        const role = (e.role || '').toLowerCase();
        const pos = (e.position || '').toLowerCase();
        return (
          div === 'finance' ||
          role === 'finance' ||
          div.includes('keuangan') ||
          role.includes('keuangan') ||
          pos.includes('finance') ||
          pos.includes('akunting') ||
          pos.includes('accounting')
        );
      }) ||
      findActiveEmployeeByMatcher(employees, (e) => (e.division || '').toLowerCase() === 'admin')
    );
  } catch {
    return undefined;
  }
}

export function getDynamicOfficialSigners(companyName?: string): typeof OFFICIAL_SIGNERS {
  const activeCompany = companyName || OFFICIAL_COMPANY_NAME;
  if (typeof window === 'undefined') {
    return OFFICIAL_SIGNERS;
  }

  let employees: ArmeyOfficialEmployee[] = [];
  try {
    employees = getOfficialEmployees();
  } catch {
    employees = [];
  }

  const pick = (
    fallback: OfficialSignerEntry,
    matcher: (e: ArmeyOfficialEmployee) => boolean
  ): OfficialSignerEntry => {
    const found = findActiveEmployeeByMatcher(employees, matcher);
    return {
      name: found?.fullName || fallback.name,
      position: found?.position || fallback.position,
      division: fallback.division,
      company: activeCompany,
    };
  };

  const roleFinanceEmp = resolveRoleFinanceEmployee();
  const financeOverride = getFinanceSignerOverride();
  const financeEntry: OfficialSignerEntry = {
    name: financeOverride?.name || roleFinanceEmp?.fullName || OFFICIAL_SIGNERS.FINANCE.name,
    position: financeOverride?.position || roleFinanceEmp?.position || OFFICIAL_SIGNERS.FINANCE.position,
    division: OFFICIAL_SIGNERS.FINANCE.division,
    company: activeCompany,
  };

  const hrdEmp = findActiveEmployeeByMatcher(
    employees,
    (e) =>
      (e.division || '').toLowerCase() === 'hrd' ||
      (e.role || '').toLowerCase().includes('hrd') ||
      (e.position || '').toLowerCase().includes('hrd')
  ) || roleFinanceEmp;

  return {
    CEO: pick(
      OFFICIAL_SIGNERS.CEO,
      (e) => (e.division || '').toLowerCase() === 'owner' || (e.role || '').toLowerCase() === 'owner'
    ),
    FINANCE: financeEntry,
    HRD: {
      name: hrdEmp?.fullName || financeEntry.name,
      position: hrdEmp?.position || OFFICIAL_SIGNERS.HRD.position,
      division: OFFICIAL_SIGNERS.HRD.division,
      company: activeCompany,
    },
    PRODUKSI: pick(
      OFFICIAL_SIGNERS.PRODUKSI,
      (e) => (e.division || '').toLowerCase().includes('produksi') || (e.role || '').toLowerCase().includes('produksi')
    ),
    DESAIN: pick(
      OFFICIAL_SIGNERS.DESAIN,
      (e) => (e.division || '').toLowerCase().includes('desain') || (e.role || '').toLowerCase().includes('desain')
    ),
    PURCHASING_SHIPPING: pick(
      OFFICIAL_SIGNERS.PURCHASING_SHIPPING,
      (e) =>
        (e.division || '').toLowerCase().includes('purchasing') ||
        (e.role || '').toLowerCase().includes('purchasing') ||
        (e.position || '').toLowerCase().includes('shipping')
    ),
    MARKETING: pick(
      OFFICIAL_SIGNERS.MARKETING,
      (e) => (e.division || '').toLowerCase() === 'marketing' || (e.role || '').toLowerCase() === 'marketing'
    ),
    DIGITAL_MARKETING: pick(
      OFFICIAL_SIGNERS.DIGITAL_MARKETING,
      (e) => (e.division || '').toLowerCase().includes('digital') || (e.role || '').toLowerCase().includes('digital')
    ),
  };
}

/**
 * React Hook untuk mendapatkan daftar penandatangan resmi secara real-time
 * mengikuti karyawan aktif per role/divisi dan override nama Finance.
 */
export function useOfficialSigners() {
  const branding = useCompanyBranding();
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const bump = () => setRevision((r) => r + 1);
    window.addEventListener('armey-employees-updated', bump);
    window.addEventListener('armey_official_employees_updated', bump);
    window.addEventListener(FINANCE_SIGNER_EVENT, bump);
    window.addEventListener('storage', bump);
    return () => {
      window.removeEventListener('armey-employees-updated', bump);
      window.removeEventListener('armey_official_employees_updated', bump);
      window.removeEventListener(FINANCE_SIGNER_EVENT, bump);
      window.removeEventListener('storage', bump);
    };
  }, []);

  return useMemo(
    () => getDynamicOfficialSigners(branding.legalName),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [branding.legalName, revision]
  );
}
