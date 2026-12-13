'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Users, 
  Search, 
  Phone, 
  ShoppingBag, 
  Calendar, 
  DollarSign, 
  ExternalLink, 
  Download, 
  Building2, 
  CheckCircle2, 
  ShieldAlert, 
  Sparkles,
  ArrowUpDown,
  Filter,
  Trash2,
  MoreVertical,
  Edit3,
  X,
  Save,
  UserPlus,
  GraduationCap,
  BookOpen,
  School,
  Flame,
  Zap,
  Landmark,
  User,
  Briefcase,
  Store,
  Layers,
  Lock,
  Star,
  FileSpreadsheet,
  FileUp,
  FileDown,
  AlertTriangle,
  RefreshCw
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { UserRole } from '@/lib/types';
import { hasMenuAccess } from '@/lib/rolePermissionService';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { createWhatsAppDirectLink } from '@/lib/whatsapp';
import { ArmeyOfficialEmployee } from '@/lib/officialEmployeesData';
import { isSalesPersonMatch } from '@/lib/hppService';
import { DataTablePagination } from '@/components/common/DataTablePagination';
import { syncEngine } from '@/lib/syncEngine';
import { useCompanyBranding } from '@/lib/useCompanyBranding';


export type CustomerCategoryType = 
  | 'ALL'
  | 'SD'
  | 'SMP'
  | 'SMA'
  | 'UNIVERSITAS'
  | 'OSIS_MPK'
  | 'HIMA'
  | 'BEM'
  | 'KOMUNITAS'
  | 'INDIVIDU'
  | 'COMPANY'
  | 'UMKM';

export const CUSTOMER_CATEGORY_CONFIG: Record<
  CustomerCategoryType, 
  { label: string; icon: React.ComponentType<{ className?: string }>; badgeCls: string; iconCls: string }
> = {
  ALL: { label: 'Semua Kategori', icon: Layers, badgeCls: 'bg-slate-100 text-slate-800 border-slate-300', iconCls: 'text-slate-600' },
  SD: { label: 'Sekolah SD', icon: BookOpen, badgeCls: 'bg-emerald-50 text-emerald-800 border-emerald-200', iconCls: 'text-emerald-600' },
  SMP: { label: 'Sekolah SMP', icon: BookOpen, badgeCls: 'bg-cyan-50 text-cyan-800 border-cyan-200', iconCls: 'text-cyan-600' },
  SMA: { label: 'Sekolah SMA/SMK', icon: School, badgeCls: 'bg-blue-50 text-blue-800 border-blue-200', iconCls: 'text-blue-600' },
  UNIVERSITAS: { label: 'Universitas / Kampus', icon: GraduationCap, badgeCls: 'bg-purple-50 text-purple-800 border-purple-200', iconCls: 'text-purple-600' },
  OSIS_MPK: { label: 'OSIS / MPK', icon: Flame, badgeCls: 'bg-orange-50 text-orange-800 border-orange-200', iconCls: 'text-orange-600' },
  HIMA: { label: 'HIMA (Himpunan)', icon: Zap, badgeCls: 'bg-amber-50 text-amber-800 border-amber-200', iconCls: 'text-amber-600' },
  BEM: { label: 'BEM Kampus', icon: Landmark, badgeCls: 'bg-indigo-50 text-indigo-800 border-indigo-200', iconCls: 'text-indigo-600' },
  KOMUNITAS: { label: 'Komunitas / Klub', icon: Users, badgeCls: 'bg-rose-50 text-rose-800 border-rose-200', iconCls: 'text-rose-600' },
  INDIVIDU: { label: 'Individu / Personal', icon: User, badgeCls: 'bg-slate-50 text-slate-800 border-slate-200', iconCls: 'text-slate-600' },
  COMPANY: { label: 'Perusahaan / Company', icon: Briefcase, badgeCls: 'bg-teal-50 text-teal-800 border-teal-200', iconCls: 'text-teal-600' },
  UMKM: { label: 'UMKM / Brand', icon: Store, badgeCls: 'bg-pink-50 text-pink-800 border-pink-200', iconCls: 'text-pink-600' },
};

export function detectCustomerCategory(data: { 
  organization?: string; 
  name?: string; 
  notes?: string; 
  category?: CustomerCategoryType | string; 
}): CustomerCategoryType {
  if (data.category && data.category !== 'ALL' && CUSTOMER_CATEGORY_CONFIG[data.category as CustomerCategoryType]) {
    return data.category as CustomerCategoryType;
  }
  const text = `${data.organization || ''} ${data.name || ''} ${data.notes || ''}`.toLowerCase();
  
  if (/\b(osis|mpk)\b/.test(text)) return 'OSIS_MPK';
  if (/\b(hima|hmj|himpunan)\b/.test(text)) return 'HIMA';
  if (/\b(bem|dema|sema|kema)\b/.test(text)) return 'BEM';
  if (/\b(sd|sdn|min|madrasah ibtidaiyah)\b/.test(text)) return 'SD';
  if (/\b(smp|smpn|mts|tsanawiyah)\b/.test(text)) return 'SMP';
  if (/\b(sma|sman|smk|smkn|aliyah|man)\b/.test(text)) return 'SMA';
  if (/\b(universitas|univ|itb|unpad|upi|telkom|polban|polman|unjani|unpar|institut|politeknik|fakultas|pasundan|widyatama|maranatha|uinsgd)\b/.test(text)) return 'UNIVERSITAS';
  if (/\b(pt\b|cv\b|corp|company|corporate|holding|pindad|biofarma|bumn|dinas|instansi|kementerian|bank)\b/.test(text)) return 'COMPANY';
  if (/\b(umkm|brand|toko|kedai|kopi|distro|clothing|cafe|resto|butik|boutique|usaha|apparel)\b/.test(text)) return 'UMKM';
  if (/\b(komunitas|club|klub|fc|united|motor|bikers|gowes|esport|gaming|karang taruna|alumni|paguyuban)\b/.test(text)) return 'KOMUNITAS';

  return 'INDIVIDU';
}

export interface ManualCustomer {
  id: string;
  name: string;
  phone: string;
  organization?: string;
  category?: CustomerCategoryType;
  address?: string;
  email?: string;
  notes?: string;
  createdAt?: string;
  salesPerson?: string;
}

interface CustomerRecord {
  id: string;
  name: string;
  phone: string;
  organization: string;
  totalOrders: number;
  totalSpend: number;
  totalQtyPcs: number;
  lastOrderDate: string;
  lastSpkNumber: string;
  orders: MockOrder[];
  category: CustomerCategoryType;
  tier: 'VIP' | 'REGULAR' | 'NEW';
  address?: string;
  email?: string;
  notes?: string;
  salesPerson?: string;
}

interface CustomerDatabaseViewProps {
  orders: MockOrder[];
  currentRole: UserRole;
  currentEmployee?: ArmeyOfficialEmployee | null;
  onSelectOrder?: (order: MockOrder) => void;
  onDeleteCustomer?: (customerPhoneOrName: string) => void;
  onUpdateCustomerIdentity?: (oldKey: string, updates: { name: string; phone: string; organization: string }) => void;
}

