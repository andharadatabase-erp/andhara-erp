'use client';

import React, { useState, useMemo } from 'react';
import {
  Palette,
  Sparkles,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Share2,
  Eye,
  ArrowRight,
  Shirt,
  Image as ImageIcon,
  Copy,
  Check,
  FileText,
  Search,
  Tag,
  Lock,
  Send,
  ListTodo,
  LayoutGrid,
  Video,
  Compass,
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { WorkflowStage } from '@/lib/types';
import {
  resolveDesignCategory,
  isDesignMockupApproved,
} from '@/lib/designBonusService';
import { useCompanyBranding } from '@/lib/useCompanyBranding';

const DESIGN_CATEGORY_LABELS: Record<'KONVEKSI' | 'SUBLIME' | 'PERCETAKAN', string> = {
  KONVEKSI: 'Mockup Konveksi',
  SUBLIME: 'Mockup Sublime',
  PERCETAKAN: 'Mockup Percetakan',
};

interface DesignDedicatedDashboardProps {
  orders: MockOrder[];
  onAdvanceRelay: (orderId: string, nextStage: WorkflowStage, notice?: string) => void;
  onViewSpk: (order: MockOrder) => void;
  onOpenRelayPipeline?: () => void;
  onOpenDesignStudio?: () => void;
  onOpenContentCreator?: () => void;
  onOpenProductCatalog?: () => void;
  onOpenInformationBoard?: () => void;
}

export const DesignDedicatedDashboard: React.FC<DesignDedicatedDashboardProps> = ({
  orders,
  onAdvanceRelay,
  onViewSpk,
  onOpenRelayPipeline,
  onOpenDesignStudio,
  onOpenContentCreator,
  onOpenProductCatalog,
  onOpenInformationBoard,
}) => {
  const branding = useCompanyBranding();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [filterTab, setFilterTab] = useState<'ALL' | 'WAITING_DESIGN' | 'WAITING_APPROVAL' | 'REVISION' | 'APPROVED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'TODO_LIST' | 'GRID'>('TODO_LIST');

  // Kelompokkan Pesanan Berdasarkan Status Desain (Termasuk yang sudah di-ACC & masuk workshop)
  const designOrders = useMemo(() => {
    return orders.filter((o) => 
      (['WAITING_DESIGN', 'WAITING_APPROVAL', 'WAITING_PURCHASING'].includes(o.productionStatus) ||
      Boolean(o.mockupDesign) ||
      isDesignMockupApproved(o)) && o.productionStatus !== 'WAITING_DP'
    );
  }, [orders]);

  const queueWaitingDesign = useMemo(() => {
    return orders.filter((o) => 
      !o.isCustomerAcc && 
      o.spkApprovalStatus !== 'APPROVED' && 
      !o.mockupDesign && 
      o.productionStatus === 'WAITING_DESIGN'
    );
  }, [orders]);

  const queueWaitingApproval = useMemo(() => {
    return orders.filter((o) => 
      !o.isCustomerAcc && 
      o.spkApprovalStatus !== 'APPROVED' && 
      o.designStatus !== 'APPROVED' && 
      (o.productionStatus === 'WAITING_APPROVAL' || o.designStatus === 'WAITING_APPROVAL' || (Boolean(o.mockupDesign) && o.productionStatus === 'WAITING_DESIGN'))
    );
  }, [orders]);

  const queueRevision = useMemo(() => {
    return orders.filter((o) => o.designStatus === 'REVISION' || o.spkApprovalStatus === 'REVISION_REQUESTED');
  }, [orders]);

  const queueApproved = useMemo(() => {
    return orders.filter((o) => isDesignMockupApproved(o) && o.productionStatus !== 'WAITING_DP');
  }, [orders]);

  // Filter List Sesuai Tab & Pencarian
  const filteredList = useMemo(() => {
    let list = designOrders;
    if (filterTab === 'WAITING_DESIGN') list = queueWaitingDesign;
    else if (filterTab === 'WAITING_APPROVAL') list = queueWaitingApproval;
    else if (filterTab === 'REVISION') list = queueRevision;
    else if (filterTab === 'APPROVED') list = queueApproved;

    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase().trim();
    return list.filter((o) => 
      o.customerName.toLowerCase().includes(q) ||
      o.productType.toLowerCase().includes(q) ||
      (o.spkNumber && o.spkNumber.toLowerCase().includes(q)) ||
      (o.organization && o.organization.toLowerCase().includes(q))
    );
  }, [designOrders, filterTab, queueWaitingDesign, queueWaitingApproval, queueRevision, queueApproved, searchQuery]);

  const handleCopyApprovalLink = (order: MockOrder) => {
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}/track/${order.id}`;
      navigator.clipboard.writeText(url);
      setCopiedId(order.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleSendWaNotification = (order: MockOrder) => {
    const confirmSend = window.confirm(
      `Kirim Dokumen & Tautan ACC Desain ke WhatsApp ${order.customerName}?\n\n` +
      `Nomor tujuan: ${order.customerPhone || 'Belum diisi'}\n\n` +
      `Lanjutkan pengiriman pesan via WhatsApp Gateway?`
    );
    if (!confirmSend) return;

    const trackingUrl = typeof window !== 'undefined'
      ? `${window.location.origin}/track/${order.id}`
      : `https://app.armeycustom.my.id/track/${order.id}`;
    const isOrderRev = order.designStatus === 'REVISION' || order.spkApprovalStatus === 'REVISION_REQUESTED';
    const currentHour = parseInt(
      new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour: 'numeric',
        hour12: false,
      }).format(new Date()),
      10
    );
    const greeting = currentHour >= 4 && currentHour < 11
      ? 'Halo selamat pagi'
      : currentHour >= 11 && currentHour < 15
      ? 'Halo selamat siang'
      : currentHour >= 15 && currentHour < 18
      ? 'Halo selamat sore'
      : 'Halo selamat malam';

    const msg = isOrderRev
      ? `*${branding.brandName.toUpperCase()} PRODUCTION*\n` +
        `*HASIL REVISI DESAIN & PERSETUJUAN (ACC) SPK*\n` +
        `━━━━━━━━━━━━━━━━━━━━\n\n` +
        `${greeting} Kak *${order.customerName}* 👋,\n\n` +
        `Visual Mockup Desain & Lembar SPK resmi untuk pesanan Anda telah *SELESAI DIREVISI* oleh Tim Desainer ${branding.brandName}:\n\n` +
        `📦 *DATA PESANAN*\n` +
        `• *No. SPK*       : ${order.spkNumber || order.id}\n` +
        `• *Produk*        : ${order.productType || 'Pakaian Custom'}\n` +
        `• *Kuantitas*     : ${order.totalQty || 1} Pcs\n\n` +
        `⚠️ *PENTING - WAJIB DI-ACC SEBELUM PRODUKSI:*\n` +
        `Sesuai standar operasional (SOP) Workshop ${branding.brandName}, proses produksi fisik *BARU DAPAT DIMULAI* setelah Anda memeriksa dan menyetujui (ACC) hasil revisi lembar desain ini.\n\n` +
        `👉 *MOHON SEGERA KLIK LINK DI BAWAH INI UNTUK ACC DESAIN:*\n` +
        `${trackingUrl}\n\n` +
        `_(Melalui tautan di atas, Anda dapat memeriksa visual mockup resolusi tinggi hasil revisi, mengunduh SPK format PDF A4, dan menekan tombol ACC Resmi dengan verifikasi nomor WhatsApp Anda)._\n\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `Mohon kesediaannya untuk segera konfirmasi ACC agar pesanan Anda dapat langsung kami jadwalkan ke meja potong kain tepat waktu 😊🙏\n\n` +
        `Salam hormat,\n` +
        `*${branding.legalName}*`
      : `*${branding.brandName.toUpperCase()} PRODUCTION*\n` +
        `*PERSETUJUAN (ACC) DESAIN & SPK*\n` +
        `━━━━━━━━━━━━━━━━━━━━\n\n` +
        `${greeting} Kak *${order.customerName}* 👋,\n\n` +
        `Visual Mockup Desain & Lembar SPK resmi untuk pesanan Anda telah selesai dirancang oleh Tim Desainer ${branding.brandName}:\n\n` +
        `📦 *DATA PESANAN*\n` +
        `• *No. SPK*       : ${order.spkNumber || order.id}\n` +
        `• *Produk*        : ${order.productType || 'Pakaian Custom'}\n` +
        `• *Kuantitas*     : ${order.totalQty || 1} Pcs\n\n` +
        `⚠️ *PENTING - WAJIB DI-ACC SEBELUM PRODUKSI:*\n` +
        `Sesuai standar operasional (SOP) Workshop ${branding.brandName}, proses produksi fisik (pengadaan bahan kain, pemotongan pola / cutting, dan cetak sablon/bordir) *BARU DAPAT DIMULAI* setelah Anda memeriksa dan menyetujui (ACC) lembar desain ini.\n\n` +
        `Hal ini sangat penting untuk memastikan hasil jadi pakaian 100% presisi sesuai spesifikasi yang disepakati.\n\n` +
        `👉 *MOHON SEGERA KLIK LINK DI BAWAH INI UNTUK ACC DESAIN:*\n` +
        `${trackingUrl}\n\n` +
        `_(Melalui tautan di atas, Anda dapat memeriksa visual mockup resolusi tinggi, mengunduh SPK format PDF A4, dan menekan tombol ACC Resmi dengan verifikasi nomor WhatsApp Anda)._\n\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `Mohon kesediaannya untuk segera melakukan konfirmasi agar pesanan Anda dapat langsung kami jadwalkan ke meja potong kain tepat waktu 😊🙏\n\n` +
        `Salam hormat,\n` +
        `*${branding.legalName}*`;

    const phone = (order.customerPhone || '').replace(/[^0-9]/g, '');
    const cleanPhone = phone.startsWith('0') ? '62' + phone.slice(1) : phone;

    const now = new Date();
    const formattedTimestamp = `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;

    try {
      const stored = localStorage.getItem('armey_orders_status_override');
      const map = stored ? JSON.parse(stored) : {};
      const isAlreadyAcc = Boolean(order.isCustomerAcc || order.spkApprovalStatus === 'APPROVED' || order.spkApprovedAt);
      
      if (isAlreadyAcc && !isOrderRev) {
        if (map[order.id]?.productionStatus === 'WAITING_APPROVAL') {
          delete map[order.id];
        }
        if (order.spkNumber && map[order.spkNumber]?.productionStatus === 'WAITING_APPROVAL') {
          delete map[order.spkNumber];
        }
      } else {
        map[order.id] = {
          ...(map[order.id] || {}),
          _savedAt: Date.now(),
          spkNotifiedAt: formattedTimestamp,
          productionStatus: 'WAITING_APPROVAL',
          designStatus: 'WAITING_APPROVAL',
          spkApprovalStatus: 'WAITING_APPROVAL',
          currentDepartmentNotice: `📲 Tautan ACC Mockup & SPK ${isOrderRev ? 'Hasil Revisi ' : ''}telah dikirim via WhatsApp Gateway ke ${order.customerName} pada ${formattedTimestamp}.`,
        };
        if (order.spkNumber) {
          map[order.spkNumber] = map[order.id];
        }
      }
      localStorage.setItem('armey_orders_status_override', JSON.stringify(map));
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new Event('armey_order_updated'));
    } catch (eStorage) {}

    fetch('/api/whatsapp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target: order.customerPhone,
        message: msg,
        orderId: order.id,
        stageNotice: 'ACC_SPK_NOTIFICATION',
        customerName: order.customerName,
        mediaUrl: order.mockupDesign || undefined,
      }),
    }).then((r) => r.json()).then((res) => {
      onAdvanceRelay(
        order.id,
        'WAITING_APPROVAL',
        `ACC_ALREADY_SENT_DIRECTLY: 📲 Mockup & SPK ${isOrderRev ? 'Hasil Revisi ' : ''}telah dikirim ke WhatsApp konsumen (${order.customerName}). Menunggu konfirmasi persetujuan (ACC).`
      );
      if (res.success && (res.data?.status === 'SENT' || res.data?.status === 'SIMULATED')) {
        alert(`✅ Notifikasi ACC Desain & SPK berhasil dikirim via WhatsApp Gateway ke ${order.customerName} (${order.customerPhone})!\n\nStatus pesanan otomatis dialihkan ke stasiun "Menunggu ACC Klien".`);
      } else {
        window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
      }
    }).catch(() => {
      onAdvanceRelay(
        order.id,
        'WAITING_APPROVAL',
        `📲 Mockup & SPK dikirim via tautan langsung WhatsApp ke ${order.customerName}. Menunggu konfirmasi persetujuan (ACC).`
      );
      window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
    });
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* 1. Header Studio Desain Kreatif */}
      <div className="rounded-2xl bg-white p-5 sm:p-6 shadow-2xs border border-slate-200">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold border border-slate-200">
                <Palette className="h-3.5 w-3.5 text-slate-600" />
                <span>Divisi Desain Grafis &bull; {branding.brandName || 'CV ANDHARA'}</span>
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Dashboard Desain &amp; Mockup ACC
            </h1>
            <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
              Pantau antrean mockup, kirim tautan approval ke WhatsApp konsumen, dan tangani catatan revisi klien.
            </p>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-1.5">
              {onOpenDesignStudio && (
                <button
                  type="button"
                  onClick={onOpenDesignStudio}
                  className="px-3.5 py-2 rounded-xl bg-[#0f294a] hover:bg-[#173b69] text-white font-semibold text-xs flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer active:scale-95"
                >
                  <Palette className="h-3.5 w-3.5" />
                  <span>Studio Mockup 3D</span>
                </button>
              )}
              {onOpenContentCreator && (
                <button
                  type="button"
                  onClick={onOpenContentCreator}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Video className="h-3.5 w-3.5 text-slate-500" />
                  <span>Content Creator Studio</span>
                </button>
              )}
              {onOpenProductCatalog && (
                <button
                  type="button"
                  onClick={onOpenProductCatalog}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Tag className="h-3.5 w-3.5 text-slate-500" />
                  <span>Tabel Produk &amp; Harga</span>
                </button>
              )}
              {onOpenInformationBoard && (
                <button
                  type="button"
                  onClick={onOpenInformationBoard}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Compass className="h-3.5 w-3.5 text-slate-500" />
                  <span>Papan Informasi</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick Metrics Badge */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-center min-w-[105px]">
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">SLA Desain</span>
              <span className="text-lg font-bold text-slate-900 mt-0.5 block">&lt; 4 Jam</span>
              <span className="text-[10px] text-slate-400 block">Standar Cepat</span>
            </div>
            <div className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-center min-w-[105px]">
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">Tingkat ACC</span>
              <span className="text-lg font-bold text-emerald-700 mt-0.5 block">98.5%</span>
              <span className="text-[10px] text-slate-400 block">Klien Puas</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Top Metrik 4 Kartu Status Desain */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Antrean Mockup Baru */}
        <div 
          onClick={() => setFilterTab('WAITING_DESIGN')}
          className={`p-5 rounded-2xl border bg-white transition-all cursor-pointer shadow-2xs ${
            filterTab === 'WAITING_DESIGN' ? 'border-slate-900 ring-1 ring-slate-900/10' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Antrean Mockup Baru
            </span>
            <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mt-2.5 tabular-nums">
            {queueWaitingDesign.length} <span className="text-sm text-slate-500 font-medium">SPK</span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-1">
            Menunggu visualisasi desain 2D/3D
          </p>
        </div>

        {/* Menunggu ACC Klien */}
        <div 
          onClick={() => setFilterTab('WAITING_APPROVAL')}
          className={`p-5 rounded-2xl border bg-white transition-all cursor-pointer shadow-2xs ${
            filterTab === 'WAITING_APPROVAL' ? 'border-slate-900 ring-1 ring-slate-900/10' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Menunggu ACC Klien
            </span>
            <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
              <Share2 className="h-4 w-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mt-2.5 tabular-nums">
            {queueWaitingApproval.length} <span className="text-sm text-slate-500 font-medium">Mockup</span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-1">
            Link approval sudah terkirim ke konsumen
          </p>
        </div>

        {/* Revisi Masuk */}
        <div 
          onClick={() => setFilterTab('REVISION')}
          className={`p-5 rounded-2xl border bg-white transition-all cursor-pointer shadow-2xs ${
            filterTab === 'REVISION' ? 'border-slate-900 ring-1 ring-slate-900/10' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Revisi Desain Masuk
            </span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-100">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mt-2.5 tabular-nums">
            {queueRevision.length} <span className="text-sm text-slate-500 font-medium">Permintaan</span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-1">
            Catatan revisi dari konsumen
          </p>
        </div>

        {/* Selesai Di-ACC */}
        <div 
          onClick={() => setFilterTab('APPROVED')}
          className={`p-5 rounded-2xl border bg-white transition-all cursor-pointer shadow-2xs ${
            filterTab === 'APPROVED' ? 'border-slate-900 ring-1 ring-slate-900/10' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Desain Di-ACC
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mt-2.5 tabular-nums">
            {queueApproved.length} <span className="text-sm text-slate-500 font-medium">SPK</span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-1">
            Diteruskan ke Purchasing &amp; Meja Potong
          </p>
        </div>
      </div>

      {/* 4. Controls: Toggle Mode Tampilan + Filter + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Tampilan Switcher */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200/80">
            <button
              type="button"
              onClick={() => setViewMode('TODO_LIST')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'TODO_LIST'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListTodo className="h-3.5 w-3.5" />
              <span>Tabel To-Do List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('GRID')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'GRID'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Grid Kartu Visual</span>
            </button>
          </div>

          {/* Filter Status Tabs */}
          <div className="flex flex-wrap items-center gap-1">
            <button
              onClick={() => setFilterTab('ALL')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                filterTab === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Semua ({designOrders.length})
            </button>
            <button
              onClick={() => setFilterTab('WAITING_DESIGN')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                filterTab === 'WAITING_DESIGN' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Butuh Mockup ({queueWaitingDesign.length})
            </button>
            <button
              onClick={() => setFilterTab('WAITING_APPROVAL')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                filterTab === 'WAITING_APPROVAL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Menunggu ACC ({queueWaitingApproval.length})
            </button>
            <button
              onClick={() => setFilterTab('REVISION')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                filterTab === 'REVISION' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Revisi ({queueRevision.length})
            </button>
            <button
              onClick={() => setFilterTab('APPROVED')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                filterTab === 'APPROVED' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Di-ACC ({queueApproved.length})
            </button>
          </div>
        </div>

        <div className="relative min-w-[240px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Cari konsumen, no SPK, produk..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-purple-500"
          />
        </div>
      </div>

      {/* 5A. TABEL TO-DO LIST DESAIN (REQUEST UTAMA USER) */}
      {viewMode === 'TODO_LIST' ? (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ListTodo className="h-5 w-5 text-slate-700" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Tabel To-Do List Desain &amp; Antrean Mockup
                </h3>
                <p className="text-[11px] text-slate-500">
                  Daftar pekerjaan desain visual yang harus diselesaikan dan status persetujuan (ACC) konsumen.
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200">
              {filteredList.length} Item Ditampilkan
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100/70 text-slate-600 font-bold text-[11px] uppercase tracking-wider">
                  <th className="p-3.5">No. &amp; SPK</th>
                  <th className="p-3.5">Konsumen &amp; Instansi</th>
                  <th className="p-3.5">Produk &amp; Qty</th>
                  <th className="p-3.5">Kategori Desain</th>
                  <th className="p-3.5">Status Mockup</th>
                  <th className="p-3.5">Deadline</th>
                  <th className="p-3.5 text-center">Aksi Cepat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredList.map((order, idx) => {
                  const category = resolveDesignCategory(order);
                  const categoryLabel = DESIGN_CATEGORY_LABELS[category];
                  const isApproved = isDesignMockupApproved(order);
                  const isRevision = !isApproved && (order.designStatus === 'REVISION' || order.spkApprovalStatus === 'REVISION_REQUESTED');
                  const isWaitingAcc = !isApproved && !isRevision && (order.productionStatus === 'WAITING_APPROVAL' || Boolean(order.mockupDesign));
                  const isWaitingMockup = !isApproved && !isRevision && !order.mockupDesign && order.productionStatus === 'WAITING_DESIGN';

                  return (
                    <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* No & SPK */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold text-slate-400 font-mono w-5">
                            #{idx + 1}
                          </span>
                          <div>
                            <span className="font-mono font-bold text-slate-900 block">
                              {order.spkNumber || order.id}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {order.orderDate || 'Baru Masuk'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Konsumen & Instansi */}
                      <td className="p-3.5">
                        <div>
                          <span className="font-bold text-slate-900 block">
                            {order.customerName}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {order.organization || 'Perorangan'}
                          </span>
                        </div>
                      </td>

                      {/* Produk & Qty */}
                      <td className="p-3.5">
                        <div>
                          <span className="font-bold text-slate-800 block">
                            {order.productType}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {order.totalQty || 1} Pcs • {order.fabricType || 'Standar'}
                          </span>
                        </div>
                      </td>

                      {/* Kategori Desain */}
                      <td className="p-3.5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                          {category === 'KONVEKSI' && <Shirt className="h-3 w-3 text-slate-500" />}
                          {category === 'SUBLIME' && <Sparkles className="h-3 w-3 text-slate-500" />}
                          {category === 'PERCETAKAN' && <Tag className="h-3 w-3 text-slate-500" />}
                          <span>{categoryLabel}</span>
                        </span>
                      </td>

                      {/* Status Mockup */}
                      <td className="p-3.5">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                          isApproved
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : isRevision
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : isWaitingAcc
                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}>
                          {isApproved ? 'Sudah Di-ACC' : isRevision ? 'Revisi Masuk' : isWaitingAcc ? 'Menunggu ACC' : 'Butuh Mockup'}
                        </span>
                        {isRevision && (order.revisionNotes || order.spkRevisionNotes) && (
                          <span className="block text-[10px] text-amber-700 italic max-w-xs truncate mt-0.5" title={order.revisionNotes || order.spkRevisionNotes}>
                            &quot;{order.revisionNotes || order.spkRevisionNotes}&quot;
                          </span>
                        )}
                      </td>

                      {/* Deadline */}
                      <td className="p-3.5 font-mono text-[11px] text-slate-600">
                        {order.deadline || 'Sesuai SPK'}
                      </td>

                      {/* Aksi Cepat */}
                      <td className="p-3.5">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewSpk(order)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                            title="Buka Dokumen SPK"
                          >
                            <FileText className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSendWaNotification(order)}
                            className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors cursor-pointer"
                            title="Kirim Link ACC via WA"
                          >
                            <Send className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyApprovalLink(order)}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
                            title="Salin Tautan ACC Konsumen"
                          >
                            {copiedId === order.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredList.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-10 text-center text-slate-400 italic">
                      Tidak ada to-do list desain pada filter ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* 5B. GRID KARTU VISUAL (PREVIEW MOCKUP 2D/3D & KARTU KLIEN) */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredList.map((order) => {
            const category = resolveDesignCategory(order);
            const categoryLabel = DESIGN_CATEGORY_LABELS[category];
            const isApproved = isDesignMockupApproved(order);
            const isRevision = !isApproved && (order.designStatus === 'REVISION' || order.spkApprovalStatus === 'REVISION_REQUESTED');
            const isWaitingAcc = !isApproved && !isRevision && (order.productionStatus === 'WAITING_APPROVAL' || Boolean(order.mockupDesign));
            const isWaitingMockup = !isApproved && !isRevision && !order.mockupDesign && order.productionStatus === 'WAITING_DESIGN';

            return (
              <div
                key={order.id}
                className={`rounded-2xl border bg-white p-5 shadow-2xs hover:shadow-sm transition-all flex flex-col justify-between space-y-4 ${
                  isRevision ? 'border-amber-300 ring-1 ring-amber-300/30' : 'border-slate-200'
                }`}
              >
                <div className="space-y-3">
                  {/* Header Kartu */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-slate-700 block">
                        {order.spkNumber || order.id}
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 leading-snug mt-0.5">
                        {order.customerName}
                      </h4>
                      <p className="text-[11px] text-slate-500">{order.organization || 'Konsumen Perorangan'}</p>
                    </div>

                    <div className="text-right">
                      <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border block ${
                        isApproved
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : isRevision
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : isWaitingAcc
                          ? 'bg-sky-50 text-sky-700 border-sky-200'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}>
                        {isApproved ? 'Sudah ACC' : isRevision ? 'Revisi Masuk' : isWaitingAcc ? 'Menunggu ACC' : 'Butuh Mockup'}
                      </span>
                    </div>
                  </div>

                  {/* Catatan Revisi Jika Ada */}
                  {isRevision && (order.revisionNotes || order.spkRevisionNotes) && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                      <span className="font-bold flex items-center gap-1 text-[11px] text-amber-800">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                        Catatan Revisi dari Konsumen:
                      </span>
                      <p className="text-[11px] italic bg-white/70 p-2 rounded-lg border border-amber-100 font-medium">
                        &quot;{order.revisionNotes || order.spkRevisionNotes}&quot;
                      </p>
                    </div>
                  )}

                  {/* Spesifikasi Produk */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between font-bold">
                      <span className="text-slate-600">Produk:</span>
                      <span className="text-slate-900">{order.productType} ({order.totalQty} Pcs)</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">Kategori:</span>
                      <span className="font-semibold text-slate-700">{categoryLabel}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">Bahan:</span>
                      <span className="font-semibold text-slate-800">{order.fabricType || 'Standar'} - {order.fabricColor || 'Warna'}</span>
                    </div>
                  </div>

                  {/* Preview Thumbnail Mockup Jika Ada */}
                  {order.mockupDesign ? (
                    <div className="relative rounded-2xl overflow-hidden border border-slate-200 aspect-video bg-slate-100 flex items-center justify-center group">
                      <img
                        src={order.mockupDesign}
                        alt="Mockup Preview"
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <a
                          href={order.mockupDesign}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 rounded-xl bg-white text-slate-900 text-xs font-bold flex items-center gap-1 shadow-md hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Buka Full</span>
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl border border-dashed border-purple-200 bg-purple-50/50 text-center space-y-1">
                      <ImageIcon className="h-6 w-6 text-purple-400 mx-auto" />
                      <p className="text-[11px] font-bold text-purple-800">Mockup Visual Belum Diunggah</p>
                      <p className="text-[10px] text-purple-600">Buat visual mockup 2D/3D sesuai spesifikasi SPK</p>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onViewSpk(order)}
                      className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs transition-colors cursor-pointer text-center"
                    >
                      Detail SPK
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSendWaNotification(order)}
                      className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors cursor-pointer flex items-center gap-1 text-xs font-bold"
                      title="Kirim Notifikasi ACC Desain ke WhatsApp Konsumen"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Kirim WA</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyApprovalLink(order)}
                      className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
                      title="Salin Tautan Approval Klien"
                    >
                      {copiedId === order.id ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>

                  {/* Tombol Estafetkan ke Purchasing & Workshop */}
                  {isApproved ? (
                    <button
                      type="button"
                      onClick={() => {
                        onAdvanceRelay(
                          order.id, 
                          'WAITING_PURCHASING', 
                          'Desain telah disetujui konsumen (ACC). Segera siapkan bahan baku kain & aksesoris di gudang!'
                        );
                      }}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 active:scale-95 transition-all cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Klien Sudah ACC &rarr; Oper ke Purchasing</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <div
                      className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold text-center flex items-center justify-center gap-1.5 select-none"
                      title="Konsumen belum melakukan persetujuan resmi (ACC) via link tracking atau WhatsApp"
                    >
                      <Lock className="h-3.5 w-3.5 text-amber-600" />
                      <span>Terkunci (Menunggu ACC Konsumen)</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {filteredList.length === 0 && (
            <div className="col-span-full p-12 text-center rounded-3xl border border-dashed border-slate-300 bg-white space-y-2">
              <Palette className="h-10 w-10 text-purple-400 mx-auto" />
              <h4 className="font-black text-slate-800 text-sm">Tidak Ada Antrean Desain</h4>
              <p className="text-xs text-slate-500">Semua mockup pada kategori ini telah terselesaikan dengan sempurna!</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
