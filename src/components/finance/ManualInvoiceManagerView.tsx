'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  FileText, 
  Plus, 
  Search, 
  Filter, 
  Printer, 
  Send, 
  Copy, 
  Check, 
  Edit3, 
  Trash2, 
  DollarSign, 
  CreditCard, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Download, 
  Layout, 
  Sparkles,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { 
  ArmeyManualInvoice, 
  InvoiceStatus, 
  InvoiceTemplateType,
  getManualInvoices, 
  saveManualInvoice, 
  deleteManualInvoice, 
  updateInvoiceStatus,
  resetManualInvoicesToFresh,
  generateInvoiceWhatsAppMessage 
} from '@/lib/manualInvoiceService';
import { ManualInvoicePrintModal } from '@/components/finance/ManualInvoicePrintModal';
import { ManualInvoiceFormModal } from '@/components/finance/ManualInvoiceFormModal';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { createWhatsAppDirectLink } from '@/lib/whatsapp';
import { UserRole } from '@/lib/types';

interface ManualInvoiceManagerViewProps {
  currentRole: UserRole;
  onNavigateTab?: (tab: string) => void;
}

export const ManualInvoiceManagerView: React.FC<ManualInvoiceManagerViewProps> = ({
  currentRole,
  onNavigateTab,
}) => {
  const [invoices, setInvoices] = useState<ArmeyManualInvoice[]>(() => getManualInvoices());
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  
  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState<boolean>(false);
  const [editingInvoice, setEditingInvoice] = useState<ArmeyManualInvoice | null>(null);
  const [previewInvoice, setPreviewInvoice] = useState<ArmeyManualInvoice | null>(null);
  const [copiedInvoiceId, setCopiedInvoiceId] = useState<string | null>(null);

  // Sync event listener
  useEffect(() => {
    const handleUpdate = () => {
      setInvoices(getManualInvoices());
    };
    window.addEventListener('armey_manual_invoices_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('armey_manual_invoices_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  // Filtered invoices
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q) ||
        (inv.customerCompany && inv.customerCompany.toLowerCase().includes(q)) ||
        (inv.customerPhone && inv.customerPhone.includes(q)) ||
        inv.items.some((i) => i.description.toLowerCase().includes(q));

      const matchStatus = statusFilter === 'ALL' || inv.status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [invoices, searchQuery, statusFilter]);

  // Financial KPI Calculations
  const stats = useMemo(() => {
    const totalCount = invoices.length;
    const paidList = invoices.filter((i) => i.status === 'PAID');
    const unpaidList = invoices.filter((i) => i.status === 'UNPAID' || i.status === 'PARTIAL');

    const totalNominal = invoices.reduce((sum, i) => sum + i.totalAmount, 0);
    const paidNominal = invoices.reduce((sum, i) => sum + (i.status === 'PAID' ? i.totalAmount : i.downPayment), 0);
    const remainingReceivables = invoices.reduce((sum, i) => sum + (i.status === 'PAID' ? 0 : i.balanceDue), 0);

    return {
      totalCount,
      paidCount: paidList.length,
      unpaidCount: unpaidList.length,
      totalNominal,
      paidNominal,
      remainingReceivables,
    };
  }, [invoices]);

  const handleOpenAddModal = () => {
    setEditingInvoice(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEditModal = (inv: ArmeyManualInvoice) => {
    setEditingInvoice(inv);
    setIsFormModalOpen(true);
  };

  const handleSaveInvoice = (inv: ArmeyManualInvoice) => {
    const updated = saveManualInvoice(inv);
    setInvoices(updated);
    setIsFormModalOpen(false);
    setEditingInvoice(null);
  };

  const handleDeleteInvoice = (id: string, invoiceNum: string) => {
    if (confirm(`Hapus faktur ${invoiceNum}? Tindakan ini tidak dapat dibatalkan.`)) {
      const updated = deleteManualInvoice(id);
      setInvoices(updated);
    }
  };

  const handleClearAllInvoices = () => {
    if (confirm('HAPUS SEMUA DATA FAKTUR INVOICE?\n\nSemua data faktur manual akan dibersihkan agar Anda dapat menginput data faktur baru yang sebenarnya.\n\nLanjutkan pembersihan?')) {
      const fresh = resetManualInvoicesToFresh();
      setInvoices(fresh);
    }
  };

  const handleQuickStatusChange = (invoiceId: string, newStatus: InvoiceStatus) => {
    const updated = updateInvoiceStatus(invoiceId, newStatus);
    setInvoices(updated);
  };

  const handleSendWhatsApp = (inv: ArmeyManualInvoice) => {
    const msg = generateInvoiceWhatsAppMessage(inv);
    const link = createWhatsAppDirectLink(inv.customerPhone, msg);
    window.open(link, '_blank');
  };

  const handleCopyText = (inv: ArmeyManualInvoice) => {
    const msg = generateInvoiceWhatsAppMessage(inv);
    navigator.clipboard.writeText(msg);
    setCopiedInvoiceId(inv.id);
    setTimeout(() => setCopiedInvoiceId(null), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              Pembuat Invoice & Faktur Manual
            </h2>
            <span className="rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold px-2.5 py-0.5 border border-indigo-300">
              4 Pilihan Template Desain
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Penerbitan faktur mandiri resmi untuk biaya sampel, film sablon, ongkir susulan, sisa perca, atau tagihan instansi tanpa harus membuat SPK produksi.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {invoices.length > 0 && (
            <button
              type="button"
              onClick={handleClearAllInvoices}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs transition-all cursor-pointer shadow-xs active:scale-95"
              title="Bersihkan semua data faktur manual"
            >
              <Trash2 className="h-4 w-4 text-rose-600" />
              <span>Bersihkan Data Faktur</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs shadow-md shadow-purple-700/20 transition-all cursor-pointer active:scale-95"
          >
            <Plus className="h-4 w-4" />
            <span>+ Buat Faktur Invoice Baru</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Finansial */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
            Total Faktur Diterbitkan
          </span>
          <p className="text-2xl font-black text-slate-900 mt-1">{stats.totalCount} Faktur</p>
          <span className="text-[10px] text-slate-600 font-bold mt-1 inline-block">
            Akumulasi {formatRupiah(stats.totalNominal)}
          </span>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-xs">
          <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">
            Faktur Terbayar (Lunas)
          </span>
          <p className="text-2xl font-black text-emerald-900 mt-1">{stats.paidCount} Transaksi</p>
          <span className="text-[10px] text-emerald-700 font-bold mt-1 inline-block">
            Kas Masuk {formatRupiah(stats.paidNominal)}
          </span>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-xs">
          <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">
            Menunggu Pembayaran / DP
          </span>
          <p className="text-2xl font-black text-amber-900 mt-1">{stats.unpaidCount} Tagihan</p>
          <span className="text-[10px] text-amber-700 font-bold mt-1 inline-block">
            Dalam Proses Penagihan
          </span>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 shadow-xs">
          <span className="text-[10px] font-bold text-rose-800 uppercase tracking-wider block">
            Total Piutang Berjalan
          </span>
          <p className="text-2xl font-black text-rose-700 mt-1">{formatRupiah(stats.remainingReceivables)}</p>
          <span className="text-[10px] text-rose-600 font-bold mt-1 inline-block">
            Sisa Pelunasan Klien
          </span>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nomor invoice, nama pelanggan, instansi, atau barang/jasa..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-indigo-600 bg-slate-50 focus:bg-white transition-colors"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
          {[
            { id: 'ALL', label: 'Semua Status' },
            { id: 'UNPAID', label: 'Belum Lunas' },
            { id: 'PARTIAL', label: 'DP / Sebagian' },
            { id: 'PAID', label: 'Lunas' },
            { id: 'DRAFT', label: 'Draft' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStatusFilter(item.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                statusFilter === item.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Invoices List Table */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
        {filteredInvoices.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <FileText className="h-12 w-12 text-slate-300 mx-auto" />
            <h4 className="font-bold text-slate-800 text-sm">
              {invoices.length === 0 ? 'Belum Ada Faktur Invoice' : 'Tidak Ada Faktur Ditemukan'}
            </h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {invoices.length === 0
                ? 'Data faktur manual masih bersih. Klik tombol di bawah untuk mulai membuat faktur penagihan baru.'
                : 'Belum ada faktur penagihan yang cocok dengan kata kunci pencarian atau filter yang dipilih.'}
            </p>
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-700 text-white text-xs font-bold shadow-xs hover:bg-purple-800 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Buat Faktur Baru</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-[10px] uppercase font-bold tracking-wider border-b border-slate-200">
                  <th className="py-3 px-4">No. Invoice & Tgl</th>
                  <th className="py-3 px-4">Pelanggan / Klien</th>
                  <th className="py-3 px-4">Rincian Barang & Jasa</th>
                  <th className="py-3 px-4 text-right">Total & Sisa Tagihan</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Template</th>
                  <th className="py-3 px-4 text-center">Aksi Cepat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Invoice Number & Date */}
                    <td className="py-3.5 px-4">
                      <p className="font-mono font-black text-indigo-700 text-xs">{inv.invoiceNumber}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">{formatDateIndo(inv.invoiceDate)}</p>
                      <span className="text-[10px] text-rose-600 font-semibold block mt-0.5">
                        Tempo: {formatDateIndo(inv.dueDate)}
                      </span>
                    </td>

                    {/* Customer */}
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">{inv.customerName}</p>
                      {inv.customerCompany && (
                        <p className="text-[11px] font-semibold text-slate-600">{inv.customerCompany}</p>
                      )}
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5">{inv.customerPhone}</p>
                    </td>

                    {/* Items Summary */}
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="font-medium text-slate-800 line-clamp-1">
                        {inv.items[0]?.description}
                      </p>
                      {inv.items.length > 1 && (
                        <span className="text-[10px] text-slate-500 font-medium">
                          +{inv.items.length - 1} item lainnya
                        </span>
                      )}
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {inv.items.reduce((s, i) => s + i.quantity, 0)} total unit
                      </p>
                    </td>

                    {/* Financial Totals */}
                    <td className="py-3.5 px-4 text-right font-mono">
                      <p className="font-black text-slate-950 text-xs">{formatRupiah(inv.totalAmount)}</p>
                      {inv.status !== 'PAID' && inv.balanceDue > 0 ? (
                        <span className="text-[10px] font-bold text-rose-700 block mt-0.5">
                          Sisa: {formatRupiah(inv.balanceDue)}
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-emerald-700 block mt-0.5">
                          Lunas 100%
                        </span>
                      )}
                    </td>

                    {/* Status Badge & Fast Changer */}
                    <td className="py-3.5 px-4 text-center">
                      <select
                        value={inv.status}
                        onChange={(e) => handleQuickStatusChange(inv.id, e.target.value as InvoiceStatus)}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-black border cursor-pointer ${
                          inv.status === 'PAID'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : inv.status === 'PARTIAL'
                            ? 'bg-amber-100 text-amber-900 border-amber-300'
                            : inv.status === 'CANCELLED'
                            ? 'bg-rose-100 text-rose-800 border-rose-300'
                            : 'bg-slate-100 text-slate-800 border-slate-300'
                        }`}
                      >
                        <option value="UNPAID">BELUM LUNAS</option>
                        <option value="PARTIAL">DP / SEBAGIAN</option>
                        <option value="PAID">LUNAS</option>
                        <option value="DRAFT">DRAFT</option>
                        <option value="CANCELLED">BATAL</option>
                      </select>
                    </td>

                    {/* Template Badge */}
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {inv.selectedTemplate === 'PROFESSIONAL'
                          ? 'Profesional'
                          : inv.selectedTemplate === 'SIMPLE'
                          ? 'Simple'
                          : inv.selectedTemplate === 'STANDARD'
                          ? 'Standar'
                          : 'Lengkap'}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewInvoice(inv)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-[11px] border border-purple-200 transition-colors cursor-pointer"
                          title="Pratinjau & Cetak Dokumen (4 Pilihan Template)"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>Cetak</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSendWhatsApp(inv)}
                          className="p-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors cursor-pointer"
                          title="Kirim Tagihan via WhatsApp"
                        >
                          <Send className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopyText(inv)}
                          className="p-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
                          title="Salin Rincian Tagihan"
                        >
                          {copiedInvoiceId === inv.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(inv)}
                          className="p-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
                          title="Edit Invoice"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteInvoice(inv.id, inv.invoiceNumber)}
                          className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors cursor-pointer"
                          title="Hapus Invoice"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Form Tambah / Edit Invoice */}
      <ManualInvoiceFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setEditingInvoice(null);
        }}
        onSave={handleSaveInvoice}
        initialInvoice={editingInvoice}
      />

      {/* Modal Cetak & Template Switcher (Live Preview) */}
      <ManualInvoicePrintModal
        isOpen={Boolean(previewInvoice)}
        onClose={() => setPreviewInvoice(null)}
        invoice={previewInvoice}
        onEdit={(inv) => {
          setPreviewInvoice(null);
          handleOpenEditModal(inv);
        }}
      />
    </div>
  );
};