export const CustomerDatabaseView: React.FC<CustomerDatabaseViewProps> = ({
  orders,
  currentRole,
  currentEmployee,
  onSelectOrder,
  onDeleteCustomer,
  onUpdateCustomerIdentity,
}) => {
  const branding = useCompanyBranding();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTier, setSelectedTier] = useState<'ALL' | 'VIP' | 'REGULAR' | 'NEW'>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<CustomerCategoryType>('ALL');
  const [newCustCategory, setNewCustCategory] = useState<CustomerCategoryType>('SMA');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null);
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<CustomerRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editOrg, setEditOrg] = useState('');

  // Reset page on filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedTier, selectedCategory]);

  // State untuk Input Konsumen Baru (Prospek / Klien Masa Lalu Sebelum SPK)
  const [manualCustomers, setManualCustomers] = useState<ManualCustomer[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustOrg, setNewCustOrg] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');
  const [newCustNotes, setNewCustNotes] = useState('');

  // State untuk Fitur Template & Import Masal Excel Database Konsumen (Khusus Role Owner)
  const excelFileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importParsedList, setImportParsedList] = useState<Array<{
    name: string;
    phone: string;
    category: CustomerCategoryType;
    organization: string;
    address: string;
    email: string;
    tier: 'VIP' | 'REGULAR' | 'NEW';
    notes: string;
    salesPerson: string;
    isDuplicate: boolean;
    duplicateReason?: string;
  }>>([]);
  const [importOverwriteDuplicates, setImportOverwriteDuplicates] = useState(true);
  const [isImporting, setIsImporting] = useState(false);

  useEffect(() => {
    const loadManual = async () => {
      // 1. Ambil dari localStorage terlebih dahulu sebagai respons instan
      let localList: ManualCustomer[] = [];
      try {
        const data = localStorage.getItem('armey_manual_customers');
        if (data) {
          localList = JSON.parse(data);
          setManualCustomers(localList);
        }
      } catch (e) {
        console.warn('Gagal load manual customers:', e);
      }

      // 2. Sinkronkan dengan server cloud /api/customers multi-device
      try {
        const res = await fetch('/api/customers');
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data)) {
            const serverList: ManualCustomer[] = json.data;
            const combinedMap = new Map<string, ManualCustomer>();
            localList.forEach((c) => combinedMap.set((c.phone || c.id || '').replace(/[^0-9]/g, '') || c.id, c));
            serverList.forEach((c) => combinedMap.set((c.phone || c.id || '').replace(/[^0-9]/g, '') || c.id, c));
            const merged = Array.from(combinedMap.values());
            setManualCustomers(merged);
            localStorage.setItem('armey_manual_customers', JSON.stringify(merged));

            // Jika ada data di lokal yang belum ada di server (misal diinput saat offline), upload ke server
            const serverPhoneSet = new Set(serverList.map((s) => (s.phone || s.id || '').replace(/[^0-9]/g, '')));
            for (const localCust of localList) {
              const cleanP = (localCust.phone || '').replace(/[^0-9]/g, '');
              if (cleanP && !serverPhoneSet.has(cleanP)) {
                fetch('/api/customers', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(localCust),
                }).catch(() => {});
              }
            }
          }
        }
      } catch (err) {
        console.warn('Gagal sync /api/customers:', err);
      }
    };

    loadManual();
    window.addEventListener('armey_customers_updated', loadManual);

    // Sinkronisasi berkala terkoordinasi via Unified Sync Engine (Tiap 3 pulsa / 15s)
    const unregisterSync = syncEngine.registerTask('customers_sync', loadManual, 3);

    return () => {
      window.removeEventListener('armey_customers_updated', loadManual);
      unregisterSync();
    };
  }, []);

  const isOwnerOrAdmin = ['owner', 'admin'].includes(currentRole) || (hasMenuAccess(currentRole, 'customer_database') && hasMenuAccess(currentRole, 'finance_pnl'));

  const effectiveEmployeeName = useMemo(() => {
    if (currentEmployee?.fullName) return currentEmployee.fullName;
    if (currentRole === 'digital_marketing') return 'Sandi Pamungkas S.I.Kom';
    if (currentRole === 'marketing') return 'Rapi Adriansyah, S.Sos';
    return '';
  }, [currentEmployee, currentRole]);

  // Simpan Konsumen Baru ke Database
  const handleSaveNewCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = newCustPhone.replace(/\D/g, '');
    if (!newCustName.trim() || !cleanPhone || cleanPhone.length < 9) {
      alert('Nama Konsumen dan Nomor WhatsApp/HP valid (minimal 9 digit angka) wajib diisi!');
      return;
    }
    const newCust: ManualCustomer = {
      id: 'cust_' + Date.now(),
      name: newCustName.trim(),
      phone: newCustPhone.trim(),
      organization: newCustOrg.trim() || '-',
      category: newCustCategory,
      address: newCustAddress.trim() || '-',
      notes: newCustNotes.trim() || '-',
      createdAt: new Date().toISOString().split('T')[0],
      salesPerson: effectiveEmployeeName || (isOwnerOrAdmin ? 'Owner Pabrik' : 'Tim Marketing'),
    };
    const updated = [newCust, ...manualCustomers];
    setManualCustomers(updated);
    try {
      localStorage.setItem('armey_manual_customers', JSON.stringify(updated));
    } catch (e) {
      console.warn(e);
    }
    window.dispatchEvent(new CustomEvent('armey_customers_updated'));

    // Sinkronkan ke server database pusat (Cloud VPS)
    fetch('/api/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCust),
    }).catch((err) => console.warn('Gagal simpan customer ke server:', err));

    setNewCustName('');
    setNewCustPhone('');
    setNewCustOrg('');
    setNewCustAddress('');
    setNewCustNotes('');
    setIsAddModalOpen(false);
    alert(`Konsumen "${newCust.name}" berhasil ditambahkan ke database CRM!`);
  };

  // Agregasi otomatis seluruh data pemesan dari riwayat pesanan & input manual
  // Pembatasan Akses: Owner/Admin melihat SEMUA konsumen, sedangkan Marketing (Rapi/Sandi) HANYA melihat konsumen closing miliknya sendiri
  const customers: CustomerRecord[] = useMemo(() => {
    const customerMap = new Map<string, {
      name: string;
      phone: string;
      organization: string;
      orders: MockOrder[];
      isManualOnly?: boolean;
      createdAt?: string;
      category?: CustomerCategoryType;
    }>();

    // 1. Filter orders sesuai kepemilikan sales person
    const scopedOrders = isOwnerOrAdmin || !effectiveEmployeeName
      ? orders
      : orders.filter((o) => {
          const sp = o.salesPerson || o.createdBy || '';
          return isSalesPersonMatch(sp, effectiveEmployeeName);
        });

    // 2. Filter input manual sesuai kepemilikan sales person
    const scopedManual = isOwnerOrAdmin || !effectiveEmployeeName
      ? manualCustomers
      : manualCustomers.filter((mc) => {
          if (!mc.salesPerson) return false;
          return isSalesPersonMatch(mc.salesPerson, effectiveEmployeeName);
        });

    // Loop orders yang lolos filter
    scopedOrders.forEach((o) => {
      const key = (o.customerPhone && o.customerPhone.trim().length > 5)
        ? o.customerPhone.replace(/[^0-9]/g, '')
        : o.customerName.trim().toLowerCase();

      if (!key) return;

      const existing = customerMap.get(key);
      if (existing) {
        existing.orders.push(o);
        if (o.organization && (!existing.organization || existing.organization === '-')) {
          existing.organization = o.organization;
        }
      } else {
        customerMap.set(key, {
          name: o.customerName,
          phone: o.customerPhone || '0821-xxxx-xxxx',
          organization: o.organization || '-',
          orders: [o],
        });
      }
    });

    // Gabungkan manual customers yang lolos filter
    scopedManual.forEach((mc) => {
      const key = (mc.phone && mc.phone.trim().length > 5)
        ? mc.phone.replace(/[^0-9]/g, '')
        : mc.name.trim().toLowerCase();

      if (!key) return;

      const existing = customerMap.get(key);
      if (existing) {
        if (mc.organization && (!existing.organization || existing.organization === '-')) {
          existing.organization = mc.organization;
        }
      } else {
        customerMap.set(key, {
          name: mc.name,
          phone: mc.phone,
          organization: mc.organization || '-',
          orders: [],
          isManualOnly: true,
          createdAt: mc.createdAt,
        });
      }
    });

    const list: CustomerRecord[] = [];
    customerMap.forEach((val, key) => {
      // Urutkan pesanan konsumen dari yang terbaru
      const detectedCat = detectCustomerCategory({
        organization: val.organization,
        name: val.name,
        category: val.category,
      });
      val.orders.sort((a, b) => (b.orderDate || '').localeCompare(a.orderDate || ''));
      const totalSpend = val.orders.reduce((acc, curr) => acc + (curr.totalPrice || 0), 0);
      const totalQtyPcs = val.orders.reduce((acc, curr) => acc + (curr.totalQty || 0), 0);
      const latestOrder = val.orders[0];

      let tier: 'VIP' | 'REGULAR' | 'NEW' = 'NEW';
      if (totalSpend >= 15000000 || val.orders.length >= 3) {
        tier = 'VIP';
      } else if (val.orders.length >= 2 || totalSpend >= 5000000) {
        tier = 'REGULAR';
      }

      list.push({
        id: key,
        name: val.name,
        phone: val.phone,
        organization: val.organization,
        totalOrders: val.orders.length,
        totalSpend,
        totalQtyPcs,
        lastOrderDate: latestOrder?.orderDate || val.createdAt || 'Belum Ada SPK',
        lastSpkNumber: latestOrder?.spkNumber || 'Prospek / Non-SPK',
        orders: val.orders,
        category: detectedCat,
        tier,
      });
    });

    // Urutkan dari total belanja (LTV) tertinggi
    return list.sort((a, b) => b.totalSpend - a.totalSpend);
  }, [orders, manualCustomers, isOwnerOrAdmin, effectiveEmployeeName]);

  // Filter pencarian
  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const matchSearch =
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.organization.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.phone.includes(searchQuery);

      if (!matchSearch) return false;
      if (selectedTier !== 'ALL' && c.tier !== selectedTier) return false;
      if (selectedCategory !== 'ALL' && c.category !== selectedCategory) return false;

      return true;
    });
  }, [customers, searchQuery, selectedTier]);

  const paginatedCustomers = useMemo(() => {
    if (pageSize >= 999999) return filteredCustomers;
    const startIndex = (currentPage - 1) * pageSize;
    return filteredCustomers.slice(startIndex, startIndex + pageSize);
  }, [filteredCustomers, currentPage, pageSize]);

  // Statistik Ringkas
  const totalLtv = customers.reduce((acc, c) => acc + c.totalSpend, 0);
  const repeatCustomerCount = customers.filter((c) => c.totalOrders > 1).length;
  const vipCount = customers.filter((c) => c.tier === 'VIP').length;

  // Proteksi Hak Akses: Diizinkan untuk Owner, Admin, Tim Marketing, atau role dengan izin customer_database
  if (!['owner', 'admin', 'marketing', 'digital_marketing'].includes(currentRole) && !hasMenuAccess(currentRole, 'customer_database')) {
    return (
      <div className="rounded-2xl border-2 border-rose-200 bg-rose-50/70 p-8 text-center space-y-3 my-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h3 className="text-lg font-black text-rose-950">Akses Dibatasi Khusus Komersial</h3>
        <p className="text-xs text-rose-700 max-w-md mx-auto leading-relaxed">
          Database Konsumen memuat arsip nomor kontak, riwayat belanja (LTV), dan data penting pelanggan konveksi yang hanya diizinkan untuk dibuka oleh Owner, Admin, dan Tim Marketing {branding.legalName}.
        </p>
        <span className="inline-block px-3 py-1 rounded-full bg-rose-200 text-rose-900 text-[11px] font-bold">
          Peran Anda Saat Ini: {currentRole.toUpperCase()}
        </span>
      </div>
    );
  }

  // Export Data Konsumen ke Format CSV
  const handleExportCsv = () => {
    const headers = ['ID/Kunci', 'Nama Konsumen', 'Instansi/Organisasi', 'No WhatsApp', 'Total Frekuensi Order', 'Total Volume Pcs', 'Total Nilai Belanja (LTV)', 'Tanggal Order Terakhir', 'No SPK Terakhir', 'Kategori Pelanggan'];
    const rows = customers.map((c) => [
      `"${c.id}"`,
      `"${c.name}"`,
      `"${c.organization}"`,
      `"${c.phone}"`,
      c.totalOrders,
      c.totalQtyPcs,
      c.totalSpend,
      `"${c.lastOrderDate}"`,
      `"${c.lastSpkNumber}"`,
      `"${c.tier}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `DATABASE_KONSUMEN_ARMEY_CUSTOM_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Ekspor Database Konsumen ke File Excel (.xlsx)
  const handleExportExcel = async () => {
    try {
      const XLSX = await import('xlsx');
      const wb = XLSX.utils.book_new();

      const headers = [
        'No',
        'Nama Lengkap Konsumen',
        'No. WhatsApp / HP',
        'Kategori Segmen',
        'Instansi / Lembaga / Perusahaan',
        'Total Belanja (Rp)',
        'Total Order (SPK)',
        'Total Kuantitas (Pcs)',
        'Tanggal Order Terakhir',
        'Nomor SPK Terakhir',
        'Status Klien (Tier)'
      ];

      const rowsData = customers.map((c, idx) => [
        idx + 1,
        c.name,
        c.phone,
        CUSTOMER_CATEGORY_CONFIG[c.category]?.label || c.category,
        c.organization || '-',
        c.totalSpend,
        c.totalOrders,
        c.totalQtyPcs,
        c.lastOrderDate,
        c.lastSpkNumber,
        c.tier
      ]);

      const wsData = [headers, ...rowsData];
      const ws = XLSX.utils.aoa_to_sheet(wsData);

      ws['!cols'] = [
        { wch: 6 },
        { wch: 28 },
        { wch: 18 },
        { wch: 24 },
        { wch: 32 },
        { wch: 20 },
        { wch: 18 },
        { wch: 20 },
        { wch: 22 },
        { wch: 24 },
        { wch: 14 }
      ];

      XLSX.utils.book_append_sheet(wb, ws, 'DATABASE_KONSUMEN');

      const dateStr = new Date().toISOString().split('T')[0];
      XLSX.writeFile(wb, `DATABASE_KONSUMEN_ARMEY_${dateStr}.xlsx`);
    } catch (err: any) {
      console.error('Gagal export database konsumen ke Excel:', err);
      alert('Gagal mengekspor data ke file Excel: ' + (err?.message || 'Error'));
    }
  };

  // Upload dan Parse File Template Excel Konsumen (.xlsx, .xls, .csv)
  const handleExcelFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const XLSX = await import('xlsx');
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });

      // Cari sheet data konsumen
      const targetSheetName =
        wb.SheetNames.find((n) =>
          n.toUpperCase().includes('DATA_KONSUMEN') ||
          n.toUpperCase().includes('KONSUMEN') ||
          n.toUpperCase().includes('CUSTOMER') ||
          n.toUpperCase().includes('PELANGGAN')
        ) || wb.SheetNames[0];

      const ws = wb.Sheets[targetSheetName];
      if (!ws) {
        alert('File Excel tidak memiliki lembar kerja data konsumen yang valid.');
        return;
      }

      const rawRows: Record<string, any>[] = XLSX.utils.sheet_to_json(ws, { defval: '' });
      if (!rawRows || rawRows.length === 0) {
        alert('Tidak ada baris data konsumen yang ditemukan di dalam file Excel.');
        return;
      }

      const normalizeHeader = (str: string) => {
        return str.toLowerCase().replace(/[*()[\]_\-\/]/g, ' ').replace(/\s+/g, ' ').trim();
      };

      const parsedCustomers: Array<{
        name: string;
        phone: string;
        category: CustomerCategoryType;
        organization: string;
        address: string;
        email: string;
        tier: 'VIP' | 'REGULAR' | 'NEW';
        notes: string;
        salesPerson: string;
        isDuplicate: boolean;
        duplicateReason?: string;
      }> = [];

      for (let i = 0; i < rawRows.length; i++) {
        const raw = rawRows[i];

        const rowMap: Record<string, any> = {};
        for (const key of Object.keys(raw)) {
          rowMap[normalizeHeader(key)] = raw[key];
        }

        const getVal = (candidates: string[]) => {
          for (const cand of candidates) {
            for (const key of Object.keys(rowMap)) {
              if (key === cand || key.includes(cand)) {
                return rowMap[key];
              }
            }
          }
          return '';
        };

        const name = String(getVal(['nama lengkap konsumen', 'nama lengkap', 'nama konsumen', 'nama klien', 'nama', 'client name']) || '').trim();
        if (!name || name.toLowerCase().startsWith('catatan') || name.toLowerCase().startsWith('kolom bertanda')) {
          continue;
        }

        // Parse nomor telepon / WhatsApp
        const rawPhone = String(getVal(['no whatsapp', 'no wa', 'whatsapp', 'nomor whatsapp', 'no hp', 'nomor hp', 'telepon', 'phone']) || '').trim();
        let cleanDigits = rawPhone.replace(/[^0-9]/g, '');
        if (cleanDigits.startsWith('628')) {
          cleanDigits = '08' + cleanDigits.slice(3);
        } else if (cleanDigits.startsWith('8')) {
          cleanDigits = '0' + cleanDigits;
        }
        const phone = cleanDigits || rawPhone || '-';

        // Parse Kategori
        const rawCategory = String(getVal(['kategori segmen konsumen', 'kategori segmen', 'kategori', 'segmen', 'category']) || '').trim().toUpperCase();
        let category: CustomerCategoryType = 'INDIVIDU';
        if (CUSTOMER_CATEGORY_CONFIG[rawCategory as CustomerCategoryType]) {
          category = rawCategory as CustomerCategoryType;
        } else {
          category = detectCustomerCategory({
            organization: String(getVal(['instansi', 'organisasi', 'perusahaan', 'sekolah']) || ''),
            name,
            notes: String(getVal(['catatan', 'keterangan']) || ''),
          });
        }

        const organization = String(getVal(['instansi organisasi sekolah perusahaan', 'instansi', 'organisasi', 'perusahaan', 'sekolah', 'kampus', 'lembaga']) || '-').trim();
        const address = String(getVal(['alamat domisili pengiriman', 'alamat pengiriman', 'alamat domisili', 'alamat', 'address']) || '-').trim();
        const email = String(getVal(['email konsumen', 'email', 'e mail']) || '').trim();

        const rawTier = String(getVal(['status klien', 'status', 'tier']) || '').trim().toUpperCase();
        let tier: 'VIP' | 'REGULAR' | 'NEW' = 'NEW';
        if (rawTier.includes('VIP')) tier = 'VIP';
        else if (rawTier.includes('REGULAR') || rawTier.includes('REG')) tier = 'REGULAR';

        const notes = String(getVal(['catatan klien kebutuhan produk', 'catatan klien', 'catatan', 'keterangan', 'notes']) || '-').trim();
        const salesPerson = String(getVal(['sales person pic marketing', 'sales person', 'pic marketing', 'sales', 'pic']) || effectiveEmployeeName || (isOwnerOrAdmin ? 'Owner Pabrik' : 'Tim Marketing')).trim();

        // Duplikasi check
        let isDuplicate = false;
        let duplicateReason = '';

        const cleanMatchPhone = phone.replace(/[^0-9]/g, '');
        const cleanMatchName = name.toLowerCase().trim();

        const existingCust = customers.find((c) => {
          const cPhone = (c.phone || '').replace(/[^0-9]/g, '');
          if (cleanMatchPhone && cleanMatchPhone.length > 5 && cPhone && (cPhone === cleanMatchPhone || cPhone.includes(cleanMatchPhone) || cleanMatchPhone.includes(cPhone))) {
            duplicateReason = `Nomor WA ${phone} sudah ada atas nama "${c.name}"`;
            return true;
          }
          if (c.name.toLowerCase().trim() === cleanMatchName) {
            duplicateReason = `Nama "${name}" sudah terdaftar di database`;
            return true;
          }
          return false;
        });

        if (existingCust) {
          isDuplicate = true;
        }

        parsedCustomers.push({
          name,
          phone,
          category,
          organization,
          address,
          email,
          tier,
          notes,
          salesPerson,
          isDuplicate,
          duplicateReason,
        });
      }

      if (parsedCustomers.length === 0) {
        alert('Tidak ada baris data konsumen yang valid untuk diimpor.');
        return;
      }

      setImportParsedList(parsedCustomers);
      setIsImportModalOpen(true);
      if (excelFileInputRef.current) {
        excelFileInputRef.current.value = '';
      }
    } catch (err: any) {
      console.error('Gagal membaca file template Excel konsumen:', err);
      alert('Gagal membaca file Excel: ' + (err?.message || 'Format tidak didukung'));
      if (excelFileInputRef.current) {
        excelFileInputRef.current.value = '';
      }
    }
  };

  // Konfirmasi Impor Masal Konsumen ke State Lokal & Cloud Server
  const handleConfirmImport = async () => {
    if (importParsedList.length === 0) return;
    setIsImporting(true);

    try {
      const today = new Date().toISOString().split('T')[0];
      const itemsToImport: ManualCustomer[] = [];

      for (const item of importParsedList) {
        if (!item.name || !item.phone) continue;
        if (item.isDuplicate && !importOverwriteDuplicates) continue;

        itemsToImport.push({
          id: 'cust_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
          name: item.name,
          phone: item.phone,
          organization: item.organization || '-',
          category: item.category,
          address: item.address || '-',
          email: item.email || '',
          notes: item.notes || '-',
          createdAt: today,
          salesPerson: item.salesPerson || effectiveEmployeeName || (isOwnerOrAdmin ? 'Owner Pabrik' : 'Tim Marketing'),
        });
      }

      if (itemsToImport.length === 0) {
        alert('Tidak ada data konsumen baru yang dipilih untuk diimpor.');
        setIsImporting(false);
        return;
      }

      // Update state lokal manualCustomers
      const existingMap = new Map<string, ManualCustomer>();
      manualCustomers.forEach((mc) => {
        const key = (mc.phone || '').replace(/[^0-9]/g, '') || mc.name.toLowerCase().trim();
        existingMap.set(key, mc);
      });

      itemsToImport.forEach((newItem) => {
        const key = (newItem.phone || '').replace(/[^0-9]/g, '') || newItem.name.toLowerCase().trim();
        if (existingMap.has(key)) {
          if (importOverwriteDuplicates) {
            existingMap.set(key, { ...existingMap.get(key)!, ...newItem });
          }
        } else {
          existingMap.set(key, newItem);
        }
      });

      const updatedList = Array.from(existingMap.values());
      setManualCustomers(updatedList);
      try {
        localStorage.setItem('armey_manual_customers', JSON.stringify(updatedList));
      } catch (e) {
        console.warn(e);
      }
      window.dispatchEvent(new CustomEvent('armey_customers_updated'));

      // Kirim ke server cloud /api/customers secara masal
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bulk: true, customers: itemsToImport }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.message || `Status server ${res.status}`);
      }

      alert(`Berhasil mengimpor ${itemsToImport.length} data konsumen ke database CRM!`);
      setIsImportModalOpen(false);
      setImportParsedList([]);
    } catch (err: any) {
      console.error('Gagal import konsumen ke server:', err);
      alert('Terjadi kesalahan saat menyimpan data konsumen: ' + (err?.message || 'Unknown error'));
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header View */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 to-amber-600 text-slate-950 font-black shadow-md shadow-amber-500/20">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <span>Database Konsumen & Riwayat Pelanggan</span>
                {isOwnerOrAdmin ? (
                  <span className="rounded-full bg-amber-50 text-amber-900 border border-amber-300 text-[10px] font-black px-2.5 py-0.5 inline-flex items-center gap-1">
                    <Sparkles className="h-3 w-3 text-amber-600" />
                    <span>Akses Owner (Semua Pelanggan)</span>
                  </span>
                ) : (
                  <span className="rounded-full bg-emerald-50 text-emerald-900 border border-emerald-300 text-[10px] font-black px-2.5 py-0.5 inline-flex items-center gap-1">
                    <Lock className="h-3 w-3 text-emerald-600" />
                    <span>Data Pribadi: {effectiveEmployeeName}</span>
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-500">
                {isOwnerOrAdmin
                  ? `Menampilkan rekap seluruh database konsumen, kontak klien, dan LTV omzet ${branding.brandName}.`
                  : `Menampilkan hanya database kontak konsumen yang Anda closing / tangani (${effectiveEmployeeName}). Data pelanggan sales lain dirahasiakan.`}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Input File Tersembunyi untuk Import Excel Masal */}
          <input
            ref={excelFileInputRef}
            type="file"
            accept=".xlsx, .xls, .csv"
            onChange={handleExcelFileSelected}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 px-3.5 py-2 text-xs font-black shadow-2xs transition-all cursor-pointer active:scale-95"
            title="Tambah Konsumen Baru / Prospek ke Database CRM"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>+ Tambah Konsumen Baru</span>
          </button>

          {/* Fitur Khusus Role Owner & Admin: Template Excel & Upload Masal */}
          {isOwnerOrAdmin && (
            <>
              {/* Unduh Template Excel */}
              <a
                href="/api/download/template-konsumen-excel"
                download="TEMPLATE_DATABASE_KONSUMEN_ARMEY_ERP.xlsx"
                className="flex items-center gap-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 px-3 py-2 text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-2xs"
                title="Unduh format template Excel (.xlsx) untuk isi data konsumen secara masal (Khusus Role Owner)"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                <span>Unduh Template Excel</span>
              </a>

              {/* Unggah / Import Excel Masal */}
              <button
                type="button"
                onClick={() => excelFileInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-300 px-3 py-2 text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-2xs"
                title="Unggah file template Excel database konsumen untuk input masal ke CRM (Khusus Role Owner)"
              >
                <FileUp className="h-3.5 w-3.5 text-blue-700" />
                <span>Unggah / Import Excel</span>
              </button>

              {/* Ekspor Excel .xlsx */}
              <button
                type="button"
                onClick={handleExportExcel}
                className="flex items-center gap-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-300 px-3 py-2 text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-2xs"
                title="Ekspor seluruh database konsumen ke format Excel (.xlsx)"
              >
                <FileDown className="h-3.5 w-3.5 text-teal-700" />
                <span>Ekspor Excel (.xlsx)</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 shadow-2xs transition-all cursor-pointer active:scale-95"
            title="Download Rekap Seluruh Database Konsumen ke Spreadsheet CSV"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Ringkas */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Konsumen Terdaftar
          </span>
          <p className="text-2xl font-black text-slate-950 mt-1">
            {customers.length} <span className="text-xs font-semibold text-slate-500">Klien</span>
          </p>
          <span className="text-[10px] text-emerald-600 font-semibold mt-0.5 block">
            {repeatCustomerCount} pelanggan repeat order ({Math.round((repeatCustomerCount / (customers.length || 1)) * 100)}%)
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Akumulasi Omzet (LTV)
          </span>
          <p className="text-xl font-black text-indigo-950 mt-1">
            {formatRupiah(totalLtv)}
          </p>
          <span className="text-[10px] text-slate-500 font-semibold mt-0.5 block">
            Rata-rata: {formatRupiah(Math.round(totalLtv / (customers.length || 1)))} / klien
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Pelanggan VIP / Prioritas
          </span>
          <p className="text-2xl font-black text-amber-600 mt-1">
            {vipCount} <span className="text-xs font-semibold text-slate-500">Mitra</span>
          </p>
          <span className="text-[10px] text-amber-700 font-semibold mt-0.5 block">
            Belanja di atas Rp 15 Juta atau ≥3x order
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Produksi Terkirim
          </span>
          <p className="text-2xl font-black text-slate-900 mt-1">
            {customers.reduce((acc, c) => acc + c.totalQtyPcs, 0).toLocaleString('id-ID')} <span className="text-xs font-semibold text-slate-500">Pcs</span>
          </p>
          <span className="text-[10px] text-indigo-600 font-semibold mt-0.5 block">
            Seluruh pesanan {branding.brandName}
          </span>
        </div>
      </div>

      
      {/* 4. Bar Tombol Filter Kategori CRM (Sekolah SD, SMP, SMA, Kampus, OSIS, HIMA, BEM, Komunitas, Individu, Perusahaan, UMKM) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-xs space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black uppercase text-slate-800 tracking-wider flex items-center gap-1.5">
            <Filter className="h-4 w-4 text-amber-500" />
            Filter Segmen Kategori Konsumen:
          </span>
          <span className="text-[11px] text-slate-500 font-semibold">
            Menampilkan <b>{filteredCustomers.length}</b> dari {customers.length} Klien
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
          {(Object.keys(CUSTOMER_CATEGORY_CONFIG) as CustomerCategoryType[]).map((catKey) => {
            const conf = CUSTOMER_CATEGORY_CONFIG[catKey];
            const IconComponent = conf.icon;
            const isActive = selectedCategory === catKey;
            const countInCat = catKey === 'ALL'
              ? customers.length
              : customers.filter((c) => c.category === catKey).length;

            return (
              <button
                key={catKey}
                type="button"
                onClick={() => setSelectedCategory(catKey)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-2 border ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm ring-2 ring-slate-900/20'
                    : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 shadow-2xs'
                }`}
              >
                <IconComponent className={`h-3.5 w-3.5 ${isActive ? 'text-amber-400' : conf.iconCls}`} />
                <span>{conf.label}</span>
                <span className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full ${
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}>
                  {countInCat}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter & Bar Pencarian */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama pemesan, instansi, atau no. WhatsApp..."
            className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:outline-none shadow-2xs"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-xs font-bold text-slate-500 mr-1 flex items-center gap-1">
            <Filter className="h-3.5 w-3.5" /> Filter:
          </span>
          {(['ALL', 'VIP', 'REGULAR', 'NEW'] as const).map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setSelectedTier(tier)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                selectedTier === tier
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {tier === 'ALL' && <span>Semua Klien</span>}
              {tier === 'VIP' && (
                <>
                  <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
                  <span>VIP Mitra</span>
                </>
              )}
              {tier === 'REGULAR' && <span>Langganan</span>}
              {tier === 'NEW' && <span>Konsumen Baru</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Tabel Database Konsumen dengan Sticky Header */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="overflow-x-auto overflow-y-auto max-h-[580px] relative scrollbar-thin">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 z-20 shadow-xs">
              <tr className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200 shadow-xs">
                <th className="sticky top-0 z-20 bg-slate-100 py-3 px-4">Profil Konsumen</th>
                <th className="sticky top-0 z-20 bg-slate-100 py-3 px-4">Kontak & Instansi</th>
                <th className="sticky top-0 z-20 bg-slate-100 py-3 px-4 text-center">Frekuensi Order</th>
                <th className="sticky top-0 z-20 bg-slate-100 py-3 px-4 text-right">Total Belanja (LTV)</th>
                <th className="sticky top-0 z-20 bg-slate-100 py-3 px-4">Pesanan Terakhir</th>
                <th className="sticky top-0 z-20 bg-slate-100 py-3 px-4 text-center">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    <Users className="h-10 w-10 mx-auto mb-2 opacity-30" />
                    <p className="font-semibold text-xs text-slate-600">
                      {isOwnerOrAdmin
                        ? 'Tidak ada data konsumen yang sesuai dengan filter.'
                        : `Belum ada data konsumen yang tercatat atas nama closing Anda (${effectiveEmployeeName}).`}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {isOwnerOrAdmin
                        ? 'Gunakan tombol "+ Tambah Konsumen Baru" untuk mendaftarkan kontak prospek.'
                        : 'Konsumen akan otomatis masuk ke database pribadi Anda begitu Anda membuat SPK baru atau menginput konsumen manual.'}
                    </p>
                  </td>
                </tr>
              ) : (
                paginatedCustomers.map((cust) => {
                  const cleanPhone = cust.phone.replace(/[^0-9]/g, '');
                  const waUrl = createWhatsAppDirectLink(
                    cleanPhone,
                    `Halo Kak ${cust.name}! Salam hormat dari ${branding.legalName}. Kami ingin menanyakan apakah ada kebutuhan seragam/pakaian baru yang dapat kami bantu proseskan kembali? Terima kasih! 🙏`
                  );

                  return (
                    <tr key={cust.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className={`flex h-9 w-9 items-center justify-center rounded-xl text-xs font-black shadow-2xs ${
                            cust.tier === 'VIP'
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : cust.tier === 'REGULAR'
                              ? 'bg-indigo-100 text-indigo-900 border border-indigo-300'
                              : 'bg-slate-100 text-slate-800 border border-slate-300'
                          }`}>
                            {cust.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                              <span>{cust.name}</span>
                              {cust.tier === 'VIP' && (
                                <span className="rounded bg-amber-500 text-slate-950 text-[9px] font-black px-1.5 py-0.2">
                                  VIP
                                </span>
                              )}
                            </p>
                            <span className="text-[10px] text-slate-400">
                              ID Klien: {cust.id.slice(0, 10)}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="space-y-0.5">
                          {(() => {
                            const catConf = CUSTOMER_CATEGORY_CONFIG[cust.category] || CUSTOMER_CATEGORY_CONFIG.INDIVIDU;
                            const CatIcon = catConf.icon;
                            return (
                              <div className="space-y-1">
                                <div className="flex items-center gap-1 flex-wrap">
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border inline-flex items-center gap-1.5 ${catConf.badgeCls}`}>
                                    <CatIcon className={`h-3 w-3 ${catConf.iconCls}`} />
                                    <span>{catConf.label}</span>
                                  </span>
                                </div>
                                <p className="font-semibold text-slate-800 text-[11px] flex items-center gap-1">
                                  <Building2 className="h-3 w-3 text-slate-400" />
                                  <span>{cust.organization}</span>
                                </p>
                              </div>
                            );
                          })()}
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono text-emerald-700 hover:text-emerald-800 hover:underline inline-flex items-center gap-1 text-[11px] font-bold"
                          >
                            <Phone className="h-3 w-3 text-emerald-600" />
                            <span>{cust.phone}</span>
                          </a>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span className="inline-block rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 font-black text-indigo-900 text-xs">
                          {cust.totalOrders}x Order
                        </span>
                        <span className="block text-[10px] text-slate-400 mt-0.5">
                          ({cust.totalQtyPcs} pcs)
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <span className="font-black text-slate-900 text-xs block">
                          {formatRupiah(cust.totalSpend)}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          Total Omzet Terbayar
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div>
                          <span className="font-mono font-bold text-slate-800 text-xs block">
                            {cust.lastSpkNumber}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {formatDateIndo(cust.lastOrderDate)}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedCustomer(cust)}
                            className="rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer"
                            title="Buka Riwayat Seluruh SPK Konsumen Ini"
                          >
                            Riwayat ({cust.orders.length})
                          </button>

                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white p-1 text-[11px] transition-all cursor-pointer shadow-2xs"
                            title="Chat WhatsApp Konsumen"
                          >
                            <Phone className="h-3.5 w-3.5" />
                          </a>

                          {/* Menu Titik Tiga (Edit Identitas & Hapus Konsumen) */}
                          <div className="relative inline-block text-left">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenDropdownId(openDropdownId === cust.id ? null : cust.id);
                              }}
                              className="rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 p-1.5 transition-all cursor-pointer border border-slate-200"
                              title="Pilihan Tindakan (Titik Tiga)"
                            >
                              <MoreVertical className="h-3.5 w-3.5" />
                            </button>

                            {openDropdownId === cust.id && (
                              <>
                                <div
                                  className="fixed inset-0 z-40"
                                  onClick={() => setOpenDropdownId(null)}
                                />
                                <div className="absolute right-0 top-full mt-1 w-44 rounded-xl bg-white shadow-xl border border-slate-200 p-1 z-50 text-left animate-in fade-in">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenDropdownId(null);
                                      setEditingCustomer(cust);
                                      setEditName(cust.name);
                                      setEditPhone(cust.phone);
                                      setEditOrg(cust.organization === '-' ? '' : cust.organization);
                                    }}
                                    className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:text-indigo-900 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                                  >
                                    <Edit3 className="h-3.5 w-3.5 text-indigo-600" />
                                    <span>Edit Identitas</span>
                                  </button>

                                  {onDeleteCustomer && isOwnerOrAdmin && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenDropdownId(null);
                                        if (confirm(`Yakin ingin MENGHAPUS SELURUH DATA & RIWAYAT pesanan konsumen "${cust.name}" (${cust.totalOrders} SPK)?`)) {
                                          onDeleteCustomer(cust.phone || cust.name);
                                        }
                                      }}
                                      className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                                      <span>Hapus Konsumen (Owner)</span>
                                    </button>
                                  )}
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <DataTablePagination
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={filteredCustomers.length}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          itemName="konsumen"
        />
      </div>

      {/* Drawer / Modal Riwayat SPK Konsumen Tertentu */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-base font-black text-slate-950 flex items-center gap-2">
                  <span>Riwayat Pesanan: {selectedCustomer.name}</span>
                  {selectedCustomer.tier === 'VIP' && (
                    <span className="rounded bg-amber-500 text-slate-950 text-[10px] font-black px-2 py-0.5">
                      VIP
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-500">
                  Instansi: <b>{selectedCustomer.organization}</b> • WA: <b>{selectedCustomer.phone}</b> • Total LTV: <b className="text-indigo-950 font-mono">{formatRupiah(selectedCustomer.totalSpend)}</b>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800 transition-all cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2">
              {selectedCustomer.orders.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <p className="font-bold text-slate-900 font-mono text-xs">{ord.spkNumber}</p>
                    <p className="text-slate-600">
                      Model: <b>{ord.productType}</b> ({ord.totalQty} pcs) • Bahan: {ord.fabricType}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Tgl Order: {formatDateIndo(ord.orderDate || '')} • Deadline: {ord.deadline}
                    </p>
                  </div>

                  <div className="text-right space-y-1">
                    <span className="font-black text-slate-900 block font-mono">
                      {formatRupiah(ord.totalPrice)}
                    </span>
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                      ord.paymentStatus === 'PAID'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {ord.paymentStatus === 'PAID' ? 'LUNAS' : 'BELUM LUNAS'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              {onDeleteCustomer && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Yakin ingin MENGHAPUS SELURUH DATA & RIWAYAT pesanan konsumen "${selectedCustomer.name}" (${selectedCustomer.orders.length} SPK)?`)) {
                      onDeleteCustomer(selectedCustomer.phone || selectedCustomer.name);
                      setSelectedCustomer(null);
                    }
                  }}
                  className="rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-2 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs active:scale-95"
                >
                  <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                  <span>Hapus Riwayat Konsumen Ini</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="rounded-xl bg-slate-900 text-white px-4 py-2 text-xs font-bold hover:bg-slate-800 cursor-pointer ml-auto"
              >
                Tutup Riwayat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL EDIT IDENTITAS KONSUMEN (NAMA, NO HP, INSTANSI) */}
      {editingCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="relative max-w-md w-full rounded-2xl bg-white p-5 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b pb-2.5">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <Edit3 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Edit Identitas Konsumen</h3>
                  <p className="text-[10px] text-slate-500">Perbarui nama, nomor WA, dan instansi konsumen</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!editName.trim()) {
                  alert('Nama konsumen tidak boleh kosong!');
                  return;
                }
                const cleanPhone = editPhone.replace(/\D/g, '');
                if (!cleanPhone || cleanPhone.length < 9) {
                  alert('Nomor WhatsApp / HP tidak valid! Masukkan hanya nomor telepon yang benar (minimal 9 digit angka).');
                  return;
                }
                if (onUpdateCustomerIdentity && editingCustomer) {
                  onUpdateCustomerIdentity(editingCustomer.phone || editingCustomer.name, {
                    name: editName.trim(),
                    phone: cleanPhone,
                    organization: editOrg.trim() || '-',
                  });
                }
                setEditingCustomer(null);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Nama Lengkap Konsumen *
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Contoh: Najwan"
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs font-semibold focus:border-indigo-600 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Nomor WhatsApp / HP *
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value.replace(/\D/g, ''))}
                  onKeyDown={(e) => {
                    if (
                      !/^\d$/.test(e.key) &&
                      !['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter'].includes(e.key) &&
                      !e.ctrlKey &&
                      !e.metaKey
                    ) {
                      e.preventDefault();
                    }
                  }}
                  placeholder="Contoh: 08981096161"
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono font-semibold focus:border-indigo-600 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Instansi / Lembaga / Kampus / Sekolah
                </label>
                <input
                  type="text"
                  value={editOrg}
                  onChange={(e) => setEditOrg(e.target.value)}
                  placeholder="Contoh: AKUNTANSI SYARIAH UIN"
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs font-semibold focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingCustomer(null)}
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH KONSUMEN BARU CRM */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950">
              <div className="flex items-center gap-2">
                <UserPlus className="h-5 w-5" />
                <h3 className="font-black text-sm">Tambah Data Konsumen Baru (CRM)</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="rounded-xl p-1 text-slate-900 hover:bg-black/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNewCustomer} className="p-6 space-y-4">
              <p className="text-xs text-slate-500 leading-relaxed">
                Input data pelanggan lama atau prospek baru ke dalam database CRM konveksi. Data ini tersimpan permanen dan siap dihubungkan saat konsumen membuat SPK.
              </p>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Nama Lengkap / PIC Konsumen *
                </label>
                <input
                  type="text"
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="Contoh: Bpk. Hendra Gunawan"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold focus:border-amber-600 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Nomor WhatsApp / HP Aktif *
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value.replace(/\D/g, ''))}
                  onKeyDown={(e) => {
                    if (
                      !/^\d$/.test(e.key) &&
                      !['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter'].includes(e.key) &&
                      !e.ctrlKey &&
                      !e.metaKey
                    ) {
                      e.preventDefault();
                    }
                  }}
                  placeholder="Contoh: 081234567890"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono font-semibold focus:border-amber-600 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Instansi / Perusahaan / Komunitas
                </label>
                <input
                  type="text"
                  value={newCustOrg}
                  onChange={(e) => setNewCustOrg(e.target.value)}
                  placeholder="Contoh: PT Sumber Makmur Sentosa / HIMA FEB"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold focus:border-amber-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Alamat Pengiriman / Domisili
                </label>
                <textarea
                  rows={2}
                  value={newCustAddress}
                  onChange={(e) => setNewCustAddress(e.target.value)}
                  placeholder="Contoh: Jl. Diponegoro No. 45, Bandung"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold focus:border-amber-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Catatan Kebutuhan / Prospek
                </label>
                <input
                  type="text"
                  value={newCustNotes}
                  onChange={(e) => setNewCustNotes(e.target.value)}
                  placeholder="Contoh: Rencana pesan 100 pcs jaket varsity bulan depan"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold focus:border-amber-600 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 px-4 py-2 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Simpan ke Database CRM</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Dialog: Konfirmasi Import Masal Excel Database Konsumen */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-gradient-to-r from-blue-700 via-indigo-700 to-indigo-800 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/10 rounded-xl border border-white/20">
                  <FileSpreadsheet className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="font-black text-sm tracking-tight flex items-center gap-2">
                    <span>Pratinjau Unggah Masal Database Konsumen</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 border border-white/30 text-white">
                      Khusus Role Owner
                    </span>
                  </h3>
                  <p className="text-xs text-blue-100/90 mt-0.5">
                    Ditemukan {importParsedList.length} baris data konsumen dari template spreadsheet Excel.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!isImporting) {
                    setIsImportModalOpen(false);
                    setImportParsedList([]);
                  }
                }}
                disabled={isImporting}
                className="rounded-xl p-1.5 text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Sub-Header Ringkasan Statistik Data */}
            <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-3 py-1 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 font-bold">
                  Total Terbaca: <strong className="font-mono text-indigo-950">{importParsedList.length}</strong> Baris
                </span>
                <span className="px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Baru: </span>
                  <strong className="font-mono text-emerald-950">
                    {importParsedList.filter((item) => !item.isDuplicate).length}
                  </strong>
                </span>
                {importParsedList.some((item) => item.isDuplicate) && (
                  <span className="px-3 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-bold flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                    <span>Sudah Ada di CRM: </span>
                    <strong className="font-mono text-amber-950">
                      {importParsedList.filter((item) => item.isDuplicate).length}
                    </strong>
                  </span>
                )}
              </div>

              {/* Opsi Timpa Duplikat */}
              {importParsedList.some((item) => item.isDuplicate) && (
                <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 select-none">
                  <input
                    type="checkbox"
                    checked={importOverwriteDuplicates}
                    onChange={(e) => setImportOverwriteDuplicates(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                  />
                  <span>Perbarui data jika nomor WA/HP sudah ada (Update/Overwrite)</span>
                </label>
              )}
            </div>

            {/* Tabel Scrollable Pratinjau */}
            <div className="p-6 overflow-y-auto max-h-[50vh] divide-y divide-slate-100">
              <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-2xs">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200 sticky top-0">
                    <tr>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Nama Lengkap</th>
                      <th className="py-2.5 px-3">No. WhatsApp</th>
                      <th className="py-2.5 px-3">Kategori</th>
                      <th className="py-2.5 px-3">Instansi / Organisasi</th>
                      <th className="py-2.5 px-3">Domisili / Alamat</th>
                      <th className="py-2.5 px-3">Tier</th>
                      <th className="py-2.5 px-3">Sales Person</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                    {importParsedList.map((item, idx) => (
                      <tr
                        key={idx}
                        className={item.isDuplicate ? 'bg-amber-50/40 hover:bg-amber-50/70' : 'hover:bg-slate-50/70'}
                      >
                        <td className="py-2 px-3 whitespace-nowrap">
                          {item.isDuplicate ? (
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 text-amber-800 text-[10px] font-black border border-amber-300"
                              title={item.duplicateReason}
                            >
                              <AlertTriangle className="h-3 w-3 text-amber-600" />
                              <span>Duplikat</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-black border border-emerald-300">
                              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                              <span>Baru</span>
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 font-bold text-slate-900 whitespace-nowrap">
                          {item.name}
                        </td>
                        <td className="py-2 px-3 font-mono font-semibold text-slate-700 whitespace-nowrap">
                          {item.phone}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-slate-100 text-slate-700 border border-slate-200">
                            {item.category}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-slate-600 max-w-[160px] truncate" title={item.organization}>
                          {item.organization || '-'}
                        </td>
                        <td className="py-2 px-3 text-slate-500 max-w-[180px] truncate" title={item.address}>
                          {item.address || '-'}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${
                              item.tier === 'VIP'
                                ? 'bg-amber-50 text-amber-900 border-amber-300 font-black'
                                : item.tier === 'REGULAR'
                                  ? 'bg-blue-50 text-blue-900 border-blue-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {item.tier}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-slate-600 whitespace-nowrap">
                          {item.salesPerson}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {importParsedList.some((item) => item.isDuplicate) && (
                <p className="text-[11px] text-amber-800 font-medium mt-3 bg-amber-50 p-3 rounded-xl border border-amber-200">
                  Perhatian: Data yang ditandai warna kuning sudah terdaftar sebelumnya di database. Jika opsi centang &quot;Perbarui data&quot; aktif, nomor kontak atau instansi yang baru akan memperbarui data konsumen lama tersebut.
                </p>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <span className="text-xs text-slate-500">
                Data akan langsung tersinkron multi-device ke server cloud ARMEY ERP.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!isImporting) {
                      setIsImportModalOpen(false);
                      setImportParsedList([]);
                    }
                  }}
                  disabled={isImporting}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-white transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  disabled={isImporting || importParsedList.length === 0}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 text-xs font-black flex items-center gap-2 cursor-pointer shadow-sm active:scale-95 transition-all disabled:opacity-50"
                >
                  {isImporting ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>Sedang Mengimpor Data...</span>
                    </>
                  ) : (
                    <>
                      <FileUp className="h-4 w-4" />
                      <span>
                        Simpan &amp; Import{' '}
                        {importOverwriteDuplicates
                          ? importParsedList.length
                          : importParsedList.filter((i) => !i.isDuplicate).length}{' '}
                        Konsumen
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
