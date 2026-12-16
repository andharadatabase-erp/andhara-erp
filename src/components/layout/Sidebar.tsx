'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  LayoutDashboard,
  Layers,
  Shirt,
  ShoppingBag,
  Boxes,
  Wallet,
  Users,
  TrendingUp,
  Share2,
  GitMerge,
  Sparkles,
  Camera,
  FileText,
  ChevronDown,
  Bot,
  Database,
  DollarSign,
  Clock,
  Receipt,
  Award,
  Target,
  QrCode,
  User,
  UserCheck,
  Calendar,
  Palette,
  Video,
  MessageSquare,
  Calculator,
  Handshake,
  Truck,
  Scissors,
  PanelLeftClose,
  Compass,
  Building2,
  BellRing,
  ClipboardList,
  Smartphone,
  Radio,
  Table,
  X,
  LogOut,
  Globe,
  Send,
  Search,
  ExternalLink,
  Tag,
  Scale,
  Settings,
  FileSpreadsheet,
} from 'lucide-react';
import { UserRole } from '@/lib/types';
import { syncEngine } from '@/lib/syncEngine';
import { hasMenuAccess } from '@/lib/rolePermissionService';
import { useCompanyBranding } from '@/lib/useCompanyBranding';
import { ArmeyAppLogo } from '@/components/common/ArmeyAppLogo';

export type ActiveTab = 
  | 'dashboard'
  | 'relay'
  | 'web_analytics'
  | 'wa_blast'
  | 'vision_mission'
  | 'meeting_schedule'
  | 'armey_branches'
  | 'daily_activity'
  | 'production'
  | 'production_schedule'
  | 'production_calendar'
  | 'design_studio'
  | 'tracking'
  | 'orders'
  | 'inventory'
  | 'mitra_produksi'
  | 'mitra_supplier'
  | 'finance'
  | 'finance_pnl'
  | 'hr_employees'
  | 'hr_payroll'
  | 'hrd_kpi'
  | 'hr_recruitment'
  | 'employee_calendar'
  | 'marketing'
  | 'reseller'
  | 'armey_ai'
  | 'customer_database'
  | 'feedback_center'
  | 'finance_cashflow'
  | 'finance_accounting'
  | 'finance_neraca'
  | 'finance_neraca_saldo'
  | 'finance_utang_piutang'
  | 'finance_spk_costing'
  | 'finance_aset_tetap'
  | 'finance_invoice'
  | 'hr_overtime'
  | 'hr_reimburse'
  | 'hr_kasbon'
  | 'hr_attendance'
  | 'enterprise_workflows'
  | 'field_radar'
  | 'tabel_produk'
  | 'system_settings'
  | 'bardi_cctv'
  | 'owner_commission'
  | 'purchasing_expenses'
  | 'ruang_produksi';

