/**
 * rolePermissionService.ts
 * Layanan Sentral Manajemen Role & Hak Akses (RBAC) ARMEY CUSTOM ERP
 * Seluruh hak akses disinkronkan 1:1 dengan seluruh 46 menu di bilah sisi kiri (Sidebar).
 */

export const ERP_SIDEBAR_MENU_CATEGORIES = [
  'Operasional',
  'Manajemen & Eksklusif VIP',
  'Produksi & Workshop',
  'Marketing & Sales',
  'Keuangan & Kas',
  'Logistik & Belanja Bahan',
  'HRD & Karyawan',
  'Pengaturan Sistem',
] as const;

export type ErpMenuCategory = (typeof ERP_SIDEBAR_MENU_CATEGORIES)[number];

export interface ErpSidebarMenuItem {
  id: string;
  label: string;
  category: ErpMenuCategory;
  tabKey: string;
  description?: string;
}

export const ERP_SIDEBAR_MENUS: ErpSidebarMenuItem[] = [
  // 1. Operasional
  { id: 'dashboard', label: 'Dashboard Overview', category: 'Operasional', tabKey: 'dashboard' },
  { id: 'relay', label: 'Rantai Estafet Antrean', category: 'Operasional', tabKey: 'relay' },
  { id: 'vision_mission', label: 'Visi Misi ARMEY', category: 'Operasional', tabKey: 'vision_mission' },
  { id: 'meeting_schedule', label: 'Meeting & Libur', category: 'Operasional', tabKey: 'meeting_schedule' },
  { id: 'daily_activity', label: 'Aktivitas & Logbook', category: 'Operasional', tabKey: 'daily_activity' },
  { id: 'feedback_center', label: 'Kotak Aduan & Saran', category: 'Operasional', tabKey: 'feedback_center' },

  // 2. Manajemen & Eksklusif VIP
  { id: 'bardi_cctv', label: 'CCTV Bardi Pabrik', category: 'Manajemen & Eksklusif VIP', tabKey: 'bardi_cctv' },
  { id: 'armey_ai', label: 'Asisten CEO AI 360°', category: 'Manajemen & Eksklusif VIP', tabKey: 'armey_ai' },
  { id: 'owner_commission', label: 'Komisi Sales & Marketing', category: 'Manajemen & Eksklusif VIP', tabKey: 'owner_commission' },
  { id: 'field_radar', label: 'Radar GPS Tim Lapangan', category: 'Manajemen & Eksklusif VIP', tabKey: 'field_radar' },
  { id: 'customer_database', label: 'Database Konsumen CRM', category: 'Manajemen & Eksklusif VIP', tabKey: 'customer_database' },
  { id: 'master_data', label: 'Master Data & HPP', category: 'Manajemen & Eksklusif VIP', tabKey: 'master_data' },

  // 3. Produksi & Workshop
  { id: 'ruang_produksi', label: 'Ruang Produksi (Alokasi & Ongkos)', category: 'Produksi & Workshop', tabKey: 'ruang_produksi' },
  { id: 'production_schedule', label: 'Timeline & Jadwal Produksi', category: 'Produksi & Workshop', tabKey: 'production_schedule' },
  { id: 'production', label: 'Tabel Progres SPK', category: 'Produksi & Workshop', tabKey: 'production' },
  { id: 'production_calendar', label: 'Kalender Deadline SPK', category: 'Produksi & Workshop', tabKey: 'production_calendar' },
  { id: 'design_studio', label: 'Studio Tim Desain', category: 'Produksi & Workshop', tabKey: 'design_studio' },
  { id: 'tracking', label: 'Tracking Foto Bukti (5 Lini)', category: 'Produksi & Workshop', tabKey: 'tracking' },
  { id: 'surat_jalan', label: 'Bikin Surat Jalan (A4)', category: 'Produksi & Workshop', tabKey: 'surat_jalan' },
  { id: 'shipping_label', label: 'Cetak Label Resi (Thermal)', category: 'Produksi & Workshop', tabKey: 'shipping_label' },
  { id: 'inventory', label: 'Gudang & Bahan Baku', category: 'Produksi & Workshop', tabKey: 'inventory' },
  { id: 'tabel_produk', label: 'Tabel Produk & Harga Jual', category: 'Produksi & Workshop', tabKey: 'tabel_produk' },
  { id: 'fabric_calc', label: 'Hitung Kebutuhan Kain (AI Yield)', category: 'Produksi & Workshop', tabKey: 'fabric_calc' },
  { id: 'barcode_scanner', label: 'Scan Barcode Gudang', category: 'Produksi & Workshop', tabKey: 'barcode_scanner' },
  { id: 'mitra_produksi', label: 'Mitra Produksi (CMT)', category: 'Produksi & Workshop', tabKey: 'mitra_produksi' },
  { id: 'mitra_supplier', label: 'Mitra Supplier Pabrik', category: 'Produksi & Workshop', tabKey: 'mitra_supplier' },
  { id: 'mitra_portal', label: 'Buka Portal Mitra', category: 'Produksi & Workshop', tabKey: 'mitra_portal' },

  // 4. Marketing & Sales
  { id: 'web_analytics', label: 'Trafik Web (Live)', category: 'Marketing & Sales', tabKey: 'web_analytics' },
  { id: 'wa_blast', label: 'WA Blast (Anti-Banned)', category: 'Marketing & Sales', tabKey: 'wa_blast' },
  { id: 'content_creator', label: 'Content Planner & Studio', category: 'Marketing & Sales', tabKey: 'content_creator' },
  { id: 'marketing_canvassing', label: 'Radar Canvassing & Sekolah', category: 'Marketing & Sales', tabKey: 'marketing_canvassing' },
  { id: 'sponsorship_proposals', label: 'Pengajuan Sponsorship Web', category: 'Marketing & Sales', tabKey: 'sponsorship_proposals' },
  { id: 'reseller', label: 'Reseller & Kemitraan', category: 'Marketing & Sales', tabKey: 'reseller' },
  { id: 'marketing', label: 'Ranking Tim Marketing', category: 'Marketing & Sales', tabKey: 'marketing' },
  { id: 'armey_branches', label: 'Cabang ARMEY Nasional', category: 'Marketing & Sales', tabKey: 'armey_branches' },

  // 5. Keuangan & Kas
  { id: 'finance_pnl', label: 'Laporan Laba Rugi (P&L)', category: 'Keuangan & Kas', tabKey: 'finance_pnl' },
  { id: 'finance_utang_piutang', label: 'Buku Utang & Piutang (AR/AP)', category: 'Keuangan & Kas', tabKey: 'finance_utang_piutang' },
  { id: 'finance_spk_costing', label: 'Laba Rugi per SPK (Costing)', category: 'Keuangan & Kas', tabKey: 'finance_spk_costing' },
  { id: 'finance_neraca', label: 'Neraca Keuangan', category: 'Keuangan & Kas', tabKey: 'finance_neraca' },
  { id: 'finance_cashflow', label: 'Cash Flow & Arus Kas', category: 'Keuangan & Kas', tabKey: 'finance_cashflow' },
  { id: 'finance_accounting', label: 'Accounting & Buku Kas', category: 'Keuangan & Kas', tabKey: 'finance_accounting' },
  { id: 'orders', label: 'Invoice & Tagihan DP', category: 'Keuangan & Kas', tabKey: 'orders' },
  { id: 'finance_invoice', label: 'Pembuat Invoice Manual (4 Template)', category: 'Keuangan & Kas', tabKey: 'finance_invoice' },
  { id: 'receipt_ocr', label: 'AI Scan OCR Nota', category: 'Keuangan & Kas', tabKey: 'receipt_ocr' },

  // 6. Logistik & Belanja Bahan
  { id: 'purchasing_expenses', label: 'Pengeluaran Belanja Purchasing', category: 'Logistik & Belanja Bahan', tabKey: 'purchasing_expenses' },

  // 7. HRD & Karyawan
  { id: 'hr_employees', label: 'Data Karyawan', category: 'HRD & Karyawan', tabKey: 'hr_employees' },
  { id: 'hr_overtime', label: 'Pengajuan Lembur', category: 'HRD & Karyawan', tabKey: 'hr_overtime' },
  { id: 'hr_reimburse', label: 'Klaim Reimburse', category: 'HRD & Karyawan', tabKey: 'hr_reimburse' },
  { id: 'hr_kasbon', label: 'Kasbon Karyawan', category: 'HRD & Karyawan', tabKey: 'hr_kasbon' },
  { id: 'hr_attendance_scan', label: 'Absensi Face ID (Maps)', category: 'HRD & Karyawan', tabKey: 'hr_attendance_scan' },
  { id: 'hr_attendance', label: 'Riwayat & Denda Presensi', category: 'HRD & Karyawan', tabKey: 'hr_attendance' },
  { id: 'hr_payroll', label: 'Payroll & Slip Gaji', category: 'HRD & Karyawan', tabKey: 'hr_payroll' },
  { id: 'hrd_kpi', label: 'Penilaian KPI & Sanksi', category: 'HRD & Karyawan', tabKey: 'hrd_kpi' },
  { id: 'employee_calendar', label: 'Kalender Kerja & Libur', category: 'HRD & Karyawan', tabKey: 'employee_calendar' },
  { id: 'sedekah', label: 'Sedekah Rutin Team', category: 'HRD & Karyawan', tabKey: 'sedekah' },

  // 8. Pengaturan Sistem
  { id: 'system_settings', label: 'Pengaturan Sistem ERP', category: 'Pengaturan Sistem', tabKey: 'system_settings' },
];

