import { getSystemSettings, SystemSettingsConfig } from '@/lib/systemSettings';
import { formatRupiah, formatDateIndo } from '@/lib/utils';

export type InvoiceTemplateType = 'PROFESSIONAL' | 'SIMPLE' | 'STANDARD' | 'COMPLETE';

export type InvoiceStatus = 'DRAFT' | 'UNPAID' | 'PARTIAL' | 'PAID' | 'CANCELLED';

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unit: string; // pcs, lusin, rim, meter, paket, titik, lembar, set, roll, jam
  unitPrice: number;
  discount?: number; // potongan per item jika ada
  total: number;
}

export interface ArmeyManualInvoice {
  id: string;
  invoiceNumber: string;
  invoiceDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  status: InvoiceStatus;
  
  // Data Pelanggan / Ditagihkan Kepada
  customerName: string;
  customerCompany?: string;
  customerPhone: string;
  customerAddress?: string;
  customerEmail?: string;

  // Baris Item Faktur
  items: InvoiceLineItem[];

  // Ringkasan Keuangan
  subtotal: number;
  discountType: 'NOMINAL' | 'PERCENT';
  discountValue: number;
  discountAmount: number;
  taxType: 'NONE' | 'PPN_11' | 'PPH_23';
  taxAmount: number;
  shippingCost: number;
  otherCost: number;
  totalAmount: number;
  downPayment: number;
  balanceDue: number; // Sisa yang harus dibayar

  // Detail Pembayaran & Rekening
  paymentMethod: string; // Transfer Bank, QRIS, Tunai/Cash
  bankAccountId?: string;
  bankName?: string;
  bankAccount?: string;
  bankHolder?: string;

  // Catatan & Syarat
  notes?: string;
  terms?: string;

  // Opsi Tampilan & Template Default
  selectedTemplate: InvoiceTemplateType;
  withStamp: boolean;
  withSignature: boolean;
  withQrCode: boolean;
  signerName: string;
  signerTitle: string;

  createdAt: string;
  updatedAt: string;
}

const STORAGE_KEY = 'armey_manual_invoices_v2';

// Fungsi Terbilang Rupiah Bahasa Indonesia
export function terbilangRupiah(nominal: number): string {
  if (isNaN(nominal) || nominal < 0) return 'Nol Rupiah';
  if (nominal === 0) return 'Nol Rupiah';

  const angka = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];

  function pembilang(n: number): string {
    n = Math.floor(n);
    if (n < 12) return angka[n];
    if (n < 20) return pembilang(n - 10) + ' Belas';
    if (n < 100) return pembilang(Math.floor(n / 10)) + ' Puluh ' + pembilang(n % 10);
    if (n < 200) return 'Seratus ' + pembilang(n - 100);
    if (n < 1000) return pembilang(Math.floor(n / 100)) + ' Ratus ' + pembilang(n % 100);
    if (n < 2000) return 'Seribu ' + pembilang(n - 1000);
    if (n < 1000000) return pembilang(Math.floor(n / 1000)) + ' Ribu ' + pembilang(n % 1000);
    if (n < 1000000000) return pembilang(Math.floor(n / 1000000)) + ' Juta ' + pembilang(n % 1000000);
    if (n < 1000000000000) return pembilang(Math.floor(n / 1000000000)) + ' Miliar ' + pembilang(n % 1000000000);
    return pembilang(Math.floor(n / 1000000000000)) + ' Triliun ' + pembilang(n % 1000000000000);
  }

  const hasil = pembilang(nominal).replace(/\s+/g, ' ').trim();
  return hasil ? `${hasil} Rupiah` : 'Nol Rupiah';
}

// Data Contoh Bawaan (Kosong)
const INITIAL_MANUAL_INVOICES: ArmeyManualInvoice[] = [];

// Ambil Daftar Semua Invoice Manual
export function getManualInvoices(): ArmeyManualInvoice[] {
  if (typeof window === 'undefined') return [];
  try {
    // Bersihkan data cache versi lama yang berisi data contoh dummy jika ada
    if (localStorage.getItem('armey_manual_invoices_v1')) {
      localStorage.removeItem('armey_manual_invoices_v1');
    }

    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('Gagal membaca manual invoices dari storage:', err);
    return [];
  }
}

// Reset dan Bersihkan Semua Faktur Manual Menjadi Kosong
export function resetManualInvoicesToFresh(): ArmeyManualInvoice[] {
  if (typeof window === 'undefined') return [];
  try {
    localStorage.removeItem('armey_manual_invoices_v1');
    localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
    window.dispatchEvent(new Event('armey_manual_invoices_updated'));
    return [];
  } catch (err) {
    console.error('Gagal reset data manual invoice:', err);
    return [];
  }
}

