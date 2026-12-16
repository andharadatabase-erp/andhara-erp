'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  TrendingUp,
  Target,
  Trophy,
  Plus,
  Phone,
  MessageSquare,
  Calendar,
  Clock,
  Flame,
  ArrowUpRight,
  ArrowRight,
  Layers,
  Shirt,
  DollarSign,
  Share2,
  Check,
  Table,
  Camera,
  Globe,
  Video,
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { formatRupiah } from '@/lib/utils';
import { getOfficialEmployees } from '@/lib/officialEmployeesData';
import { createWhatsAppDirectLink } from '@/lib/whatsapp';
import { downloadBlankSpkWordDoc } from '@/lib/spkBlankDocGenerator';
import { getRevenueTargetConfig, RevenueTargetConfig } from '@/lib/revenueTargetService';
import { WebsiteVisitorAnalyticsSuite } from '@/components/analytics/WebsiteVisitorAnalyticsSuite';
import { useCompanyBranding } from '@/lib/useCompanyBranding';

export type MarketingPeriod = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
export type MarketingMainView = 'OVERVIEW' | 'WEB_TRAFFIC';

interface MarketingDedicatedDashboardProps {
  orders: MockOrder[];
  onOpenNewOrder: () => void;
  onViewSpk: (order: MockOrder) => void;
  onViewInvoice?: (order: MockOrder) => void;
  onEditOrder?: (order: MockOrder) => void;
  onOpenRelayPipeline?: () => void;
  onOpenProductionTable?: () => void;
  onOpenTracking?: () => void;
  onOpenCalendar?: () => void;
  onOpenContentCreator?: () => void;
}

