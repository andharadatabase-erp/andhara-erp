'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { hasMenuAccess } from '@/lib/rolePermissionService';
import {
  TrendingUp,
  TrendingDown,
  Target,
  Trophy,
  Award,
  Clock,
  Calendar,
  Filter,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  ArrowRight,
  Sparkles,
  Layers,
  Users,
  DollarSign,
  Phone,
  MessageSquare,
  FileText,
  Printer,
  ChevronDown,
  X,
  SlidersHorizontal,
  ChevronRight,
  Flame,
  AlertCircle,
  Download,
  Copy,
  Check,
  ExternalLink,
  Share2,
  Tag,
  ShieldCheck,
  Percent,
  Truck,
  MapPin,
  Navigation,
  Scissors,
  Palette,
  Package,
  Search,
  RefreshCw,
  Crown,
  Briefcase,
  Shirt,
  Zap,
  Activity,
  BarChart3,
  QrCode,
  UserCheck,
  Wallet,
  Receipt,
  Send,
  Boxes,
  Pencil,
  Calculator,
  Compass,
  Globe,
  HelpCircle,
  RotateCcw,
  FileSpreadsheet
} from 'lucide-react';
import { useCompanyBranding } from '@/lib/useCompanyBranding';
import { MockOrder } from '@/lib/mockData';
import { getOfficialEmployees } from '@/lib/officialEmployeesData';
import { UserRole, WorkflowStage } from '@/lib/types';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { downloadBlankSpkWordDoc } from '@/lib/spkBlankDocGenerator';
import { getStoredVouchers, toggleVoucherActiveState, saveVouchersConfig, ArmeyVoucher, DEFAULT_OFFICIAL_VOUCHERS } from '@/lib/voucherService';
import { createWhatsAppDirectLink } from '@/lib/whatsapp';
import { ProductionBottleneckRadar } from '@/components/production/ProductionBottleneckRadar';
import { AnnualPerformanceGradientChart } from '@/components/owner/AnnualPerformanceGradientChart';
import { DirectorSignatureModal } from '@/components/signatures/DirectorSignatureModal';
import { PenTool } from 'lucide-react';
import { 
  getRevenueTargetConfig, 
  setCompanyMonthlyTarget, 
  setEmployeeTarget, 
  RevenueTargetConfig 
} from '@/lib/revenueTargetService';
import { 
  getStoredHppConfigs, 
  getHppForProductType, 
  calculateMarginAndCommission,
  resolveOrderHppAndMargin,
  isSalesPersonMatch
} from '@/lib/hppService';
import { DataTablePagination } from '@/components/common/DataTablePagination';
import { WebsiteVisitorAnalyticsSuite } from '@/components/analytics/WebsiteVisitorAnalyticsSuite';

interface OwnerExecutiveDashboardProps {
  orders: MockOrder[];
  transactions: any[];
  currentRole: UserRole;
  initialTab?: ExecutiveTab;
  onAdvanceRelay?: (orderId: string, nextStage: WorkflowStage, notice: string) => void;
  onViewInvoice: (order: MockOrder) => void;
  onViewSpk: (order: MockOrder) => void;
  onOpenBarcodeScanner: (orderId?: string) => void;
  onOpenNewOrder: () => void;
  onOpenRelayPipeline?: () => void;
  onOpenReceiptOcr?: () => void;
  onOpenAttendance?: () => void;
  onOpenSuratJalan?: (order?: MockOrder) => void;
  onEditOrder?: (order: MockOrder) => void;
  onSelectStage?: (stage: WorkflowStage) => void;
  onOpenHppPricing?: () => void;
  onOpenMasterData?: () => void;
  onNavigateTab?: (tab: string) => void;
  onRefreshFinance?: () => void;
}

type DateFilterPreset = 'TODAY' | 'THIS_MONTH' | 'LAST_MONTH' | 'THIS_YEAR' | 'ALL' | 'CUSTOM';
type ExecutiveTab = 'ORDERS' | 'FINANCE' | 'SALES' | 'COMMISSION' | 'VOUCHERS' | 'WEB_TRAFFIC';
type DivisionPulseFilter = 'ALL' | 'MARKETING' | 'DESAIN' | 'PURCHASING' | 'CUTTING' | 'APPLICATION' | 'SEWING' | 'QC_SHIPPING';

// Tanggal Acuan Sistem ERP & Alamat Workshop Resmi
const TODAY_STR = new Date().toISOString().split('T')[0];
const WORKSHOP_MAPS_URL = 'https://share.google/3giGVARu8pyWHDpUC';

