'use client';

import React, { useState, useEffect } from 'react';
import { 
  X, 
  Plus, 
  Trash2, 
  DollarSign, 
  User, 
  Calendar, 
  CreditCard, 
  FileText, 
  Sparkles, 
  Layers,
  Building2,
  Phone,
  Mail,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Hash,
  RefreshCw,
  Stamp,
  ShieldCheck,
  QrCode,
  Receipt,
  FileCheck,
  Check,
  HelpCircle
} from 'lucide-react';
import { 
  ArmeyManualInvoice, 
  InvoiceLineItem, 
  InvoiceTemplateType, 
  InvoiceStatus,
  generateNextInvoiceNumber 
} from '@/lib/manualInvoiceService';
import { getSystemSettings, BankAccountConfig } from '@/lib/systemSettings';
import { formatRupiah } from '@/lib/utils';

interface ManualInvoiceFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (invoice: ArmeyManualInvoice) => void;
  initialInvoice?: ArmeyManualInvoice | null;
}

export const ManualInvoiceFormModal: React.FC<ManualInvoiceFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialInvoice,
}) => {
  const settings = getSystemSettings();
  const defaultBank = settings.banks?.find((b: BankAccountConfig) => b.isDefaultInvoice) || settings.banks?.[0] || {
    id: 'bank-bca-01',
    bankName: 'BCA',
    accountNumber: '8161177699',
    accountHolder: 'PT ARMEY DIGITAMA NUSANTARA',
  };

  const [formData, setFormData] = useState<Partial<ArmeyManualInvoice>>({
    invoiceNumber: '',
    invoiceDate: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
    status: 'UNPAID',
    customerName: '',
    customerCompany: '',
    customerPhone: '',
    customerAddress: '',
    customerEmail: '',
    items: [],
    subtotal: 0,
    discountType: 'NOMINAL',
    discountValue: 0,
    discountAmount: 0,
    taxType: 'NONE',
    taxAmount: 0,
    shippingCost: 0,
    otherCost: 0,
    totalAmount: 0,
    downPayment: 0,
    balanceDue: 0,
    paymentMethod: 'Transfer Bank',
    bankAccountId: defaultBank.id,
    bankName: defaultBank.bankName,
    bankAccount: defaultBank.accountNumber,
    bankHolder: defaultBank.accountHolder,
    notes: 'Pembayaran dianggap sah setelah dana efektif masuk ke rekening resmi.',
    terms: 'Jatuh tempo 14 hari kalender kerja (Net 14).',
    selectedTemplate: 'PROFESSIONAL',
    withStamp: true,
    withSignature: true,
    withQrCode: true,
    signerName: 'Fathan',
    signerTitle: 'Direktur Utama',
  });

  // Reset or fill form on open
  useEffect(() => {
    if (initialInvoice) {
      setFormData({ ...initialInvoice });
    } else {
      setFormData({
        id: `MINV-${Date.now().toString().slice(-6)}`,
        invoiceNumber: generateNextInvoiceNumber(),
        invoiceDate: new Date().toISOString().split('T')[0],
        dueDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
        status: 'UNPAID',
        customerName: '',
        customerCompany: '',
        customerPhone: '',
        customerAddress: '',
        customerEmail: '',
        items: [
          {
            id: `item-${Date.now()}-1`,
            description: 'Pembuatan Prototype / Sample Produk',
            quantity: 1,
            unit: 'pcs',
            unitPrice: 150000,
            discount: 0,
            total: 150000,
          },
        ],
        subtotal: 150000,
        discountType: 'NOMINAL',
        discountValue: 0,
        discountAmount: 0,
        taxType: 'NONE',
        taxAmount: 0,
        shippingCost: 0,
        otherCost: 0,
        totalAmount: 150000,
        downPayment: 0,
        balanceDue: 150000,
        paymentMethod: 'Transfer Bank',
        bankAccountId: defaultBank.id,
        bankName: defaultBank.bankName,
        bankAccount: defaultBank.accountNumber,
        bankHolder: defaultBank.accountHolder,
        notes: 'Pembayaran dianggap sah setelah dana efektif masuk ke rekening resmi.',
        terms: 'Jatuh tempo 14 hari kalender kerja (Net 14).',
        selectedTemplate: 'PROFESSIONAL',
        withStamp: true,
        withSignature: true,
        withQrCode: true,
        signerName: 'Fathan',
        signerTitle: 'Direktur Utama',
      });
    }
  }, [initialInvoice, isOpen]);

  // Recalculate financial totals
  const recalculateTotals = (
    items: InvoiceLineItem[],
    discType: 'NOMINAL' | 'PERCENT',
    discVal: number,
    taxType: 'NONE' | 'PPN_11' | 'PPH_23',
    shipping: number,
    dp: number
  ) => {
    const sub = items.reduce((sum, item) => sum + (Number(item.total) || 0), 0);

    let discAmt = 0;
    if (discType === 'PERCENT') {
      discAmt = (sub * Math.min(100, Math.max(0, discVal))) / 100;
    } else {
      discAmt = Math.min(sub, Math.max(0, discVal));
    }

    const afterDiscount = Math.max(0, sub - discAmt);

    let taxAmt = 0;
    if (taxType === 'PPN_11') {
      taxAmt = Math.round(afterDiscount * 0.11);
    } else if (taxType === 'PPH_23') {
      taxAmt = Math.round(afterDiscount * 0.02);
    }

    const grand = afterDiscount + taxAmt + (Number(shipping) || 0);
    const balance = Math.max(0, grand - (Number(dp) || 0));

    return {
      subtotal: sub,
      discountAmount: discAmt,
      taxAmount: taxAmt,
      totalAmount: grand,
      balanceDue: balance,
    };
  };

  const handleItemChange = (index: number, field: keyof InvoiceLineItem, value: any) => {
    const newItems = [...(formData.items || [])];
    const target = { ...newItems[index], [field]: value };

    if (field === 'quantity' || field === 'unitPrice' || field === 'discount') {
      const q = field === 'quantity' ? Number(value) || 0 : Number(target.quantity) || 0;
      const p = field === 'unitPrice' ? Number(value) || 0 : Number(target.unitPrice) || 0;
      const d = field === 'discount' ? Number(value) || 0 : Number(target.discount) || 0;
      target.total = Math.max(0, q * p - d);
    }

    newItems[index] = target;

    const calc = recalculateTotals(
      newItems,
      formData.discountType || 'NOMINAL',
      formData.discountValue || 0,
      formData.taxType || 'NONE',
      formData.shippingCost || 0,
      formData.downPayment || 0
    );

    setFormData((prev) => ({
      ...prev,
      items: newItems,
      ...calc,
    }));
  };

  const handleAddItem = (presetDescription = '', presetPrice = 0, presetUnit = 'pcs') => {
    const newItem: InvoiceLineItem = {
      id: `item-${Date.now()}-${(formData.items?.length || 0) + 1}`,
      description: presetDescription,
      quantity: 1,
      unit: presetUnit,
      unitPrice: presetPrice,
      discount: 0,
      total: presetPrice,
    };
    const newItems = [...(formData.items || []), newItem];
    const calc = recalculateTotals(
      newItems,
      formData.discountType || 'NOMINAL',
      formData.discountValue || 0,
      formData.taxType || 'NONE',
      formData.shippingCost || 0,
      formData.downPayment || 0
    );
    setFormData((prev) => ({ ...prev, items: newItems, ...calc }));
  };

  const handleRemoveItem = (index: number) => {
    const newItems = (formData.items || []).filter((_, i) => i !== index);
    const calc = recalculateTotals(
      newItems,
      formData.discountType || 'NOMINAL',
      formData.discountValue || 0,
      formData.taxType || 'NONE',
      formData.shippingCost || 0,
      formData.downPayment || 0
    );
    setFormData((prev) => ({
      ...prev,
      items: newItems,
      ...calc,
    }));
  };

  const handleGlobalFinancialChange = (
    field: 'discountValue' | 'discountType' | 'taxType' | 'shippingCost' | 'downPayment',
    val: any
  ) => {
    const updated = { ...formData, [field]: val };
    const calc = recalculateTotals(
      updated.items || [],
      updated.discountType || 'NOMINAL',
      Number(updated.discountValue) || 0,
      updated.taxType || 'NONE',
      Number(updated.shippingCost) || 0,
      Number(updated.downPayment) || 0
    );

    setFormData((prev) => ({
      ...prev,
      [field]: val,
      ...calc,
    }));
  };

  // Quick helper for due dates
  const setDueDateDays = (days: number) => {
    const baseDate = formData.invoiceDate ? new Date(formData.invoiceDate) : new Date();
    const targetDate = new Date(baseDate.getTime() + days * 86400000);
    setFormData((prev) => ({
      ...prev,
      dueDate: targetDate.toISOString().split('T')[0],
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customerName?.trim()) {
      alert('Mohon isi Nama Pelanggan!');
      return;
    }

    const cleanPhone = (formData.customerPhone || '').replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 9) {
      alert('Nomor WhatsApp / HP tidak valid! Masukkan hanya nomor telepon yang benar (minimal 9 digit angka).');
      return;
    }

    if (!formData.items || formData.items.length === 0) {
      alert('Invoice harus memiliki minimal 1 baris item barang/jasa!');
      return;
    }

    const finalInvoice: ArmeyManualInvoice = {
      id: formData.id || `MINV-${Date.now().toString().slice(-6)}`,
      invoiceNumber: formData.invoiceNumber?.trim() || generateNextInvoiceNumber(),
      invoiceDate: formData.invoiceDate || new Date().toISOString().split('T')[0],
      dueDate: formData.dueDate || new Date().toISOString().split('T')[0],
      status: (formData.status as InvoiceStatus) || 'UNPAID',
      customerName: formData.customerName.trim(),
      customerCompany: formData.customerCompany?.trim() || '',
      customerPhone: formData.customerPhone?.trim() || '',
      customerAddress: formData.customerAddress?.trim() || '',
      customerEmail: formData.customerEmail?.trim() || '',
      items: formData.items,
      subtotal: formData.subtotal || 0,
      discountType: formData.discountType || 'NOMINAL',
      discountValue: formData.discountValue || 0,
      discountAmount: formData.discountAmount || 0,
      taxType: formData.taxType || 'NONE',
      taxAmount: formData.taxAmount || 0,
      shippingCost: formData.shippingCost || 0,
      otherCost: formData.otherCost || 0,
      totalAmount: formData.totalAmount || 0,
      downPayment: formData.downPayment || 0,
      balanceDue: formData.balanceDue || 0,
      paymentMethod: formData.paymentMethod || 'Transfer Bank',
      bankAccountId: formData.bankAccountId,
      bankName: formData.bankName,
      bankAccount: formData.bankAccount,
      bankHolder: formData.bankHolder,
      notes: formData.notes || '',
      terms: formData.terms || '',
      selectedTemplate: formData.selectedTemplate || 'PROFESSIONAL',
      withStamp: formData.withStamp ?? true,
      withSignature: formData.withSignature ?? true,
      withQrCode: formData.withQrCode ?? true,
      signerName: formData.signerName || 'Fathan',
      signerTitle: formData.signerTitle || 'Direktur Utama',
      createdAt: formData.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSave(finalInvoice);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-2 sm:p-4 md:p-6 overflow-y-auto">
      <div className="w-full max-w-5xl max-h-[94vh] flex flex-col rounded-3xl bg-slate-50 shadow-2xl border border-slate-700/30 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Header: Executive Luxury Indigo Banner */}
        <div className="relative bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 sm:px-7 sm:py-5 border-b border-indigo-900/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 p-0.5 shadow-lg shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <div className="h-full w-full rounded-[14px] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center">
                <Receipt className="h-5 w-5 text-indigo-300" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                  {initialInvoice ? 'Edit Faktur Penagihan Manual' : 'Buat Faktur Penagihan Manual'}
                </h3>
                <span className="rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-bold px-2.5 py-0.5 border border-indigo-400/30 tracking-wider uppercase">
                  Dokumen Resmi
                </span>
              </div>
              <p className="text-xs text-slate-300/80 mt-0.5">
                Penerbitan faktur mandiri instan untuk sampel, ongkir susulan, jasa konveksi, dan tender instansi.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Live Floating Total Badge */}
            <div className="hidden md:flex flex-col items-end px-3.5 py-1.5 rounded-xl bg-white/10 border border-white/10 backdrop-blur-xs">
              <span className="text-[10px] uppercase font-bold text-slate-300 tracking-wider">
                Total Tagihan
              </span>
              <span className="text-base font-black font-mono text-emerald-400">
                {formatRupiah(formData.totalAmount || 0)}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="h-9 w-9 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer border border-white/10"
              title="Tutup Modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Modal Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          
          {/* Card 1: Metadata Utama Faktur (Nomor, Tanggal, Jatuh Tempo, Status) */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              
              {/* Nomor Invoice */}
              <div>
                <label className="flex items-center justify-between text-[11px] font-bold text-slate-700 mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <Hash className="h-3.5 w-3.5 text-indigo-600" />
                    Nomor Invoice <span className="text-rose-500">*</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setFormData((p) => ({ ...p, invoiceNumber: generateNextInvoiceNumber() }))}
                    className="text-[10px] text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 cursor-pointer"
                    title="Buat nomor urut invoice baru"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Auto No</span>
                  </button>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={formData.invoiceNumber}
                    onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                    className="w-full rounded-xl border border-indigo-200 bg-indigo-50/40 px-3 py-2 text-xs font-mono font-black text-indigo-950 focus:bg-white focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-hidden"
                    placeholder="INV/ARM/YYYY/MM/XXXX"
                  />
                </div>
              </div>

              {/* Tanggal Terbit */}
              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 mb-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-500" />
                  Tanggal Terbit <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={formData.invoiceDate}
                  onChange={(e) => setFormData({ ...formData, invoiceDate: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-hidden"
                />
              </div>

              {/* Jatuh Tempo & Quick Days */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-rose-700">
                    <Calendar className="h-3.5 w-3.5 text-rose-500" />
                    Jatuh Tempo <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setDueDateDays(7)}
                      className="text-[9px] px-1.5 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold transition-colors cursor-pointer"
                    >
                      +7 Hari
                    </button>
                    <button
                      type="button"
                      onClick={() => setDueDateDays(14)}
                      className="text-[9px] px-1.5 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold transition-colors cursor-pointer"
                    >
                      +14 Hari
                    </button>
                    <button
                      type="button"
                      onClick={() => setDueDateDays(30)}
                      className="text-[9px] px-1.5 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold transition-colors cursor-pointer"
                    >
                      +30 Hari
                    </button>
                  </div>
                </div>
                <input
                  type="date"
                  required
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  className="w-full rounded-xl border border-rose-200 bg-rose-50/30 px-3 py-2 text-xs font-bold text-rose-800 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 transition-all outline-hidden"
                />
              </div>

              {/* Status Pembayaran */}
              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 mb-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Status Pembayaran <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as InvoiceStatus })}
                  className={`w-full rounded-xl border px-3 py-2 text-xs font-black transition-all outline-hidden cursor-pointer ${
                    formData.status === 'PAID'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                      : formData.status === 'PARTIAL'
                      ? 'border-blue-300 bg-blue-50 text-blue-900'
                      : formData.status === 'UNPAID'
                      ? 'border-amber-300 bg-amber-50 text-amber-900'
                      : 'border-slate-300 bg-slate-50 text-slate-800'
                  }`}
                >
                  <option value="UNPAID">Menunggu Pembayaran (Belum Lunas)</option>
                  <option value="PARTIAL">DP / Pembayaran Sebagian</option>
                  <option value="PAID">Lunas (Paid in Full)</option>
                  <option value="DRAFT">Draft Faktur</option>
                  <option value="CANCELLED">Dibatalkan (Void)</option>
                </select>
              </div>

            </div>
          </div>

          {/* Card 2: Informasi Pelanggan (Bill To) */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700">
                  <User className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
                    Informasi Ditagihkan Kepada (Bill To)
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Identitas klien atau instansi pembeli yang tertera pada faktur penagihan
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 mb-1">
                  <User className="h-3 w-3 text-slate-400" />
                  Nama Lengkap Klien / PIC <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.customerName}
                  onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                  placeholder="Contoh: Bapak Hendra Gunawan"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-hidden"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 mb-1">
                  <Building2 className="h-3 w-3 text-slate-400" />
                  Instansi / Perusahaan (Opsional)
                </label>
                <input
                  type="text"
                  value={formData.customerCompany}
                  onChange={(e) => setFormData({ ...formData, customerCompany: e.target.value })}
                  placeholder="Contoh: PT Sumber Rezeki / BEM UI"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-hidden"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 mb-1">
                  <Phone className="h-3 w-3 text-emerald-600" />
                  No. WhatsApp / HP <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  required
                  value={formData.customerPhone}
                  onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value.replace(/\D/g, '') })}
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
                  placeholder="081234567890"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
              <div className="sm:col-span-2">
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 mb-1">
                  <MapPin className="h-3 w-3 text-slate-400" />
                  Alamat Pengiriman / Domisili Klien
                </label>
                <input
                  type="text"
                  value={formData.customerAddress}
                  onChange={(e) => setFormData({ ...formData, customerAddress: e.target.value })}
                  placeholder="Contoh: Kawasan Industri Cikarang Blok B-12, Bekasi"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-hidden"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 mb-1">
                  <Mail className="h-3 w-3 text-slate-400" />
                  Email Klien (Opsional)
                </label>
                <input
                  type="email"
                  value={formData.customerEmail}
                  onChange={(e) => setFormData({ ...formData, customerEmail: e.target.value })}
                  placeholder="klien@perusahaan.com"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-hidden"
                />
              </div>
            </div>
          </div>

          {/* Card 3: Rincian Barang & Jasa (Tabel Item Terstruktur) */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-purple-50 text-purple-700">
                  <Layers className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
                      Rincian Barang & Jasa
                    </h4>
                    <span className="rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 border border-slate-200 font-mono">
                      {formData.items?.length || 0} Baris Item
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Input rincian biaya pekerjaan, barang, sampel, atau jasa yang ditagihkan
                  </p>
                </div>
              </div>

              {/* Preset Buttons & Add Button */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase mr-1 hidden lg:inline">
                  Pintas Cepat:
                </span>
                <button
                  type="button"
                  onClick={() => handleAddItem('Pembuatan Prototype / Sample Produk (Approval)', 150000, 'pcs')}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] transition-colors cursor-pointer"
                >
                  + Sampel
                </button>
                <button
                  type="button"
                  onClick={() => handleAddItem('Setting Film & Punching Disket Bordir Komputer', 125000, 'paket')}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] transition-colors cursor-pointer"
                >
                  + Setting Film
                </button>
                <button
                  type="button"
                  onClick={() => handleAddItem('Ongkos Kirim Susulan Ekspedisi', 45000, 'paket')}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] transition-colors cursor-pointer"
                >
                  + Ongkir
                </button>

                <button
                  type="button"
                  onClick={() => handleAddItem()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs shadow-xs transition-all cursor-pointer active:scale-95 ml-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Baris</span>
                </button>
              </div>
            </div>

            {/* Table Container with Header */}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/80 text-slate-600 text-[10px] uppercase font-bold tracking-wider border-b border-slate-200">
                    <th className="py-2.5 px-3 text-center w-10">No</th>
                    <th className="py-2.5 px-3">Deskripsi Barang / Jasa <span className="text-rose-500">*</span></th>
                    <th className="py-2.5 px-3 text-center w-24">Kuantitas</th>
                    <th className="py-2.5 px-3 w-28">Satuan</th>
                    <th className="py-2.5 px-3 text-right w-36">Harga Satuan (Rp)</th>
                    <th className="py-2.5 px-3 text-right w-40">Subtotal</th>
                    <th className="py-2.5 px-3 text-center w-12">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {formData.items?.map((item, idx) => (
                    <tr key={item.id || idx} className="hover:bg-slate-50/80 transition-colors">
                      {/* No */}
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-400">
                        {idx + 1}
                      </td>

                      {/* Deskripsi */}
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          required
                          value={item.description}
                          onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                          placeholder="Contoh: Kaos Polo Katun Bordir Komputer"
                          className="w-full rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-500/20 transition-all outline-hidden"
                        />
                      </td>

                      {/* Quantity */}
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min={1}
                          required
                          value={item.quantity}
                          onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-white px-2 py-1.5 text-xs font-mono font-bold text-center text-slate-900 focus:bg-white focus:border-indigo-600 transition-all outline-hidden"
                        />
                      </td>

                      {/* Satuan */}
                      <td className="py-2.5 px-3">
                        <select
                          value={item.unit}
                          onChange={(e) => handleItemChange(idx, 'unit', e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-white px-2 py-1.5 text-xs font-bold text-slate-800 uppercase focus:bg-white focus:border-indigo-600 transition-all outline-hidden cursor-pointer"
                        >
                          <option value="pcs">pcs</option>
                          <option value="lusin">lusin</option>
                          <option value="paket">paket</option>
                          <option value="titik">titik</option>
                          <option value="meter">meter</option>
                          <option value="lembar">lembar</option>
                          <option value="rim">rim</option>
                          <option value="roll">roll</option>
                          <option value="set">set</option>
                          <option value="jam">jam</option>
                        </select>
                      </td>

                      {/* Harga Satuan */}
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min={0}
                          required
                          value={item.unitPrice}
                          onChange={(e) => handleItemChange(idx, 'unitPrice', e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-white px-2.5 py-1.5 text-xs font-mono font-bold text-right text-slate-900 focus:bg-white focus:border-indigo-600 transition-all outline-hidden"
                        />
                      </td>

                      {/* Subtotal */}
                      <td className="py-2.5 px-3 text-right">
                        <span className="font-mono font-black text-slate-900 text-xs px-2 py-1 rounded-md bg-slate-100/80 inline-block">
                          {formatRupiah(item.total)}
                        </span>
                      </td>

                      {/* Aksi Hapus */}
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          disabled={(formData.items?.length || 0) <= 1}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-20 transition-colors cursor-pointer"
                          title="Hapus baris item ini"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Card 4: Dua Kolom - Opsi Faktur & Ringkasan Kalkulasi Eksekutif */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-1">
            
            {/* Kolom Kiri (7 Kolom): Opsi Faktur, Rekening Bank & Template */}
            <div className="lg:col-span-7 space-y-4">
              
              {/* Box Rekening Bank */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
                    <CreditCard className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
                      Rekening Penerima Pembayaran
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      Instruksi transfer pembayaran yang dicetak pada dokumen faktur
                    </p>
                  </div>
                </div>

                <select
                  value={formData.bankAccountId}
                  onChange={(e) => {
                    const sel = settings.banks?.find((b: BankAccountConfig) => b.id === e.target.value);
                    if (sel) {
                      setFormData({
                        ...formData,
                        bankAccountId: sel.id,
                        bankName: sel.bankName,
                        bankAccount: sel.accountNumber,
                        bankHolder: sel.accountHolder,
                      });
                    }
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 transition-all outline-hidden cursor-pointer"
                >
                  {settings.banks?.map((b: BankAccountConfig) => (
                    <option key={b.id} value={b.id}>
                      {b.bankName} - No. Rek: {b.accountNumber} (a.n {b.accountHolder})
                    </option>
                  ))}
                </select>

                <div className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200/80 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-emerald-800 font-mono">{formData.bankName}</span>
                    <span className="text-slate-400">|</span>
                    <span className="font-mono font-bold text-slate-800">{formData.bankAccount}</span>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-900">{formData.bankHolder}</span>
                </div>
              </div>

              {/* Box Pemilihan Template Dokumen */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700">
                      <FileCheck className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
                        Template Desain Faktur
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        Format tata letak visual saat dicetak PDF atau dibagikan
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'PROFESSIONAL', name: '1. Profesional', desc: 'Modern Berwarna', border: 'hover:border-purple-500' },
                    { id: 'SIMPLE', name: '2. Simple', desc: 'Hemat Tinta', border: 'hover:border-slate-500' },
                    { id: 'STANDARD', name: '3. Standar', desc: 'Niaga Formal', border: 'hover:border-blue-500' },
                    { id: 'COMPLETE', name: '4. Lengkap', desc: 'Pajak & Ketentuan', border: 'hover:border-emerald-500' },
                  ].map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, selectedTemplate: tpl.id as InvoiceTemplateType })}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        formData.selectedTemplate === tpl.id
                          ? 'border-indigo-600 bg-indigo-50/70 shadow-xs ring-2 ring-indigo-500/20'
                          : `border-slate-200 bg-white ${tpl.border}`
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-slate-900 block truncate">{tpl.name}</span>
                        {formData.selectedTemplate === tpl.id && (
                          <Check className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500 block mt-0.5">{tpl.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Box Kelengkapan Validasi & Tanda Tangan */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-3">
                <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-700">
                  Kelengkapan Legalitas Dokumen
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <label className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-100/60 cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={formData.withStamp}
                      onChange={(e) => setFormData({ ...formData, withStamp: e.target.checked })}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                    />
                    <div className="flex items-center gap-1.5 font-bold text-slate-800 text-[11px]">
                      <Stamp className="h-3.5 w-3.5 text-rose-600" />
                      <span>Stempel Basah</span>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-100/60 cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={formData.withSignature}
                      onChange={(e) => setFormData({ ...formData, withSignature: e.target.checked })}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                    />
                    <div className="flex items-center gap-1.5 font-bold text-slate-800 text-[11px]">
                      <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
                      <span>Tanda Tangan</span>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-100/60 cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={formData.withQrCode}
                      onChange={(e) => setFormData({ ...formData, withQrCode: e.target.checked })}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                    />
                    <div className="flex items-center gap-1.5 font-bold text-slate-800 text-[11px]">
                      <QrCode className="h-3.5 w-3.5 text-purple-600" />
                      <span>QR Validasi</span>
                    </div>
                  </label>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">
                    Catatan / Syarat Ketentuan Faktur
                  </label>
                  <textarea
                    rows={2}
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Contoh: Pembayaran dianggap sah setelah dana efektif masuk ke rekening resmi..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-hidden"
                  />
                </div>
              </div>

            </div>

            {/* Kolom Kanan (5 Kolom): Ringkasan Kalkulasi Finansial Eksekutif */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm space-y-4 sticky top-4">
                
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700">
                    <DollarSign className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
                      Ringkasan Finansial
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      Kalkulasi diskon, pajak, DP, dan sisa pelunasan
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs">
                  {/* Subtotal */}
                  <div className="flex justify-between items-center py-1 text-slate-600">
                    <span className="font-semibold">Subtotal Barang & Jasa:</span>
                    <span className="font-mono font-bold text-slate-900 text-sm">
                      {formatRupiah(formData.subtotal || 0)}
                    </span>
                  </div>

                  {/* Diskon */}
                  <div className="flex items-center justify-between gap-2 py-1.5 border-t border-slate-100">
                    <div className="flex items-center gap-1 text-slate-600">
                      <span className="font-semibold">Potongan Diskon:</span>
                      {Number(formData.discountAmount || 0) > 0 && (
                        <span className="text-[10px] text-rose-600 font-bold">
                          (-{formatRupiah(formData.discountAmount || 0)})
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 w-36 shrink-0">
                      <select
                        value={formData.discountType}
                        onChange={(e) => handleGlobalFinancialChange('discountType', e.target.value)}
                        className="rounded-lg border border-slate-300 py-1 px-1.5 text-[11px] bg-slate-50 font-bold cursor-pointer"
                      >
                        <option value="NOMINAL">Rp</option>
                        <option value="PERCENT">%</option>
                      </select>
                      <input
                        type="number"
                        min={0}
                        value={formData.discountValue}
                        onChange={(e) => handleGlobalFinancialChange('discountValue', Number(e.target.value) || 0)}
                        className="w-full rounded-lg border border-slate-300 py-1 px-2 text-right font-mono font-bold text-xs bg-white text-slate-900 focus:border-indigo-600 outline-hidden"
                      />
                    </div>
                  </div>

                  {/* Pajak */}
                  <div className="flex items-center justify-between gap-2 py-1.5 border-t border-slate-100">
                    <div className="text-slate-600">
                      <span className="font-semibold block">Pajak (PPN / PPh):</span>
                      {Number(formData.taxAmount || 0) > 0 && (
                        <span className="text-[10px] text-indigo-600 font-bold block">
                          +{formatRupiah(formData.taxAmount || 0)}
                        </span>
                      )}
                    </div>
                    <select
                      value={formData.taxType}
                      onChange={(e) => handleGlobalFinancialChange('taxType', e.target.value)}
                      className="rounded-lg border border-slate-300 py-1 px-2 text-xs font-bold bg-white text-slate-900 cursor-pointer"
                    >
                      <option value="NONE">Tanpa Pajak (0%)</option>
                      <option value="PPN_11">PPN 11% (Resmi)</option>
                      <option value="PPH_23">PPh 23 (2% Jasa)</option>
                    </select>
                  </div>

                  {/* Ongkir */}
                  <div className="flex items-center justify-between gap-2 py-1.5 border-t border-slate-100">
                    <span className="font-semibold text-slate-600">Ongkos Kirim Susulan:</span>
                    <input
                      type="number"
                      min={0}
                      value={formData.shippingCost}
                      onChange={(e) => handleGlobalFinancialChange('shippingCost', Number(e.target.value) || 0)}
                      className="w-36 rounded-lg border border-slate-300 py-1 px-2 text-right font-mono font-bold text-xs bg-white text-slate-900 focus:border-indigo-600 outline-hidden"
                    />
                  </div>

                  {/* Grand Total Highlight Box */}
                  <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-purple-950 p-4 text-white shadow-md shadow-indigo-950/20 my-2">
                    <div className="flex justify-between items-center">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-indigo-300 block">
                          Total Bersih Faktur
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Total tagihan yang harus dibayar
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-xl sm:text-2xl font-black font-mono text-emerald-400 block tracking-tight">
                          {formatRupiah(formData.totalAmount || 0)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* DP Diterima */}
                  <div className="flex items-center justify-between gap-2 py-1.5 border-t border-slate-100">
                    <div>
                      <span className="text-emerald-800 font-bold block">Uang Muka (DP) Diterima:</span>
                      <span className="text-[10px] text-slate-400">Jika sudah bayar sebagian</span>
                    </div>
                    <input
                      type="number"
                      min={0}
                      value={formData.downPayment}
                      onChange={(e) => handleGlobalFinancialChange('downPayment', Number(e.target.value) || 0)}
                      className="w-36 rounded-lg border border-emerald-300 bg-emerald-50/50 py-1 px-2 text-right font-mono font-black text-xs text-emerald-900 focus:border-emerald-600 outline-hidden"
                    />
                  </div>

                  {/* Sisa Pelunasan */}
                  <div className="p-3 rounded-xl bg-rose-50/80 border border-rose-200/80 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-black text-rose-800 block">Sisa Tagihan (Pelunasan):</span>
                      <span className="text-[10px] text-rose-600">
                        {Number(formData.balanceDue || 0) === 0 ? 'Faktur Telah Lunas' : 'Belum terlunasi'}
                      </span>
                    </div>
                    <span className="font-mono font-black text-rose-700 text-sm">
                      {formatRupiah(formData.balanceDue || 0)}
                    </span>
                  </div>

                </div>
              </div>
            </div>

          </div>

          {/* Action Buttons Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200 bg-slate-50">
            <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-purple-600" />
              <span>Dokumen faktur tersimpan otomatis dan dapat langsung dicetak / dibagikan ke WhatsApp klien.</span>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-700 to-indigo-700 hover:from-purple-800 hover:to-indigo-800 text-white font-black text-xs shadow-lg shadow-purple-700/25 transition-all cursor-pointer active:scale-95 flex items-center gap-2"
              >
                <Sparkles className="h-4 w-4 text-purple-300" />
                <span>{initialInvoice ? 'Simpan Perubahan Faktur' : 'Terbitkan Faktur Invoice Sekarang'}</span>
              </button>
            </div>
          </div>

        </form>

      </div>
    </div>
  );
};
