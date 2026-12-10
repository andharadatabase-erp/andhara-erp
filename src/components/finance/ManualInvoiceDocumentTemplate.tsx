'use client';

import React from 'react';
import { 
  Building2, 
  Phone, 
  Mail, 
  Globe, 
  MapPin, 
  QrCode, 
  ShieldCheck, 
  CreditCard, 
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle
} from 'lucide-react';
import { ArmeyManualInvoice, InvoiceTemplateType, terbilangRupiah } from '@/lib/manualInvoiceService';
import { getSystemSettings } from '@/lib/systemSettings';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { OfficialKopSuratLogo } from '@/components/common/OfficialKopSuratLogo';
import { DirectorSignatureBlock } from '@/components/signatures/DirectorSignatureBlock';
import { useCompanyBranding } from '@/lib/useCompanyBranding';

interface ManualInvoiceDocumentTemplateProps {
  invoice: ArmeyManualInvoice;
  templateOverride?: InvoiceTemplateType;
  showSignature?: boolean;
  showStamp?: boolean;
  showQrCode?: boolean;
}

export const ManualInvoiceDocumentTemplate: React.FC<ManualInvoiceDocumentTemplateProps> = ({
  invoice,
  templateOverride,
  showSignature = true,
  showStamp = true,
  showQrCode = true,
}) => {
  const branding = useCompanyBranding();
  const settings = getSystemSettings();
  const company = {
    legalName: branding.legalName,
    brandName: branding.brandName,
    tagline: branding.tagline,
    address: branding.address,
    city: branding.city,
    province: branding.province,
    postalCode: branding.postalCode,
    phone: branding.phone,
    whatsapp: branding.whatsapp,
    email: branding.email,
    website: branding.website,
    logoUrl: branding.logoUrl,
  };

  const currentTemplate = templateOverride || invoice.selectedTemplate || 'PROFESSIONAL';

  const bankName = invoice.bankName || settings.banks?.[0]?.bankName || 'BCA';
  const bankAccount = invoice.bankAccount || settings.banks?.[0]?.accountNumber || '8161177699';
  const bankHolder = invoice.bankHolder || settings.banks?.[0]?.accountHolder || company.legalName;

  // Status Badge Component
  const renderStatusBadge = () => {
    if (invoice.status === 'PAID') {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          <span>LUNAS (PAID)</span>
        </span>
      );
    }
    if (invoice.status === 'PARTIAL') {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-900 border border-amber-300">
          <Clock className="h-3.5 w-3.5 text-amber-700" />
          <span>DP DITERIMA (SEBAGIAN)</span>
        </span>
      );
    }
    if (invoice.status === 'CANCELLED') {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-800 border border-rose-300">
          <AlertCircle className="h-3.5 w-3.5 text-rose-600" />
          <span>DIBATALKAN</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black bg-slate-100 text-slate-800 border border-slate-300">
        <Clock className="h-3.5 w-3.5 text-slate-600" />
        <span>MENUNGGU PEMBAYARAN</span>
      </span>
    );
  };

  /* =========================================================================
     TEMPLATE 1: PROFESIONAL (Modern Corporate / Agency Edition)
     ========================================================================= */
  if (currentTemplate === 'PROFESSIONAL') {
    return (
      <div className="bg-white text-slate-900 font-sans p-6 sm:p-8 rounded-2xl shadow-xs print:p-0 print:shadow-none print:rounded-none max-w-4xl mx-auto space-y-6">
        {/* Top Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="flex items-center gap-4">
            <OfficialKopSuratLogo size="md" />
            <div>
              <span className="text-xs font-extrabold text-indigo-700 tracking-wider uppercase block">
                {company.legalName}
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-950 tracking-tight">
                {company.brandName}
              </h1>
              <p className="text-[11px] text-slate-500 max-w-md mt-0.5">
                {company.address}, {company.city}, {company.province} {company.postalCode}
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right shrink-0">
            <div className="inline-block">{renderStatusBadge()}</div>
            <h2 className="text-2xl font-black tracking-tight text-slate-900 mt-2 font-mono">
              INVOICE
            </h2>
            <p className="text-xs font-mono font-bold text-indigo-700">
              {invoice.invoiceNumber}
            </p>
          </div>
        </div>

        {/* Info Grid (Bill To & Invoice Details) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
              Ditagihkan Kepada:
            </span>
            <h3 className="font-black text-slate-900 text-sm">{invoice.customerName}</h3>
            {invoice.customerCompany && (
              <p className="text-xs font-bold text-indigo-900">{invoice.customerCompany}</p>
            )}
            <p className="text-xs text-slate-600 flex items-center gap-1.5 mt-1">
              <Phone className="h-3.5 w-3.5 text-slate-400" />
              <span>{invoice.customerPhone || '-'}</span>
            </p>
            {invoice.customerAddress && (
              <p className="text-xs text-slate-600 flex items-start gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>{invoice.customerAddress}</span>
              </p>
            )}
            {invoice.customerEmail && (
              <p className="text-xs text-slate-600 flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                <span>{invoice.customerEmail}</span>
              </p>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-indigo-50/40 border border-indigo-100 space-y-1.5 text-xs">
            <span className="text-[10px] font-black uppercase tracking-wider text-indigo-800 block mb-1">
              Rincian Faktur:
            </span>
            <div className="flex justify-between items-center py-0.5 border-b border-indigo-100/60">
              <span className="text-slate-600">Tanggal Faktur:</span>
              <span className="font-bold text-slate-900">{formatDateIndo(invoice.invoiceDate)}</span>
            </div>
            <div className="flex justify-between items-center py-0.5 border-b border-indigo-100/60">
              <span className="text-slate-600">Jatuh Tempo:</span>
              <span className="font-bold text-rose-700">{formatDateIndo(invoice.dueDate)}</span>
            </div>
            <div className="flex justify-between items-center py-0.5 border-b border-indigo-100/60">
              <span className="text-slate-600">Metode Bayar:</span>
              <span className="font-bold text-slate-900">{invoice.paymentMethod || 'Transfer Bank'}</span>
            </div>
            <div className="flex justify-between items-center py-0.5">
              <span className="text-slate-600">Status Pembayaran:</span>
              <span className="font-bold text-indigo-900">{invoice.status}</span>
            </div>
          </div>
        </div>

        {/* Itemized Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-2xs">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-white text-[10px] uppercase font-bold tracking-wider">
                <th className="py-3 px-3 text-center w-12">No</th>
                <th className="py-3 px-4">Deskripsi Barang / Jasa</th>
                <th className="py-3 px-3 text-center w-20">Kuantitas</th>
                <th className="py-3 px-3 text-center w-16">Satuan</th>
                <th className="py-3 px-4 text-right w-28">Harga (Rp)</th>
                <th className="py-3 px-4 text-right w-32">Total (Rp)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoice.items.map((item, idx) => (
                <tr key={item.id || idx} className={idx % 2 === 1 ? 'bg-slate-50/50' : 'bg-white'}>
                  <td className="py-3 px-3 text-center font-mono text-slate-500">{idx + 1}</td>
                  <td className="py-3 px-4 font-semibold text-slate-900">
                    <p>{item.description}</p>
                    {item.discount && item.discount > 0 ? (
                      <span className="text-[10px] text-emerald-700 font-medium">
                        Potongan: -{formatRupiah(item.discount)}
                      </span>
                    ) : null}
                  </td>
                  <td className="py-3 px-3 text-center font-mono font-bold text-slate-800">{item.quantity}</td>
                  <td className="py-3 px-3 text-center text-slate-600 uppercase text-[11px]">{item.unit}</td>
                  <td className="py-3 px-4 text-right font-mono text-slate-700">{formatRupiah(item.unitPrice)}</td>
                  <td className="py-3 px-4 text-right font-mono font-black text-slate-950">{formatRupiah(item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals & Payment Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 pt-2">
          {/* Left Column: Bank Account & Terbilang */}
          <div className="sm:col-span-7 space-y-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                Rekening Resmi Pembayaran:
              </span>
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-100 text-indigo-700 font-black text-xs">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-black text-slate-900 text-sm">
                    {bankName} - <span className="font-mono text-indigo-700">{bankAccount}</span>
                  </p>
                  <p className="text-[11px] text-slate-600">a.n. {bankHolder}</p>
                </div>
              </div>
            </div>

            {/* Terbilang Box */}
            <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/80">
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-900 block mb-0.5">
                Terbilang:
              </span>
              <p className="text-xs font-bold text-amber-950 italic">
                &ldquo;{terbilangRupiah(invoice.totalAmount)}&rdquo;
              </p>
            </div>

            {invoice.notes && (
              <p className="text-[11px] text-slate-500 italic">
                * Catatan: {invoice.notes}
              </p>
            )}
          </div>

          {/* Right Column: Financial Summary */}
          <div className="sm:col-span-5 space-y-2 text-xs">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex justify-between py-1 text-slate-600">
                <span>Subtotal:</span>
                <span className="font-mono font-bold text-slate-900">{formatRupiah(invoice.subtotal)}</span>
              </div>

              {invoice.discountAmount > 0 && (
                <div className="flex justify-between py-1 text-emerald-700 font-semibold">
                  <span>Diskon:</span>
                  <span className="font-mono">-{formatRupiah(invoice.discountAmount)}</span>
                </div>
              )}

              {invoice.taxAmount > 0 && (
                <div className="flex justify-between py-1 text-slate-600">
                  <span>Pajak ({invoice.taxType === 'PPN_11' ? 'PPN 11%' : 'PPh 23'}):</span>
                  <span className="font-mono font-bold text-slate-900">+{formatRupiah(invoice.taxAmount)}</span>
                </div>
              )}

              {invoice.shippingCost > 0 && (
                <div className="flex justify-between py-1 text-slate-600">
                  <span>Ongkos Kirim:</span>
                  <span className="font-mono font-bold text-slate-900">+{formatRupiah(invoice.shippingCost)}</span>
                </div>
              )}

              <div className="pt-2 border-t border-slate-300 flex justify-between items-center text-sm">
                <span className="font-black text-slate-950">Total Tagihan:</span>
                <span className="font-black font-mono text-indigo-700 text-base">
                  {formatRupiah(invoice.totalAmount)}
                </span>
              </div>

              {invoice.downPayment > 0 && invoice.status !== 'PAID' && (
                <>
                  <div className="flex justify-between py-1 text-emerald-700 font-semibold pt-1 border-t border-dashed border-slate-200">
                    <span>DP / Dibayar:</span>
                    <span className="font-mono">-{formatRupiah(invoice.downPayment)}</span>
                  </div>
                  <div className="flex justify-between py-1 text-rose-700 font-black text-sm">
                    <span>Sisa Pelunasan:</span>
                    <span className="font-mono">{formatRupiah(invoice.balanceDue)}</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Footer & Signature Section */}
        <div className="pt-6 border-t border-slate-200 grid grid-cols-2 gap-4 items-end text-center text-xs">
          <div>
            <p className="text-slate-500 mb-16">Penerima / Pelanggan,</p>
            <p className="font-black text-slate-900 underline text-sm">{invoice.customerName}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">{invoice.customerCompany || 'Klien Terhormat'}</p>
          </div>

          <div className="relative flex flex-col items-center">
            <p className="text-slate-500 mb-1">Hormat Kami,</p>
            <p className="text-[11px] font-extrabold text-indigo-900 mb-2">{company.legalName}</p>

            <div className="relative h-20 w-44 flex items-center justify-center">
              {showStamp && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-85 rotate-[-8deg]">
                  <div className="border-3 border-indigo-700 rounded-2xl px-3 py-1 text-indigo-800 bg-white/70 backdrop-blur-2xs text-center shadow-xs">
                    <span className="text-[8px] font-black tracking-widest block uppercase">{company.legalName}</span>
                    <span className="text-[10px] font-black text-rose-700 tracking-wider block">OFFICIAL VERIFIED INVOICE</span>
                    <span className="text-[7px] font-bold text-indigo-900 block font-mono">FINANCE & BILLING</span>
                  </div>
                </div>
              )}

              {showSignature ? (
                <div className="scale-75 origin-center pointer-events-none">
                  <DirectorSignatureBlock allowEdit={false} />
                </div>
              ) : (
                <div className="h-16" />
              )}
            </div>

            <p className="font-black text-slate-950 underline text-sm mt-1">{invoice.signerName || 'Fathan'}</p>
            <p className="text-[10px] text-slate-500 mt-0.5">{invoice.signerTitle || 'Direktur Utama'}</p>
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================================
     TEMPLATE 2: SIMPLE (Minimalis & Hemat Tinta / Clean Monochrome)
     ========================================================================= */
  if (currentTemplate === 'SIMPLE') {
    return (
      <div className="bg-white text-slate-900 font-sans p-6 sm:p-8 rounded-none max-w-4xl mx-auto space-y-6 border border-slate-300 print:border-none print:p-0">
        {/* Simple Minimal Header */}
        <div className="flex justify-between items-start pb-4 border-b-2 border-slate-900">
          <div>
            <h1 className="text-2xl font-black text-slate-950 uppercase tracking-tight">
              {company.brandName}
            </h1>
            <p className="text-xs text-slate-600 font-medium">{company.legalName}</p>
            <p className="text-[11px] text-slate-500 max-w-sm mt-0.5">
              {company.address}, {company.city} • Telp: {company.phone}
            </p>
          </div>

          <div className="text-right">
            <h2 className="text-3xl font-light tracking-tight text-slate-900 uppercase">
              INVOICE
            </h2>
            <p className="text-xs font-mono font-bold text-slate-900 mt-1">
              #{invoice.invoiceNumber}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Tgl: {formatDateIndo(invoice.invoiceDate)}
            </p>
            <p className="text-xs font-bold text-slate-700">
              Jatuh Tempo: {formatDateIndo(invoice.dueDate)}
            </p>
          </div>
        </div>

        {/* Bill To */}
        <div className="text-xs space-y-1">
          <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px] block">
            Kepada Yth:
          </span>
          <p className="text-sm font-bold text-slate-950">{invoice.customerName}</p>
          {invoice.customerCompany && <p className="font-medium text-slate-700">{invoice.customerCompany}</p>}
          <p className="text-slate-600">{invoice.customerPhone} {invoice.customerAddress ? `• ${invoice.customerAddress}` : ''}</p>
        </div>

        {/* Simple Table with Hairline Dividers */}
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-t border-slate-900 text-slate-900 font-bold uppercase text-[10px]">
              <th className="py-2 px-1 text-center w-10">No</th>
              <th className="py-2 px-2">Item Deskripsi</th>
              <th className="py-2 px-2 text-center w-20">Kuantitas</th>
              <th className="py-2 px-2 text-right w-28">Harga</th>
              <th className="py-2 px-2 text-right w-32">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {invoice.items.map((item, idx) => (
              <tr key={item.id || idx}>
                <td className="py-2.5 px-1 text-center font-mono text-slate-500">{idx + 1}</td>
                <td className="py-2.5 px-2 font-medium text-slate-900">{item.description}</td>
                <td className="py-2.5 px-2 text-center font-mono">{item.quantity} {item.unit}</td>
                <td className="py-2.5 px-2 text-right font-mono">{formatRupiah(item.unitPrice)}</td>
                <td className="py-2.5 px-2 text-right font-mono font-bold text-slate-900">{formatRupiah(item.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals Section Minimalist */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pt-4 border-t border-slate-900">
          <div className="text-xs space-y-1 max-w-sm">
            <span className="font-bold uppercase tracking-wider text-[10px] text-slate-400 block">
              Instruksi Transfer:
            </span>
            <p className="font-bold text-slate-900">{bankName}: {bankAccount}</p>
            <p className="text-slate-600">a.n. {bankHolder}</p>
            {invoice.notes && <p className="text-slate-500 italic mt-2 text-[11px]">{invoice.notes}</p>}
          </div>

          <div className="w-full sm:w-64 text-xs space-y-1.5 font-medium">
            <div className="flex justify-between py-0.5 text-slate-600">
              <span>Subtotal:</span>
              <span className="font-mono">{formatRupiah(invoice.subtotal)}</span>
            </div>
            {invoice.discountAmount > 0 && (
              <div className="flex justify-between py-0.5 text-slate-600">
                <span>Diskon:</span>
                <span className="font-mono">-{formatRupiah(invoice.discountAmount)}</span>
              </div>
            )}
            {invoice.taxAmount > 0 && (
              <div className="flex justify-between py-0.5 text-slate-600">
                <span>Pajak:</span>
                <span className="font-mono">+{formatRupiah(invoice.taxAmount)}</span>
              </div>
            )}
            {invoice.shippingCost > 0 && (
              <div className="flex justify-between py-0.5 text-slate-600">
                <span>Ongkir:</span>
                <span className="font-mono">+{formatRupiah(invoice.shippingCost)}</span>
              </div>
            )}
            <div className="flex justify-between py-1.5 border-t border-b border-slate-900 font-bold text-slate-950 text-sm">
              <span>Total Tagihan:</span>
              <span className="font-mono">{formatRupiah(invoice.totalAmount)}</span>
            </div>
            {invoice.downPayment > 0 && invoice.status !== 'PAID' && (
              <div className="flex justify-between py-1 text-slate-800 font-bold">
                <span>Sisa Pelunasan:</span>
                <span className="font-mono">{formatRupiah(invoice.balanceDue)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Simple Signature Footer */}
        <div className="pt-8 flex justify-between items-end text-xs text-slate-700">
          <div>
            <p className="mb-12">Penerima,</p>
            <p className="font-bold underline">{invoice.customerName}</p>
          </div>
          <div className="text-right">
            <p className="mb-12">Hormat Kami,</p>
            <p className="font-bold underline">{invoice.signerName || `Direktur ${company.brandName}`}</p>
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================================
     TEMPLATE 3: STANDAR (Format Bisnis Klasik Niaga Indonesia)
     ========================================================================= */
  if (currentTemplate === 'STANDARD') {
    return (
      <div className="bg-white text-slate-900 font-serif p-6 sm:p-8 rounded-none max-w-4xl mx-auto space-y-4 border border-slate-300 print:border-none print:p-0">
        {/* Formal Kop Surat Resmi Indonesia */}
        <div className="flex items-center justify-between pb-3 border-b-2 border-slate-900">
          <div className="flex items-center gap-3">
            <OfficialKopSuratLogo size="lg" />
            <div>
              <h1 className="text-xl font-bold tracking-wide uppercase text-slate-900">
                {company.legalName}
              </h1>
              <p className="text-xs italic text-slate-700">{company.tagline}</p>
              <p className="text-[11px] text-slate-600 font-sans mt-0.5">
                {company.address}, {company.city}, {company.province} {company.postalCode} | WhatsApp: {company.phone} | Email: {company.email}
              </p>
            </div>
          </div>
        </div>
        {/* Double Border Line */}
        <div className="border-b border-slate-900 -mt-3 mb-4" />

        {/* Title */}
        <div className="text-center py-1">
          <h2 className="text-lg font-bold tracking-wider uppercase underline text-slate-950 font-sans">
            FAKTUR PENJUALAN / INVOICE
          </h2>
          <p className="text-xs font-mono font-bold text-slate-700 mt-0.5">
            Nomor: {invoice.invoiceNumber}
          </p>
        </div>

        {/* Header Metadata 2 Columns */}
        <div className="grid grid-cols-2 gap-4 text-xs font-sans pb-2">
          <div className="border border-slate-300 p-3 space-y-1">
            <p className="font-bold uppercase text-[10px] text-slate-500">Kepada Yth:</p>
            <p className="font-bold text-slate-950 text-sm">{invoice.customerName}</p>
            {invoice.customerCompany && <p className="font-semibold text-slate-800">{invoice.customerCompany}</p>}
            <p className="text-slate-600">{invoice.customerAddress || '-'}</p>
            <p className="text-slate-600">Telp: {invoice.customerPhone}</p>
          </div>

          <div className="border border-slate-300 p-3 space-y-1">
            <p className="font-bold uppercase text-[10px] text-slate-500">Data Transaksi:</p>
            <div className="flex justify-between">
              <span className="text-slate-600">Tanggal Faktur:</span>
              <span className="font-bold">{formatDateIndo(invoice.invoiceDate)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Jatuh Tempo:</span>
              <span className="font-bold text-rose-700">{formatDateIndo(invoice.dueDate)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Status Pembayaran:</span>
              <span className="font-bold">{invoice.status}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Syarat Pembayaran:</span>
              <span className="font-semibold">{invoice.terms || 'Transfer Bank'}</span>
            </div>
          </div>
        </div>

        {/* Formal Table with Borders */}
        <table className="w-full text-left border-collapse text-xs font-sans border border-slate-900">
          <thead>
            <tr className="bg-slate-100 text-slate-900 font-bold uppercase text-[10px] border-b border-slate-900 text-center">
              <th className="py-2 px-2 border-r border-slate-900 w-10">No</th>
              <th className="py-2 px-3 border-r border-slate-900 text-left">Nama Barang / Jasa</th>
              <th className="py-2 px-2 border-r border-slate-900 w-16">Banyak</th>
              <th className="py-2 px-2 border-r border-slate-900 w-16">Satuan</th>
              <th className="py-2 px-3 border-r border-slate-900 text-right w-28">Harga Satuan</th>
              <th className="py-2 px-3 text-right w-32">Jumlah (Rp)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-300">
            {invoice.items.map((item, idx) => (
              <tr key={item.id || idx}>
                <td className="py-2 px-2 text-center border-r border-slate-900 font-mono">{idx + 1}</td>
                <td className="py-2 px-3 border-r border-slate-900 font-medium text-slate-900">{item.description}</td>
                <td className="py-2 px-2 text-center border-r border-slate-900 font-mono font-bold">{item.quantity}</td>
                <td className="py-2 px-2 text-center border-r border-slate-900 uppercase">{item.unit}</td>
                <td className="py-2 px-3 text-right border-r border-slate-900 font-mono">{formatRupiah(item.unitPrice)}</td>
                <td className="py-2 px-3 text-right font-mono font-bold text-slate-950">{formatRupiah(item.total)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-slate-900 font-sans">
            <tr>
              <td colSpan={4} rowSpan={5} className="p-3 border-r border-slate-900 align-top text-xs bg-slate-50/50">
                <p className="font-bold uppercase text-[10px] text-slate-600 mb-1">Terbilang:</p>
                <p className="font-serif italic font-bold text-slate-900">&ldquo;{terbilangRupiah(invoice.totalAmount)}&rdquo;</p>
                <div className="mt-3 pt-2 border-t border-slate-200">
                  <p className="text-[10px] font-bold text-slate-700">Pembayaran Transfer Bank Resmi:</p>
                  <p className="text-xs font-mono font-bold text-slate-900">{bankName}: {bankAccount} a.n. {bankHolder}</p>
                </div>
              </td>
              <td className="py-1 px-3 border-r border-slate-900 text-right text-slate-600">Subtotal:</td>
              <td className="py-1 px-3 text-right font-mono font-bold">{formatRupiah(invoice.subtotal)}</td>
            </tr>
            {invoice.discountAmount > 0 && (
              <tr>
                <td className="py-1 px-3 border-r border-slate-900 text-right text-slate-600">Potongan:</td>
                <td className="py-1 px-3 text-right font-mono text-emerald-700">-{formatRupiah(invoice.discountAmount)}</td>
              </tr>
            )}
            {invoice.taxAmount > 0 && (
              <tr>
                <td className="py-1 px-3 border-r border-slate-900 text-right text-slate-600">Pajak:</td>
                <td className="py-1 px-3 text-right font-mono">+{formatRupiah(invoice.taxAmount)}</td>
              </tr>
            )}
            {invoice.shippingCost > 0 && (
              <tr>
                <td className="py-1 px-3 border-r border-slate-900 text-right text-slate-600">Ongkos Kirim:</td>
                <td className="py-1 px-3 text-right font-mono">+{formatRupiah(invoice.shippingCost)}</td>
              </tr>
            )}
            <tr className="bg-slate-100 font-bold text-sm">
              <td className="py-2 px-3 border-r border-slate-900 text-right text-slate-950">TOTAL:</td>
              <td className="py-2 px-3 text-right font-mono font-black text-slate-950">{formatRupiah(invoice.totalAmount)}</td>
            </tr>
          </tfoot>
        </table>

        {/* Dual Signatures */}
        <div className="pt-6 grid grid-cols-2 text-center text-xs font-sans">
          <div>
            <p className="mb-16">Tanda Terima Pelanggan,</p>
            <p className="font-bold underline text-slate-950">{invoice.customerName}</p>
          </div>
          <div className="relative flex flex-col items-center">
            <p className="mb-1">Hormat Kami,</p>
            <p className="text-[11px] font-bold text-slate-800 mb-2">{company.legalName}</p>

            {showStamp && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-none opacity-80 rotate-[-6deg]">
                <div className="border-2 border-indigo-700 rounded-xl px-3 py-1 text-indigo-800 bg-white/70">
                  <span className="text-[8px] font-black block">{company.legalName}</span>
                  <span className="text-[9px] font-black text-rose-700 block">LUNAS / VERIFIED</span>
                </div>
              </div>
            )}

            <div className="h-16 flex items-center justify-center">
              {showSignature && (
                <div className="scale-75 origin-center pointer-events-none">
                  <DirectorSignatureBlock allowEdit={false} />
                </div>
              )}
            </div>

            <p className="font-bold underline text-slate-950 mt-1">{invoice.signerName || 'Direktur Utama'}</p>
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================================
     TEMPLATE 4: LENGKAP (Komprehensif / Full Enterprise Tax & Terms)
     ========================================================================= */
  return (
    <div className="bg-white text-slate-900 font-sans p-6 sm:p-8 rounded-2xl shadow-xs print:p-0 print:shadow-none print:rounded-none max-w-4xl mx-auto space-y-6">
      {/* Full Enterprise Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b-2 border-slate-900">
        <div className="flex items-start gap-4">
          <OfficialKopSuratLogo size="lg" />
          <div className="space-y-0.5">
            <span className="text-xs font-black text-indigo-800 tracking-wider uppercase block">
              {company.legalName}
            </span>
            <h1 className="text-2xl font-black text-slate-950 tracking-tight">
              {company.brandName}
            </h1>
            <p className="text-xs text-slate-600 font-medium">{company.tagline}</p>
            <p className="text-[11px] text-slate-500 max-w-md mt-1 leading-relaxed">
              {company.address}, {company.city}, {company.province} {company.postalCode}
              <br />
              NPWP: 40.123.456.7-428.000 • NIB: 0220101992831
              <br />
              Telp/WA: {company.phone} • Email: {company.email} • Web: {company.website}
            </p>
          </div>
        </div>

        <div className="text-left sm:text-right shrink-0">
          <div className="inline-block mb-2">{renderStatusBadge()}</div>
          <h2 className="text-2xl font-black tracking-tight text-slate-950 font-mono">
            TAX INVOICE
          </h2>
          <p className="text-xs font-mono font-black text-indigo-800">
            NO: {invoice.invoiceNumber}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Tgl Terbit: {formatDateIndo(invoice.invoiceDate)}
          </p>
          <p className="text-[11px] font-bold text-rose-700">
            Jatuh Tempo: {formatDateIndo(invoice.dueDate)}
          </p>
        </div>
      </div>

      {/* Structured Customer & Billing Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
            Ditagihkan Kepada (Client):
          </span>
          <p className="font-bold text-slate-950 text-sm">{invoice.customerName}</p>
          {invoice.customerCompany && <p className="font-semibold text-indigo-900">{invoice.customerCompany}</p>}
          <p className="text-slate-600 mt-1">{invoice.customerAddress || 'Alamat Belum Terisi'}</p>
          <p className="text-slate-600">WhatsApp: {invoice.customerPhone}</p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
            Ketentuan Pembayaran:
          </span>
          <p className="font-semibold text-slate-900">Metode: {invoice.paymentMethod || 'Transfer Bank'}</p>
          <p className="font-semibold text-slate-900">Termin: {invoice.terms || 'Net 14 Hari'}</p>
          <p className="text-slate-600 mt-1">Bank Penerima: {bankName}</p>
          <p className="text-slate-600 font-mono font-bold">Rek: {bankAccount}</p>
        </div>

        <div className="p-3.5 rounded-xl bg-indigo-50/50 border border-indigo-200 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-indigo-900 block">
              Verifikasi Dokumen:
            </span>
            <p className="text-[11px] text-slate-600">Pindai QR untuk validasi keaslian dokumen di server cloud.</p>
            <p className="text-[9px] font-mono text-indigo-700 font-bold">AUTH-ID: {invoice.id}</p>
          </div>
          {showQrCode && (
            <div className="p-1.5 bg-white rounded-lg border border-indigo-100 shadow-2xs shrink-0">
              <QrCode className="h-12 w-12 text-slate-900" />
            </div>
          )}
        </div>
      </div>

      {/* Enterprise Itemized Table */}
      <div className="overflow-hidden rounded-xl border border-slate-300 shadow-2xs">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-900 text-white text-[10px] uppercase font-bold tracking-wider">
              <th className="py-2.5 px-3 text-center w-10">No</th>
              <th className="py-2.5 px-3">Deskripsi Barang / Jasa</th>
              <th className="py-2.5 px-3 text-center w-20">Qty</th>
              <th className="py-2.5 px-3 text-center w-16">Satuan</th>
              <th className="py-2.5 px-3 text-right w-28">Harga (Rp)</th>
              <th className="py-2.5 px-3 text-right w-32">Total (Rp)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {invoice.items.map((item, idx) => (
              <tr key={item.id || idx} className={idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}>
                <td className="py-2.5 px-3 text-center font-mono text-slate-500">{idx + 1}</td>
                <td className="py-2.5 px-3 font-semibold text-slate-900">
                  <p>{item.description}</p>
                  {item.discount && item.discount > 0 ? (
                    <span className="text-[10px] text-emerald-700 font-normal">
                      Diskon: -{formatRupiah(item.discount)}
                    </span>
                  ) : null}
                </td>
                <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-800">{item.quantity}</td>
                <td className="py-2.5 px-3 text-center text-slate-600 uppercase text-[11px]">{item.unit}</td>
                <td className="py-2.5 px-3 text-right font-mono text-slate-700">{formatRupiah(item.unitPrice)}</td>
                <td className="py-2.5 px-3 text-right font-mono font-black text-slate-950">{formatRupiah(item.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Comprehensive Totals, Tax Breakdown & Terbilang */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-6">
        <div className="sm:col-span-7 space-y-3">
          {/* Terbilang */}
          <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-900 block mb-0.5">
              Terbilang:
            </span>
            <p className="text-xs font-bold text-amber-950 italic">
              &ldquo;{terbilangRupiah(invoice.totalAmount)}&rdquo;
            </p>
          </div>

          {/* 4-Point Terms & Conditions */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[10px] text-slate-600 space-y-1">
            <span className="font-black uppercase tracking-wider text-slate-700 block">
              Syarat & Ketentuan Pembayaran:
            </span>
            <ol className="list-decimal pl-3.5 space-y-0.5 leading-relaxed">
              <li>Pembayaran dianggap sah setelah dana efektif masuk ke rekening resmi {company.legalName}.</li>
              <li>Bukti transfer harap dikirimkan ke WhatsApp resmi Finance: {company.phone}.</li>
              <li>Faktur pajak elektronik (e-Faktur) akan diterbitkan setelah pembayaran lunas diverifikasi.</li>
              <li>Klaim retur atau penyesuaian pesanan dilayani maksimal 7 hari kerja setelah barang diterima.</li>
            </ol>
          </div>
        </div>

        <div className="sm:col-span-5 space-y-1.5 text-xs">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="flex justify-between py-0.5 text-slate-600">
              <span>Subtotal:</span>
              <span className="font-mono font-bold text-slate-900">{formatRupiah(invoice.subtotal)}</span>
            </div>

            {invoice.discountAmount > 0 && (
              <div className="flex justify-between py-0.5 text-emerald-700 font-semibold">
                <span>Potongan Diskon:</span>
                <span className="font-mono">-{formatRupiah(invoice.discountAmount)}</span>
              </div>
            )}

            {invoice.taxAmount > 0 && (
              <div className="flex justify-between py-0.5 text-slate-700">
                <span>Pajak ({invoice.taxType === 'PPN_11' ? 'PPN 11%' : 'PPh 23'}):</span>
                <span className="font-mono font-bold text-slate-900">+{formatRupiah(invoice.taxAmount)}</span>
              </div>
            )}

            {invoice.shippingCost > 0 && (
              <div className="flex justify-between py-0.5 text-slate-600">
                <span>Biaya Ekspedisi / Ongkir:</span>
                <span className="font-mono font-bold text-slate-900">+{formatRupiah(invoice.shippingCost)}</span>
              </div>
            )}

            <div className="pt-2 border-t-2 border-slate-900 flex justify-between items-center text-sm">
              <span className="font-black text-slate-950">TOTAL AKHIR:</span>
              <span className="font-black font-mono text-indigo-900 text-base">
                {formatRupiah(invoice.totalAmount)}
              </span>
            </div>

            {invoice.downPayment > 0 && invoice.status !== 'PAID' && (
              <>
                <div className="flex justify-between py-1 text-emerald-700 font-bold border-t border-dashed border-slate-300">
                  <span>Uang Muka (DP) Diterima:</span>
                  <span className="font-mono">-{formatRupiah(invoice.downPayment)}</span>
                </div>
                <div className="flex justify-between py-1 text-rose-700 font-black text-sm">
                  <span>Sisa Tagihan (Pelunasan):</span>
                  <span className="font-mono">{formatRupiah(invoice.balanceDue)}</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Enterprise Dual Signatures & Stamp */}
      <div className="pt-6 border-t-2 border-slate-900 grid grid-cols-2 gap-4 items-end text-center text-xs">
        <div>
          <p className="text-slate-600 mb-16">Penerima Tagihan,</p>
          <p className="font-black text-slate-900 underline text-sm">{invoice.customerName}</p>
          <p className="text-[10px] text-slate-500 mt-0.5">{invoice.customerCompany || 'Klien Terhormat'}</p>
        </div>

        <div className="relative flex flex-col items-center">
          <p className="text-slate-600 mb-1">Mengesahkan & Menyetujui,</p>
          <p className="text-[11px] font-black text-slate-900 mb-2">{company.legalName}</p>

          <div className="relative h-20 w-48 flex items-center justify-center">
            {showStamp && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-85 rotate-[-8deg]">
                <div className="border-3 border-indigo-700 rounded-2xl px-4 py-1 text-indigo-800 bg-white/70 backdrop-blur-2xs shadow-xs text-center">
                  <span className="text-[8px] font-black tracking-widest block uppercase">{company.legalName}</span>
                  <span className="text-[10px] font-black text-rose-700 tracking-wider block">OFFICIAL TAX INVOICE</span>
                  <span className="text-[7px] font-bold text-indigo-900 block font-mono">FINANCE & ACCOUNTING</span>
                </div>
              </div>
            )}

            {showSignature ? (
              <div className="scale-75 origin-center pointer-events-none">
                <DirectorSignatureBlock allowEdit={false} />
              </div>
            ) : (
              <div className="h-16" />
            )}
          </div>

          <p className="font-black text-slate-950 underline text-sm mt-1">{invoice.signerName || 'Fathan'}</p>
          <p className="text-[10px] text-slate-500 mt-0.5">{invoice.signerTitle || 'Direktur Utama'}</p>
        </div>
      </div>
    </div>
  );
};
