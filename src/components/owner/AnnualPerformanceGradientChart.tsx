'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  Calendar, 
  Percent, 
  DollarSign, 
  ArrowUpRight, 
  Sparkles,
  Layers,
  ChevronDown
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { formatRupiah } from '@/lib/utils';
import { FinancialTransactionItem } from '@/components/finance/ComprehensiveFinanceSuite';

interface AnnualPerformanceGradientChartProps {
  orders: MockOrder[];
  transactions: FinancialTransactionItem[];
  hideFinancials?: boolean;
}

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
];

export const AnnualPerformanceGradientChart: React.FC<AnnualPerformanceGradientChartProps> = ({
  orders,
  transactions,
  hideFinancials: propHideFinancials,
}) => {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [activeMetric, setActiveMetric] = useState<'ALL' | 'REVENUE' | 'EXPENSE' | 'PROFIT'>('ALL');
  const [hoveredMonthIndex, setHoveredMonthIndex] = useState<number | null>(null);

  // Privasi Sensor Angka Keuangan (Privacy Mode)
  const [internalHideFinancials, setInternalHideFinancials] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('armey_privacy_mode') === 'true';
    }
    return false;
  });

  useEffect(() => {
    const handlePrivacyChange = (e: any) => {
      if (typeof e?.detail?.hideFinancials === 'boolean') {
        setInternalHideFinancials(e.detail.hideFinancials);
      } else if (typeof window !== 'undefined') {
        setInternalHideFinancials(localStorage.getItem('armey_privacy_mode') === 'true');
      }
    };
    window.addEventListener('armey_privacy_toggle', handlePrivacyChange);
    window.addEventListener('storage', handlePrivacyChange);
    return () => {
      window.removeEventListener('armey_privacy_toggle', handlePrivacyChange);
      window.removeEventListener('storage', handlePrivacyChange);
    };
  }, []);

  const isPrivacy = propHideFinancials !== undefined ? propHideFinancials : internalHideFinancials;

  // Available year options (e.g., currentYear - 2 up to currentYear + 1)
  const availableYears = useMemo(() => {
    return [currentYear - 2, currentYear - 1, currentYear, currentYear + 1];
  }, [currentYear]);

  // Aggregate monthly data for the selected year
  const monthlyData = useMemo(() => {
    return MONTH_NAMES.map((name, index) => {
      const monthNum = index + 1;
      const monthPrefix = `${selectedYear}-${String(monthNum).padStart(2, '0')}`;

      // Filter orders in this month
      const monthOrders = orders.filter((o) => {
        const d = o.orderDate || o.deadline;
        return d && d.startsWith(monthPrefix);
      });

      const revenue = monthOrders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);
      const ordersCount = monthOrders.length;

      // Filter transactions in this month
      const monthTxs = transactions.filter((t) => t.date && t.date.startsWith(monthPrefix));
      
      const realExpenseTxs = monthTxs
        .filter((t) => t.type === 'EXPENSE')
        .reduce((sum, t) => sum + (t.amount || 0), 0);

      // Total pengeluaran murni bersumber dari transaksi riil di database (0 jika belum ada pengeluaran)
      const totalExpense = realExpenseTxs;
      
      const netProfit = Math.max(0, revenue - totalExpense);
      const marginPercent = revenue > 0 ? Math.round((netProfit / revenue) * 100) : 0;

      return {
        monthIndex: index,
        name,
        shortName: MONTH_SHORT[index],
        revenue,
        expense: totalExpense,
        netProfit,
        marginPercent,
        ordersCount,
      };
    });
  }, [orders, transactions, selectedYear]);

  // Annual Totals
  const annualSummary = useMemo(() => {
    const totalRevenue = monthlyData.reduce((sum, m) => sum + m.revenue, 0);
    const totalExpense = monthlyData.reduce((sum, m) => sum + m.expense, 0);
    const totalProfit = Math.max(0, totalRevenue - totalExpense);
    const avgMargin = totalRevenue > 0 ? Math.round((totalProfit / totalRevenue) * 100) : 0;
    const maxRevenue = Math.max(...monthlyData.map((m) => Math.max(m.revenue, m.expense, 1000000)));

    return {
      totalRevenue,
      totalExpense,
      totalProfit,
      avgMargin,
      maxRevenue,
    };
  }, [monthlyData]);

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-5 transition-all relative overflow-hidden group">
      
      {/* Top Header & Year Filter Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-100 relative z-10">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-50 text-purple-700 border border-purple-100 shadow-2xs">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2 flex-wrap">
                Grafik Kinerja Tahunan
                <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700">
                  Januari – Desember {selectedYear}
                </span>
                {isPrivacy && (
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300 shadow-2xs">
                    Privacy On (Tersensor)
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Monitoring komparasi Penjualan, Pengeluaran & Margin Laba bulanan dalam grafik gradasi modern.
              </p>
            </div>
          </div>
        </div>

        {/* Controls: Year Selector & Metric Toggles */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-start sm:justify-end">
          
          {/* Year Filter Pills */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
            {availableYears.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedYear(yr)}
                className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition-all cursor-pointer ${
                  selectedYear === yr
                    ? 'bg-purple-700 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>

          {/* Metric View Mode */}
          <div className="hidden md:flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setActiveMetric('ALL')}
              className={`px-2.5 py-1 rounded-lg font-semibold text-[11px] transition-all cursor-pointer ${
                activeMetric === 'ALL' ? 'bg-purple-700 text-white shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua
            </button>
            <button
              type="button"
              onClick={() => setActiveMetric('REVENUE')}
              className={`px-2.5 py-1 rounded-lg font-semibold text-[11px] transition-all cursor-pointer ${
                activeMetric === 'REVENUE' ? 'bg-purple-700 text-white shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Penjualan
            </button>
            <button
              type="button"
              onClick={() => setActiveMetric('EXPENSE')}
              className={`px-2.5 py-1 rounded-lg font-semibold text-[11px] transition-all cursor-pointer ${
                activeMetric === 'EXPENSE' ? 'bg-slate-900 text-white shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pengeluaran
            </button>
            <button
              type="button"
              onClick={() => setActiveMetric('PROFIT')}
              className={`px-2.5 py-1 rounded-lg font-semibold text-[11px] transition-all cursor-pointer ${
                activeMetric === 'PROFIT' ? 'bg-emerald-700 text-white shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Margin
            </button>
          </div>
        </div>
      </div>

      {/* 4 Mini Summary Metric Cards for Selected Year */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 relative z-10">
        {/* Total Penjualan */}
        <div className="rounded-2xl border border-purple-100 bg-gradient-to-br from-purple-50/40 via-white to-white p-3.5 shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 block">
            Total Penjualan {selectedYear}
          </span>
          <p className="text-base sm:text-lg font-bold text-slate-900 mt-1 font-sans tabular-nums">
            {isPrivacy ? (
              <span className="font-bold tracking-widest text-slate-400 select-none">Rp ••••••••</span>
            ) : (
              formatRupiah(annualSummary.totalRevenue)
            )}
          </p>
          <span className="text-[10px] text-slate-500 mt-0.5 block">
            12 Bulan Akumulasi Omset
          </span>
        </div>

        {/* Total Pengeluaran */}
        <div className="rounded-2xl border border-rose-100 bg-gradient-to-br from-rose-50/40 via-white to-white p-3.5 shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 block">
            Total Pengeluaran & HPP
          </span>
          <p className="text-base sm:text-lg font-bold text-slate-900 mt-1 font-sans tabular-nums">
            {isPrivacy ? (
              <span className="font-bold tracking-widest text-slate-400 select-none">Rp ••••••••</span>
            ) : (
              formatRupiah(annualSummary.totalExpense)
            )}
          </p>
          <span className="text-[10px] text-slate-500 mt-0.5 block">
            Bahan Baku, Operasional & Maklon
          </span>
        </div>

        {/* Total Net Profit */}
        <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50/40 via-white to-white p-3.5 shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">
            Net Profit Bersih
          </span>
          <p className="text-base sm:text-lg font-bold text-slate-900 mt-1 font-sans tabular-nums">
            {isPrivacy ? (
              <span className="font-bold tracking-widest text-slate-400 select-none">Rp ••••••••</span>
            ) : (
              formatRupiah(annualSummary.totalProfit)
            )}
          </p>
          <span className="text-[10px] text-emerald-600 font-semibold mt-0.5 block">
            Laba Bersih Tahun {selectedYear}
          </span>
        </div>

        {/* Rata-Rata Margin Keuntungan */}
        <div className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50/40 via-white to-white p-3.5 shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 block">
            Rata-Rata Margin
          </span>
          <p className="text-base sm:text-lg font-bold text-slate-900 mt-1 font-sans tabular-nums">
            {isPrivacy ? (
              <span className="font-bold tracking-widest text-slate-400 select-none">••%</span>
            ) : (
              `${annualSummary.avgMargin}%`
            )}
          </p>
          <span className="text-[10px] text-slate-500 mt-0.5 block">
            Target Ideal: ≥ 25% - 30%
          </span>
        </div>
      </div>

      {/* Visual Chart Canvas with Fresh Gradients */}
      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 relative overflow-hidden">
        
        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-4 text-xs font-bold">
            {(activeMetric === 'ALL' || activeMetric === 'REVENUE') && (
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-md bg-gradient-to-tr from-indigo-600 to-indigo-400 shadow-2xs" />
                <span className="text-slate-700">Penjualan (Omset)</span>
              </div>
            )}
            {(activeMetric === 'ALL' || activeMetric === 'EXPENSE') && (
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-md bg-gradient-to-tr from-rose-500 to-amber-400 shadow-2xs" />
                <span className="text-slate-700">Pengeluaran & HPP</span>
              </div>
            )}
            {(activeMetric === 'ALL' || activeMetric === 'PROFIT') && (
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-md bg-gradient-to-tr from-emerald-500 to-teal-400 shadow-2xs" />
                <span className="text-slate-700">Laba Bersih (Profit)</span>
              </div>
            )}
          </div>

          <div className="text-[11px] text-slate-500 italic">
            *Arahkan kursor / sentuh batang bulan untuk melihat rincian angka
          </div>
        </div>

        {/* 12-Month Bar Visualizer */}
        <div className="grid grid-cols-6 md:grid-cols-12 gap-2 sm:gap-3 items-end min-h-[220px] pt-6 pb-2 border-b border-slate-200">
          {monthlyData.map((m, idx) => {
            const revHeight = annualSummary.maxRevenue > 0 ? Math.max(6, Math.round((m.revenue / annualSummary.maxRevenue) * 160)) : 6;
            const expHeight = annualSummary.maxRevenue > 0 ? Math.max(6, Math.round((m.expense / annualSummary.maxRevenue) * 160)) : 6;
            const profitHeight = annualSummary.maxRevenue > 0 ? Math.max(6, Math.round((m.netProfit / annualSummary.maxRevenue) * 160)) : 6;
            const isHovered = hoveredMonthIndex === idx;

            return (
              <div
                key={m.name}
                onMouseEnter={() => setHoveredMonthIndex(idx)}
                onMouseLeave={() => setHoveredMonthIndex(null)}
                className={`flex flex-col items-center justify-end group cursor-pointer transition-all ${
                  isHovered ? 'scale-105' : ''
                }`}
              >
                {/* Floating Tooltip when Hovered */}
                {isHovered && (
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 bg-slate-950 text-white rounded-2xl p-3 shadow-xl border border-slate-800 text-xs pointer-events-none min-w-[210px] animate-in fade-in zoom-in-95 duration-150">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 mb-1.5 font-bold">
                      <span className="text-indigo-400">{m.name} {selectedYear}</span>
                      <span className="bg-emerald-500/20 text-emerald-300 text-[10px] px-2 py-0.5 rounded-full font-sans tabular-nums">
                        {isPrivacy ? '••% Margin' : `${m.marginPercent}% Margin`}
                      </span>
                    </div>
                    <div className="space-y-1 text-[11px]">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">Penjualan:</span>
                        <span className={`font-bold ${isPrivacy ? 'text-slate-500 font-sans tracking-widest' : 'text-indigo-300'}`}>
                          {isPrivacy ? 'Rp ••••••••' : formatRupiah(m.revenue)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">Pengeluaran:</span>
                        <span className={`font-bold ${isPrivacy ? 'text-slate-500 font-sans tracking-widest' : 'text-rose-300'}`}>
                          {isPrivacy ? 'Rp ••••••••' : formatRupiah(m.expense)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center border-t border-slate-800 pt-1">
                        <span className="text-slate-400 font-bold">Laba Bersih:</span>
                        <span className={`font-bold ${isPrivacy ? 'text-slate-500 font-sans tracking-widest' : 'text-emerald-400'}`}>
                          {isPrivacy ? 'Rp ••••••••' : formatRupiah(m.netProfit)}
                        </span>
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-500 pt-0.5">
                        <span>Total Pesanan:</span>
                        <span>{isPrivacy ? '•• SPK' : `${m.ordersCount} SPK`}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Bars Container */}
                <div className="w-full flex items-end justify-center gap-1 sm:gap-1.5 h-[170px] relative">
                  
                  {/* Revenue Bar */}
                  {(activeMetric === 'ALL' || activeMetric === 'REVENUE') && (
                    <div
                      style={{ height: `${revHeight}px` }}
                      className={`w-2.5 sm:w-3.5 rounded-t-lg bg-gradient-to-t from-indigo-700 via-indigo-500 to-indigo-400 shadow-sm transition-all group-hover:brightness-110 ${
                        m.revenue === 0 ? 'opacity-30' : ''
                      }`}
                      title={isPrivacy ? 'Penjualan: Disensor (Privacy On)' : `Penjualan: ${formatRupiah(m.revenue)}`}
                    />
                  )}

                  {/* Expense Bar */}
                  {(activeMetric === 'ALL' || activeMetric === 'EXPENSE') && (
                    <div
                      style={{ height: `${expHeight}px` }}
                      className={`w-2.5 sm:w-3.5 rounded-t-lg bg-gradient-to-t from-rose-600 via-rose-500 to-amber-400 shadow-sm transition-all group-hover:brightness-110 ${
                        m.expense === 0 ? 'opacity-30' : ''
                      }`}
                      title={isPrivacy ? 'Pengeluaran: Disensor (Privacy On)' : `Pengeluaran: ${formatRupiah(m.expense)}`}
                    />
                  )}

                  {/* Net Profit Bar */}
                  {(activeMetric === 'ALL' || activeMetric === 'PROFIT') && (
                    <div
                      style={{ height: `${profitHeight}px` }}
                      className={`w-2.5 sm:w-3.5 rounded-t-lg bg-gradient-to-t from-emerald-600 via-emerald-500 to-teal-300 shadow-sm transition-all group-hover:brightness-110 ${
                        m.netProfit === 0 ? 'opacity-30' : ''
                      }`}
                      title={isPrivacy ? 'Profit: Disensor (Privacy On)' : `Profit: ${formatRupiah(m.netProfit)}`}
                    />
                  )}
                </div>

                {/* Month Label */}
                <div className="mt-2 text-center">
                  <span className={`block text-[10px] sm:text-[11px] font-bold ${
                    isHovered ? 'text-indigo-600 font-black' : 'text-slate-600'
                  }`}>
                    {m.shortName}
                  </span>
                  {m.revenue > 0 && (
                    <span className="block text-[8px] font-semibold text-emerald-600 mt-0.5 tabular-nums">
                      {isPrivacy ? '••%' : `${m.marginPercent}%`}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Chart Footer Insight */}
        <div className="mt-3 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-purple-600" />
            <span>
              Tahun {selectedYear}: Rata-rata margin keuntungan berada di level{' '}
              <b className="text-slate-800">{isPrivacy ? '••%' : `${annualSummary.avgMargin}%`}</b>.
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            Sumber Data: Database Terpadu SPK & Jurnal Transaksi Keuangan ARMEY
          </span>
        </div>

      </div>

    </div>
  );
};