export const ALL_MENU_IDS = ERP_SIDEBAR_MENUS.map((m) => m.id);

export interface RolePermissionConfig {
  id: string;
  name: string;
  description?: string;
  permissions: string[]; // Menyimpan list of menu IDs (misal: 'dashboard', 'relay', 'web_analytics')
  isSystem?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// Konfigurasi Standar Bawaan untuk Tiap Peran Organisasi ARMEY CUSTOM
export const DEFAULT_ROLES: RolePermissionConfig[] = [
  {
    id: 'role-owner',
    name: 'Owner',
    description: 'Pemilik Perusahaan & Super Administrator dengan akses penuh ke seluruh 46 menu sistem.',
    permissions: [...ALL_MENU_IDS],
    isSystem: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'role-admin',
    name: 'Admin',
    description: 'Administrator Operasional, Keuangan, Pelaporan, Gudang & Pengaturan.',
    permissions: [
      'dashboard', 'relay', 'vision_mission', 'meeting_schedule', 'daily_activity', 'feedback_center',
      'customer_database', 'master_data',
      'ruang_produksi', 'production_schedule', 'production', 'production_calendar', 'design_studio', 'tracking',
      'surat_jalan', 'shipping_label', 'inventory', 'tabel_produk', 'fabric_calc', 'barcode_scanner', 'mitra_produksi', 'mitra_supplier',
      'finance_pnl', 'finance_utang_piutang', 'finance_spk_costing', 'finance_neraca', 'finance_cashflow', 'finance_accounting', 'orders', 'finance_invoice', 'receipt_ocr',
      'purchasing_expenses',
      'hr_employees', 'hr_overtime', 'hr_reimburse', 'hr_kasbon', 'hr_attendance_scan', 'hr_attendance', 'hr_payroll', 'hrd_kpi', 'employee_calendar', 'sedekah',
      'system_settings',
    ],
    isSystem: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'role-manajemen',
    name: 'Manajemen',
    description: 'Manajer Operasional, Pengawas Bisnis, Keuangan, dan Kemitraan.',
    permissions: [
      'dashboard', 'relay', 'vision_mission', 'meeting_schedule', 'daily_activity',
      'field_radar', 'customer_database',
      'ruang_produksi', 'production_schedule', 'production', 'production_calendar', 'tracking',
      'tabel_produk', 'inventory',
      'marketing', 'armey_branches',
      'finance_pnl', 'finance_spk_costing', 'finance_cashflow', 'orders', 'finance_invoice',
      'hr_attendance_scan', 'hr_overtime', 'hr_reimburse', 'hr_kasbon',
    ],
    isSystem: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'role-marketing',
    name: 'Marketing',
    description: 'Tim Penjualan, CRM Konsumen, Edukasi Pelanggan, WA Blast & Promosi.',
    permissions: [
      'dashboard',
      'web_analytics', 'wa_blast', 'content_creator', 'marketing_canvassing', 'sponsorship_proposals', 'reseller', 'marketing', 'armey_branches',
      'customer_database', 'tabel_produk',
      'production', 'production_calendar',
      'orders', 'finance_invoice',
      'vision_mission', 'meeting_schedule', 'daily_activity', 'feedback_center',
      'hr_attendance_scan', 'hr_overtime', 'hr_reimburse', 'hr_kasbon', 'sedekah',
    ],
    isSystem: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'role-desain',
    name: 'Desain',
    description: 'Studio Desain Mockup 3D & File Cetak Produksi.',
    permissions: [
      'dashboard', 'relay', 'design_studio', 'content_creator', 'tracking', 'tabel_produk',
      'vision_mission', 'meeting_schedule', 'daily_activity', 'feedback_center',
      'hr_attendance_scan', 'hr_overtime', 'hr_reimburse', 'hr_kasbon', 'sedekah',
    ],
    isSystem: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'role-produksi',
    name: 'Produksi',
    description: 'Workshop Manufaktur, Meja Potong, Jahit, Sablon, Bordir & QC Finishing.',
    permissions: [
      'dashboard', 'relay', 'ruang_produksi', 'production_schedule', 'production', 'production_calendar',
      'tracking', 'inventory', 'tabel_produk', 'surat_jalan', 'shipping_label', 'barcode_scanner', 'fabric_calc',
      'mitra_produksi',
      'vision_mission', 'meeting_schedule', 'daily_activity', 'feedback_center',
      'hr_attendance_scan', 'hr_overtime', 'hr_reimburse', 'hr_kasbon', 'sedekah',
    ],
    isSystem: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'role-purchasing',
    name: 'Purchasing',
    description: 'Pengadaan Bahan Baku, Kain, Benang, Aksesoris & Pembelian Vendor.',
    permissions: [
      'dashboard', 'relay', 'purchasing_expenses', 'inventory', 'fabric_calc', 'barcode_scanner', 'mitra_supplier', 'receipt_ocr',
      'vision_mission', 'meeting_schedule', 'daily_activity', 'feedback_center',
      'hr_attendance_scan', 'hr_overtime', 'hr_reimburse', 'hr_kasbon', 'sedekah',
    ],
    isSystem: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'role-shipping',
    name: 'Shipping',
    description: 'Logistik, Pengemasan Ekspedisi, Resi & Surat Jalan.',
    permissions: [
      'dashboard', 'relay', 'surat_jalan', 'shipping_label', 'tracking',
      'vision_mission', 'meeting_schedule', 'daily_activity', 'feedback_center',
      'hr_attendance_scan', 'hr_overtime', 'hr_reimburse', 'hr_kasbon', 'sedekah',
    ],
    isSystem: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'role-kasir',
    name: 'Kasir',
    description: 'Kasir Transaksi Kas, Pembayaran DP, Nota & Invoice.',
    permissions: [
      'dashboard', 'orders', 'finance_invoice', 'finance_cashflow', 'finance_accounting', 'receipt_ocr', 'tabel_produk',
      'vision_mission', 'meeting_schedule', 'daily_activity', 'feedback_center',
      'hr_attendance_scan', 'hr_overtime', 'hr_reimburse', 'hr_kasbon', 'sedekah',
    ],
    isSystem: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

const STORAGE_KEY = 'armey_roles_permissions_v2';

// Normalisasi Nama Role (case-insensitive)
export function normalizeRoleKey(roleName?: string): string {
  if (!roleName) return '';
  return roleName.trim().toLowerCase();
}

function normalizeRoleSlug(roleName?: string): string {
  return normalizeRoleKey(roleName).replace(/[\s_-]+/g, ' ').trim();
}

/**
 * Otomatis migrasi jika data lama masih menggunakan 12 modul generik
 */
function sanitizeAndMigrateRole(role: RolePermissionConfig): RolePermissionConfig {
  const isOwner = normalizeRoleKey(role.name) === 'owner';
  if (isOwner) {
    return {
      ...role,
      isSystem: true,
      permissions: [...ALL_MENU_IDS],
    };
  }

  // Cek apakah permission masih format lama (contoh mengandung 'Ppr_smart_order' atau 'Paper Horizon Card')
  const hasLegacyModule = role.permissions.some((p) =>
    ['Dashboard', 'Mitra', 'Invoice', 'Penjualan', 'Pembelian', 'Ppr_smart_order', 'Pembayaran', 'Paper Horizon Card', 'Produk & Stok', 'Pengaturan', 'Lainnya'].includes(p)
  );

  if (hasLegacyModule) {
    const key = normalizeRoleKey(role.name);
    const defaultTemplate = DEFAULT_ROLES.find((d) => normalizeRoleKey(d.name) === key);
    if (defaultTemplate) {
      return {
        ...role,
        permissions: [...defaultTemplate.permissions],
      };
    }
  }

  return role;
}

/**
 * Membaca seluruh daftar Role & Hak Akses
 */
export function getStoredRoles(): RolePermissionConfig[] {
  if (typeof window === 'undefined') {
    return DEFAULT_ROLES;
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: RolePermissionConfig[] = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const sanitized = parsed.map(sanitizeAndMigrateRole);
        const hasOwner = sanitized.some((r) => normalizeRoleKey(r.name) === 'owner');
        if (!hasOwner) {
          sanitized.unshift(DEFAULT_ROLES[0]);
        }
        return sanitized;
      }
    }
  } catch (e) {
    console.warn('[rolePermissionService] Gagal membaca roles dari localStorage:', e);
  }

  return DEFAULT_ROLES;
}

/**
 * Menyimpan seluruh daftar Role ke localStorage & memicu event pembaruan
 */
export function saveStoredRoles(roles: RolePermissionConfig[]): void {
  if (typeof window === 'undefined') return;

  try {
    const sanitized = roles.map((r) => {
      if (normalizeRoleKey(r.name) === 'owner') {
        return {
          ...r,
          isSystem: true,
          permissions: [...ALL_MENU_IDS],
        };
      }
      return r;
    });

    const hasOwner = sanitized.some((r) => normalizeRoleKey(r.name) === 'owner');
    if (!hasOwner) {
      sanitized.unshift(DEFAULT_ROLES[0]);
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
    window.dispatchEvent(new CustomEvent('armey_roles_updated', { detail: sanitized }));
  } catch (e) {
    console.warn('[rolePermissionService] Gagal menyimpan roles ke localStorage:', e);
  }
}

/**
 * Mengambil konfigurasi role berdasarkan nama atau ID (mendukung nama dengan spasi/underscore/hyphen)
 */
export function getRoleByName(roleName?: string): RolePermissionConfig | undefined {
  if (!roleName) return undefined;
  const key = normalizeRoleKey(roleName);
  const slug = normalizeRoleSlug(roleName);
  const roles = getStoredRoles();
  return (
    roles.find((r) => normalizeRoleKey(r.name) === key || normalizeRoleKey(r.id) === key) ||
    roles.find((r) => normalizeRoleSlug(r.name) === slug)
  );
}

const TAB_ALIAS_MAP: Record<string, string[]> = {
  finance: ['finance_pnl', 'finance_cashflow', 'finance_accounting', 'finance_neraca', 'finance_utang_piutang', 'finance_spk_costing'],
  finance_neraca_saldo: ['finance_neraca'],
  finance_aset_tetap: ['finance_neraca'],
  hr_recruitment: ['hr_employees'],
  enterprise_workflows: ['production_schedule', 'ruang_produksi'],
  attendance: ['hr_attendance', 'hr_attendance_scan'],
};

/**
 * Memeriksa apakah suatu role memiliki hak akses terhadap menu tertentu di sidebar
 */
export function hasMenuAccess(roleName: string | undefined, menuIdOrTab: string): boolean {
  if (!roleName) return false;
  const key = normalizeRoleKey(roleName);

  // Role Owner selalu memiliki akses 100% penuh ke seluruh menu (superadmin anti-lockout)
  if (key === 'owner') return true;

  // Resolusi alias tab jika ada
  const aliases = TAB_ALIAS_MAP[menuIdOrTab] || [];

  const checkPermissions = (permissions: string[]): boolean => {
    if (permissions.includes(menuIdOrTab)) return true;
    return aliases.some((alias) => permissions.includes(alias));
  };

  const role = getRoleByName(key);
  if (!role) {
    // Jika role belum terdaftar di tabel kustom, cek fallback ke default
    const fallback = DEFAULT_ROLES.find((r) => normalizeRoleKey(r.name) === key);
    if (fallback) {
      return checkPermissions(fallback.permissions);
    }

    // Fallback otomatis untuk operator workshop konveksi
    if (
      ['potong', 'sablon', 'bordir', 'jahit', 'finishing', 'cutting', 'sewing', 'cutting_sewing', 'lobang_kancing', 'steam', 'packing', 'buang_benang'].includes(key) ||
      key.includes('jahit') ||
      key.includes('potong') ||
      key.includes('cutting')
    ) {
      const prodFallback = DEFAULT_ROLES.find((r) => r.id === 'role-produksi');
      if (prodFallback) {
        return checkPermissions(prodFallback.permissions);
      }
    }

    // Fallback untuk digital_marketing
    if (key === 'digital_marketing') {
      const mktFallback = DEFAULT_ROLES.find((r) => r.id === 'role-marketing');
      if (mktFallback) {
        return checkPermissions(mktFallback.permissions);
      }
    }

    // Fallback untuk content
    if (key === 'content') {
      return checkPermissions([
        'dashboard', 'content_creator', 'tabel_produk', 'vision_mission',
        'meeting_schedule', 'daily_activity', 'feedback_center',
        'hr_attendance_scan', 'hr_overtime', 'hr_reimburse', 'hr_kasbon', 'sedekah'
      ]);
    }

    // Fallback minimum
    return menuIdOrTab === 'dashboard' || menuIdOrTab === 'vision_mission';
  }

  return checkPermissions(role.permissions);
}

/**
 * Alias backward compatibility
 */
export const hasRolePermission = (roleName: string | undefined, moduleOrMenu: string): boolean => {
  return hasMenuAccess(roleName, moduleOrMenu);
};

/**
 * Memeriksa apakah suatu role memiliki setidaknya salah satu hak akses menu dari daftar
 */
export function hasAnyMenuAccess(roleName: string | undefined, menuIds: string[]): boolean {
  if (!roleName || !Array.isArray(menuIds) || menuIds.length === 0) return false;
  return menuIds.some((id) => hasMenuAccess(roleName, id));
}

/**
 * Mengambil data Roles dari Server API (terotentikasi melalui cookie sesi HttpOnly)
 */
export async function fetchRolesFromServer(): Promise<RolePermissionConfig[]> {
  try {
    const res = await fetch(`/api/roles?t=${Date.now()}`, {
      headers: {
        'x-armey-client': 'armey-erp-web',
      },
      cache: 'no-store',
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        const sanitized = json.data.map(sanitizeAndMigrateRole);
        saveStoredRoles(sanitized);
        return sanitized;
      }
    }
  } catch (e) {
    console.warn('[rolePermissionService] Gagal fetch roles dari API:', e);
  }

  return getStoredRoles();
}

/**
 * Menyimpan / Memperbarui Role ke Server API & LocalStorage
 */
export async function saveRoleToServer(role: RolePermissionConfig): Promise<{ success: boolean; data?: RolePermissionConfig; message?: string }> {
  try {
    const now = new Date().toISOString();
    const roleWithTimestamps: RolePermissionConfig = {
      ...role,
      updatedAt: now,
      createdAt: role.createdAt || now,
    };

    const res = await fetch('/api/roles', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-armey-client': 'armey-erp-web',
      },
      body: JSON.stringify(roleWithTimestamps),
    });

    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.success) {
      return {
        success: false,
        message: json?.message || `Gagal menyimpan role ke server (HTTP ${res.status}).`,
      };
    }