// Simpan atau Perbarui Invoice Manual
export function saveManualInvoice(invoice: ArmeyManualInvoice): ArmeyManualInvoice[] {
  if (typeof window === 'undefined') return [];
  try {
    const list = getManualInvoices();
    const index = list.findIndex((i) => i.id === invoice.id);
    let updated: ArmeyManualInvoice[];

    if (index >= 0) {
      updated = [...list];
      updated[index] = { ...invoice, updatedAt: new Date().toISOString() };
    } else {
      updated = [{ ...invoice, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, ...list];
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('armey_manual_invoices_updated'));
    return updated;
  } catch (err) {
    console.error('Gagal menyimpan manual invoice:', err);
    return getManualInvoices();
  }
}

// Hapus Invoice Manual
export function deleteManualInvoice(invoiceId: string): ArmeyManualInvoice[] {
  if (typeof window === 'undefined') return [];
  try {
    const list = getManualInvoices();
    const updated = list.filter((i) => i.id !== invoiceId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('armey_manual_invoices_updated'));
    return updated;
  } catch (err) {
    console.error('Gagal menghapus manual invoice:', err);
    return getManualInvoices();
  }
}

// Update Status Pembayaran Invoice Cepat
export function updateInvoiceStatus(invoiceId: string, status: InvoiceStatus, paidAmount?: number): ArmeyManualInvoice[] {
  const list = getManualInvoices();
  const target = list.find((i) => i.id === invoiceId);
  if (!target) return list;

  let newDp = target.downPayment;
  let newBalance = target.balanceDue;

  if (status === 'PAID') {
    newDp = target.totalAmount;
    newBalance = 0;
  } else if (status === 'UNPAID') {
    newDp = 0;
    newBalance = target.totalAmount;
  } else if (status === 'PARTIAL' && paidAmount !== undefined) {
    newDp = Math.min(paidAmount, target.totalAmount);
    newBalance = Math.max(0, target.totalAmount - newDp);
  }

  const updatedInvoice: ArmeyManualInvoice = {
    ...target,
    status,
    downPayment: newDp,
    balanceDue: newBalance,
    updatedAt: new Date().toISOString(),
  };

  return saveManualInvoice(updatedInvoice);
}

// Generate Nomor Invoice Otomatis: INV/{BRAND}/YYYY/MM/XXXX
export function generateNextInvoiceNumber(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const list = getManualInvoices();
  const count = list.length + 1;
  const seq = String(count).padStart(4, '0');
  const settings = getSystemSettings();
  const brandCode = (settings.company?.brandName || 'ARM').replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase() || 'INV';
  return `INV/${brandCode}/${year}/${month}/${seq}`;
}

// Buat Teks Tagihan WhatsApp Resmi
export function generateInvoiceWhatsAppMessage(invoice: ArmeyManualInvoice): string {
  const settings = getSystemSettings();
  const companyName = settings.company?.brandName || 'ARMEY CUSTOM';
  const customerName = invoice.customerName || 'Pelanggan';
  const totalStr = formatRupiah(invoice.totalAmount);
  const balanceStr = formatRupiah(invoice.balanceDue);
  const dueDateStr = formatDateIndo(invoice.dueDate);
  const bankName = invoice.bankName || 'BCA';
  const bankAccount = invoice.bankAccount || '8161177699';
  const bankHolder = invoice.bankHolder || settings.company?.legalName || 'PT ARMEY DIGITAMA NUSANTARA';

  const itemsList = invoice.items
    .map((item, idx) => `${idx + 1}. ${item.description} (${item.quantity} ${item.unit}) - ${formatRupiah(item.total)}`)
    .join('\n');

  const statusText =
    invoice.status === 'PAID'
      ? 'LUNAS'
      : invoice.status === 'PARTIAL'
      ? `SEBAGIAN (Sisa Tagihan: ${balanceStr})`
      : 'MENUNGGU PEMBAYARAN';

  return `*FAKTUR PENAGIHAN RESMI - ${companyName}*\n\n` +
    `Kepada Yth. *${customerName}*${invoice.customerCompany ? ` (${invoice.customerCompany})` : ''}\n` +
    `No. Faktur: *${invoice.invoiceNumber}*\n` +
    `Tanggal: ${formatDateIndo(invoice.invoiceDate)}\n` +
    `Jatuh Tempo: *${dueDateStr}*\n` +
    `Status: *${statusText}*\n\n` +
    `*Rincian Barang / Jasa:*\n${itemsList}\n\n` +
    `Subtotal: ${formatRupiah(invoice.subtotal)}\n` +
    (invoice.discountAmount > 0 ? `Diskon: -${formatRupiah(invoice.discountAmount)}\n` : '') +
    (invoice.taxAmount > 0 ? `Pajak (${invoice.taxType === 'PPN_11' ? 'PPN 11%' : 'PPh'}): +${formatRupiah(invoice.taxAmount)}\n` : '') +
    (invoice.shippingCost > 0 ? `Ongkos Kirim: +${formatRupiah(invoice.shippingCost)}\n` : '') +
    `*Total Tagihan: ${totalStr}*\n` +
    (invoice.status !== 'PAID' && invoice.downPayment > 0 ? `DP Telah Diterima: ${formatRupiah(invoice.downPayment)}\n*Sisa yang Harus Dibayar: ${balanceStr}*\n` : '') +
    `\n*Rekening Pembayaran Resmi:*\n` +
    `Bank: *${bankName}*\n` +
    `No. Rekening: *${bankAccount}*\n` +
    `Atas Nama: *${bankHolder}*\n\n` +
    `Konfirmasi bukti transfer ke nomor WhatsApp Finance ini. Terima kasih atas kepercayaan dan kerja samanya.`;
}