export const OwnerExecutiveDashboard: React.FC<OwnerExecutiveDashboardProps> = ({
  orders,
  transactions,
  currentRole,
  initialTab,
  onAdvanceRelay,
  onViewInvoice,
  onViewSpk,
  onOpenBarcodeScanner,
  onOpenNewOrder,
  onOpenRelayPipeline,
  onOpenReceiptOcr,
  onOpenAttendance,
  onOpenSuratJalan,
  onEditOrder,
  onSelectStage,
  onOpenHppPricing,
  onOpenMasterData,
  onNavigateTab,
  onRefreshFinance,
}) => {
  // 1. Tab Navigasi Eksekutif
  const [activeTab, setActiveTab] = useState<ExecutiveTab>(initialTab || 'ORDERS');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const isOwner = currentRole === 'owner' || hasMenuAccess(currentRole, 'owner_commission') || hasMenuAccess(currentRole, 'finance_pnl');
  const hppConfigs = useMemo(() => getStoredHppConfigs(), []);

  // 2. Filter Tanggal & Periode Laporan
  const [datePreset, setDatePreset] = useState<DateFilterPreset>('THIS_MONTH');
  const [customStartDate, setCustomStartDate] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [customEndDate, setCustomEndDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });

  // 3. Filter Divisi dari Pipeline Workshop
  const [divisionFilter, setDivisionFilter] = useState<DivisionPulseFilter>('ALL');
  const [orderSearch, setOrderSearch] = useState<string>('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | 'URGENT' | 'PRODUCTION' | 'WAITING_PAYMENT' | 'COMPLETED'>('ALL');
  const [isSigModalOpen, setIsSigModalOpen] = useState<boolean>(false);
  const [isToolsMenuOpen, setIsToolsMenuOpen] = useState<boolean>(false);
  const toolsMenuRef = React.useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isToolsMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(e.target as Node)) {
        setIsToolsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isToolsMenuOpen]);

  // 4. Privasi Sensor Angka Keuangan (Gen Z Privacy Mode)
  const { brandName, legalName, settings: brandSettings } = useCompanyBranding();
  const primaryBankName =
    brandSettings?.banks?.find((b) => b.isDefaultInvoice || b.isActive)?.bankName || 'Bank Utama';
  const companyWebsiteLabel = brandSettings?.company?.website || 'website perusahaan';
  const [isExportingCommission, setIsExportingCommission] = useState<boolean>(false);
  const [hideFinancials, setHideFinancials] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('armey_privacy_mode') === 'true';
    }
    return false;
  });

  const toggleHideFinancials = () => {
    setHideFinancials((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('armey_privacy_mode', String(next));
        window.dispatchEvent(new CustomEvent('armey_privacy_toggle', { detail: { hideFinancials: next } }));
      }
      return next;
    });
  };

  // 5. Target Omset Bulanan & Perorangan (Tersinkronisasi Realtime dengan Marketing)
  const [revenueConfig, setRevenueConfig] = useState<RevenueTargetConfig>(() => getRevenueTargetConfig());
  const monthlyTargetGoal = revenueConfig.monthlyCompanyTarget;
  const [isEditingTarget, setIsEditingTarget] = useState<boolean>(false);
  const [tempTargetInput, setTempTargetInput] = useState<string>(() => revenueConfig.monthlyCompanyTarget.toString());

  // Modal / State Edit Target Sales Perorangan
  const [editingEmployeeTarget, setEditingEmployeeTarget] = useState<{ id: string; name: string; target: number } | null>(null);
  const [tempEmpTargetInput, setTempEmpTargetInput] = useState<string>('35000000');

  // 6. Voucher Promo Configuration
  const [promoVouchers, setPromoVouchers] = useState<ArmeyVoucher[]>(DEFAULT_OFFICIAL_VOUCHERS);
  const [voucherNotification, setVoucherNotification] = useState<string | null>(null);

  useEffect(() => {
    setPromoVouchers(getStoredVouchers());
    const handleUpdate = () => {
      setPromoVouchers(getStoredVouchers());
    };
    const handleTargetUpdate = () => {
      const cfg = getRevenueTargetConfig();
      setRevenueConfig(cfg);
      setTempTargetInput(cfg.monthlyCompanyTarget.toString());
    };

    window.addEventListener('armey-vouchers-updated', handleUpdate);
    window.addEventListener('armey_target_updated', handleTargetUpdate);
    window.addEventListener('storage', handleTargetUpdate);
    return () => {
      window.removeEventListener('armey-vouchers-updated', handleUpdate);
      window.removeEventListener('armey_target_updated', handleTargetUpdate);
      window.removeEventListener('storage', handleTargetUpdate);
    };
  }, []);

  const handleToggleVoucher = (code: string, currentActive: boolean) => {
    const nextState = !currentActive;
    const updated = toggleVoucherActiveState(code, nextState);
    setPromoVouchers(updated);
    setVoucherNotification(`Voucher ${code} sekarang: ${nextState ? 'AKTIF' : 'NONAKTIF'}`);
    setTimeout(() => setVoucherNotification(null), 3000);
  };

  // Helper Filter Tanggal
  const isDateInFilter = (dateStr?: string) => {
    if (datePreset === 'ALL') return true;
    if (!dateStr) return true;
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return true;
    const today = new Date();

    switch (datePreset) {
      case 'TODAY':
        return dateStr.startsWith(today.toISOString().split('T')[0]);
      case 'THIS_MONTH':
        return date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth();
      case 'LAST_MONTH': {
        const lastMonth = today.getMonth() === 0 ? 11 : today.getMonth() - 1;
        const lastMonthYear = today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear();
        return date.getFullYear() === lastMonthYear && date.getMonth() === lastMonth;
      }
      case 'THIS_YEAR':
        return date.getFullYear() === today.getFullYear();
      case 'CUSTOM':
        return dateStr >= customStartDate && dateStr <= customEndDate;
      default:
        return true;
    }
  };

  // Filter Orders Berdasarkan Periode
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => isDateInFilter(o.orderDate || o.deadline));
  }, [orders, datePreset, customStartDate, customEndDate]);

  // Filter Transaksi Berdasarkan Periode
  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => isDateInFilter(t.date));
  }, [transactions, datePreset, customStartDate, customEndDate]);

  // Metrik Finansial
  const periodOmzet = useMemo(() => {
    return filteredOrders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);
  }, [filteredOrders]);

  const periodCashIncome = useMemo(() => {
    return filteredTransactions
      .filter((t) => t.type === 'INCOME')
      .reduce((sum, t) => sum + (t.amount || 0), 0);
  }, [filteredTransactions]);

  const periodExpenses = useMemo(() => {
    return filteredTransactions
      .filter((t) => t.type === 'EXPENSE')
      .reduce((sum, t) => sum + (t.amount || 0), 0);
  }, [filteredTransactions]);

  // Saldo Kas Bank Riil Terkini (Akumulasi Seluruh Mutasi Buku Kas Bank 100% Sinkron dengan Rekening)
  const bankAccountBalances = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    transactions.forEach((tx) => {
      const amt = tx.amount || 0;
      if (tx.type === 'INCOME') {
        totalIn += amt;
      } else {
        totalOut += amt;
      }
    });
    return {
      totalBalance: totalIn - totalOut,
      totalIncome: totalIn,
      totalExpense: totalOut,
    };
  }, [transactions]);

  // Saldo Kas Likuid Bersih (Net Cash Flow riil periode berjalan: Kas Masuk - Kas Keluar)
  const periodNetCash = useMemo(() => {
    return periodCashIncome - periodExpenses;
  }, [periodCashIncome, periodExpenses]);

  // Net Profit: Omzet dikurangi Total Pengeluaran Riil Transaksi Database
  const periodNetProfit = Math.max(0, periodOmzet - periodExpenses);
  const netProfitMargin = periodOmzet > 0 ? Math.round((periodNetProfit / periodOmzet) * 100) : 0;

  // Piutang Konsumen (Sesuai dengan Order di Periode Ini & Riwayat Piutang Aktif)
  const totalPiutangAmount = useMemo(() => {
    return filteredOrders
      .filter((o) => o.paymentStatus !== 'PAID')
      .reduce((sum, o) => {
        const rem = o.remainingAmount !== undefined ? o.remainingAmount : (o.paymentStatus === 'DP_PAID' ? Math.round((o.totalPrice || 0) * 0.5) : (o.totalPrice || 0));
        return sum + Math.max(0, rem);
      }, 0);
  }, [filteredOrders]);

  // Pesanan Berjalan
  const activeRunningOrders = useMemo(() => {
    return filteredOrders.filter((o) => o.productionStatus !== 'COMPLETED');
  }, [filteredOrders]);

  // Pesanan Urgent (Deadline Hari Ini / Lewat)
  const overdueOrUrgentOrders = useMemo(() => {
    return filteredOrders.filter((o) => {
      if (o.productionStatus === 'COMPLETED') return false;
      return o.deadline && o.deadline <= TODAY_STR;
    });
  }, [filteredOrders]);

  // Pesanan Siap Tagih Pelunasan (QC Beres atau Siap Kirim)
  const readyToCollectOrders = useMemo(() => {
    return filteredOrders.filter((o) => 
      o.paymentStatus !== 'PAID' && 
      (o.productionStatus === 'WAITING_FINAL_PAYMENT' || o.productionStatus === 'QC_PACKING' || o.productionStatus === 'WAITING_SHIPPING')
    );
  }, [filteredOrders]);

  // 7 Divisi Pipeline Counts
  const divisionCounts = useMemo(() => {
    return {
      marketing: orders.filter((o) => o.productionStatus === 'WAITING_DP').length,
      desain: orders.filter((o) => ['WAITING_DESIGN', 'WAITING_APPROVAL'].includes(o.productionStatus)).length,
      purchasing: orders.filter((o) => o.productionStatus === 'WAITING_PURCHASING').length,
      cutting: orders.filter((o) => o.productionStatus === 'CUTTING').length,
      application: orders.filter((o) => o.productionStatus === 'APPLICATION').length,
      sewing: orders.filter((o) => o.productionStatus === 'SEWING').length,
      qcShipping: orders.filter((o) => ['QC_PACKING', 'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING'].includes(o.productionStatus)).length,
    };
  }, [orders]);

  // Performa Marketing & Leaderboard (Hanya Staf Resmi & Bebas Duplikasi)
  const marketingPerformance = useMemo(() => {
    const mktMap: { [name: string]: { id: string; name: string; target: number; sales: number; ordersCount: number; phone: string } } = {};

    const official = getOfficialEmployees();
    const salesEmps = official.filter((e) => e.division === 'marketing' || e.division === 'digital_marketing' || e.division === 'owner');
    const validSalesList = salesEmps.length > 0 ? salesEmps : official;

    validSalesList.forEach((e) => {
      // Abaikan jika ada nama dummy Siti
      if (e.fullName.toLowerCase().includes('siti')) return;

      const configuredTarget = revenueConfig.individualTargets[e.id] ?? revenueConfig.individualTargets[e.fullName] ?? (e.division === 'owner' ? 100000000 : 35000000);
      mktMap[e.fullName] = {
        id: e.id,
        name: e.fullName,
        target: configuredTarget,
        sales: 0,
        ordersCount: 0,
        phone: e.phone || (e.division === 'marketing' ? '08123456789' : '081122334455'),
      };
    });

    filteredOrders.forEach((o) => {
      const rawRepName = (o.salesPerson || '').trim();
      // Bersihkan dan eliminasi order dummy Siti bawaan
      if (rawRepName.toLowerCase().includes('siti') || (o.customerName && o.customerName.toLowerCase().includes('siti'))) {
        return;
      }

      // Normalisasi & pencocokan pintar terhadap akun karyawan resmi (misal 'Rapi Adriansyah, S.Sos (Marketing)' -> 'Rapi Adriansyah, S.Sos')
      const matchedEmp = validSalesList.find((e) => {
        const cleanEmp = e.fullName.toLowerCase().replace(/[^a-z0-9]/g, '');
        const cleanRaw = rawRepName.toLowerCase().replace(/[^a-z0-9]/g, '');
        return cleanRaw.includes(cleanEmp) || cleanEmp.includes(cleanRaw) || (cleanRaw.includes('rapi') && cleanEmp.includes('rapi'));
      });

      const targetKey = matchedEmp ? matchedEmp.fullName : rawRepName;
      if (!targetKey) return;

      if (!mktMap[targetKey]) {
        // Jangan buat entri jika nama mengandung dummy
        if (targetKey.toLowerCase().includes('siti')) return;
        mktMap[targetKey] = {
          id: `mkt-${targetKey}`,
          name: targetKey,
          target: revenueConfig.individualTargets[targetKey] || 35000000,
          sales: 0,
          ordersCount: 0,
          phone: '08123456789',
        };
      }
      mktMap[targetKey].sales += (o.totalPrice || 0);
      mktMap[targetKey].ordersCount += 1;
    });

    return Object.values(mktMap).sort((a, b) => b.sales - a.sales);
  }, [filteredOrders, revenueConfig]);

  // ==========================================
  // FITUR: ESTIMASI & REKAP KOMISI SALES OWNER
  // ==========================================
  const [commissionYear, setCommissionYear] = useState<number>(() => new Date().getFullYear());
  const [commissionMonth, setCommissionMonth] = useState<number>(() => new Date().getMonth() + 1);
  const [commissionSalesFilter, setCommissionSalesFilter] = useState<string>('ALL');
  const [commissionSearch, setCommissionSearch] = useState<string>('');

  const MONTH_NAMES = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const salesTeamList = useMemo(() => {
    const official = getOfficialEmployees();
    const salesPersonsInOrders = (orders || []).map((o) => (o.salesPerson || o.createdBy || '').trim()).filter(Boolean);

    const relevant = official.filter((e) => {
      const isSalesDiv = e.division === 'marketing' || e.division === 'digital_marketing' || e.division === 'owner';
      const hasClosed = salesPersonsInOrders.some((sp) => isSalesPersonMatch(sp, e.fullName));
      return isSalesDiv || hasClosed;
    });

    const targetList = relevant.length > 0 ? relevant : official.filter(e => e.division === 'marketing' || e.division === 'owner');

    const extraPersonnel: Array<{ id: string; name: string }> = [];
    salesPersonsInOrders.forEach((sp) => {
      const isAlreadyIncluded = targetList.some(e => isSalesPersonMatch(sp, e.fullName)) || extraPersonnel.some(x => isSalesPersonMatch(sp, x.name));
      if (!isAlreadyIncluded) {
        extraPersonnel.push({
          id: `sp-${sp.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
          name: sp,
        });
      }
    });

    return [
      ...targetList.map(e => ({ id: e.id, name: e.fullName })),
      ...extraPersonnel
    ];
  }, [orders]);

  const commissionAnalysis = useMemo(() => {
    const configs = getStoredHppConfigs();

    // 1. Filter orders berdasarkan Tahun & Bulan
    const filtered = (orders || []).filter((o) => {
      if (!o.totalPrice || o.totalPrice <= 0) return false;
      const orderDateStr = (o.orderDate || o.deadline || '').split('T')[0];
      if (!orderDateStr) return true;

      const [yStr, mStr] = orderDateStr.split('-');
      const y = parseInt(yStr, 10);
      const m = parseInt(mStr, 10);

      if (commissionYear && y !== commissionYear) return false;
      if (commissionMonth !== 0 && m !== commissionMonth) return false;

      // Filter Sales Person
      if (commissionSalesFilter !== 'ALL') {
        const sp = (o.salesPerson || o.createdBy || '').toLowerCase();
        const targetSp = commissionSalesFilter.toLowerCase();
        if (!sp.includes(targetSp) && !targetSp.includes(sp)) return false;
      }

      // Filter Search
      if (commissionSearch.trim()) {
        const q = commissionSearch.toLowerCase();
        const matchSpk = (o.spkNumber || o.id || '').toLowerCase().includes(q);
        const matchCustomer = (o.customerName || '').toLowerCase().includes(q);
        const matchSales = (o.salesPerson || '').toLowerCase().includes(q);
        const matchProduct = (o.productType || '').toLowerCase().includes(q);
        if (!matchSpk && !matchCustomer && !matchSales && !matchProduct) return false;
      }

      return true;
    });

    // 2. Kalkulasi komisi per order
    let totalRevenue = 0;
    let totalCommission = 0;
    let readyToPayCommission = 0;
    let pendingCommission = 0;

    const list = filtered.map((o) => {
      const { effectiveHpp: estHpp, marginPercent, commissionPercent, commissionAmount } = resolveOrderHppAndMargin(o, transactions, configs);
      const totalPrice = o.totalPrice || o.pricing?.totalPrice || 0;

      const isPaidFull = o.paymentStatus === 'PAID' || o.productionStatus === 'COMPLETED';
      const isDpPaid = o.paymentStatus === 'DP_PAID' || o.productionStatus !== 'WAITING_DP';

      const payoutStatus = isPaidFull 
        ? 'READY' 
        : isDpPaid 
        ? 'PENDING_FINAL_PAYMENT' 
        : 'WAITING_DP';

      totalRevenue += totalPrice;
      totalCommission += commissionAmount;
      if (isPaidFull) {
        readyToPayCommission += commissionAmount;
      } else {
        pendingCommission += commissionAmount;
      }

      return {
        order: o,
        orderId: o.id,
        spkNumber: o.spkNumber || o.id,
        orderDate: (o.orderDate || o.deadline || '-').split('T')[0],
        customerName: o.customerName || 'Konsumen',
        salesPerson: o.salesPerson || o.createdBy || 'Sales ARMEY',
        productType: o.productType || 'Custom Apparel',
        totalQty: o.totalQty || 1,
        totalRevenue: totalPrice,
        estimatedHpp: estHpp,
        marginPercent,
        commissionPercent,
        commissionAmount,
        payoutStatus,
        paymentStatus: o.paymentStatus || 'UNPAID',
        productionStatus: o.productionStatus || 'PENDING'
      };
    });

    return {
      list,
      totalOrders: list.length,
      totalRevenue,
      totalCommission,
      readyToPayCommission,
      pendingCommission
    };
  }, [orders, transactions, commissionYear, commissionMonth, commissionSalesFilter, commissionSearch]);

  // Ekspor Rekapitulasi Komisi Sales ke Format Excel (.xlsx) Sesuai Filter Aktif
  const handleExportCommissionExcel = async () => {
    if (commissionAnalysis.list.length === 0) {
      alert('Tidak ada data komisi yang sesuai dengan filter saat ini untuk diekspor.');
      return;
    }

    setIsExportingCommission(true);
    try {
      const XLSX = await import('xlsx');
      const wb = XLSX.utils.book_new();

      const monthLabel = commissionMonth === 0 ? 'Semua Bulan (Akumulasi Tahunan)' : `Bulan ${commissionMonth} - ${MONTH_NAMES[commissionMonth - 1]}`;
      const salesLabel = commissionSalesFilter === 'ALL' ? 'Semua Tim Sales' : commissionSalesFilter;
      const searchLabel = commissionSearch.trim() || 'Semua Data / Tanpa Kata Kunci';

      const exportTimeStr = new Date().toLocaleString('id-ID', {
        dateStyle: 'full',
        timeStyle: 'medium'
      });

      const totalQty = commissionAnalysis.list.reduce((sum, item) => sum + (item.totalQty || 0), 0);
      const totalHpp = commissionAnalysis.list.reduce((sum, item) => sum + (item.estimatedHpp || 0), 0);
      const avgMargin = commissionAnalysis.list.length > 0
        ? Math.round(commissionAnalysis.list.reduce((sum, item) => sum + item.marginPercent, 0) / commissionAnalysis.list.length)
        : 0;

      const wsData: (string | number)[][] = [
        [`REKAPITULASI KOMISI TIM PENJUALAN (SALES) - ${brandName.toUpperCase()}`],
        [`Entitas Legal: ${legalName}`],
        [`Waktu Unduh: ${exportTimeStr} WIB`],
        [`Filter Periode: ${monthLabel} ${commissionYear}`],
        [`Filter Personel: ${salesLabel}`],
        [`Filter Kata Kunci / SPK: ${searchLabel}`],
        [`Total Data Ditemukan: ${commissionAnalysis.list.length} Pesanan SPK`],
        [],
        ['RINGKASAN METRIK KOMISI'],
        ['Total Estimasi Komisi (Rp)', commissionAnalysis.totalCommission],
        ['Komisi Siap Cair (Lunas 100%) (Rp)', commissionAnalysis.readyToPayCommission],
        ['Komisi Pending Pelunasan (Rp)', commissionAnalysis.pendingCommission],
        ['Basis Omzet Terhitung (Rp)', commissionAnalysis.totalRevenue],
        ['Total HPP Riil Terhitung (Rp)', totalHpp],
        ['Total Kuantitas Pakaian (Pcs)', totalQty],
        ['Rata-rata Margin Profit (%)', `${avgMargin}%`],
        [],
        [
          'No.',
          'No. SPK',
          'Tanggal Order',
          'Sales Person (Closing Agent)',
          'Pelanggan / Konsumen',
          'Instansi / Komunitas',
          'Produk Pakaian',
          'Kuantitas (Pcs)',
          'Nilai Omzet (Rp)',
          'HPP Riil (Rp)',
          'Margin Profit (%)',
          'Rate Komisi (%)',
          'Nilai Komisi (Rp)',
          'Status Pencairan',
          'Status Pembayaran Order',
          'Status Pengerjaan Produksi'
        ]
      ];

      commissionAnalysis.list.forEach((item, idx) => {
        const org = (item.order && item.order.organization) ? item.order.organization : '-';
        const statusPencairanText = item.payoutStatus === 'READY'
          ? 'Siap Cair (Lunas 100%)'
          : 'Pending Pelunasan (Menunggu Lunas)';

        const paymentStatusIndo = item.paymentStatus === 'PAID'
          ? 'Lunas (100%)'
          : item.paymentStatus === 'DP_PAID'
          ? 'DP Terbayar'
          : 'Belum Bayar';

        wsData.push([
          idx + 1,
          item.spkNumber,
          item.orderDate,
          item.salesPerson,
          item.customerName,
          org,
          item.productType,
          item.totalQty,
          item.totalRevenue,
          item.estimatedHpp,
          item.marginPercent,
          item.commissionPercent,
          item.commissionAmount,
          statusPencairanText,
          paymentStatusIndo,
          item.productionStatus
        ]);
      });

      // Baris Ringkasan Total di Bawah Tabel
      wsData.push([]);
      wsData.push([
        'TOTAL KESELURUHAN',
        '',
        '',
        '',
        '',
        '',
        '',
        totalQty,
        commissionAnalysis.totalRevenue,
        totalHpp,
        `${avgMargin}%`,
        '',
        commissionAnalysis.totalCommission,
        `Siap Cair: ${formatRupiah(commissionAnalysis.readyToPayCommission)} | Pending: ${formatRupiah(commissionAnalysis.pendingCommission)}`,
        '',
        ''
      ]);

      const ws = XLSX.utils.aoa_to_sheet(wsData);

      ws['!cols'] = [
        { wch: 6 },
        { wch: 24 },
        { wch: 15 },
        { wch: 30 },
        { wch: 25 },
        { wch: 25 },
        { wch: 30 },
        { wch: 14 },
        { wch: 20 },
        { wch: 18 },
        { wch: 16 },
        { wch: 15 },
        { wch: 20 },
        { wch: 28 },
        { wch: 20 },
        { wch: 22 }
      ];

      XLSX.utils.book_append_sheet(wb, ws, 'REKAP_KOMISI_SALES');

      const safeMonth = commissionMonth === 0 ? 'Semua-Bulan' : `Bulan-${commissionMonth}-${MONTH_NAMES[commissionMonth - 1]}`;
      const safeSales = commissionSalesFilter === 'ALL' ? 'Semua-Sales' : commissionSalesFilter.replace(/[^a-zA-Z0-9]/g, '_');
      const safeBrand = (brandName || 'ARMEY').replace(/[^a-zA-Z0-9]/g, '_');
      const todayDate = new Date().toISOString().split('T')[0];

      const fileName = `REKAP_KOMISI_${safeBrand}_${safeMonth}_${commissionYear}_${safeSales}_${todayDate}.xlsx`;

      XLSX.writeFile(wb, fileName);
    } catch (err: any) {
      console.error('Gagal mengekspor data komisi ke Excel:', err);
      alert('Terjadi kesalahan saat membuat berkas Excel: ' + (err?.message || err));
    } finally {
      setIsExportingCommission(false);
    }
  };

  const targetAchievementRate = Math.min(100, Math.round((periodOmzet / monthlyTargetGoal) * 100));

  // Filter Pesanan
  const displayOrders = useMemo(() => {
    return orders.filter((ord) => {
      // 1. Filter Pencarian
      if (orderSearch.trim()) {
        const q = orderSearch.toLowerCase();
        const matchSpk = ord.id.toLowerCase().includes(q);
        const matchCust = ord.customerName.toLowerCase().includes(q);
        const matchProd = (ord.productType || '').toLowerCase().includes(q);
        const matchPhone = (ord.customerPhone || '').includes(q);
        if (!matchSpk && !matchCust && !matchProd && !matchPhone) return false;
      }

      // 2. Filter Status Order
      if (orderStatusFilter === 'URGENT') {
        const isOverdue = ord.deadline <= TODAY_STR && ord.productionStatus !== 'COMPLETED';
        const isWaitDp = ord.productionStatus === 'WAITING_DP' || ord.paymentStatus === 'UNPAID';
        if (!isOverdue && !isWaitDp) return false;
      }
      if (orderStatusFilter === 'PRODUCTION') {
        if (!['WAITING_PURCHASING', 'CUTTING', 'APPLICATION', 'SEWING'].includes(ord.productionStatus)) return false;
      }
      if (orderStatusFilter === 'WAITING_PAYMENT') {
        if (ord.productionStatus !== 'WAITING_FINAL_PAYMENT' && ord.paymentStatus !== 'UNPAID') return false;
      }
      if (orderStatusFilter === 'COMPLETED') {
        if (ord.productionStatus !== 'COMPLETED') return false;
      }

      // 3. Filter Pipeline Divisi
      if (divisionFilter === 'MARKETING' && ord.productionStatus !== 'WAITING_DP') return false;
      if (divisionFilter === 'DESAIN' && !['WAITING_DESIGN', 'WAITING_APPROVAL'].includes(ord.productionStatus)) return false;
      if (divisionFilter === 'PURCHASING' && ord.productionStatus !== 'WAITING_PURCHASING') return false;
      if (divisionFilter === 'CUTTING' && ord.productionStatus !== 'CUTTING') return false;
      if (divisionFilter === 'APPLICATION' && ord.productionStatus !== 'APPLICATION') return false;
      if (divisionFilter === 'SEWING' && ord.productionStatus !== 'SEWING') return false;
      if (divisionFilter === 'QC_SHIPPING' && !['QC_PACKING', 'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING'].includes(ord.productionStatus)) return false;

      return true;
    });
  }, [orders, orderSearch, orderStatusFilter, divisionFilter]);

  // Pagination State untuk Tabel Pesanan Owner (Max 10 baris per halaman)
  const [orderPage, setOrderPage] = useState<number>(1);
  const [orderPageSize, setOrderPageSize] = useState<number>(10);

  useEffect(() => {
    setOrderPage(1);
  }, [orderSearch, orderStatusFilter, divisionFilter]);

  const paginatedDisplayOrders = useMemo(() => {
    if (orderPageSize >= 999999) return displayOrders;
    const start = (orderPage - 1) * orderPageSize;
    return displayOrders.slice(start, start + orderPageSize);
  }, [displayOrders, orderPage, orderPageSize]);

  // Format Tanggal Deadline Rapi (Mencegah teks terpotong / berantakan)
  const formatTableDeadline = (dateStr?: string) => {
    if (!dateStr || dateStr === '-') return '-';
    try {
      const parts = dateStr.trim().split('-');
      if (parts.length === 3) {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        const mIdx = parseInt(parts[1], 10) - 1;
        const day = parts[2];
        const year = parts[0];
        if (mIdx >= 0 && mIdx < 12) {
          return `${day} ${months[mIdx]} ${year}`;
        }
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  // WhatsApp Tagihan / Notifikasi
  const handleSendWa = (order: MockOrder, type: 'DP' | 'PELUNASAN') => {
    const remaining = Math.round((order.totalPrice || 0) * 0.5);
    const amountStr = formatRupiah(remaining);
    let msg = `Halo Kak ${order.customerName},\n\n`;
    if (type === 'DP') {
      msg += `Salam hangat dari *${brandName}*! Rencana pesanan Anda (*${order.id}* - ${order.productType} sebanyak ${order.totalQty} pcs) telah selesai kami validasi.\n\n`;
      msg += `Mohon konfirmasi pembayaran DP 50% sebesar *${amountStr}* agar tim desain & meja potong kami dapat langsung memulai produksi.\n\n`;
    } else {
      msg += `Kabar gembira! Pesanan seragam Anda (*${order.id}* - ${order.productType} sebanyak ${order.totalQty} pcs) telah lolos Quality Control dan selesai dipacking rapi!\n\n`;
      msg += `Total pelunasan sebesar *${amountStr}*. Mohon konfirmasi pelunasan agar paket dapat segera diserahkan ke ekspedisi / diambil langsung ke workshop.\n\n`;
    }
    msg += `Terima kasih atas kepercayaan Kakak bermitra dengan ${brandName}! 🙏✨`;
    const waLink = createWhatsAppDirectLink(order.customerPhone || brandSettings?.company?.whatsapp || '628122000001', msg);
    window.open(waLink, '_blank');
  };

  // Label Periode
  const periodLabel = useMemo(() => {
    const now = new Date();
    const currentMonthName = now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthName = lastMonthDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const todayFormatted = now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

    switch (datePreset) {
      case 'TODAY': return `Hari Ini (${todayFormatted})`;
      case 'THIS_MONTH': return currentMonthName;
      case 'LAST_MONTH': return lastMonthName;
      case 'THIS_YEAR': return `Tahun ${now.getFullYear()}`;
      case 'CUSTOM': return `${customStartDate} s/d ${customEndDate}`;
      case 'ALL': default: return 'Semua Waktu';
    }
  }, [datePreset, customStartDate, customEndDate]);

  // =========================================================================
  // KOMPONEN TAMPILAN NOMINAL ANGKA ESTETIK & SESUAI TEMA (PLUS JAKARTA SANS)
  // Proporsional, tidak terlalu besar & tidak terlalu tebal (Clean FinTech Style)
  // =========================================================================
  const MoneyDisplay = ({
    amount,
    size = 'lg',
    color = 'text-slate-900',
    prefixColor = 'text-slate-400',
    className = '',
  }: {
    amount: number;
    size?: '2xl' | 'xl' | 'lg' | 'md' | 'sm' | 'xs';
    color?: string;
    prefixColor?: string;
    className?: string;
  }) => {
    if (hideFinancials) {
      return (
        <span className={`inline-flex items-center font-bold tracking-widest text-slate-400 select-none ${className}`}>
          Rp ••••••••
        </span>
      );
    }
    const formatted = formatRupiah(amount || 0);
    // Bersihkan karakter non-breaking space (\u00A0) dari Intl.NumberFormat IDR
    const clean = formatted.replace(/\u00A0/g, ' ').trim();
    const match = clean.match(/^(Rp\.?)\s*(.*)$/i);
    const prefix = match ? match[1] : 'Rp';
    const number = match ? match[2] : clean.replace(/^Rp\.?\s*/i, '');

    const sizeStyles = {
      '2xl': {
        container: 'text-xl sm:text-2xl font-bold tracking-tight',
        prefix: 'text-xs font-semibold mr-1.5',
      },
      'xl': {
        container: 'text-lg sm:text-xl font-bold tracking-tight',
        prefix: 'text-xs font-medium mr-1',
      },
      'lg': {
        container: 'text-base sm:text-lg font-bold tracking-tight',
        prefix: 'text-[11px] font-medium mr-1',
      },
      'md': {
        container: 'text-xs sm:text-sm font-bold tracking-tight',
        prefix: 'text-[10px] font-medium mr-1',
      },
      'sm': {
        container: 'text-xs font-semibold tracking-tight',
        prefix: 'text-[10px] mr-0.5',
      },
      'xs': {
        container: 'text-[11px] font-medium tracking-tight',
        prefix: 'text-[9px] mr-0.5',
      },
    };

    const s = sizeStyles[size] || sizeStyles['lg'];

    return (
      <span className={`inline-flex items-baseline font-sans tracking-tight tabular-nums ${color} ${className}`}>
        <span className={`${s.prefix} ${prefixColor} select-none`}>{prefix}</span>
        <span className={`${s.container}`}>{number}</span>
      </span>
    );
  };

  // Ringkasan Horisontal Eksekutif: Target Omset & Action Radar Kritis
  const renderExecutiveRadarStrip = () => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
      {/* 1. TARGET OMSET BULANAN */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs mb-2">
          <div className="flex items-center gap-2 font-bold text-slate-800">
            <Target className="h-4 w-4 text-purple-700" />
            <span>Target Omset Bulan Ini</span>
          </div>
          <button
            onClick={() => {
              if (isEditingTarget) {
                const parsed = parseInt(tempTargetInput, 10);
                if (!isNaN(parsed) && parsed > 0) {
                  const updated = setCompanyMonthlyTarget(parsed);
                  setRevenueConfig(updated);
                }
                setIsEditingTarget(false);
              } else {
                setTempTargetInput(monthlyTargetGoal.toString());
                setIsEditingTarget(true);
              }
            }}
            className="text-[11px] text-purple-700 hover:text-purple-900 font-bold underline cursor-pointer"
          >
            {isEditingTarget ? 'Simpan' : 'Edit Target'}
          </button>
        </div>

        {isEditingTarget ? (
          <div className="space-y-2 py-1">
            <input
              type="number"
              value={tempTargetInput}
              onChange={(e) => setTempTargetInput(e.target.value)}
              className="w-full rounded-xl border border-purple-500 bg-white px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none"
              placeholder="Masukkan target omset..."
            />
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">
                {targetAchievementRate}%
              </span>
              <div className="text-right">
                <MoneyDisplay amount={periodOmzet} size="sm" color="text-slate-700" />
              </div>
            </div>
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-purple-600 via-indigo-600 to-emerald-500 transition-all duration-700"
                style={{ width: `${targetAchievementRate}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="flex items-center gap-1">
                Target: <MoneyDisplay amount={monthlyTargetGoal} size="xs" color="text-slate-600" />
              </span>
              <span className="flex items-center gap-1">
                Sisa: <MoneyDisplay amount={Math.max(0, monthlyTargetGoal - periodOmzet)} size="xs" color="text-amber-700" prefixColor="text-amber-500" />
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 2. ACTION RADAR KRITIS */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
            Action Radar Kritis
          </span>
          <span className="rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold px-2.5 py-0.5 tabular-nums">
            {overdueOrUrgentOrders.length + readyToCollectOrders.length} Perhatian
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {/* Alert Deadline */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('ORDERS');
              setOrderStatusFilter('URGENT');
            }}
            className="p-3 rounded-xl bg-slate-50 hover:bg-rose-50/50 border border-slate-200 hover:border-rose-200 text-left transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-rose-500 shrink-0" />
              <span className="font-bold text-slate-900 group-hover:text-rose-700">
                <span className="tabular-nums font-bold text-rose-700 mr-1">{overdueOrUrgentOrders.length}</span> SPK Deadline
              </span>
            </div>
            <p className="text-[11px] text-slate-500 group-hover:text-rose-600 mt-1 line-clamp-1">
              Prioritas meja potong & jahit
            </p>
          </button>

          {/* Alert Pelunasan */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('ORDERS');
              setOrderStatusFilter('WAITING_PAYMENT');
            }}
            className="p-3 rounded-xl bg-slate-50 hover:bg-emerald-50/50 border border-slate-200 hover:border-emerald-200 text-left transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-emerald-600 shrink-0" />
              <span className="font-bold text-slate-900 group-hover:text-emerald-700">
                <span className="tabular-nums font-bold text-emerald-700 mr-1">{readyToCollectOrders.length}</span> Siap Tagih
              </span>
            </div>
            <p className="text-[11px] text-slate-500 group-hover:text-emerald-600 mt-1 line-clamp-1">
              Koleksi pelunasan via WhatsApp
            </p>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative space-y-4 animate-fade-in font-sans text-slate-800 selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* ========================================================================= */}
      {/* 1. EXECUTIVE BANNER (Ringkas, Simpel & Profesional)                       */}
      {/* ========================================================================= */}
      <div className="relative rounded-2xl bg-white border border-slate-200/90 px-5 py-4 md:px-6 md:py-5 text-slate-900 shadow-xs transition-all">
        <div className="relative z-20 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          {/* Kiri: Identitas & Judul Ringkasan */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="h-11 w-11 rounded-xl bg-[#0f294a] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Crown className="h-5 w-5 text-amber-400" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Data Real-Time
                </span>
                <span className="text-xs font-medium text-slate-500">
                  &bull; {periodLabel}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                  Ringkasan Eksekutif
                </h1>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 uppercase tracking-wide">
                  {brandName}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 truncate max-w-xl">
                Pantauan ringkas aktivitas produksi, arus kas, margin laba, dan progres pesanan aktif.
              </p>
            </div>
          </div>

          {/* Kanan: Filter Periode + Privasi + Aksi Utama & Menu Alat */}
          <div className="flex flex-wrap items-center gap-2 xl:justify-end shrink-0">
            {/* Filter Periode (Desktop) */}
            <div className="hidden md:flex items-center bg-slate-100 border border-slate-200/80 rounded-xl p-0.5 gap-0.5 text-xs">
              {(['TODAY', 'THIS_MONTH', 'LAST_MONTH', 'THIS_YEAR', 'ALL'] as DateFilterPreset[]).map((preset) => {
                const labels: Record<DateFilterPreset, string> = {
                  TODAY: 'Hari Ini',
                  THIS_MONTH: 'Bulan Ini',
                  LAST_MONTH: 'Bulan Lalu',
                  THIS_YEAR: 'Tahun Ini',
                  ALL: 'Semua',
                  CUSTOM: 'Kustom'
                };
                const active = datePreset === preset;
                return (
                  <button
                    key={preset}
                    onClick={() => setDatePreset(preset)}
                    className={`px-2.5 py-1.5 rounded-lg font-semibold text-xs transition-all cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {labels[preset]}
                  </button>
                );
              })}
            </div>

            {/* Tombol Privasi Nominal */}
            <button
              type="button"
              onClick={toggleHideFinancials}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer active:scale-95 ${
                hideFinancials
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
              }`}
              title={hideFinancials ? 'Tampilkan angka keuangan' : 'Sembunyikan angka keuangan'}
            >
              {hideFinancials ? <EyeOff className="h-3.5 w-3.5 text-amber-600" /> : <Eye className="h-3.5 w-3.5 text-slate-500" />}
              <span>{hideFinancials ? 'Tampilkan' : 'Sembunyikan'}</span>
            </button>

            {/* Aksi Utama: Kalkulator HPP */}
            {onOpenHppPricing && (
              <button
                type="button"
                onClick={onOpenHppPricing}
                className="flex items-center gap-1.5 rounded-xl bg-[#0f294a] hover:bg-[#173b69] text-white font-semibold px-3 py-1.5 text-xs transition-all shadow-2xs active:scale-95 cursor-pointer"
                title="Kalkulator HPP, simulasi margin & laporan komisi sales"
              >
                <Calculator className="h-3.5 w-3.5 text-amber-400" />
                <span>Kalkulator HPP</span>
              </button>
            )}

            {/* Dropdown Alat Lainnya (Menggantikan banyak tombol menumpuk) */}
            <div className="relative" ref={toolsMenuRef}>
              <button
                type="button"
                onClick={() => setIsToolsMenuOpen((prev) => !prev)}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  isToolsMenuOpen
                    ? 'bg-slate-100 border-slate-300 text-slate-900'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                }`}
                title="Pintasan alat manajemen & cadangan data"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
                <span>Alat</span>
                <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${isToolsMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {isToolsMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white border border-slate-200 shadow-xl py-1.5 z-50 text-xs">
                  {onOpenMasterData && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsToolsMenuOpen(false);
                        onOpenMasterData();
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 font-medium cursor-pointer"
                    >
                      <Layers className="h-3.5 w-3.5 text-slate-500" />
                      <span>Master Data &amp; HPP</span>
                    </button>
                  )}

                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsToolsMenuOpen(false);
                        onNavigateTab('marketing_canvassing');
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 font-medium cursor-pointer"
                    >
                      <Compass className="h-3.5 w-3.5 text-slate-500" />
                      <span>Peta Prospek Lapangan</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setIsToolsMenuOpen(false);
                      if (onNavigateTab) {
                        onNavigateTab('web_analytics');
                      } else {
                        setActiveTab('WEB_TRAFFIC');
                      }
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 font-medium cursor-pointer"
                    title={`Pantau pengunjung ${companyWebsiteLabel}`}
                  >
                    <Globe className="h-3.5 w-3.5 text-blue-600" />
                    <span>Statistik Pengunjung Web</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsToolsMenuOpen(false);
                      setIsSigModalOpen(true);
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 font-medium cursor-pointer"
                  >
                    <PenTool className="h-3.5 w-3.5 text-slate-500" />
                    <span>Tanda Tangan Digital</span>
                  </button>

                  <div className="my-1 border-t border-slate-100" />

                  <a
                    href="/api/backup?token=ARMEY_OWNER_SECURE_KEY_2026"
                    download
                    onClick={() => setIsToolsMenuOpen(false)}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 hover:bg-emerald-50 text-emerald-700 font-semibold cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Unduh Cadangan Data (JSON)</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile-Friendly Period Selector Bar (Khusus Layar HP / Smartphone) */}
      <div className="md:hidden flex items-center justify-between gap-1 overflow-x-auto p-1.5 rounded-2xl bg-slate-900 border border-slate-800 shadow-sm text-xs">
        <span className="text-[10px] font-bold text-slate-400 pl-2 shrink-0">Periode:</span>
        <div className="flex items-center gap-1 shrink-0">
          {(['TODAY', 'THIS_MONTH', 'LAST_MONTH', 'THIS_YEAR', 'ALL'] as DateFilterPreset[]).map((preset) => {
            const labels: Record<DateFilterPreset, string> = {
              TODAY: 'Hari Ini',
              THIS_MONTH: 'Bulan Ini',
              LAST_MONTH: 'Bulan Lalu',
              THIS_YEAR: 'Tahun Ini',
              ALL: 'Semua',
              CUSTOM: 'Kustom'
            };
            const active = datePreset === preset;
            return (
              <button
                key={preset}
                onClick={() => setDatePreset(preset)}
                className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white shadow-xs font-black'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                {labels[preset]}
              </button>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. 4 KARTU METRIK UTAMA (RAPI, SEIMBANG & 100% BAHASA INDONESIA)          */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        
        {/* KARTU 1: LABA BERSIH RIIL */}
        <div className="relative overflow-hidden rounded-2xl bg-white border border-emerald-200/80 p-5 shadow-2xs hover:shadow-xs hover:border-emerald-300 transition-all duration-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-emerald-800 flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">
                  <Wallet className="h-3.5 w-3.5" />
                </span>
                <span>Laba Bersih Riil</span>
              </span>
              <span className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold px-2.5 py-0.5 tabular-nums shrink-0">
                Margin {netProfitMargin}%
              </span>
            </div>
            <div className="mt-3.5">
              <MoneyDisplay
                amount={periodNetProfit}
                size="lg"
                color="text-slate-900"
                prefixColor="text-emerald-600/70"
              />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 mt-3 pt-2.5 border-t border-slate-100">
            Bersih setelah HPP produksi & biaya operasional
          </p>
          <div className="absolute bottom-0 inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent opacity-70" />
        </div>

        {/* KARTU 2: TOTAL OMZET KOTOR */}
        <div className="relative overflow-hidden rounded-2xl bg-white border border-blue-200/80 p-5 shadow-2xs hover:shadow-xs hover:border-blue-300 transition-all duration-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-blue-900 flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-100">
                  <TrendingUp className="h-3.5 w-3.5" />
                </span>
                <span>Total Omzet Kotor</span>
              </span>
              <span className="rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-semibold px-2.5 py-0.5 tabular-nums shrink-0">
                {filteredOrders.length} Pesanan
              </span>
            </div>
            <div className="mt-3.5">
              <MoneyDisplay
                amount={periodOmzet}
                size="lg"
                color="text-slate-900"
                prefixColor="text-blue-600/70"
              />
            </div>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 mt-3 pt-2.5 border-t border-slate-100">
            <span className="flex items-center gap-1">
              Target: <MoneyDisplay amount={monthlyTargetGoal} size="xs" color="text-slate-700" />
            </span>
            <span className="text-blue-700 font-bold bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full tabular-nums">
              {targetAchievementRate}%
            </span>
          </div>
          <div className="absolute bottom-0 inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-blue-400 to-transparent opacity-70" />
        </div>

        {/* KARTU 3: SALDO KAS BERSIH */}
        <div className="relative overflow-hidden rounded-2xl bg-white border border-teal-200/80 p-5 shadow-2xs hover:shadow-xs hover:border-teal-300 transition-all duration-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-teal-800 flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-teal-50 text-teal-700 border border-teal-100">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </span>
                <span>Saldo Kas Bersih</span>
              </span>
              <span className="rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-[11px] font-semibold px-2.5 py-0.5 shrink-0">
                Kas {primaryBankName}
              </span>
            </div>
            <div className="mt-3.5">
              <MoneyDisplay
                amount={bankAccountBalances.totalBalance}
                size="lg"
                color="text-slate-900"
                prefixColor="text-teal-600/70"
              />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 mt-3 pt-2.5 border-t border-slate-100">
            <span className="truncate">
              Masuk: <strong className="text-emerald-600 tabular-nums">{hideFinancials ? '••••' : `+${formatRupiah(bankAccountBalances.totalIncome)}`}</strong>
            </span>
            <span className="truncate">
              Keluar: <strong className="text-rose-500 tabular-nums">{hideFinancials ? '••••' : `-${formatRupiah(bankAccountBalances.totalExpense)}`}</strong>
            </span>
          </div>
          <div className="absolute bottom-0 inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-teal-400 to-transparent opacity-70" />
        </div>

        {/* KARTU 4: PIUTANG / SISA TAGIHAN */}
        <div className="relative overflow-hidden rounded-2xl bg-white border border-amber-200/80 p-5 shadow-2xs hover:shadow-xs hover:border-amber-300 transition-all duration-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-800 flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-100">
                  <Receipt className="h-3.5 w-3.5" />
                </span>
                <span>Piutang Konsumen</span>
              </span>
              <span className="rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold px-2.5 py-0.5 tabular-nums shrink-0">
                {readyToCollectOrders.length} Siap Tagih
              </span>
            </div>
            <div className="mt-3.5">
              <MoneyDisplay
                amount={totalPiutangAmount}
                size="lg"
                color="text-slate-900"
                prefixColor="text-amber-600/70"
              />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 mt-3 pt-2.5 border-t border-slate-100">
            DP belum lunas & sisa tagihan siap kirim
          </p>
          <div className="absolute bottom-0 inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-amber-400 to-transparent opacity-70" />
        </div>

      </div>

      {/* ========================================================================= */}
      {/* 2.4 GRAFIK KINERJA PENJUALAN, PENGELUARAN & MARGIN BULANAN (JAN - DES)     */}
      {/* ========================================================================= */}
      <AnnualPerformanceGradientChart
        orders={orders}
        transactions={transactions}
        hideFinancials={hideFinancials}
      />

      {/* ========================================================================= */}
      {/* 2.5 RADAR ANTREAN WORKSHOP (BOTTLENECK HEATMAP) - DI BAWAH KARTU METRIK   */}
      {/* ========================================================================= */}
      <ProductionBottleneckRadar
        orders={orders}
        onSelectStage={onSelectStage}
      />

      {/* ========================================================================= */}
      {/* 3. WORKSHOP PRODUCTION PIPELINE (7-STATION ATELIER RELAY)                 */}
      {/* ========================================================================= */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-2xs">
        {/* Header Block Dark Slate */}
        <div className="relative overflow-hidden rounded-xl bg-slate-900 text-white p-3.5 sm:p-4 border border-slate-800 shadow-2xs mb-4">
          <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-white/10 border border-white/15 text-slate-200 shadow-inner">
                <Activity className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
                    Workshop Relay Pipeline
                  </h2>
                  <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-slate-200 border border-white/15">
                    7 Divisi Atelier
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Klik divisi untuk menyaring SPK yang sedang diproses di stasiun kerja tersebut.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 text-xs">
              <span className="text-[11px] text-slate-200 bg-white/10 px-3 py-1 rounded-full border border-white/15 font-semibold tabular-nums">
                SPK Aktif: <b className="text-white font-bold">{activeRunningOrders.length}</b>
              </span>
              {divisionFilter !== 'ALL' && (
                <button
                  onClick={() => setDivisionFilter('ALL')}
                  className="text-[11px] font-bold text-slate-300 hover:text-white underline cursor-pointer transition-colors"
                >
                  Reset Filter
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 7 Stasiun Pipeline Desain Bersih & Elegan */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          
          {/* 1. Marketing */}
          <button
            onClick={() => setDivisionFilter(divisionFilter === 'MARKETING' ? 'ALL' : 'MARKETING')}
            className={`p-3 rounded-xl border text-left transition-all duration-150 cursor-pointer shadow-2xs group relative overflow-hidden ${
              divisionFilter === 'MARKETING'
                ? 'bg-purple-50/70 border-purple-600 ring-2 ring-purple-200/80'
                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-slate-400 font-mono">01</span>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                divisionFilter === 'MARKETING'
                  ? 'bg-purple-100 text-purple-800 border border-purple-200'
                  : divisionCounts.marketing > 0
                  ? 'bg-slate-100 text-slate-700 border border-slate-200'
                  : 'bg-slate-50 text-slate-400'
              }`}>
                {divisionCounts.marketing} SPK
              </span>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <div className={`p-1 rounded-lg transition-colors ${
                divisionFilter === 'MARKETING' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-600 group-hover:text-purple-700 group-hover:bg-purple-50'
              }`}>
                <Phone className="h-3.5 w-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-900 truncate">Marketing</span>
            </div>
            <p className="text-[10px] text-slate-500 truncate mt-1">Order & DP</p>
          </button>

          {/* 2. Desain */}
          <button
            onClick={() => setDivisionFilter(divisionFilter === 'DESAIN' ? 'ALL' : 'DESAIN')}
            className={`p-3 rounded-xl border text-left transition-all duration-150 cursor-pointer shadow-2xs group relative overflow-hidden ${
              divisionFilter === 'DESAIN'
                ? 'bg-purple-50/70 border-purple-600 ring-2 ring-purple-200/80'
                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-slate-400 font-mono">02</span>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                divisionFilter === 'DESAIN'
                  ? 'bg-purple-100 text-purple-800 border border-purple-200'
                  : divisionCounts.desain > 0
                  ? 'bg-slate-100 text-slate-700 border border-slate-200'
                  : 'bg-slate-50 text-slate-400'
              }`}>
                {divisionCounts.desain} SPK
              </span>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <div className={`p-1 rounded-lg transition-colors ${
                divisionFilter === 'DESAIN' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-600 group-hover:text-purple-700 group-hover:bg-purple-50'
              }`}>
                <Palette className="h-3.5 w-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-900 truncate">Desain</span>
            </div>
            <p className="text-[10px] text-slate-500 truncate mt-1">Mockup & ACC</p>
          </button>

          {/* 3. Purchasing */}
          <button
            onClick={() => setDivisionFilter(divisionFilter === 'PURCHASING' ? 'ALL' : 'PURCHASING')}
            className={`p-3 rounded-xl border text-left transition-all duration-150 cursor-pointer shadow-2xs group relative overflow-hidden ${
              divisionFilter === 'PURCHASING'
                ? 'bg-purple-50/70 border-purple-600 ring-2 ring-purple-200/80'
                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-slate-400 font-mono">03</span>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                divisionFilter === 'PURCHASING'
                  ? 'bg-purple-100 text-purple-800 border border-purple-200'
                  : divisionCounts.purchasing > 0
                  ? 'bg-slate-100 text-slate-700 border border-slate-200'
                  : 'bg-slate-50 text-slate-400'
              }`}>
                {divisionCounts.purchasing} SPK
              </span>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <div className={`p-1 rounded-lg transition-colors ${
                divisionFilter === 'PURCHASING' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-600 group-hover:text-purple-700 group-hover:bg-purple-50'
              }`}>
                <Layers className="h-3.5 w-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-900 truncate">Purchasing</span>
            </div>
            <p className="text-[10px] text-slate-500 truncate mt-1">Kain & Bahan</p>
          </button>

          {/* 4. Potong */}
          <button
            onClick={() => setDivisionFilter(divisionFilter === 'CUTTING' ? 'ALL' : 'CUTTING')}
            className={`p-3 rounded-xl border text-left transition-all duration-150 cursor-pointer shadow-2xs group relative overflow-hidden ${
              divisionFilter === 'CUTTING'
                ? 'bg-purple-50/70 border-purple-600 ring-2 ring-purple-200/80'
                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-slate-400 font-mono">04</span>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                divisionFilter === 'CUTTING'
                  ? 'bg-purple-100 text-purple-800 border border-purple-200'
                  : divisionCounts.cutting > 0
                  ? 'bg-slate-100 text-slate-700 border border-slate-200'
                  : 'bg-slate-50 text-slate-400'
              }`}>
                {divisionCounts.cutting} SPK
              </span>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <div className={`p-1 rounded-lg transition-colors ${
                divisionFilter === 'CUTTING' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-600 group-hover:text-purple-700 group-hover:bg-purple-50'
              }`}>
                <Scissors className="h-3.5 w-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-900 truncate">Cutting</span>
            </div>
            <p className="text-[10px] text-slate-500 truncate mt-1">Meja Potong</p>
          </button>

          {/* 5. Sablon / Bordir */}
          <button
            onClick={() => setDivisionFilter(divisionFilter === 'APPLICATION' ? 'ALL' : 'APPLICATION')}
            className={`p-3 rounded-xl border text-left transition-all duration-150 cursor-pointer shadow-2xs group relative overflow-hidden ${
              divisionFilter === 'APPLICATION'
                ? 'bg-purple-50/70 border-purple-600 ring-2 ring-purple-200/80'
                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-slate-400 font-mono">05</span>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                divisionFilter === 'APPLICATION'
                  ? 'bg-purple-100 text-purple-800 border border-purple-200'
                  : divisionCounts.application > 0
                  ? 'bg-slate-100 text-slate-700 border border-slate-200'
                  : 'bg-slate-50 text-slate-400'
              }`}>
                {divisionCounts.application} SPK
              </span>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <div className={`p-1 rounded-lg transition-colors ${
                divisionFilter === 'APPLICATION' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-600 group-hover:text-purple-700 group-hover:bg-purple-50'
              }`}>
                <Sparkles className="h-3.5 w-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-900 truncate">Sablon/DTF</span>
            </div>
            <p className="text-[10px] text-slate-500 truncate mt-1">Print & Bordir</p>
          </button>

          {/* 6. Sewing */}
          <button
            onClick={() => setDivisionFilter(divisionFilter === 'SEWING' ? 'ALL' : 'SEWING')}
            className={`p-3 rounded-xl border text-left transition-all duration-150 cursor-pointer shadow-2xs group relative overflow-hidden ${
              divisionFilter === 'SEWING'
                ? 'bg-purple-50/70 border-purple-600 ring-2 ring-purple-200/80'
                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-slate-400 font-mono">06</span>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                divisionFilter === 'SEWING'
                  ? 'bg-purple-100 text-purple-800 border border-purple-200'
                  : divisionCounts.sewing > 0
                  ? 'bg-slate-100 text-slate-700 border border-slate-200'
                  : 'bg-slate-50 text-slate-400'
              }`}>
                {divisionCounts.sewing} SPK
              </span>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <div className={`p-1 rounded-lg transition-colors ${
                divisionFilter === 'SEWING' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-600 group-hover:text-purple-700 group-hover:bg-purple-50'
              }`}>
                <Shirt className="h-3.5 w-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-900 truncate">Jahit</span>
            </div>
            <p className="text-[10px] text-slate-500 truncate mt-1">Assembling</p>
          </button>

          {/* 7. QC & Kirim */}
          <button
            onClick={() => setDivisionFilter(divisionFilter === 'QC_SHIPPING' ? 'ALL' : 'QC_SHIPPING')}
            className={`p-3 rounded-xl border text-left transition-all duration-150 cursor-pointer shadow-2xs group relative overflow-hidden ${
              divisionFilter === 'QC_SHIPPING'
                ? 'bg-purple-50/70 border-purple-600 ring-2 ring-purple-200/80'
                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-slate-400 font-mono">07</span>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                divisionFilter === 'QC_SHIPPING'
                  ? 'bg-purple-100 text-purple-800 border border-purple-200'
                  : divisionCounts.qcShipping > 0
                  ? 'bg-slate-100 text-slate-700 border border-slate-200'
                  : 'bg-slate-50 text-slate-400'
              }`}>
                {divisionCounts.qcShipping} SPK
              </span>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <div className={`p-1 rounded-lg transition-colors ${
                divisionFilter === 'QC_SHIPPING' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-600 group-hover:text-purple-700 group-hover:bg-purple-50'
              }`}>
                <Truck className="h-3.5 w-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-900 truncate">QC & Kirim</span>
            </div>
            <p className="text-[10px] text-slate-500 truncate mt-1">Finishing/Resi</p>
          </button>

        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3.5 COMPACT RADAR & TARGET STRIP (HORIZONTAL 2-COLUMN)                    */}
      {/* ========================================================================= */}
      {renderExecutiveRadarStrip()}

      {/* ========================================================================= */}
      {/* 4. SEGMENTED TAB NAVIGATION (ROYAL PURPLE STANDARDIZED)                   */}
      {/* ========================================================================= */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center bg-slate-100 border border-slate-200 p-1 rounded-xl gap-1 overflow-x-auto max-w-full scrollbar-none text-xs">
          <button
            onClick={() => setActiveTab('ORDERS')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'ORDERS'
                ? 'bg-purple-700 text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <Package className="h-3.5 w-3.5" />
            <span>SPK & Pesanan</span>
            <span className={`text-[11px] px-2 py-0.2 rounded-full font-bold tabular-nums ${
              activeTab === 'ORDERS' ? 'bg-purple-800 text-purple-100' : 'bg-slate-200 text-slate-700'
            }`}>
              {displayOrders.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('FINANCE')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'FINANCE'
                ? 'bg-purple-700 text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Arus Kas & Margin</span>
          </button>

          <button
            onClick={() => setActiveTab('SALES')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'SALES'
                ? 'bg-purple-700 text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            <span>Ranking Sales</span>
          </button>

          <button
            onClick={() => setActiveTab('COMMISSION')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'COMMISSION'
                ? 'bg-purple-700 text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <DollarSign className="h-3.5 w-3.5" />
            <span>Komisi Sales</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold ${
              activeTab === 'COMMISSION' ? 'bg-purple-800 text-purple-100' : 'bg-emerald-100 text-emerald-800'
            }`}>
              Realtime
            </span>
          </button>

          <button
            onClick={() => setActiveTab('VOUCHERS')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'VOUCHERS'
                ? 'bg-purple-700 text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <Tag className="h-3.5 w-3.5" />
            <span>Engine Promo</span>
          </button>

          <button
            onClick={() => setActiveTab('WEB_TRAFFIC')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'WEB_TRAFFIC'
                ? 'bg-purple-700 text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>Trafik Web (Live)</span>
            <span className="relative flex h-2 w-2 ml-0.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
            </span>
          </button>
        </div>

        {/* Tombol Buat SPK Cepat */}
        <button
          onClick={onOpenNewOrder}
          className="inline-flex items-center gap-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white px-4 py-2 text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
        >
          <FileText className="h-3.5 w-3.5" />
          <span>+ Buat SPK Baru</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 5. TABS KONTEN                                                            */}
      {/* ========================================================================= */}
      {activeTab === 'COMMISSION' ? (
        <div className="space-y-6">
          {/* TAB: ESTIMASI & REKAP KOMISI SALES (FULL WIDTH) */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-5 shadow-2xs">
            {/* Header Block Dark Slate */}
            <div className="relative overflow-hidden rounded-xl bg-slate-900 text-white p-4 sm:p-5 border border-slate-800 shadow-2xs">
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-white/10 border border-white/15 text-slate-200 shadow-inner">
                    <DollarSign className="h-5 w-5 text-slate-200" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm sm:text-base font-bold uppercase tracking-wider text-white">
                        Pusat Komando Komisi & Insentif Tim Sales
                      </h3>
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/10 text-slate-200 border border-white/15">
                        HPP Formula Realtime
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Transparansi kalkulasi komisi marketing per pesanan SPK berdasarkan margin profit riil (2.0% - 3.0%) dan status pelunasan pembayaran.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs shrink-0">
                  <span className="text-xs text-slate-200 bg-white/10 px-3.5 py-1.5 rounded-full border border-white/15 font-semibold tabular-nums flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-slate-300" />
                    <span>Periode:</span>
                    <b className="text-white font-sans font-semibold">
                      {commissionMonth === 0 ? 'Semua Bulan' : MONTH_NAMES[commissionMonth - 1]} {commissionYear}
                    </b>
                  </span>
                </div>
              </div>
            </div>

            {/* Bilah Input Filter Komisi */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5 shadow-2xs space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-purple-700" />
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Filter Rekapitulasi Komisi
                  </span>
                  <span className="text-[11px] font-semibold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full border border-slate-200 tabular-nums">
                    {commissionAnalysis.list.length} SPK Ditemukan
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportCommissionExcel}
                    disabled={isExportingCommission || commissionAnalysis.list.length === 0}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed text-white shadow-xs transition-all cursor-pointer"
                    title="Unduh seluruh data komisi hasil filter aktif ke format Excel (.xlsx)"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    <span>{isExportingCommission ? 'Mengekspor Excel...' : `Unduh Excel Data Komisi (${commissionAnalysis.list.length})`}</span>
                  </button>
                  {(commissionMonth !== 0 || commissionYear !== 2026 || commissionSalesFilter !== 'ALL' || commissionSearch) && (
                    <button
                      type="button"
                      onClick={() => {
                        setCommissionMonth(0);
                        setCommissionYear(2026);
                        setCommissionSalesFilter('ALL');
                        setCommissionSearch('');
                      }}
                      className="text-xs text-rose-600 hover:text-rose-700 font-bold flex items-center gap-1 cursor-pointer ml-1"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Reset Semua Filter</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {/* Filter Bulan */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Filter Bulan:</label>
                  <div className="relative">
                    <Calendar className="h-3.5 w-3.5 absolute left-3 top-2.5 text-slate-400 pointer-events-none" />
                    <select
                      value={commissionMonth}
                      onChange={(e) => setCommissionMonth(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs font-semibold text-slate-800 focus:border-purple-600 focus:outline-none transition-colors"
                    >
                      <option value={0}>Semua Bulan (Akumulasi)</option>
                      {MONTH_NAMES.map((m, idx) => (
                        <option key={idx + 1} value={idx + 1}>
                          Bulan {idx + 1} - {m}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Filter Tahun */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Filter Tahun:</label>
                  <div className="relative">
                    <Calendar className="h-3.5 w-3.5 absolute left-3 top-2.5 text-slate-400 pointer-events-none" />
                    <select
                      value={commissionYear}
                      onChange={(e) => setCommissionYear(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs font-semibold text-slate-800 focus:border-purple-600 focus:outline-none transition-colors"
                    >
                      <option value={2027}>Tahun 2027</option>
                      <option value={2026}>Tahun 2026</option>
                      <option value={2025}>Tahun 2025</option>
                      <option value={2024}>Tahun 2024</option>
                    </select>
                  </div>
                </div>

                {/* Filter Sales Person */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Personel Sales:</label>
                  <div className="relative">
                    <Users className="h-3.5 w-3.5 absolute left-3 top-2.5 text-slate-400 pointer-events-none" />
                    <select
                      value={commissionSalesFilter}
                      onChange={(e) => setCommissionSalesFilter(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs font-semibold text-slate-800 focus:border-purple-600 focus:outline-none transition-colors"
                    >
                      <option value="ALL">Semua Tim Sales</option>
                      {salesTeamList.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Search SPK / Konsumen */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Cari SPK / Klien:</label>
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      value={commissionSearch}
                      onChange={(e) => setCommissionSearch(e.target.value)}
                      placeholder="No. SPK, konsumen, produk..."
                      className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-8 py-2 text-xs text-slate-800 focus:border-purple-600 focus:outline-none transition-colors"
                    />
                    {commissionSearch && (
                      <button
                        type="button"
                        onClick={() => setCommissionSearch('')}
                        className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* 4 Kartu KPI Komisi */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Estimasi Komisi */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Total Estimasi Komisi
                  </span>
                  <div className="p-2 rounded-xl bg-slate-100 text-slate-700 shadow-2xs">
                    <DollarSign className="h-4 w-4" />
                  </div>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2 font-sans tabular-nums tracking-tight">
                  {hideFinancials ? 'Rp ••••••••' : formatRupiah(commissionAnalysis.totalCommission)}
                </h3>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mt-1.5">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>Dari <b>{commissionAnalysis.totalOrders}</b> Pesanan SPK</span>
                </div>
              </div>

              {/* Komisi Siap Cair (LUNAS) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Komisi Siap Cair
                  </span>
                  <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 shadow-2xs">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-emerald-700 mt-2 font-sans tabular-nums tracking-tight">
                  {hideFinancials ? 'Rp ••••••••' : formatRupiah(commissionAnalysis.readyToPayCommission)}
                </h3>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                    Lunas 100%
                  </span>
                  <span className="text-xs text-slate-500 font-medium truncate">
                    Siap dicairkan / slip gaji
                  </span>
                </div>
              </div>

              {/* Komisi Pending (DP / Produksi) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Pending Pelunasan
                  </span>
                  <div className="p-2 rounded-xl bg-slate-100 text-slate-700 shadow-2xs">
                    <Clock className="h-4 w-4" />
                  </div>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2 font-sans tabular-nums tracking-tight">
                  {hideFinancials ? 'Rp ••••••••' : formatRupiah(commissionAnalysis.pendingCommission)}
                </h3>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-semibold">
                    Menunggu Lunas
                  </span>
                  <span className="text-xs text-slate-500 font-medium truncate">
                    Dalam workshop / tagihan
                  </span>
                </div>
              </div>

              {/* Total Omzet Basis Komisi */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Basis Omzet Terhitung
                  </span>
                  <div className="p-2 rounded-xl bg-slate-100 text-slate-700 shadow-2xs">
                    <Receipt className="h-4 w-4" />
                  </div>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2 font-sans tabular-nums tracking-tight">
                  {hideFinancials ? 'Rp ••••••••' : formatRupiah(commissionAnalysis.totalRevenue)}
                </h3>
                <div className="text-xs text-slate-500 font-medium mt-1.5 truncate">
                  Nilai omzet dasar komisi 2% - 3%
                </div>
              </div>
            </div>

            {/* Kotak Info Skema Komisi ARMEY */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-slate-100 text-slate-700 shrink-0">
                  <HelpCircle className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-900 block">
                    Standar Skema Komisi Resmi {brandName}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Dihitung otomatis dari Nilai Omzet SPK berdasarkan margin profit riil HPP.
                  </span>
                </div>
              </div>

              {/* 4 Mini Tier Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-slate-700 border border-slate-200 text-xs shadow-2xs">
                  <span className="text-[10px] text-slate-500 font-medium">Margin &ge; 30%:</span>
                  <span className="font-bold font-sans tabular-nums text-slate-900">3.0%</span>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-slate-700 border border-slate-200 text-xs shadow-2xs">
                  <span className="text-[10px] text-slate-500 font-medium">Margin 25-29%:</span>
                  <span className="font-bold font-sans tabular-nums text-slate-900">2.5%</span>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-slate-700 border border-slate-200 text-xs shadow-2xs">
                  <span className="text-[10px] text-slate-500 font-medium">Margin 20-24%:</span>
                  <span className="font-bold font-sans tabular-nums text-slate-900">2.0%</span>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-slate-700 border border-slate-200 text-xs shadow-2xs">
                  <span className="text-[10px] text-slate-500 font-medium">&lt; 20%:</span>
                  <span className="font-bold font-sans tabular-nums text-slate-900">0.0%</span>
                </div>
              </div>
            </div>

            {/* Tabel Rincian Komisi per SPK */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Receipt className="h-4 w-4 text-purple-700" />
                    <span>Rincian Komisi per Pesanan SPK ({commissionAnalysis.list.length} Pesanan)</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Kalkulasi komisi langsung terhubung dengan database pesanan dan HPP riil produksi.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold px-3 py-1 rounded-lg bg-slate-50 text-slate-700 border border-slate-200">
                    Siap Cair: <b className="text-emerald-700 font-sans font-bold tabular-nums">{hideFinancials ? 'Rp ••••••••' : formatRupiah(commissionAnalysis.readyToPayCommission)}</b>
                  </span>
                  <span className="text-xs font-semibold px-3 py-1 rounded-lg bg-slate-50 text-slate-700 border border-slate-200">
                    Pending: <b className="text-slate-800 font-sans font-bold tabular-nums">{hideFinancials ? 'Rp ••••••••' : formatRupiah(commissionAnalysis.pendingCommission)}</b>
                  </span>
                  <button
                    type="button"
                    onClick={handleExportCommissionExcel}
                    disabled={isExportingCommission || commissionAnalysis.list.length === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed text-white shadow-xs transition-all cursor-pointer"
                    title="Unduh data komisi yang tampil saat ini ke file Excel (.xlsx)"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Unduh Excel (.xlsx)</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto overflow-y-auto max-h-[560px] rounded-xl border border-slate-200 bg-white shadow-2xs scrollbar-thin">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 z-20 shadow-xs">
                    <tr className="sticky top-0 z-20 bg-slate-900 text-slate-100 border-b border-slate-800 text-[11px] uppercase tracking-wider font-bold shadow-xs">
                      <th className="py-3.5 px-4 min-w-[130px] text-slate-100 font-bold">SPK & Tanggal</th>
                      <th className="py-3.5 px-4 min-w-[150px] text-slate-100 font-bold">Sales Person</th>
                      <th className="py-3.5 px-4 min-w-[160px] text-slate-100 font-bold">Pelanggan / Instansi</th>
                      <th className="py-3.5 px-4 min-w-[160px] text-slate-100 font-bold">Produk & Qty</th>
                      <th className="py-3.5 px-4 min-w-[130px] text-right text-slate-100 font-bold">Nilai Omzet</th>
                      <th className="py-3.5 px-4 min-w-[120px] text-right text-slate-100 font-bold">HPP Riil</th>
                      <th className="py-3.5 px-4 min-w-[95px] text-center text-slate-100 font-bold">Margin</th>
                      <th className="py-3.5 px-4 min-w-[85px] text-center text-slate-100 font-bold">Rate</th>
                      <th className="py-3.5 px-4 min-w-[135px] text-right text-slate-100 font-bold">Nilai Komisi</th>
                      <th className="py-3.5 px-4 min-w-[145px] text-center text-slate-100 font-bold">Status Pencairan</th>
                      <th className="py-3.5 px-4 min-w-[95px] text-center text-slate-100 font-bold">Aksi Dokumen</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {commissionAnalysis.list.map((item) => (
                      <tr key={item.orderId} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold text-slate-900">{item.spkNumber}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">{item.orderDate}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-slate-900 block">{item.salesPerson}</span>
                          <span className="text-[10px] text-slate-400">Closing Agent</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-800">{item.customerName}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="text-slate-800 font-medium">{item.productType}</div>
                          <div className="text-[10px] text-slate-500 font-bold mt-0.5">
                            <span className="px-1.5 py-0.2 rounded-md bg-slate-100 text-slate-700">{item.totalQty} Pcs</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-sans font-semibold text-slate-900 tabular-nums">
                          {hideFinancials ? 'Rp ••••••••' : formatRupiah(item.totalRevenue)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-sans text-slate-600 tabular-nums">
                          {hideFinancials ? 'Rp ••••••••' : formatRupiah(item.estimatedHpp)}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className={`font-sans font-semibold px-2.5 py-1 rounded-full text-[11px] border tabular-nums ${
                            item.marginPercent >= 30 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                            item.marginPercent >= 20 ? 'bg-slate-100 text-slate-700 border-slate-200' :
                            'bg-rose-50 text-rose-700 border-rose-200'
                          }`}>
                            {item.marginPercent}%
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="font-bold px-2 py-0.5 rounded-lg text-[11px] bg-slate-100 text-slate-800 border border-slate-200 tabular-nums">
                            {item.commissionPercent}%
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-sans font-bold text-emerald-700 text-right text-sm tabular-nums">
                          {hideFinancials ? 'Rp ••••••••' : formatRupiah(item.commissionAmount)}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {item.payoutStatus === 'READY' ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              <span>Siap Cair (Lunas)</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 shadow-2xs">
                              <Clock className="h-3.5 w-3.5 text-amber-600" />
                              <span>Pending Pelunasan</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onViewSpk(item.order)}
                              className="p-1.5 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 border border-slate-200 transition-all cursor-pointer"
                              title="Lihat Dokumen Lembar SPK"
                            >
                              <FileText className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onViewInvoice(item.order)}
                              className="p-1.5 rounded-xl bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 border border-slate-200 transition-all cursor-pointer"
                              title="Lihat Invoice Tagihan"
                            >
                              <Receipt className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {commissionAnalysis.list.length === 0 && (
                      <tr>
                        <td colSpan={11} className="p-10 text-center text-slate-400">
                          Tidak ada data komisi pesanan yang sesuai dengan filter periode atau kata kunci ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="w-full space-y-4">

          {/* ------------------------------------------------------------------- */}
          {/* TAB 1: SPK & PESANAN AKTIF                                          */}
          {/* ------------------------------------------------------------------- */}
          {activeTab === 'ORDERS' && (
            <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3.5 shadow-2xs">
              
              {/* Header Block Dark Slate */}
              <div className="relative overflow-hidden rounded-xl bg-slate-900 text-white p-3.5 sm:p-4 border border-slate-800 shadow-2xs">
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-white/10 border border-white/15 text-slate-200 shadow-inner">
                      <Package className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
                          Monitoring SPK & Pesanan Atelier
                        </h3>
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-slate-200 border border-white/15">
                          Live Tracking
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        Daftar seluruh surat perintah kerja, progres divisi, status tagihan, dan aksi cepat dokumen.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-200 bg-white/10 px-3 py-1 rounded-full border border-white/15 font-semibold tabular-nums">
                      Total: <b className="text-white font-bold">{displayOrders.length}</b> SPK
                    </span>
                  </div>
                </div>
              </div>

              {/* Search & Filter Pills */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Cari SPK, nama pelanggan, kain, nomor HP..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-8 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-purple-600 focus:outline-none transition-colors"
                  />
                  {orderSearch && (
                    <button
                      onClick={() => setOrderSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Sub-Filters Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto text-xs pb-1 sm:pb-0">
                  <button
                    onClick={() => setOrderStatusFilter('ALL')}
                    className={`px-3 py-1.5 rounded-lg font-semibold text-[11px] whitespace-nowrap transition-all cursor-pointer ${
                      orderStatusFilter === 'ALL'
                        ? 'bg-purple-700 text-white shadow-xs font-bold'
                        : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Semua ({orders.length})
                  </button>
                  <button
                    onClick={() => setOrderStatusFilter('URGENT')}
                    className={`px-3 py-1.5 rounded-lg font-semibold text-[11px] whitespace-nowrap transition-all cursor-pointer ${
                      orderStatusFilter === 'URGENT'
                        ? 'bg-rose-50 text-rose-700 border border-rose-300 font-bold'
                        : 'text-rose-600 hover:bg-rose-50/50'
                    }`}
                  >
                    Mendesak ({overdueOrUrgentOrders.length})
                  </button>
                  <button
                    onClick={() => setOrderStatusFilter('PRODUCTION')}
                    className={`px-3 py-1.5 rounded-lg font-semibold text-[11px] whitespace-nowrap transition-all cursor-pointer ${
                      orderStatusFilter === 'PRODUCTION'
                        ? 'bg-purple-50 text-purple-700 border border-purple-300 font-bold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Di Workshop
                  </button>
                  <button
                    onClick={() => setOrderStatusFilter('WAITING_PAYMENT')}
                    className={`px-3 py-1.5 rounded-lg font-semibold text-[11px] whitespace-nowrap transition-all cursor-pointer ${
                      orderStatusFilter === 'WAITING_PAYMENT'
                        ? 'bg-slate-900 text-white shadow-xs font-bold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Tagihan ({readyToCollectOrders.length})
                  </button>
                </div>
              </div>

              {/* TABEL DATA DENGAN STICKY HEADER (TETAP KELIHATAN SAAT DISCROLL) */}
              <div className="overflow-x-auto overflow-y-auto max-h-[580px] rounded-2xl border border-slate-200/90 bg-white shadow-xs relative scrollbar-thin">
                <table className="w-full min-w-[1240px] text-left text-xs border-collapse">
                  <thead className="sticky top-0 z-20 shadow-xs">
                    <tr className="sticky top-0 z-20 bg-slate-900 text-white border-b border-indigo-500/30 text-[11px] uppercase tracking-wider font-bold shadow-xs">
                      <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-slate-100 font-bold w-[185px] min-w-[185px]">No. SPK & Pelanggan</th>
                      <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-slate-100 font-bold w-[210px] min-w-[210px]">Spesifikasi Pakaian</th>
                      <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-slate-100 font-bold w-[170px] min-w-[170px]">Stasiun Divisi</th>
                      <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-slate-100 font-bold w-[160px] min-w-[160px]">Total Nilai & Status Kas</th>
                      {isOwner && (
                        <>
                          <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-slate-100 font-bold w-[145px] min-w-[145px]">HPP & Biaya Riil</th>
                          <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-slate-100 font-bold w-[130px] min-w-[130px]">Margin Keuntungan</th>
                          <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-slate-100 font-bold w-[140px] min-w-[140px]">Komisi Sales</th>
                        </>
                      )}
                      <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-center text-slate-100 font-bold w-[125px] min-w-[125px]">Deadline</th>
                      <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-right text-slate-100 font-bold w-[175px] min-w-[175px]">Aksi Dokumen</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {displayOrders.length === 0 ? (
                      <tr>
                        <td colSpan={isOwner ? 9 : 6} className="py-12 text-center text-slate-400">
                          <Package className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                          <p className="text-xs font-semibold">Tidak ada data pesanan yang sesuai kriteria filter.</p>
                        </td>
                      </tr>
                    ) : (
                      paginatedDisplayOrders.map((ord) => {
                        const isOverdue = ord.deadline <= TODAY_STR && ord.productionStatus !== 'COMPLETED';
                        const isWaitDp = ord.productionStatus === 'WAITING_DP' || ord.paymentStatus === 'UNPAID';
                        const isReadyFinal = ord.productionStatus === 'WAITING_FINAL_PAYMENT' || (ord.productionStatus === 'QC_PACKING' && ord.paymentStatus === 'DP_PAID');

                        // Kalkulasi Metrik Finansial untuk Hak Akses Owner (RBAC) dengan Engine Sinkronisasi Terpadu
                        const realizedExpenses = (transactions || [])
                          .filter((tx) => tx.type === 'EXPENSE' && (tx.orderId === ord.id || (ord.spkNumber && tx.spkNumber === ord.spkNumber)))
                          .reduce((acc, tx) => acc + (Number(tx.amount) || 0), 0);

                        const hppRes = resolveOrderHppAndMargin(ord, transactions, hppConfigs);
                        const effectiveHpp = realizedExpenses > 0 ? realizedExpenses : hppRes.effectiveHpp;
                        const estimatedHppTotal = hppRes.effectiveHpp;

                        const netProfitTotal = (ord.totalPrice || 0) - effectiveHpp;
                        const marginPercent = (ord.totalPrice || 0) > 0 
                          ? Math.round((netProfitTotal / (ord.totalPrice || 0)) * 1000) / 10 
                          : 0;
                        const { commissionPercent } = calculateMarginAndCommission(ord.totalPrice || 0, effectiveHpp);
                        const commissionAmount = Math.round(((ord.totalPrice || 0) * commissionPercent) / 100);

                        return (
                          <tr key={ord.id} className="hover:bg-slate-50/70 transition-colors">
                            {/* No. SPK & Pelanggan */}
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold font-mono text-[11px] text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-lg border border-purple-200/80 tracking-wide">
                                  {ord.spkNumber || ord.id}
                                </span>
                                {isOverdue && (
                                  <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" title="Deadline!" />
                                )}
                              </div>
                              <span className="text-xs font-bold text-slate-900 block truncate max-w-[170px] mt-1">
                                {ord.customerName}
                              </span>
                              {ord.customerPhone && (
                                <span className="text-[10px] text-slate-400 block font-mono">
                                  {ord.customerPhone}
                                </span>
                              )}
                            </td>

                            {/* Spesifikasi Pakaian */}
                            <td className="py-3.5 px-4">
                              <span className="font-bold text-slate-900 block truncate max-w-[190px]">
                                {ord.productType}
                              </span>
                              <div className="text-[11px] text-slate-600 mt-0.5 flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-purple-700 tabular-nums bg-purple-50 px-1.5 py-0.2 rounded border border-purple-100">
                                  {ord.totalQty} pcs
                                </span>
                                {ord.fabricType && (
                                  <span className="text-slate-500 truncate max-w-[140px]" title={ord.fabricType}>
                                    • {ord.fabricType}
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Stasiun Divisi */}
                            <td className="py-3.5 px-4">
                              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 border border-slate-200 text-slate-700">
                                {ord.productionStatus.replace(/_/g, ' ')}
                              </span>
                              {(() => {
                                const isPastDesign = [
                                  'WAITING_PURCHASING', 'CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING', 
                                  'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING', 'COMPLETED'
                                ].includes(ord.productionStatus);
                                const isAcc = Boolean(ord.isCustomerAcc || ord.spkApprovalStatus === 'APPROVED' || ord.spkApprovedAt || isPastDesign);
                                const isRev = ord.designStatus === 'REVISION' || ord.spkApprovalStatus === 'REVISION_REQUESTED';
                                let notice = ord.currentDepartmentNotice;
                                if (isAcc && !isRev && notice && /menunggu.*acc|belum.*acc|konfirmasi acc|siap dikirimkan.*acc|terkunci.*acc/i.test(notice)) {
                                  notice = '✅ SPK & Desain telah di-ACC resmi';
                                }
                                return notice ? (
                                  <p className="text-[10px] text-slate-500 truncate max-w-[140px] mt-0.5" title={notice}>
                                    {notice}
                                  </p>
                                ) : null;
                              })()}
                            </td>

                            {/* Total Nilai & Status Kas */}
                            <td className="py-3.5 px-4">
                              <div>
                                <MoneyDisplay
                                  amount={ord.totalPrice || 0}
                                  size="md"
                                  color="text-slate-900"
                                />
                              </div>
                              <div className="mt-1">
                                {isWaitDp && (
                                  <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.2 rounded-full border border-rose-200">
                                    Tunggu DP
                                  </span>
                                )}
                                {isReadyFinal && (
                                  <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.2 rounded-full border border-amber-200 animate-pulse">
                                    Siap Tagih
                                  </span>
                                )}
                                {ord.paymentStatus === 'PAID' && (
                                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.2 rounded-full border border-emerald-200">
                                    Lunas 100%
                                  </span>
                                )}
                                {ord.paymentStatus === 'DP_PAID' && !isReadyFinal && (
                                  <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.2 rounded-full border border-blue-200">
                                    DP 50%
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Metrik Finansial Khusus Hak Akses Role Owner (RBAC) */}
                            {isOwner && (
                              <>
                                {/* HPP & Biaya Riil */}
                                <td className="py-3.5 px-4">
                                  <div className="font-sans font-bold text-slate-900 text-xs tabular-nums">
                                    {hideFinancials ? (
                                      <span className="font-bold tracking-widest text-slate-400 select-none">Rp ••••••••</span>
                                    ) : (
                                      formatRupiah(effectiveHpp)
                                    )}
                                  </div>
                                  <div className="mt-0.5">
                                    {realizedExpenses > 0 ? (
                                      <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 tabular-nums">
                                        <span>Riil Nota ({hideFinancials ? 'Rp ••••••••' : formatRupiah(realizedExpenses)})</span>
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-[9px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200 tabular-nums">
                                        <span>Acuan HPP ({hideFinancials ? 'Rp ••••••••' : formatRupiah(estimatedHppTotal)})</span>
                                      </span>
                                    )}
                                  </div>
                                </td>

                                {/* Margin Keuntungan */}
                                <td className="py-3.5 px-4">
                                  <div className="flex items-center gap-1.5">
                                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold font-sans tabular-nums border ${
                                      hideFinancials
                                        ? 'bg-slate-100 text-slate-500 border-slate-200'
                                        : marginPercent >= 30
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : marginPercent >= 20
                                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                                        : marginPercent >= 0
                                        ? 'bg-slate-100 text-slate-700 border border-slate-200'
                                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                                    }`}>
                                      {hideFinancials ? '••%' : `${marginPercent}%`}
                                    </span>
                                  </div>
                                  <span className={`text-[10px] font-sans font-semibold tabular-nums block mt-1 ${hideFinancials ? 'text-slate-400' : netProfitTotal >= 0 ? 'text-slate-700' : 'text-rose-600'}`}>
                                    Laba: {hideFinancials ? 'Rp ••••••••' : formatRupiah(netProfitTotal)}
                                  </span>
                                </td>

                                {/* Komisi Sales */}
                                <td className="py-3.5 px-4">
                                  <div className="font-sans font-bold text-slate-900 text-xs tabular-nums">
                                    {hideFinancials ? (
                                      <span className="font-bold tracking-widest text-slate-400 select-none">Rp ••••••••</span>
                                    ) : (
                                      commissionAmount > 0 ? formatRupiah(commissionAmount) : 'Rp 0'
                                    )}
                                  </div>
                                  <div className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1">
                                    <span className="font-bold text-purple-700">{hideFinancials ? '••%' : `${commissionPercent}%`}</span>
                                    <span>•</span>
                                    <span className="truncate max-w-[95px]" title={ord.salesPerson || ord.createdBy || 'Sales'}>
                                      {ord.salesPerson || ord.createdBy || 'Sales'}
                                    </span>
                                  </div>
                                </td>
                              </>
                            )}

                            {/* Deadline */}
                            <td className="py-3.5 px-4 text-center whitespace-nowrap">
                              <span className="text-xs font-semibold text-slate-800 tabular-nums block">
                                {formatTableDeadline(ord.deadline)}
                              </span>
                              {isOverdue ? (
                                <span className="inline-block text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200 mt-0.5 whitespace-nowrap">
                                  Lewat Deadline
                                </span>
                              ) : ord.deadline === TODAY_STR ? (
                                <span className="inline-block text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 mt-0.5 whitespace-nowrap">
                                  Hari Ini
                                </span>
                              ) : null}
                            </td>

                            {/* Aksi Dokumen 1-Klik */}
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                {onEditOrder && (
                                  <button
                                    onClick={() => onEditOrder(ord)}
                                    className="p-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                                    title="Edit Pesanan & Invoice"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                <button
                                  onClick={() => onViewSpk(ord)}
                                  className="p-1.5 rounded-xl bg-slate-100 hover:bg-purple-50 text-slate-600 hover:text-purple-700 border border-slate-200 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                                  title="Cetak Lembar SPK"
                                >
                                  <FileText className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={() => onViewInvoice(ord)}
                                  className="p-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                                  title="Cetak Invoice"
                                >
                                  <Printer className="h-3.5 w-3.5" />
                                </button>
                                {(isWaitDp || isReadyFinal) && (
                                  <button
                                    onClick={() => handleSendWa(ord, isWaitDp ? 'DP' : 'PELUNASAN')}
                                    className="p-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                                    title="Tagih via WhatsApp"
                                  >
                                    <MessageSquare className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                <a
                                  href={`/track/${ord.id}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 transition-all shadow-2xs hover:scale-105"
                                  title="Tracking Klien Live"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Kontrol Paginasi Tabel Pesanan Owner */}
              <DataTablePagination
                currentPage={orderPage}
                pageSize={orderPageSize}
                totalItems={displayOrders.length}
                onPageChange={setOrderPage}
                onPageSizeChange={setOrderPageSize}
                pageSizeOptions={[10, 25, 50, 100]}
                itemName="SPK"
              />
            </div>
          )}

          {/* ------------------------------------------------------------------- */}
          {/* TAB 2: ARUS KAS & MARGIN LABA                                      */}
          {/* ------------------------------------------------------------------- */}
          {activeTab === 'FINANCE' && (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-2xs">
              
              {/* Header Block Dark Slate */}
              <div className="relative overflow-hidden rounded-xl bg-slate-900 text-white p-3.5 sm:p-4 border border-slate-800 shadow-2xs">
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-white/10 border border-white/15 text-slate-200 shadow-inner">
                      <BarChart3 className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
                          Arus Kas & Margin Profit
                        </h3>
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-slate-200 border border-white/15">
                          Audit Real-Time
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        Ringkasan likuiditas kas riil masuk, pengeluaran operasional workshop, dan riwayat mutasi transaksi terkini.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-200 bg-white/10 px-3 py-1 rounded-full border border-white/15 font-semibold tabular-nums">
                      Mutasi: <b className="text-white font-bold">{filteredTransactions.length}</b> Transaksi
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Pemasukan Kas Riil</span>
                  <div className="mt-1.5">
                    <MoneyDisplay amount={periodCashIncome} size="lg" color="text-slate-900" />
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">DP & Pelunasan masuk rekening</p>
                </div>
                <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Pengeluaran Operasional</span>
                  <div className="mt-1.5">
                    <MoneyDisplay amount={periodExpenses} size="lg" color="text-slate-900" />
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">Bahan kain, tinta & gaji</p>
                </div>
                <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Surplus Likuid</span>
                  <div className="mt-1.5">
                    <MoneyDisplay amount={Math.max(0, periodCashIncome - periodExpenses)} size="lg" color="text-slate-900" />
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">Saldo positif periode berjalan</p>
                </div>
              </div>

              {/* TABEL MUTASI KAS DENGAN HEADER FULL BLOK TRANSPARAN (GRADASI SLATE TO EMERALD) */}
              <div className="space-y-2 pt-1">
                <span className="text-xs font-bold text-slate-800 block uppercase tracking-wider">
                  Riwayat Mutasi Keuangan Terkini
                </span>
                <div className="overflow-x-auto overflow-y-auto max-h-[480px] rounded-2xl border border-slate-200/90 bg-white shadow-xs relative scrollbar-thin">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="sticky top-0 z-20 shadow-xs">
                      <tr className="sticky top-0 z-20 bg-slate-900 text-white border-b border-emerald-500/30 text-[11px] uppercase tracking-wider font-bold shadow-xs">
                        <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-slate-100 font-bold">Kategori & Keterangan</th>
                        <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-slate-100 font-bold">Tanggal Transaksi</th>
                        <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-slate-100 font-bold">Tipe Aliran</th>
                        <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-right text-slate-100 font-bold">Nominal Mutasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredTransactions.slice(0, 6).map((tx, idx) => {
                        const isIncome = tx.type === 'INCOME';
                        return (
                          <tr key={tx.id || idx} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3 px-4">
                              <span className="font-bold text-slate-900 block">{tx.category || 'Operasional'}</span>
                              <span className="text-[11px] text-slate-500">{tx.description || '-'}</span>
                            </td>
                            <td className="py-3 px-4 text-slate-600 tabular-nums">
                              {tx.date}
                            </td>
                            <td className="py-3 px-4">
                              <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                isIncome ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                              }`}>
                                {isIncome ? 'Pemasukan' : 'Pengeluaran'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1 font-bold">
                                <span className={isIncome ? 'text-emerald-700' : 'text-rose-700'}>
                                  {isIncome ? '+' : '-'}
                                </span>
                                <MoneyDisplay
                                  amount={tx.amount}
                                  size="sm"
                                  color={isIncome ? 'text-emerald-700' : 'text-rose-700'}
                                  prefixColor={isIncome ? 'text-emerald-500/70' : 'text-rose-500/70'}
                                />
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------------- */}
          {/* TAB 3: SALES & MARKETING LEADERBOARD                                */}
          {/* ------------------------------------------------------------------- */}
          {activeTab === 'SALES' && (
            <div className="rounded-3xl bg-white/95 backdrop-blur-xl border border-slate-200/90 p-5 space-y-4 shadow-sm">
              
              {/* Header Block Gradient Semi-Transparan Rating Sales (Slate-900 to Purple-950) */}
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900/90 via-purple-950/85 to-slate-900/90 text-white p-3.5 sm:p-4 backdrop-blur-md border border-purple-900/40 shadow-sm">
                <div className="absolute top-0 right-1/4 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-purple-500/20 border border-purple-400/30 text-purple-300 shadow-inner">
                      <Trophy className="h-4 w-4 text-amber-400" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
                          Rating & Leaderboard Tim Sales
                        </h3>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-500/25 text-purple-200 border border-purple-400/30">
                          Internal & Reseller
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        Peringkat performa sales reps, realisasi target penjualan bulanan, dan total volume SPK.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-[11px] text-slate-200 bg-white/10 px-3 py-1 rounded-full border border-white/15 font-semibold tabular-nums backdrop-blur-sm flex items-center gap-1.5">
                      <span>Total Omset:</span>
                      <MoneyDisplay amount={periodOmzet} size="sm" color="text-amber-300" prefixColor="text-amber-200/70" />
                    </span>
                  </div>
                </div>
                <div className="absolute bottom-0 inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-purple-500/40 to-transparent" />
              </div>

              {/* TABEL SALES DENGAN STICKY HEADER */}
              <div className="overflow-x-auto overflow-y-auto max-h-[480px] rounded-2xl border border-slate-200/90 bg-white shadow-xs relative scrollbar-thin">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 z-20 shadow-xs">
                    <tr className="sticky top-0 z-20 bg-slate-900 text-white border-b border-purple-500/30 text-[11px] uppercase tracking-wider font-bold shadow-xs">
                      <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-slate-100 font-bold">Peringkat & Nama Sales</th>
                      <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-slate-100 font-bold">Pesanan Selesai</th>
                      <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-slate-100 font-bold">Progres Target</th>
                      <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-right text-slate-100 font-bold">Total Kontribusi Penjualan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {marketingPerformance.map((rep, idx) => {
                      const pct = Math.min(100, Math.round((rep.sales / rep.target) * 100));
                      return (
                        <tr key={rep.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <span className={`h-7 w-7 rounded-xl flex items-center justify-center font-bold text-xs ${
                                idx === 0 ? 'bg-amber-100 text-amber-800 border border-amber-300' : 'bg-slate-200 text-slate-600'
                              }`}>
                                #{idx + 1}
                              </span>
                              <div>
                                <span className="font-bold text-slate-900 block">{rep.name}</span>
                                <span className="text-[11px] text-slate-500">{rep.phone}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-700 tabular-nums">
                            {rep.ordersCount} SPK
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="w-40 space-y-1">
                              <div className="flex justify-between items-center text-[10px] text-slate-600">
                                <span className="font-bold">{pct}%</span>
                                <div className="flex items-center gap-1">
                                  <span>Target: <MoneyDisplay amount={rep.target} size="xs" color="text-slate-500" /></span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingEmployeeTarget({ id: rep.id, name: rep.name, target: rep.target });
                                      setTempEmpTargetInput(rep.target.toString());
                                    }}
                                    title="Edit Target Sales Ini"
                                    className="p-1 hover:bg-slate-200 text-indigo-600 rounded transition-colors cursor-pointer"
                                  >
                                    <Pencil className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                              <div className="w-full bg-slate-200/80 h-2 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-700 ${
                                    pct >= 100 ? 'bg-emerald-500' : pct >= 70 ? 'bg-indigo-500' : 'bg-amber-500'
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <MoneyDisplay amount={rep.sales} size="md" color="text-slate-900" />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Banner Shortcut ke Komisi Sales */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-purple-50 text-purple-700 border border-purple-100 shadow-2xs">
                    <DollarSign className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">
                      Rincian Estimasi Komisi & Insentif Tim Sales
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Formula transparan berdasarkan HPP riil dan margin profit 2% - 3% per SPK.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('COMMISSION')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs shadow-xs transition-all cursor-pointer shrink-0"
                >
                  <span>Buka Rincian Komisi Sales</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------------- */}
          {/* TAB 4: VOUCHER PROMO ENGINE                                         */}
          {/* ------------------------------------------------------------------- */}
          {activeTab === 'VOUCHERS' && (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-2xs">
              
              {/* Header Block Dark Slate */}
              <div className="relative overflow-hidden rounded-xl bg-slate-900 text-white p-3.5 sm:p-4 border border-slate-800 shadow-2xs">
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-white/10 border border-white/15 text-slate-200 shadow-inner">
                      <Tag className="h-4 w-4 text-slate-200" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
                          Engine Kode Promo & Diskon Konsumen
                        </h3>
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-slate-200 border border-white/15">
                          Voucher Control
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        Kontrol sakelar kupon diskon untuk form pemesanan online konsumen & katalog {brandName}.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-200 bg-white/10 px-3 py-1 rounded-full border border-white/15 font-semibold tabular-nums">
                      Aktif: <b className="text-white font-bold">{promoVouchers.filter(v => v.isActive).length}</b> / {promoVouchers.length} Kupon
                    </span>
                  </div>
                </div>
              </div>

              {voucherNotification && (
                <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold animate-fade-in">
                  ✓ {voucherNotification}
                </div>
              )}

              {/* TABEL VOUCHER DENGAN STICKY HEADER */}
              <div className="overflow-x-auto overflow-y-auto max-h-[480px] rounded-xl border border-slate-200 bg-white shadow-2xs relative scrollbar-thin">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 z-20 shadow-xs">
                    <tr className="sticky top-0 z-20 bg-slate-900 text-white border-b border-slate-800 text-[11px] uppercase tracking-wider font-bold shadow-xs">
                      <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-slate-100 font-bold">Kode Kupon</th>
                      <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-slate-100 font-bold">Deskripsi Diskon</th>
                      <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-slate-100 font-bold">Status Kupon</th>
                      <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-4 text-right text-slate-100 font-bold">Kontrol Sakelar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {promoVouchers.map((v) => (
                      <tr key={v.code} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-xs text-purple-800 bg-purple-50 border border-purple-200 px-2.5 py-0.5 rounded-md inline-block">
                            {v.code}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-700 font-medium">
                          {v.description}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full inline-block ${
                            v.isActive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {v.isActive ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => handleToggleVoucher(v.code, v.isActive)}
                            className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition-all cursor-pointer ${
                              v.isActive
                                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                                : 'bg-purple-700 hover:bg-purple-800 text-white font-bold shadow-xs'
                            }`}
                          >
                            {v.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------------- */}
          {/* TAB 5: TRAFIK WEBSITE LIVE & ANALISIS PENGUNJUNG                    */}
          {/* ------------------------------------------------------------------- */}
          {activeTab === 'WEB_TRAFFIC' && (
            <div className="space-y-4">
              <WebsiteVisitorAnalyticsSuite roleScope="OWNER" />
            </div>
          )}

        </div>
      )}

      {/* Modal Edit Target Sales Perorangan */}
      {editingEmployeeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Target className="h-5 w-5 text-indigo-600" />
                <h3 className="text-sm font-black text-slate-900">Setting Target Omset Sales</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setEditingEmployeeTarget(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Nama Sales Person:</p>
              <p className="text-sm font-black text-slate-900">{editingEmployeeTarget.name}</p>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Target Omzet Bulanan (Rp):
              </label>
              <input
                type="number"
                value={tempEmpTargetInput}
                onChange={(e) => setTempEmpTargetInput(e.target.value)}
                className="w-full rounded-xl border border-indigo-400 p-2.5 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Contoh: 35000000"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Target perorangan ini otomatis tersinkronisasi langsung ke Dashboard Marketing dan Dashboard Sales bersangkutan.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingEmployeeTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const val = parseInt(tempEmpTargetInput, 10);
                  if (!isNaN(val) && val >= 0) {
                    const updated = setEmployeeTarget(editingEmployeeTarget.id, val);
                    setRevenueConfig(updated);
                  }
                  setEditingEmployeeTarget(null);
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                Simpan Target Sales
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Pengaturan TTD Digital Direktur Utama */}
      <DirectorSignatureModal
        isOpen={isSigModalOpen}
        onClose={() => setIsSigModalOpen(false)}
      />

    </div>
  );
};