    const savedRole: RolePermissionConfig = json.data || roleWithTimestamps;
    const current = getStoredRoles();
    const existingIdx = current.findIndex(
      (r) => r.id === savedRole.id || normalizeRoleKey(r.name) === normalizeRoleKey(savedRole.name)
    );
    const nextRoles =
      existingIdx >= 0
        ? current.map((r, idx) => (idx === existingIdx ? { ...r, ...savedRole } : r))
        : [...current, savedRole];

    saveStoredRoles(nextRoles);
    return { success: true, data: savedRole };
  } catch (e: any) {
    console.warn('[rolePermissionService] Gagal simpan role ke server:', e);
    return { success: false, message: e?.message || 'Gagal menyimpan role ke server.' };
  }
}

/**
 * Menghapus Role dari Server API & LocalStorage
 */
export async function deleteRoleFromServer(roleId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const current = getStoredRoles();
    const target = current.find((r) => r.id === roleId);

    if (target && (target.isSystem || normalizeRoleKey(target.name) === 'owner')) {
      return { success: false, message: `Role sistem "${target.name}" tidak dapat dihapus.` };
    }

    const res = await fetch(`/api/roles?id=${encodeURIComponent(roleId)}`, {
      method: 'DELETE',
      headers: {
        'x-armey-client': 'armey-erp-web',
      },
    });

    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.success) {
      return {
        success: false,
        message: json?.message || `Gagal menghapus role dari server (HTTP ${res.status}).`,
      };
    }

    if (Array.isArray(json.data) && json.data.length > 0) {
      saveStoredRoles(json.data.map(sanitizeAndMigrateRole));
    } else {
      saveStoredRoles(current.filter((r) => r.id !== roleId));
    }
    return { success: true };
  } catch (e: any) {
    console.warn('[rolePermissionService] Gagal hapus role dari server:', e);
    return { success: false, message: e?.message || 'Gagal menghapus role dari server.' };
  }
}