interface SidebarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  currentRole: UserRole;
  pendingRelayCount?: number;
  onOpenAttendance?: () => void;
  onOpenSedekah?: () => void;
  onOpenBarcodeScanner?: () => void;
  onOpenFabricCalc?: () => void;
  onOpenMasterData?: () => void;
  onOpenSuratJalan?: () => void;
  onOpenReceiptOcr?: () => void;
  onOpenShippingLabel?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange: rawOnTabChange,
  currentRole,
  pendingRelayCount = 0,
  onOpenAttendance,
  onOpenSedekah,
  onOpenBarcodeScanner,
  onOpenFabricCalc,
  onOpenMasterData,
  onOpenSuratJalan,
  onOpenReceiptOcr,
  onOpenShippingLabel,
  isCollapsed = false,
  onToggleCollapse,
  isMobileOpen = false,
  onCloseMobile,
  onLogout,
}) => {
  const branding = useCompanyBranding();
  const onTabChange = (tab: ActiveTab) => {
    rawOnTabChange(tab);
    if (onCloseMobile) onCloseMobile();
  };

  // Quick Search Filter State
  const [searchQuery, setSearchQuery] = useState('');

  // Accordion State untuk Setiap Grup Menu
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    operational: true,
    owner: false,
    production: true,
    marketing: true,
    finance: false,
    hr: false,
    informationBoard: false,
    employeeRequests: false,
    partners: false,
    purchasingLogistics: false,
    selfService: false,
  });

  const toggleSection = (section: string) => {
    setOpenSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  // Otomatis buka accordion jika tab aktif berada di dalam grup terkait
  useEffect(() => {
    if (['bardi_cctv', 'armey_ai', 'owner_commission', 'field_radar', 'customer_database'].includes(activeTab)) {
      setOpenSections((prev) => (prev.owner ? prev : { ...prev, owner: true }));
    }
    if (['production', 'production_calendar', 'design_studio', 'tracking', 'inventory', 'tabel_produk', 'mitra_produksi', 'mitra_supplier'].includes(activeTab)) {
      setOpenSections((prev) => (prev.production ? prev : { ...prev, production: true }));
    }
    if (['web_analytics', 'wa_blast', 'reseller', 'marketing', 'armey_branches'].includes(activeTab)) {
      setOpenSections((prev) => (prev.marketing ? prev : { ...prev, marketing: true }));
    }
    if (['finance_pnl', 'finance_utang_piutang', 'finance_spk_costing', 'finance_neraca', 'finance_cashflow', 'finance_accounting', 'orders', 'finance_invoice'].includes(activeTab)) {
      setOpenSections((prev) => (prev.finance ? prev : { ...prev, finance: true }));
    }
    if (['hr_employees', 'hr_overtime', 'hr_reimburse', 'hr_kasbon', 'hr_attendance', 'hr_payroll', 'hrd_kpi', 'employee_calendar'].includes(activeTab)) {
      setOpenSections((prev) => (prev.hr ? prev : { ...prev, hr: true }));
    }
    if (['vision_mission', 'meeting_schedule', 'daily_activity', 'feedback_center'].includes(activeTab)) {
      setOpenSections((prev) => (prev.informationBoard ? prev : { ...prev, informationBoard: true }));
    }
    if (['purchasing_expenses', 'inventory'].includes(activeTab)) {
      setOpenSections((prev) => (prev.purchasingLogistics ? prev : { ...prev, purchasingLogistics: true }));
    }
    if (['hr_overtime', 'hr_reimburse', 'hr_kasbon'].includes(activeTab)) {
      setOpenSections((prev) => (prev.selfService ? prev : { ...prev, selfService: true }));
    }
  }, [activeTab]);

  const isOwner = currentRole === 'owner';
  const isAdminOrOwner = ['owner', 'admin'].includes(currentRole);

  // State untuk re-render instan saat Owner mengubah hak akses di modal User & Role
  const [rolePermissionsVersion, setRolePermissionsVersion] = useState(0);

  useEffect(() => {
    const handleRolesUpdated = () => {
      setRolePermissionsVersion((v) => v + 1);
    };
    const handleStorageRoles = (e: StorageEvent) => {
      if (e.key === 'armey_roles_permissions_v2') {
        setRolePermissionsVersion((v) => v + 1);
      }
    };
    window.addEventListener('armey_roles_updated', handleRolesUpdated);
    window.addEventListener('storage', handleStorageRoles);
    return () => {
      window.removeEventListener('armey_roles_updated', handleRolesUpdated);
      window.removeEventListener('storage', handleStorageRoles);
    };
  }, []);

  // Evaluator hak akses per menu sidebar
  const can = (menuId: string): boolean => {
    return hasMenuAccess(currentRole, menuId);
  };

  // Pending Employee Requests Count (Lembur, Reimburse, Kasbon)
  const [pendingRequestsCount, setPendingRequestsCount] = useState<number>(0);

  useEffect(() => {
    const calculatePending = () => {
      try {
        const otRaw = localStorage.getItem('armey_overtime_requests');
        const rmbRaw = localStorage.getItem('armey_reimburse_requests');
        const ksbRaw = localStorage.getItem('armey_kasbon_requests');
        const otList = otRaw ? JSON.parse(otRaw) : [];
        const rmbList = rmbRaw ? JSON.parse(rmbRaw) : [];
        const ksbList = ksbRaw ? JSON.parse(ksbRaw) : [];

        const count = 
          (Array.isArray(otList) ? otList.filter((o: any) => o.status === 'PENDING').length : 0) +
          (Array.isArray(rmbList) ? rmbList.filter((r: any) => r.status === 'SUBMITTED').length : 0) +
          (Array.isArray(ksbList) ? ksbList.filter((k: any) => k.status === 'PENDING_APPROVAL').length : 0);

        setPendingRequestsCount(count);
      } catch {}
    };

    calculatePending();
    const unregisterSync = syncEngine.registerTask('sidebar_pending_calc', calculatePending, 2);
    window.addEventListener('storage', calculatePending);
    window.addEventListener('armey_hr_requests_updated', calculatePending);

    return () => {
      unregisterSync();
      window.removeEventListener('storage', calculatePending);
      window.removeEventListener('armey_hr_requests_updated', calculatePending);
    };
  }, []);

  // Standardized Menu Item Renderer (Executive Enterprise Style)
  const renderMenuItem = ({
    tab,
    label,
    icon: Icon,
    badge,
    badgeType = 'default',
    badgePulse = false,
    onClick,
  }: {
    tab?: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number | React.ReactNode;
    badgeType?: 'default' | 'live' | 'rose' | 'amber' | 'emerald' | 'purple';
    badgePulse?: boolean;
    onClick?: () => void;
  }) => {
    const isActive = tab && activeTab === tab;
    const handleClick = onClick
      ? () => {
          onClick();
          if (onCloseMobile) onCloseMobile();
        }
      : (tab ? () => onTabChange(tab) : undefined);

    return (
      <button
        type="button"
        onClick={handleClick}
        className={`group flex w-full items-center justify-between rounded-xl px-3 py-2.5 lg:py-2 text-sm lg:text-xs transition-all cursor-pointer select-none ${
          isActive
            ? 'bg-slate-900 text-white font-bold shadow-xs'
            : 'text-slate-700 hover:text-slate-950 hover:bg-white hover:border-slate-200/80 hover:shadow-2xs border border-transparent font-medium'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Icon className={`h-[18px] w-[18px] shrink-0 transition-colors ${
            isActive ? 'text-indigo-400' : 'text-slate-400 group-hover:text-slate-600'
          }`} />
          <span className="truncate">{label}</span>
        </div>

        {badge !== undefined && badge !== 0 && (
          <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full ${
            isActive
              ? 'bg-white/20 text-white'
              : badgeType === 'live'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 font-mono'
                : badgeType === 'rose'
                  ? 'bg-rose-50 text-rose-600 border border-rose-200/80 shadow-2xs'
                  : badgeType === 'purple'
                    ? 'bg-purple-50 text-purple-700 border border-purple-200/80'
                    : badgeType === 'amber'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200/80'
                      : badgeType === 'emerald'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                        : 'bg-slate-100 text-slate-700 border border-slate-200'
          } ${badgePulse ? 'animate-pulse' : ''}`}>
            {badge}
          </span>
        )}
      </button>
    );
  };

  // Reusable Dropdown Accordion Group (Enterprise SaaS Style)
  const renderAccordionGroup = ({
    id,
    label,
    icon: Icon,
    badge,
    badgeType = 'default',
    badgePulse = false,
    childTabs = [],
    isNested = false,
    children,
  }: {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number | React.ReactNode;
    badgeType?: 'default' | 'rose' | 'amber' | 'purple' | 'emerald';
    badgePulse?: boolean;
    childTabs?: ActiveTab[];
    isNested?: boolean;
    children: React.ReactNode;
  }) => {
    const isOpen = !!openSections[id];
    const hasActiveChild = childTabs.includes(activeTab);

    return (
      <div className="space-y-0.5">
        <button
          type="button"
          onClick={() => toggleSection(id)}
          className={`group flex w-full items-center justify-between rounded-xl px-3 py-2.5 md:py-2 text-sm md:text-xs transition-all cursor-pointer select-none font-semibold ${
            hasActiveChild && !isOpen
              ? 'bg-white text-slate-950 border border-slate-200/90 shadow-2xs font-bold'
              : isOpen
                ? 'bg-white text-slate-950 border border-slate-200/90 shadow-2xs font-bold'
                : 'text-slate-700 hover:text-slate-950 hover:bg-white hover:border-slate-200/80 hover:shadow-2xs border border-transparent font-medium'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Icon className={`h-[18px] w-[18px] shrink-0 transition-colors ${
              hasActiveChild || isOpen ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600'
            }`} />
            <span className="truncate">{label}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {badge !== undefined && badge !== 0 && (
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                badgeType === 'rose'
                  ? 'bg-rose-50 text-rose-600 border border-rose-200/80 shadow-2xs'
                  : badgeType === 'purple'
                    ? 'bg-purple-50 text-purple-700 border border-purple-200/80'
                    : badgeType === 'amber'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200/80'
                      : 'bg-slate-100 text-slate-700 border border-slate-200'
              } ${badgePulse ? 'animate-pulse' : ''}`}>
                {badge}
              </span>
            )}
            <ChevronDown className={`h-3.5 w-3.5 text-slate-400 group-hover:text-slate-600 transition-transform duration-200 ${isOpen ? 'rotate-0' : '-rotate-90'}`} />
          </div>
        </button>

        {isOpen && (
          isNested ? (
            <div className="my-1 p-1 bg-slate-50/80 rounded-xl border border-slate-200/70 space-y-0.5 animate-in fade-in duration-150">
              {children}
            </div>
          ) : (
            <div className="my-1 p-1 bg-white rounded-xl border border-slate-200/90 shadow-2xs space-y-0.5 animate-in fade-in duration-150">
              {children}
            </div>
          )
        )}
      </div>
    );
  };

  // List of all items for Quick Search (Filtered dynamically by Role Permissions)
  const searchableItems = useMemo(() => {
    const list: Array<{
      id: string;
      label: string;
      category: string;
      tab?: ActiveTab;
      action?: () => void;
      icon: React.ComponentType<{ className?: string }>;
    }> = [
      // 1. Operasional
      { id: 'dashboard', label: 'Dashboard Overview', category: 'Operasional', tab: 'dashboard', icon: LayoutDashboard },
      { id: 'relay', label: 'Rantai Estafet Antrean', category: 'Operasional', tab: 'relay', icon: GitMerge },
      { id: 'vision_mission', label: `Visi Misi ${branding.brandName}`, category: 'Operasional', tab: 'vision_mission', icon: Compass },
      { id: 'meeting_schedule', label: 'Meeting & Libur', category: 'Operasional', tab: 'meeting_schedule', icon: BellRing },
      { id: 'daily_activity', label: 'Aktivitas & Logbook', category: 'Operasional', tab: 'daily_activity', icon: ClipboardList },
      { id: 'feedback_center', label: 'Kotak Aduan & Saran', category: 'Operasional', tab: 'feedback_center', icon: MessageSquare },

      // 2. Manajemen & Eksklusif VIP
      { id: 'bardi_cctv', label: 'CCTV Bardi Pabrik', category: 'Manajemen & Eksklusif VIP', tab: 'bardi_cctv', icon: Video },
      { id: 'armey_ai', label: 'Asisten CEO AI 360°', category: 'Manajemen & Eksklusif VIP', tab: 'armey_ai', icon: Bot },
      { id: 'owner_commission', label: 'Komisi Sales & Marketing', category: 'Manajemen & Eksklusif VIP', tab: 'owner_commission', icon: DollarSign },
      { id: 'field_radar', label: 'Radar GPS Tim Lapangan', category: 'Manajemen & Eksklusif VIP', tab: 'field_radar', icon: Radio },
      { id: 'customer_database', label: 'Database Konsumen CRM', category: 'Manajemen & Eksklusif VIP', tab: 'customer_database', icon: Database },
      { id: 'master_data', label: 'Master Data & HPP', category: 'Manajemen & Eksklusif VIP', action: onOpenMasterData, icon: Layers },

      // 3. Produksi & Workshop
      { id: 'ruang_produksi', label: 'Ruang Produksi (Alokasi & Ongkos)', category: 'Produksi & Workshop', tab: 'ruang_produksi', icon: Shirt },
      { id: 'production_schedule', label: 'Timeline & Jadwal Produksi', category: 'Produksi & Workshop', tab: 'production_schedule', icon: Clock },
      { id: 'production', label: 'Tabel Progres SPK', category: 'Produksi & Workshop', tab: 'production', icon: Table },
      { id: 'production_calendar', label: 'Kalender Deadline SPK', category: 'Produksi & Workshop', tab: 'production_calendar', icon: Calendar },
      { id: 'design_studio', label: 'Studio Tim Desain', category: 'Produksi & Workshop', tab: 'design_studio', icon: Palette },
      { id: 'tracking', label: 'Tracking Foto Bukti (5 Lini)', category: 'Produksi & Workshop', tab: 'tracking', icon: Camera },
      { id: 'surat_jalan', label: 'Bikin Surat Jalan (A4)', category: 'Produksi & Workshop', action: onOpenSuratJalan, icon: FileText },
      { id: 'shipping_label', label: 'Cetak Label Resi (Thermal)', category: 'Produksi & Workshop', action: onOpenShippingLabel, icon: Truck },
      { id: 'inventory', label: 'Gudang & Bahan Baku', category: 'Produksi & Workshop', tab: 'inventory', icon: Boxes },
      { id: 'tabel_produk', label: 'Tabel Produk & Harga Jual', category: 'Produksi & Workshop', tab: 'tabel_produk', icon: Tag },
      { id: 'fabric_calc', label: 'Hitung Kebutuhan Kain (AI Yield)', category: 'Produksi & Workshop', action: onOpenFabricCalc, icon: Calculator },
      { id: 'barcode_scanner', label: 'Scan Barcode Gudang', category: 'Produksi & Workshop', action: onOpenBarcodeScanner, icon: QrCode },
      { id: 'mitra_produksi', label: 'Mitra Produksi (CMT)', category: 'Produksi & Workshop', tab: 'mitra_produksi', icon: Scissors },
      { id: 'mitra_supplier', label: 'Mitra Supplier Pabrik', category: 'Produksi & Workshop', tab: 'mitra_supplier', icon: Truck },
      { id: 'mitra_portal', label: 'Buka Portal Mitra', category: 'Produksi & Workshop', action: () => window.open('/mitra', '_blank'), icon: ExternalLink },

      // 4. Marketing & Sales
      { id: 'web_analytics', label: 'Trafik Web (Live)', category: 'Marketing & Sales', tab: 'web_analytics', icon: Globe },
      { id: 'wa_blast', label: 'WA Blast (Anti-Banned)', category: 'Marketing & Sales', tab: 'wa_blast', icon: Send },
      { id: 'reseller', label: 'Reseller & Kemitraan', category: 'Marketing & Sales', tab: 'reseller', icon: Share2 },
      { id: 'marketing', label: 'Ranking Tim Marketing', category: 'Marketing & Sales', tab: 'marketing', icon: Award },
      { id: 'armey_branches', label: `Cabang ${branding.brandName} Nasional`, category: 'Marketing & Sales', tab: 'armey_branches', icon: Building2 },

      // 5. Keuangan & Kas
      { id: 'finance_pnl', label: 'Laporan Laba Rugi (P&L)', category: 'Keuangan & Kas', tab: 'finance_pnl', icon: FileText },
      { id: 'finance_utang_piutang', label: 'Buku Utang & Piutang (AR/AP)', category: 'Keuangan & Kas', tab: 'finance_utang_piutang', icon: Wallet },
      { id: 'finance_spk_costing', label: 'Laba Rugi per SPK (Costing)', category: 'Keuangan & Kas', tab: 'finance_spk_costing', icon: Scale },
      { id: 'finance_neraca', label: 'Neraca Keuangan', category: 'Keuangan & Kas', tab: 'finance_neraca', icon: Building2 },
      { id: 'finance_cashflow', label: 'Cash Flow & Arus Kas', category: 'Keuangan & Kas', tab: 'finance_cashflow', icon: DollarSign },
      { id: 'finance_accounting', label: 'Accounting & Buku Kas', category: 'Keuangan & Kas', tab: 'finance_accounting', icon: Receipt },
      { id: 'orders', label: 'Invoice & Tagihan DP', category: 'Keuangan & Kas', tab: 'orders', icon: ShoppingBag },
      { id: 'finance_invoice', label: 'Pembuat Invoice Manual (4 Template)', category: 'Keuangan & Kas', tab: 'finance_invoice', icon: FileSpreadsheet },
      { id: 'receipt_ocr', label: 'AI Scan OCR Nota', category: 'Keuangan & Kas', action: onOpenReceiptOcr, icon: Sparkles },

      // 6. Logistik & Belanja Bahan
      { id: 'purchasing_expenses', label: 'Pengeluaran Belanja Purchasing', category: 'Logistik & Belanja Bahan', tab: 'purchasing_expenses', icon: ShoppingBag },

      // 7. HRD & Karyawan
      { id: 'hr_employees', label: 'Data Karyawan', category: 'HRD & Karyawan', tab: 'hr_employees', icon: Users },
      { id: 'hr_overtime', label: 'Pengajuan Lembur', category: 'HRD & Karyawan', tab: 'hr_overtime', icon: Clock },
      { id: 'hr_reimburse', label: 'Klaim Reimburse', category: 'HRD & Karyawan', tab: 'hr_reimburse', icon: Receipt },
      { id: 'hr_kasbon', label: 'Kasbon Karyawan', category: 'HRD & Karyawan', tab: 'hr_kasbon', icon: Wallet },
      { id: 'hr_attendance_scan', label: 'Absensi Face ID (Maps)', category: 'HRD & Karyawan', action: onOpenAttendance, icon: UserCheck },
      { id: 'hr_attendance', label: 'Riwayat & Denda Presensi', category: 'HRD & Karyawan', tab: 'hr_attendance', icon: UserCheck },
      { id: 'hr_payroll', label: 'Payroll & Slip Gaji', category: 'HRD & Karyawan', tab: 'hr_payroll', icon: Wallet },
      { id: 'hrd_kpi', label: 'Penilaian KPI & Sanksi', category: 'HRD & Karyawan', tab: 'hrd_kpi', icon: Target },
      { id: 'employee_calendar', label: 'Kalender Kerja & Libur', category: 'HRD & Karyawan', tab: 'employee_calendar', icon: Calendar },
      { id: 'sedekah', label: 'Sedekah Rutin Team', category: 'HRD & Karyawan', action: onOpenSedekah, icon: Sparkles },

      // 8. Pengaturan Sistem
      { id: 'system_settings', label: 'Pengaturan Sistem ERP', category: 'Pengaturan Sistem', tab: 'system_settings', icon: Settings },
    ];

    return list.filter((item) => can(item.id));
  }, [
    currentRole,
    rolePermissionsVersion,
    onOpenSuratJalan,
    onOpenShippingLabel,
    onOpenFabricCalc,
    onOpenBarcodeScanner,
    onOpenMasterData,
    onOpenReceiptOcr,
    onOpenAttendance,
    onOpenSedekah,
  ]);

  const filteredSearchItems = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    return searchableItems.filter(item => 
      item.label.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
    );
  }, [searchQuery, searchableItems]);

  return (
    <>
      {/* Mobile & Tablet Drawer Backdrop */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs lg:hidden animate-in fade-in duration-200"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`border-r border-slate-200/90 bg-white lg:bg-[#f8fafc] flex flex-col justify-between overflow-y-auto transition-all duration-300 ease-in-out select-none shrink-0
          ${isMobileOpen 
            ? 'fixed inset-y-0 left-0 z-[60] w-[85vw] max-w-[320px] p-4 pb-28 shadow-2xl flex lg:hidden h-[100dvh] max-h-[100dvh] overscroll-contain animate-in slide-in-from-left duration-250' 
            : 'hidden lg:flex sticky top-16 z-20 h-[calc(100vh-4rem)] self-start'
          }
          ${isCollapsed
            ? 'lg:w-0 lg:min-w-0 lg:p-0 lg:border-r-0 lg:opacity-0 lg:-translate-x-full lg:pointer-events-none overflow-hidden'
            : 'lg:w-[272px] lg:min-w-[272px] lg:p-3.5 lg:opacity-100 lg:translate-x-0'
          }
        `}
      >
        <div className="space-y-3 relative z-10">
          {/* Header Khusus Mobile & Tablet: Brand Logo + Close Button */}
          <div className="flex lg:hidden items-center justify-between pb-3 mb-1 border-b border-slate-200/80">
            <div className="flex items-center gap-2.5">
              <ArmeyAppLogo size="sm" />
              <div className="min-w-0">
                <span className="font-black text-sm text-slate-900 tracking-wide block leading-tight truncate">{branding.brandName}</span>
                <span className="text-[10px] font-bold text-indigo-600 block uppercase tracking-wider">{branding.tagline || 'Garment OS'}</span>
              </div>
            </div>
            {onCloseMobile && (
              <button
                type="button"
                onClick={onCloseMobile}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
                title="Tutup Menu"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* Header Profil User Executive */}
          <div className="px-2.5 py-2 border border-slate-200/90 flex items-center justify-between bg-slate-50 lg:bg-white rounded-xl shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-800">
                <User className="h-3.5 w-3.5 text-slate-600 shrink-0" />
                <span>{isOwner ? 'DIREKTUR / OWNER' : currentRole === 'admin' ? 'ADMINISTRATOR' : currentRole.toUpperCase()}</span>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {onToggleCollapse && (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  className="hidden lg:flex p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
                  title="Perluas Layar (Slide Sidebar ke Kiri)"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Quick Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu & fitur..."
              className="w-full pl-8 pr-7 py-2 text-xs bg-white border border-slate-200/90 rounded-xl placeholder:text-slate-400 font-medium text-slate-800 focus:outline-hidden focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/10 shadow-2xs transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 text-[10px] font-bold cursor-pointer"
                title="Hapus pencarian"
              >
                ✕
              </button>
            )}
          </div>

          {/* JIKA SEDANG MENCARI: TAMPILKAN HASIL PENCARIAN CEPAT */}
          {searchQuery.trim() !== '' ? (
            <div className="space-y-1 pt-1">
              <p className="px-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Hasil Pencarian ({filteredSearchItems.length})
              </p>
              {filteredSearchItems.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400 italic bg-white/60 rounded-xl border border-indigo-100">
                  Tidak ada menu &quot;{searchQuery}&quot;
                </div>
              ) : (
                filteredSearchItems.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      if (item.action) {
                        if (onCloseMobile) onCloseMobile();
                        item.action();
                      } else if (item.tab) {
                        onTabChange(item.tab);
                      }
                      setSearchQuery('');
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                      item.tab && activeTab === item.tab
                        ? 'bg-purple-700 text-white shadow-xs'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <item.icon className="h-4 w-4 text-indigo-600" />
                      <span>{item.label}</span>
                    </div>
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                      {item.category}
                    </span>
                  </button>
                ))
              )}
            </div>
          ) : (
            /* JIKA TIDAK MENCARI: TAMPILKAN MENU TERSTRUKTUR RAPI BERKELOMPOK */
            <>
              <div className="space-y-4">
                {/* SEKSI 1: OPERASIONAL */}
                {(can('dashboard') || can('relay') || can('vision_mission') || can('meeting_schedule') || can('daily_activity') || can('feedback_center')) && (
                  <div className="space-y-0.5">
                    <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Operasional
                    </p>

                    {can('dashboard') && renderMenuItem({
                      tab: 'dashboard',
                      label: currentRole === 'marketing' ? 'Dashboard Marketing' :
                             currentRole === 'desain' ? 'Dashboard Desain' :
                             currentRole === 'produksi' ? 'Dashboard Produksi' :
                             currentRole === 'purchasing' ? 'Dashboard Purchasing' :
                             currentRole === 'shipping' ? 'Dashboard Shipping' :
                             currentRole === 'content' ? 'Studio Konten' :
                             currentRole === 'admin' ? 'Dashboard Operasional' : 'Dashboard Overview',
                      icon: LayoutDashboard,
                    })}

                    {can('relay') && renderMenuItem({
                      tab: 'relay',
                      label: 'Rantai Estafet',
                      icon: GitMerge,
                      badge: pendingRelayCount > 0 ? pendingRelayCount : undefined,
                      badgeType: pendingRelayCount > 0 ? 'rose' : undefined,
                      badgePulse: pendingRelayCount > 0
                    })}

                    {(can('vision_mission') || can('meeting_schedule') || can('daily_activity') || can('feedback_center')) && renderAccordionGroup({
                      id: 'informationBoard',
                      label: 'Papan Informasi',
                      icon: Compass,
                      childTabs: ['vision_mission', 'meeting_schedule', 'daily_activity', 'feedback_center'],
                      children: (
                        <>
                          {can('vision_mission') && renderMenuItem({ tab: 'vision_mission', label: `Visi Misi ${branding.brandName}`, icon: Compass })}
                          {can('meeting_schedule') && renderMenuItem({ tab: 'meeting_schedule', label: 'Meeting & Libur', icon: BellRing })}
                          {can('daily_activity') && renderMenuItem({ tab: 'daily_activity', label: 'Aktivitas & Logbook', icon: ClipboardList })}
                          {can('feedback_center') && renderMenuItem({ tab: 'feedback_center', label: 'Kotak Aduan & Saran', icon: MessageSquare })}
                        </>
                      ),
                    })}
                  </div>
                )}

                {/* SEKSI 2: MANAJEMEN & EKSKLUSIF VIP */}
                {(can('bardi_cctv') || can('armey_ai') || can('owner_commission') || can('field_radar') || can('customer_database') || can('master_data')) && (
                  <div className="space-y-0.5">
                    <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Manajemen & Eksklusif VIP
                    </p>

                    {renderAccordionGroup({
                      id: 'owner',
                      label: isOwner ? 'Eksklusif CEO / Owner' : 'Manajemen & Eksklusif VIP',
                      icon: Sparkles,
                      childTabs: ['bardi_cctv', 'armey_ai', 'owner_commission', 'field_radar', 'customer_database'],
                      children: (
                        <>
                          {can('bardi_cctv') && renderMenuItem({
                            tab: 'bardi_cctv',
                            label: 'CCTV Bardi Pabrik',
                            icon: Video,
                          })}
                          {can('armey_ai') && renderMenuItem({
                            tab: 'armey_ai',
                            label: 'Asisten CEO AI 360°',
                            icon: Bot,
                          })}
                          {can('owner_commission') && renderMenuItem({
                            tab: 'owner_commission',
                            label: 'Komisi Sales & Marketing',
                            icon: DollarSign,
                          })}
                          {can('field_radar') && renderMenuItem({
                            tab: 'field_radar',
                            label: 'Radar GPS Tim Lapangan',
                            icon: Radio,
                          })}
                          {can('customer_database') && renderMenuItem({
                            tab: 'customer_database',
                            label: 'Database Konsumen CRM',
                            icon: Database,
                          })}
                          {can('master_data') && onOpenMasterData && renderMenuItem({
                            label: 'Master Data & HPP',
                            icon: Layers,
                            onClick: onOpenMasterData,
                          })}
                        </>
                      ),
                    })}
                  </div>
                )}

                {/* SEKSI 3: PRODUKSI & WORKSHOP */}
                {(can('ruang_produksi') || can('production_schedule') || can('production') || can('production_calendar') || can('design_studio') || can('tracking') || can('surat_jalan') || can('shipping_label') || can('inventory') || can('tabel_produk') || can('fabric_calc') || can('barcode_scanner') || can('mitra_produksi') || can('mitra_supplier') || can('mitra_portal')) && (
                  <div className="space-y-0.5">
                    <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Produksi & Workshop
                    </p>

                    {renderAccordionGroup({
                      id: 'production',
                      label: 'Produksi & Workshop',
                      icon: Layers,
                      childTabs: ['ruang_produksi', 'production_schedule', 'production', 'production_calendar', 'design_studio', 'tracking', 'inventory', 'tabel_produk', 'mitra_produksi', 'mitra_supplier'],
                      children: (
                        <>
                          {can('ruang_produksi') && renderMenuItem({ tab: 'ruang_produksi', label: 'Ruang Produksi (Alokasi & Ongkos)', icon: Shirt })}
                          {can('production_schedule') && renderMenuItem({ tab: 'production_schedule', label: 'Timeline & Jadwal Produksi', icon: Clock })}
                          {can('production') && renderMenuItem({ tab: 'production', label: 'Tabel Progres SPK', icon: Table })}
                          {can('production_calendar') && renderMenuItem({ tab: 'production_calendar', label: 'Kalender Deadline SPK', icon: Calendar })}
                          {can('design_studio') && renderMenuItem({ tab: 'design_studio', label: 'Studio Tim Desain', icon: Palette })}
                          {can('tracking') && renderMenuItem({ tab: 'tracking', label: 'Tracking Foto Bukti (5 Lini)', icon: Camera })}
                          {can('surat_jalan') && onOpenSuratJalan && renderMenuItem({ label: 'Bikin Surat Jalan (A4)', icon: FileText, onClick: onOpenSuratJalan })}
                          {can('shipping_label') && onOpenShippingLabel && renderMenuItem({ label: 'Cetak Label Resi (Thermal)', icon: Truck, onClick: onOpenShippingLabel })}
                          {can('inventory') && renderMenuItem({ tab: 'inventory', label: 'Gudang & Bahan Baku', icon: Boxes })}
                          {can('tabel_produk') && renderMenuItem({ tab: 'tabel_produk', label: 'Tabel Produk & Harga Jual', icon: Tag })}
                          {can('fabric_calc') && onOpenFabricCalc && renderMenuItem({ label: 'Hitung Kebutuhan Kain (AI Yield)', icon: Calculator, onClick: onOpenFabricCalc })}
                          {can('barcode_scanner') && onOpenBarcodeScanner && renderMenuItem({ label: 'Scan Barcode Gudang', icon: QrCode, onClick: onOpenBarcodeScanner })}
                          {can('mitra_produksi') && renderMenuItem({ tab: 'mitra_produksi', label: 'Mitra Produksi (CMT)', icon: Scissors })}
                          {can('mitra_supplier') && renderMenuItem({ tab: 'mitra_supplier', label: 'Mitra Supplier Pabrik', icon: Truck })}
                          {can('mitra_portal') && renderMenuItem({ label: 'Buka Portal Mitra', icon: ExternalLink, onClick: () => window.open('/mitra', '_blank') })}
                        </>
                      ),
                    })}
                  </div>
                )}

                {/* SEKSI 4: MARKETING & SALES */}
                {(can('web_analytics') || can('wa_blast') || can('reseller') || can('marketing') || can('armey_branches')) && (
                  <div className="space-y-0.5">
                    <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Marketing & Sales
                    </p>

                    {renderAccordionGroup({
                      id: 'marketing',
                      label: 'Marketing & Sales',
                      icon: TrendingUp,
                      childTabs: ['web_analytics', 'wa_blast', 'reseller', 'marketing', 'armey_branches'],
                      children: (
                        <>
                          {can('web_analytics') && renderMenuItem({ tab: 'web_analytics', label: 'Trafik Web (Live)', icon: Globe })}
                          {can('wa_blast') && renderMenuItem({ tab: 'wa_blast', label: 'WA Blast (Anti-Banned)', icon: Send })}
                          {can('reseller') && renderMenuItem({ tab: 'reseller', label: 'Reseller & Kemitraan', icon: Share2 })}
                          {can('marketing') && renderMenuItem({ tab: 'marketing', label: 'Ranking Tim Marketing', icon: Award })}
                          {can('armey_branches') && renderMenuItem({ tab: 'armey_branches', label: `Cabang ${branding.brandName} Nasional`, icon: Building2 })}
                        </>
                      ),
                    })}
                  </div>
                )}

                {/* SEKSI 5: KEUANGAN & KAS */}
                {(can('finance_pnl') || can('finance_utang_piutang') || can('finance_spk_costing') || can('finance_neraca') || can('finance_cashflow') || can('finance_accounting') || can('orders') || can('finance_invoice') || can('receipt_ocr')) && (
                  <div className="space-y-0.5">
                    <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Keuangan & Kas
                    </p>

                    {renderAccordionGroup({
                      id: 'finance',
                      label: 'Keuangan & Kas',
                      icon: Wallet,
                      childTabs: ['finance_pnl', 'finance_utang_piutang', 'finance_spk_costing', 'finance_neraca', 'finance_cashflow', 'finance_accounting', 'orders', 'finance_invoice'],
                      children: (
                        <>
                          {can('finance_pnl') && renderMenuItem({ tab: 'finance_pnl', label: 'Laporan Laba Rugi (P&L)', icon: FileText })}
                          {can('finance_utang_piutang') && renderMenuItem({ tab: 'finance_utang_piutang', label: 'Buku Utang & Piutang (AR/AP)', icon: Wallet })}
                          {can('finance_spk_costing') && renderMenuItem({ tab: 'finance_spk_costing', label: 'Laba Rugi per SPK (Costing)', icon: Scale })}
                          {can('finance_neraca') && renderMenuItem({ tab: 'finance_neraca', label: 'Neraca Keuangan', icon: Building2 })}
                          {can('finance_cashflow') && renderMenuItem({ tab: 'finance_cashflow', label: 'Cash Flow & Arus Kas', icon: DollarSign })}
                          {can('finance_accounting') && renderMenuItem({ tab: 'finance_accounting', label: 'Accounting & Buku Kas', icon: Receipt })}
                          {can('orders') && renderMenuItem({ tab: 'orders', label: 'Invoice & Tagihan DP', icon: ShoppingBag })}
                          {can('finance_invoice') && renderMenuItem({ tab: 'finance_invoice', label: 'Pembuat Invoice Manual (4 Template)', icon: FileSpreadsheet })}
                          {can('receipt_ocr') && onOpenReceiptOcr && renderMenuItem({ label: 'AI Scan OCR Nota', icon: Sparkles, onClick: onOpenReceiptOcr })}
                        </>
                      ),
                    })}
                  </div>
                )}

                {/* SEKSI 6: LOGISTIK & BELANJA BAHAN */}
                {can('purchasing_expenses') && (
                  <div className="space-y-0.5">
                    <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Logistik & Belanja Bahan
                    </p>

                    {renderAccordionGroup({
                      id: 'purchasingLogistics',
                      label: 'Logistik & Belanja Bahan',
                      icon: Truck,
                      childTabs: ['purchasing_expenses'],
                      children: (
                        <>
                          {can('purchasing_expenses') && renderMenuItem({ tab: 'purchasing_expenses', label: 'Pengeluaran Belanja Purchasing', icon: ShoppingBag })}
                        </>
                      ),
                    })}
                  </div>
                )}

                {/* SEKSI 7: HRD & KARYAWAN */}
                {(can('hr_employees') || can('hr_overtime') || can('hr_reimburse') || can('hr_kasbon') || can('hr_attendance_scan') || can('hr_attendance') || can('hr_payroll') || can('hrd_kpi') || can('employee_calendar') || can('sedekah')) && (
                  <div className="space-y-0.5">
                    <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      HRD & Karyawan
                    </p>

                    {renderAccordionGroup({
                      id: 'hr',
                      label: 'HRD & Karyawan',
                      icon: Users,
                      badge: pendingRequestsCount > 0 ? `${pendingRequestsCount}` : undefined,
                      badgeType: 'purple',
                      badgePulse: pendingRequestsCount > 0,
                      childTabs: ['hr_employees', 'hr_overtime', 'hr_reimburse', 'hr_kasbon', 'hr_attendance', 'hr_payroll', 'hrd_kpi', 'employee_calendar'],
                      children: (
                        <>
                          {can('hr_employees') && renderMenuItem({ tab: 'hr_employees', label: 'Data Karyawan', icon: Users })}
                          
                          {/* Sub-accordion: Pengajuan Karyawan */}
                          {(can('hr_overtime') || can('hr_reimburse') || can('hr_kasbon')) && renderAccordionGroup({
                            id: 'employeeRequests',
                            label: 'Pengajuan Karyawan',
                            icon: Receipt,
                            badge: pendingRequestsCount > 0 ? `${pendingRequestsCount}` : undefined,
                            badgeType: 'rose',
                            badgePulse: pendingRequestsCount > 0,
                            childTabs: ['hr_overtime', 'hr_reimburse', 'hr_kasbon'],
                            isNested: true,
                            children: (
                              <>
                                {can('hr_overtime') && renderMenuItem({ tab: 'hr_overtime', label: 'Pengajuan Lembur', icon: Clock })}
                                {can('hr_reimburse') && renderMenuItem({ tab: 'hr_reimburse', label: 'Klaim Reimburse', icon: Receipt })}
                                {can('hr_kasbon') && renderMenuItem({ tab: 'hr_kasbon', label: 'Kasbon Karyawan', icon: Wallet })}
                              </>
                            ),
                          })}

                          {can('hr_attendance_scan') && onOpenAttendance && renderMenuItem({ label: 'Absensi Face ID (Maps)', icon: UserCheck, onClick: onOpenAttendance })}
                          {can('hr_attendance') && renderMenuItem({ tab: 'hr_attendance', label: 'Riwayat & Denda Presensi', icon: UserCheck })}
                          {can('hr_payroll') && renderMenuItem({ tab: 'hr_payroll', label: 'Payroll & Slip Gaji', icon: Wallet })}
                          {can('hrd_kpi') && renderMenuItem({ tab: 'hrd_kpi', label: 'Penilaian KPI & Sanksi', icon: Target })}
                          {can('employee_calendar') && renderMenuItem({ tab: 'employee_calendar', label: 'Kalender Kerja & Libur', icon: Calendar })}
                          {can('sedekah') && onOpenSedekah && renderMenuItem({ label: 'Sedekah Rutin Team', icon: Sparkles, onClick: onOpenSedekah })}
                        </>
                      ),
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Quick Action Footer: Aplikasi Mobile, Pengaturan Sistem & Logout */}
        <div className="mt-auto space-y-1 pt-2 border-t border-slate-200/80 my-1 relative z-10">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('armey_open_pwa_modal'));
              }
            }}
            className="group flex w-full items-center justify-between rounded-xl px-3 py-2.5 lg:py-2 text-sm lg:text-xs transition-all cursor-pointer select-none text-slate-700 hover:text-slate-950 hover:bg-white hover:border-slate-200/80 hover:shadow-2xs border border-transparent font-medium"
            title={`Pasang Aplikasi ${branding.brandName} ERP di HP Android / iPhone`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Smartphone className="h-[18px] w-[18px] shrink-0 text-slate-400 group-hover:text-slate-600" />
              <span>Pasang Aplikasi HP</span>
            </div>
          </button>

          {can('system_settings') && renderMenuItem({
            tab: 'system_settings',
            label: 'Pengaturan Sistem ERP',
            icon: Settings,
          })}

          {/* Tombol Logout Akun */}
          <button
            type="button"
            onClick={() => {
              if (confirm('Apakah Anda yakin ingin keluar (Logout) dari akun ini?')) {
                if (onLogout) {
                  onLogout();
                } else if (typeof window !== 'undefined') {
                  fetch('/api/auth/logout', { method: 'POST', cache: 'no-store' }).finally(() => {
                    sessionStorage.removeItem('armey_session_authenticated');
                    sessionStorage.removeItem('armey_authenticated_employee_id');
                    sessionStorage.removeItem('armey_auth_division');
                    localStorage.removeItem('armey_is_user_authenticated');
                    localStorage.removeItem('armey_authenticated_employee_id');
                    localStorage.removeItem('armey_auth_division');
                    document.cookie = 'armey_is_user_authenticated=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict';
                    document.cookie = 'armey_session_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
                    window.location.reload();
                  });
                }
              }
            }}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 lg:py-2 text-sm lg:text-xs font-bold text-rose-700 bg-rose-50/80 hover:bg-rose-100 border border-rose-200 transition-all cursor-pointer text-left shadow-2xs group mt-1"
            title={`Keluar dari akun aplikasi ${branding.brandName} ERP`}
          >
            <span className="flex items-center gap-2">
              <LogOut className="h-3.5 w-3.5 text-rose-600 shrink-0 group-hover:-translate-x-0.5 transition-transform" />
              <span>Logout Akun</span>
            </span>
          </button>
        </div>
      </aside>
    </>
  );
};