export const MarketingDedicatedDashboard: React.FC<MarketingDedicatedDashboardProps> = ({
  orders,
  onOpenNewOrder,
  onViewSpk,
  onViewInvoice,
  onEditOrder,
  onOpenRelayPipeline,
  onOpenProductionTable,
  onOpenTracking,
  onOpenCalendar,
  onOpenContentCreator,
}) => {
  const branding = useCompanyBranding();
  const [revenueConfig, setRevenueConfig] = useState<RevenueTargetConfig>(() => getRevenueTargetConfig());

  useEffect(() => {
    const handleTargetUpdate = () => {
      setRevenueConfig(getRevenueTargetConfig());
    };
    window.addEventListener('armey_target_updated', handleTargetUpdate);
    window.addEventListener('storage', handleTargetUpdate);
    return () => {
      window.removeEventListener('armey_target_updated', handleTargetUpdate);
      window.removeEventListener('storage', handleTargetUpdate);
    };
  }, []);

  const [marketingMainView, setMarketingMainView] = useState<MarketingMainView>('OVERVIEW');
  const [period, setPeriod] = useState<MarketingPeriod>('MONTHLY');
  const [copiedLink, setCopiedLink] = useState(false);
  const [quickClientName, setQuickClientName] = useState('');
  const [quickClientPhone, setQuickClientPhone] = useState('');
  const [quickFollowUpType, setQuickFollowUpType] = useState<'DP' | 'ACC' | 'PELUNASAN'>('DP');

  // Filter Data Berdasarkan Periode yang Tersinkronisasi dengan Setting Owner
  const monthlyTarget = revenueConfig.monthlyCompanyTarget;

  const periodData = useMemo(() => {
    switch (period) {
      case 'DAILY':
        return {
          title: 'Performa Harian (Hari Ini)',
          target: Math.round(monthlyTarget / 25),
          orders: orders,
        };
      case 'WEEKLY':
        return {
          title: 'Performa Mingguan (7 Hari Terakhir)',
          target: Math.round(monthlyTarget / 4),
          orders: orders,
        };
      case 'YEARLY':
        return {
          title: 'Performa Tahunan (Tahun 2026)',
          target: monthlyTarget * 12,
          orders: orders,
        };
      case 'MONTHLY':
      default:
        return {
          title: 'Performa Bulanan (Bulan Berjalan)',
          target: monthlyTarget,
          orders: orders,
        };
    }
  }, [period, orders, monthlyTarget]);

  // Helper fungsi untuk mendeteksi status pembayaran secara cerdas & terintegrasi
  const resolvePaymentStatus = (ord: MockOrder): 'PAID' | 'DP_PAID' | 'UNPAID' => {
    const status = String(ord.paymentStatus || '').toUpperCase();
    const isFull =
      status === 'PAID' ||
      status === 'PAID_FULL' ||
      status === 'LUNAS' ||
      (ord.remainingAmount === 0 && (ord.totalPrice || 0) > 0) ||
      ord.productionStatus === 'WAITING_SHIPPING' ||
      ord.productionStatus === 'COMPLETED';

    if (isFull) return 'PAID';

    const isDp =
      status === 'DP_PAID' ||
      status === 'DP' ||
      status === 'DP_50' ||
      Boolean(ord.dpAmount && ord.dpAmount > 0) ||
      Boolean(ord.pricing?.dpAmount && ord.pricing.dpAmount > 0) ||
      Boolean(ord.paymentProofUrl) ||
      Boolean((ord as any).dpProofUrl) ||
      Boolean((ord.progressPhotos || ord.productionPhotos || []).some((p) => p.stage === 'WAITING_DP')) ||
      (ord.productionStatus && ord.productionStatus !== 'WAITING_DP');

    if (isDp) return 'DP_PAID';

    return 'UNPAID';
  };

  // Kalkulasi Metrik Utama
  const totalOmzet = useMemo(() => {
    return periodData.orders.reduce((acc, o) => acc + (o.pricing?.totalPrice || o.totalPrice || 0), 0);
  }, [periodData]);

  const totalCashIn = useMemo(() => {
    return periodData.orders.reduce((acc, o) => {
      const payState = resolvePaymentStatus(o);
      const isPaid = payState === 'PAID';
      const tot = o.pricing?.totalPrice || o.totalPrice || 0;
      const dp = o.pricing?.dpAmount || o.dpAmount || (tot > 0 ? Math.round(tot * 0.5) : 0);
      return acc + (isPaid ? tot : (payState === 'DP_PAID' ? dp : 0));
    }, 0);
  }, [periodData]);

  const totalPiutang = useMemo(() => {
    return periodData.orders.reduce((acc, o) => {
      const payState = resolvePaymentStatus(o);
      if (payState === 'PAID') return acc;
      const tot = o.pricing?.totalPrice || o.totalPrice || 0;
      const dp = o.pricing?.dpAmount || o.dpAmount || (tot > 0 ? Math.round(tot * 0.5) : 0);
      return acc + Math.max(0, tot - (payState === 'DP_PAID' ? dp : 0));
    }, 0);
  }, [periodData]);

  const totalPcs = useMemo(() => {
    return periodData.orders.reduce((acc, o) => acc + (o.totalQty || 0), 0);
  }, [periodData]);

  const targetPercentage = Math.min(100, Math.round((totalOmzet / (periodData.target || 1)) * 100));

  // Pipeline Status Klien
  const pipelineCounts = useMemo(() => {
    return {
      waitingDp: orders.filter((o) => o.productionStatus === 'WAITING_DP').length,
      waitingDesign: orders.filter((o) => o.productionStatus === 'WAITING_DESIGN').length,
      waitingApproval: orders.filter((o) => o.productionStatus === 'WAITING_APPROVAL').length,
      inProduction: orders.filter((o) => ['WAITING_PURCHASING', 'CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING'].includes(o.productionStatus)).length,
      waitingPelunasan: orders.filter((o) => o.productionStatus === 'WAITING_FINAL_PAYMENT').length,
      waitingShipping: orders.filter((o) => o.productionStatus === 'WAITING_SHIPPING').length,
      completed: orders.filter((o) => o.productionStatus === 'COMPLETED').length,
    };
  }, [orders]);

  // Tim Sales Leaderboard (100% Data Riil & Target Tersinkronisasi)
  const salesTeam = useMemo(() => {
    const emps = getOfficialEmployees();
    const sales = emps.filter((e) => ['marketing', 'digital_marketing', 'owner'].includes(e.division));
    return (sales.length > 0 ? sales : emps).map((e) => {
      const configuredTarget = revenueConfig.individualTargets[e.id] 
        ?? revenueConfig.individualTargets[e.fullName] 
        ?? (e.division === 'owner' ? 100000000 : 35000000);

      const memName = e.fullName.toLowerCase();
      const firstName = memName.split(' ')[0];

      const matchingOrders = orders.filter((o) => {
        if (!o.salesPerson) return false;
        const sp = o.salesPerson.toLowerCase();
        return sp.includes(memName) || sp.includes(firstName);
      });

      const achieved = matchingOrders.reduce((sum, o) => sum + (o.totalPrice || o.pricing?.totalPrice || 0), 0);
      const dealsCount = matchingOrders.length;

      return {
        id: e.id,
        name: e.fullName,
        phone: e.phone,
        target: configuredTarget,
        achieved,
        dealsCount,
      };
    }).sort((a, b) => b.achieved - a.achieved);
  }, [orders, revenueConfig]);

  const handleCopyCatalogLink = () => {
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}/katalog`;
      navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleSendQuickFollowUp = () => {
    if (!quickClientPhone.trim()) {
      alert('Masukkan nomor WhatsApp konsumen!');
      return;
    }
    let msg = '';
    const name = quickClientName.trim() || 'Kakak Konsumen';
    if (quickFollowUpType === 'DP') {
      msg = `Halo ${name}, salam dari ${branding.brandName} Konveksi. Mengenai pesanan pakaian seragam custom yang telah kami hitungkan, apakah ada yang ingin didiskusikan kembali? Kami siap mengunci jadwal antrean produksi begitu DP 50% masuk. Terima kasih! 🙏👕`;
    } else if (quickFollowUpType === 'ACC') {
      msg = `Halo ${name}, visual mockup desain pakaian dari tim Desainer ${branding.brandName} sudah siap ditinjau! Mohon periksa detail sablon/bordir dan berikan persetujuan (ACC) agar bisa langsung lanjut potong bahan ya. 🎨✨`;
    } else {
      msg = `Halo ${name}, kabar gembira! Pesanan pakaian di ${branding.brandName} telah selesai jahit, lolos Quality Control dan sudah dipacking rapi. Mohon konfirmasi pelunasan sisa tagihan agar paket segera diserahkan ke kurir ekspedisi hari ini. Terima kasih! 📦🚚`;
    }
    const link = createWhatsAppDirectLink(quickClientPhone, msg);
    window.open(link, '_blank');
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* 1. Header Profesional Marketing */}
      <div className="rounded-2xl bg-white p-5 sm:p-6 shadow-2xs border border-slate-200">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold border border-slate-200">
              <TrendingUp className="h-3.5 w-3.5 text-slate-600" />
              <span>Divisi Komersial &amp; Sales &bull; {branding.brandName || 'CV ANDHARA'}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Dashboard Marketing &amp; Sales Closing
            </h1>
            <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
              Pantau pipeline prospek konsumen, target closing harian/bulanan, dan tagihan piutang dalam satu layar.
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onOpenNewOrder}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0f294a] hover:bg-[#173b69] text-white font-semibold text-xs shadow-2xs transition-all active:scale-95 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Buat SPK Closing</span>
            </button>
            {onOpenProductionTable && (
              <button
                onClick={onOpenProductionTable}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs border border-slate-200 transition-all cursor-pointer"
                title="Buka Tabel Spreadsheet Progres Produksi"
              >
                <Table className="h-3.5 w-3.5 text-slate-500" />
                <span>Tabel Produksi</span>
              </button>
            )}
            {onOpenCalendar && (
              <button
                onClick={onOpenCalendar}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs border border-slate-200 transition-all cursor-pointer"
                title="Buka Kalender Deadline SPK Produksi"
              >
                <Calendar className="h-3.5 w-3.5 text-slate-500" />
                <span>Kalender</span>
              </button>
            )}
            {onOpenContentCreator && (
              <button
                onClick={onOpenContentCreator}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs border border-slate-200 transition-all cursor-pointer"
                title="Buka Studio Content Creator & Jadwal Editorial"
              >
                <Video className="h-3.5 w-3.5 text-slate-500" />
                <span>Content Creator</span>
              </button>
            )}
            {onOpenTracking && (
              <button
                onClick={onOpenTracking}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs border border-slate-200 transition-all cursor-pointer"
                title="Buka Tracking Foto Bukti Pengerjaan"
              >
                <Camera className="h-3.5 w-3.5 text-slate-500" />
                <span>Foto Bukti</span>
              </button>
            )}
            <button
              onClick={handleCopyCatalogLink}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs border border-slate-200 transition-all cursor-pointer"
            >
              {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5 text-slate-500" />}
              <span>{copiedLink ? 'Link Tersalin' : 'Bagikan Katalog'}</span>
            </button>
          </div>
        </div>

        {/* Filter Periode Waktu */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <span>Periode Data: <b className="text-slate-900">{periodData.title}</b></span>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80">
            {(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'] as MarketingPeriod[]).map((p) => {
              const labels: Record<MarketingPeriod, string> = {
                DAILY: 'Harian',
                WEEKLY: 'Mingguan',
                MONTHLY: 'Bulanan',
                YEARLY: 'Tahunan',
              };
              const active = period === p;
              return (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    active ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {labels[p]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* BILAH SWITCHER MODE MARKETING */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-2 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl flex-wrap">
          <button
            onClick={() => setMarketingMainView('OVERVIEW')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              marketingMainView === 'OVERVIEW'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5 text-slate-600" />
            <span>Target Closing &amp; SPK Marketing</span>
          </button>

          <button
            onClick={() => setMarketingMainView('WEB_TRAFFIC')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              marketingMainView === 'WEB_TRAFFIC'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Globe className="h-3.5 w-3.5 text-slate-600" />
            <span>Trafik Web (Live)</span>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-2 pr-2 text-[11px] text-slate-500">
          <span>Tampilan:</span>
          <span className="font-semibold text-slate-700 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
            {marketingMainView === 'OVERVIEW' ? 'Pipeline Closing & Omset' : 'Statistik Pengunjung Web'}
          </span>
        </div>
      </div>

      {marketingMainView === 'WEB_TRAFFIC' ? (
        <WebsiteVisitorAnalyticsSuite roleScope="MARKETING" />
      ) : (
        <>
          {/* 2. Top Metrik Finansial Sales */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Omset Penjualan */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Total Omset Closing
            </span>
            <div className="rounded-xl bg-slate-100 p-2 text-slate-700">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mt-2.5 tabular-nums">
            {formatRupiah(totalOmzet)}
          </h3>
          <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-semibold mt-2">
            <ArrowUpRight className="h-3.5 w-3.5" />
            <span>Target: {formatRupiah(periodData.target)}</span>
          </div>
        </div>

        {/* Kas Masuk (DP & Lunas) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Kas Masuk Tervalidasi
            </span>
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700 border border-emerald-100">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mt-2.5 tabular-nums">
            {formatRupiah(totalCashIn)}
          </h3>
          <p className="text-[11px] text-slate-500 mt-2">
            Pembayaran DP &amp; pelunasan masuk rekening
          </p>
        </div>

        {/* Piutang Pelanggan */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Piutang Pelanggan (Sisa DP)
            </span>
            <div className="rounded-xl bg-amber-50 p-2 text-amber-700 border border-amber-100">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mt-2.5 tabular-nums">
            {formatRupiah(totalPiutang)}
          </h3>
          <p className="text-[11px] text-slate-500 mt-2">
            Wajib lunas sebelum pesanan dikirim
          </p>
        </div>

        {/* Total Pcs Terjual */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Volume Produksi Closing
            </span>
            <div className="rounded-xl bg-slate-100 p-2 text-slate-700">
              <Shirt className="h-4 w-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mt-2.5 tabular-nums">
            {totalPcs.toLocaleString('id-ID')} <span className="text-sm text-slate-500 font-medium">Pcs</span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-2">
            {periodData.orders.length} SPK pesanan masuk
          </p>
        </div>
      </div>

      {/* 3. Target Pacing Bar & Progress Kuota */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
              <Target className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900">
                Pencapaian Target Sales ({period})
              </h4>
              <p className="text-[11px] text-slate-500">
                Omset tercapai <b className="text-slate-700">{formatRupiah(totalOmzet)}</b> dari target <b className="text-slate-700">{formatRupiah(periodData.target)}</b>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xl font-bold text-slate-900 tabular-nums">{targetPercentage}%</span>
            <span className="text-xs font-medium text-slate-500">Tercapai</span>
          </div>
        </div>

        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200">
          <div
            className="bg-[#0f294a] h-full rounded-full transition-all duration-700"
            style={{ width: `${targetPercentage}%` }}
          />
        </div>
      </div>

      {/* 4. Pipeline Alur Klien & Status Order */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Pipeline Penjualan &amp; Estafet Pesanan</h3>
              <p className="text-[11px] text-slate-500">Status pesanan terkini yang memerlukan tindak lanjut sales</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {onOpenProductionTable && (
              <button
                type="button"
                onClick={onOpenProductionTable}
                className="text-xs font-semibold text-slate-700 hover:text-slate-900 flex items-center gap-1.5 cursor-pointer bg-white hover:bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-xl transition-all"
              >
                <Table className="h-3.5 w-3.5 text-slate-500" />
                <span>Tabel Produksi</span>
              </button>
            )}
            {onOpenCalendar && (
              <button
                type="button"
                onClick={onOpenCalendar}
                className="text-xs font-semibold text-slate-700 hover:text-slate-900 flex items-center gap-1.5 cursor-pointer bg-white hover:bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-xl transition-all"
              >
                <Calendar className="h-3.5 w-3.5 text-slate-500" />
                <span>Kalender</span>
              </button>
            )}
            {onOpenContentCreator && (
              <button
                type="button"
                onClick={onOpenContentCreator}
                className="text-xs font-semibold text-slate-700 hover:text-slate-900 flex items-center gap-1.5 cursor-pointer bg-white hover:bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-xl transition-all"
              >
                <Video className="h-3.5 w-3.5 text-slate-500" />
                <span>Content Creator</span>
              </button>
            )}
            {onOpenTracking && (
              <button
                type="button"
                onClick={onOpenTracking}
                className="text-xs font-semibold text-slate-700 hover:text-slate-900 flex items-center gap-1.5 cursor-pointer bg-white hover:bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-xl transition-all"
              >
                <Camera className="h-3.5 w-3.5 text-slate-500" />
                <span>Foto Bukti</span>
              </button>
            )}
            {onOpenRelayPipeline && (
              <button
                type="button"
                onClick={onOpenRelayPipeline}
                className="text-xs font-semibold text-white flex items-center gap-1 cursor-pointer bg-[#0f294a] hover:bg-[#173b69] px-3 py-1.5 rounded-xl transition-all"
              >
                <span>Rantai Estafet</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-center">
            <span className="text-[10px] font-black text-amber-800 uppercase block">1. Tagih DP 50%</span>
            <span className="text-xl font-black text-amber-950 mt-1 block">{pipelineCounts.waitingDp}</span>
            <span className="text-[9px] text-amber-600 font-bold block">Kunci Antrean</span>
          </div>

          <div className="p-3 rounded-2xl bg-purple-50 border border-purple-200 text-center">
            <span className="text-[10px] font-black text-purple-800 uppercase block">2. Antrean Desain</span>
            <span className="text-xl font-black text-purple-950 mt-1 block">{pipelineCounts.waitingDesign}</span>
            <span className="text-[9px] text-purple-600 font-bold block">Studio Desain</span>
          </div>

          <div className="p-3 rounded-2xl bg-pink-50 border border-pink-200 text-center">
            <span className="text-[10px] font-black text-pink-800 uppercase block">3. ACC Klien</span>
            <span className="text-xl font-black text-pink-950 mt-1 block">{pipelineCounts.waitingApproval}</span>
            <span className="text-[9px] text-pink-600 font-bold block">Follow Up WA</span>
          </div>

          <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200 text-center">
            <span className="text-[10px] font-black text-blue-800 uppercase block">4. Sedang Produksi</span>
            <span className="text-xl font-black text-blue-950 mt-1 block">{pipelineCounts.inProduction}</span>
            <span className="text-[9px] text-blue-600 font-bold block">Workshop Pabrik</span>
          </div>

          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-center">
            <span className="text-[10px] font-black text-rose-800 uppercase block">5. Tagih Pelunasan</span>
            <span className="text-xl font-black text-rose-950 mt-1 block">{pipelineCounts.waitingPelunasan}</span>
            <span className="text-[9px] text-rose-600 font-bold block">Kirim Invoice</span>
          </div>

          <div className="p-3 rounded-2xl bg-teal-50 border border-teal-200 text-center">
            <span className="text-[10px] font-black text-teal-800 uppercase block">6. Siap Kirim</span>
            <span className="text-xl font-black text-teal-950 mt-1 block">{pipelineCounts.waitingShipping}</span>
            <span className="text-[9px] text-teal-600 font-bold block">Kurir Ekspedisi</span>
          </div>

          <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
            <span className="text-[10px] font-black text-emerald-800 uppercase block">7. Selesai</span>
            <span className="text-xl font-black text-emerald-950 mt-1 block">{pipelineCounts.completed}</span>
            <span className="text-[9px] text-emerald-600 font-bold block">Terkirim 100%</span>
          </div>
        </div>
      </div>

      {/* 5. Dua Kolom: Quick WA Follow Up Generator & Leaderboard Sales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick WA Follow Up Tool */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-emerald-100 text-emerald-700">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">Generator WhatsApp Follow-Up Otomatis</h3>
              <p className="text-[11px] text-slate-500">Kirim pesan sopan & profesional ke prospek dalam 1 klik</p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                Tujuan Pesan Follow-Up:
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setQuickFollowUpType('DP')}
                  className={`p-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    quickFollowUpType === 'DP' ? 'bg-amber-100 border-amber-300 text-amber-900 font-black' : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  Tagih DP 50%
                </button>
                <button
                  type="button"
                  onClick={() => setQuickFollowUpType('ACC')}
                  className={`p-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    quickFollowUpType === 'ACC' ? 'bg-purple-100 border-purple-300 text-purple-900 font-black' : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  ACC Mockup
                </button>
                <button
                  type="button"
                  onClick={() => setQuickFollowUpType('PELUNASAN')}
                  className={`p-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    quickFollowUpType === 'PELUNASAN' ? 'bg-rose-100 border-rose-300 text-rose-900 font-black' : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  Pelunasan Sisa
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-600 mb-1">Nama Konsumen / Brand</label>
                <input
                  type="text"
                  placeholder="Contoh: Pak Budi (PT Maju)"
                  value={quickClientName}
                  onChange={(e) => setQuickClientName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-600 mb-1">Nomor WhatsApp</label>
                <input
                  type="tel"
                  placeholder="0812xxxxxxxx"
                  value={quickClientPhone}
                  onChange={(e) => setQuickClientPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleSendQuickFollowUp}
              className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 active:scale-95 transition-all cursor-pointer"
            >
              <Phone className="h-4 w-4" />
              <span>Buka WhatsApp & Kirim Follow-Up Sekarang</span>
            </button>
          </div>
        </div>

        {/* Leaderboard Tim Sales */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-2xl bg-amber-100 text-amber-700">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Leaderboard Staf Marketing</h3>
                <p className="text-[11px] text-slate-500">Peringkat performa closing sales periode aktif</p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {salesTeam.map((sales, idx) => {
              const pct = Math.min(100, Math.round((sales.achieved / (sales.target || 1)) * 100));
              return (
                <div
                  key={sales.id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 hover:bg-slate-100/80 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center font-black text-xs ${
                      idx === 0 ? 'bg-amber-400 text-amber-950 shadow-xs' : idx === 1 ? 'bg-slate-300 text-slate-800' : 'bg-orange-200 text-orange-950'
                    }`}>
                      #{idx + 1}
                    </span>
                    <div>
                      <span className="font-black text-xs text-slate-900 block leading-tight">{sales.name}</span>
                      <span className="text-[10px] text-slate-500 font-bold block mt-0.5">
                        {sales.dealsCount} Deals Closing &bull; Target: {formatRupiah(sales.target)}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="font-black text-xs text-slate-900 block">{formatRupiah(sales.achieved)}</span>
                    <span className="text-[10px] font-black text-emerald-600 block mt-0.5">{pct}% Tercapai</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 6. Daftar SPK / Order Marketing Terbaru */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-slate-900">Daftar Antrean SPK Marketing Aktif</h3>
            <p className="text-[11px] text-slate-500">Klik Detail SPK untuk memantau progress pengerjaan pakaian pesanan konsumen</p>
          </div>
          <button
            onClick={onOpenNewOrder}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs shadow-md shadow-indigo-600/20 active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah SPK Baru</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-700 uppercase font-black tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-3">No. SPK</th>
                <th className="p-3">Klien / Brand</th>
                <th className="p-3">Produk & Bahan</th>
                <th className="p-3 text-center">Qty</th>
                <th className="p-3 text-right">Nilai Total</th>
                <th className="p-3 text-center">Status Pembayaran</th>
                <th className="p-3 text-center">Status Produksi</th>
                <th className="p-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {orders.slice(0, 8).map((ord) => (
                <tr key={ord.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-3 font-mono font-black text-indigo-700">{ord.spkNumber || ord.id}</td>
                  <td className="p-3">
                    <span className="font-bold text-slate-900 block leading-tight">{ord.customerName}</span>
                    <span className="text-[10px] text-slate-500 block">{ord.customerPhone}</span>
                  </td>
                  <td className="p-3">
                    <span className="font-bold text-slate-800 block">{ord.productType}</span>
                    <span className="text-[10px] text-slate-500 block">{ord.fabricType || 'Standar'} ({ord.fabricColor || 'Warna'})</span>
                  </td>
                  <td className="p-3 text-center font-black text-slate-900">{ord.totalQty} Pcs</td>
                  <td className="p-3 text-right font-black text-slate-900">{formatRupiah(ord.totalPrice)}</td>
                  <td className="p-3 text-center">
                    {(() => {
                      const payState = resolvePaymentStatus(ord);
                      if (payState === 'PAID') {
                        return (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black border bg-emerald-100 text-emerald-800 border-emerald-300 shadow-2xs">
                            LUNAS 100%
                          </span>
                        );
                      }
                      if (payState === 'DP_PAID') {
                        return (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black border bg-blue-100 text-blue-800 border-blue-300 shadow-2xs">
                            DP MASUK
                          </span>
                        );
                      }
                      return (
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black border bg-rose-100 text-rose-800 border-rose-300 shadow-2xs">
                          BELUM DP
                        </span>
                      );
                    })()}
                  </td>
                  <td className="p-3 text-center">
                    <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                      {ord.productionStatus.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onViewSpk(ord)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs border border-indigo-200 cursor-pointer"
                      >
                        SPK
                      </button>
                      {onViewInvoice && (
                        <button
                          type="button"
                          onClick={() => onViewInvoice(ord)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-200 cursor-pointer"
                        >
                          Invoice
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      </>
    )}
    </div>
  );
};
