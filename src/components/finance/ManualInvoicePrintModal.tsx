'use client';

import React, { useState } from 'react';
import { 
  X, 
  Printer, 
  Send, 
  Copy, 
  Check, 
  Layout, 
  Sparkles, 
  FileText, 
  Share2, 
  ShieldCheck 
} from 'lucide-react';
import { 
  ArmeyManualInvoice, 
  InvoiceTemplateType, 
  generateInvoiceWhatsAppMessage 
} from '@/lib/manualInvoiceService';
import { ManualInvoiceDocumentTemplate } from '@/components/finance/ManualInvoiceDocumentTemplate';
import { triggerPrintDocument } from '@/lib/printPdfHelper';
import { createWhatsAppDirectLink } from '@/lib/whatsapp';

interface ManualInvoicePrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: ArmeyManualInvoice | null;
  onEdit?: (invoice: ArmeyManualInvoice) => void;
}

export const ManualInvoicePrintModal: React.FC<ManualInvoicePrintModalProps> = ({
  isOpen,
  onClose,
  invoice,
  onEdit,
}) => {
  const [selectedTemplate, setSelectedTemplate] = useState<InvoiceTemplateType>(
    invoice?.selectedTemplate || 'PROFESSIONAL'
  );
  const [showStamp, setShowStamp] = useState<boolean>(invoice?.withStamp ?? true);
  const [showSignature, setShowSignature] = useState<boolean>(invoice?.withSignature ?? true);
  const [showQrCode, setShowQrCode] = useState<boolean>(invoice?.withQrCode ?? true);
  const [isCopied, setIsCopied] = useState<boolean>(false);

  React.useEffect(() => {
    if (invoice) {
      setSelectedTemplate(invoice.selectedTemplate || 'PROFESSIONAL');
      setShowStamp(invoice.withStamp ?? true);
      setShowSignature(invoice.withSignature ?? true);
      setShowQrCode(invoice.withQrCode ?? true);
    }
  }, [invoice]);

  if (!isOpen || !invoice) return null;

  const handlePrint = () => {
    const docTitle = `INVOICE_${invoice.invoiceNumber.replace(/[^a-zA-Z0-9]/g, '_')}_${(invoice.customerName || 'KLIEN').replace(/[^a-zA-Z0-9]/g, '_')}`;
    triggerPrintDocument('printable-manual-invoice', docTitle);
  };

  const handleSendWhatsApp = () => {
    const msg = generateInvoiceWhatsAppMessage(invoice);
    const link = createWhatsAppDirectLink(invoice.customerPhone, msg);
    window.open(link, '_blank');
  };

  const handleCopyText = () => {
    const msg = generateInvoiceWhatsAppMessage(invoice);
    navigator.clipboard.writeText(msg);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2500);
  };

  const templatesList: { id: InvoiceTemplateType; label: string; desc: string }[] = [
    { id: 'PROFESSIONAL', label: '1. Profesional', desc: 'Modern & Berwarna' },
    { id: 'SIMPLE', label: '2. Simple', desc: 'Minimalis & Hemat Tinta' },
    { id: 'STANDARD', label: '3. Standar', desc: 'Format Niaga Formal' },
    { id: 'COMPLETE', label: '4. Lengkap', desc: 'Pajak & Ketentuan Penuh' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/85 p-2 sm:p-6 backdrop-blur-xs overflow-y-auto print:p-0 print:m-0 print:bg-transparent print:static print:overflow-visible print:block print:w-full">
      <div className="relative w-full max-w-4xl rounded-3xl bg-white shadow-2xl border border-slate-200 my-4 sm:my-8 overflow-hidden print:m-0 print:p-0 print:border-none print:shadow-none print:rounded-none print:max-w-none print:w-full">
        {/* Top Sticky Control Bar */}
        <div className="sticky top-0 z-30 bg-slate-900 text-white px-4 sm:px-6 py-3.5 print:hidden border-b border-slate-800 shadow-md space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-indigo-400" />
              <div>
                <span className="text-xs font-black text-white">
                  Pratinjau Cetak Faktur: {invoice.invoiceNumber}
                </span>
                <span className="text-[10px] text-slate-400 block font-mono">
                  Pelanggan: {invoice.customerName}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs shadow-md transition-all cursor-pointer active:scale-95"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Cetak / PDF A4</span>
              </button>

              <button
                type="button"
                onClick={handleSendWhatsApp}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer active:scale-95"
                title="Kirim rincian invoice langsung ke WhatsApp pelanggan"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Kirim WA</span>
              </button>

              <button
                type="button"
                onClick={handleCopyText}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition-all cursor-pointer"
                title="Salin teks tagihan ke papan klip"
              >
                {isCopied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{isCopied ? 'Tersalin' : 'Salin'}</span>
              </button>

              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(invoice)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs border border-slate-700 transition-all cursor-pointer"
                >
                  Edit Data
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer ml-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Template Switcher Tabs & Toggles */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
            {/* 4 Template Options */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 shrink-0 mr-1 flex items-center gap-1">
                <Layout className="h-3 w-3 text-indigo-400" />
                <span>Template:</span>
              </span>
              {templatesList.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelectedTemplate(tpl.id)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                    selectedTemplate === tpl.id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
                  }`}
                  title={tpl.desc}
                >
                  {tpl.label}
                </button>
              ))}
            </div>

            {/* Document Element Toggles */}
            <div className="flex items-center gap-4 text-xs shrink-0">
              <label className="flex items-center gap-1.5 cursor-pointer text-slate-300 hover:text-white select-none">
                <input
                  type="checkbox"
                  checked={showStamp}
                  onChange={(e) => setShowStamp(e.target.checked)}
                  className="rounded border-slate-700 text-indigo-600 focus:ring-0 cursor-pointer h-3.5 w-3.5"
                />
                <span className="text-[11px] font-medium">Stempel Basah</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer text-slate-300 hover:text-white select-none">
                <input
                  type="checkbox"
                  checked={showSignature}
                  onChange={(e) => setShowSignature(e.target.checked)}
                  className="rounded border-slate-700 text-indigo-600 focus:ring-0 cursor-pointer h-3.5 w-3.5"
                />
                <span className="text-[11px] font-medium">Tanda Tangan</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer text-slate-300 hover:text-white select-none">
                <input
                  type="checkbox"
                  checked={showQrCode}
                  onChange={(e) => setShowQrCode(e.target.checked)}
                  className="rounded border-slate-700 text-indigo-600 focus:ring-0 cursor-pointer h-3.5 w-3.5"
                />
                <span className="text-[11px] font-medium">QR Validasi</span>
              </label>
            </div>
          </div>
        </div>

        {/* Printable Document Area */}
        <div id="printable-manual-invoice" className="p-4 sm:p-8 bg-slate-100 print:p-0 print:bg-transparent">
          <ManualInvoiceDocumentTemplate
            invoice={invoice}
            templateOverride={selectedTemplate}
            showStamp={showStamp}
            showSignature={showSignature}
            showQrCode={showQrCode}
          />
        </div>
      </div>
    </div>
  );
};
