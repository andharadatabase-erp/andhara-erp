import { formatRupiah } from './utils';
import { DEFAULT_SYSTEM_SETTINGS, getSystemSettingsClient, SystemSettingsConfig } from './systemSettings';

export interface WhatsAppNotificationPayload {
  customerName: string;
  customerPhone: string;
  orderNumber: string; // SPK or Quotation
  trackingUrl: string;
}

function getActiveCompanyWaProfile() {
  const settings: SystemSettingsConfig =
    typeof window !== 'undefined' ? getSystemSettingsClient() : DEFAULT_SYSTEM_SETTINGS;
  const c = settings.company || DEFAULT_SYSTEM_SETTINGS.company;
  const banks = Array.isArray(settings.banks) ? settings.banks.filter((b) => b.isActive !== false) : [];
  const primaryBank = banks.find((b) => b.isDefaultInvoice) || banks[0] || DEFAULT_SYSTEM_SETTINGS.banks[0];

  const brandName = c.brandName || c.legalName || 'CV ANDHARA GROUP';
  const legalName = c.legalName || brandName;
  const rawWa = (c.whatsapp || c.phone || '628122000001').replace(/\D/g, '');
  const cleanWa = rawWa.startsWith('0') ? `62${rawWa.slice(1)}` : rawWa.startsWith('62') ? rawWa : `62${rawWa}`;
  const displayWa = cleanWa.startsWith('62') ? `0${cleanWa.slice(2)}` : cleanWa;
  const fullAddress = [c.address, c.city, c.province].filter(Boolean).join(', ');
  const website = c.website || 'https://andharagroup.my.id';

  return {
    brandName,
    legalName,
    cleanWa,
    displayWa,
    fullAddress,
    website,
    bankName: primaryBank?.bankName || 'BCA',
    accountNumber: primaryBank?.accountNumber || '123-456-7890',
    accountHolder: primaryBank?.accountHolder || legalName,
  };
}

/**
 * Template Pesan WhatsApp Otomatis Dinamis (Mengikuti Pengaturan Perusahaan)
 */
export const WhatsAppTemplates = {
  // 1. Kirim Penawaran / Quotation
  quotationCreated: (data: WhatsAppNotificationPayload & { totalPrice: number; dpAmount: number }) => {
    const co = getActiveCompanyWaProfile();
    return `Halo Kak *${data.customerName}*! 👋\n\nTerima kasih telah mempercayakan kebutuhan konveksi Anda kepada *${co.brandName}* (${co.legalName}).\n\nBerikut ringkasan penawaran pesanan Kakak:\n📋 *No. Quotation*: ${data.orderNumber}\n💰 *Total Nilai Pesanan*: ${formatRupiah(data.totalPrice)}\n💳 *DP Minimal (50%)*: *${formatRupiah(data.dpAmount)}*\n\n🏦 *REKENING RESMI PEMBAYARAN*:\n*BANK ${co.bankName.toUpperCase()}*: ${co.accountNumber}\n*A.N*: ${co.accountHolder}\n_(Pembayaran hanya sah melalui rekening di atas)_\n\nLihat rincian penawaran & status pesanan Kakak secara live di:\n🔗 ${data.trackingUrl}\n\n📍 *Office & Workshop*:\n${co.fullAddress}\nWA: ${co.displayWa} | ${co.website}\n\nSalam hangat,\n*${co.brandName} Team*`;
  },

  // 2. DP Berhasil Diterima
  dpReceived: (data: WhatsAppNotificationPayload & { amountPaid: number; remainingAmount: number }) => {
    return `Halo Kak *${data.customerName}*! 🎉\n\nPembayaran DP sebesar *${formatRupiah(data.amountPaid)}* untuk pesanan *${data.orderNumber}* telah berhasil kami verifikasi.\n\nSisa tagihan pelunasan: *${formatRupiah(data.remainingAmount)}*.\nPesanan Kakak saat ini telah masuk ke antrean tim Desain & Produksi.\n\nPantau progres pengerjaan di:\n🔗 ${data.trackingUrl}\n\nTerima kasih atas kepercayaannya! ✨`;
  },

  // 3. Mockup Desain Siap Di-Review
  mockupReadyForApproval: (data: WhatsAppNotificationPayload & { productType?: string; totalQty?: number }) => {
    const co = getActiveCompanyWaProfile();
    const product = data.productType || 'Pakaian Custom';
    const totalQty = data.totalQty || 1;

    return `*${co.brandName.toUpperCase()} PRODUCTION*\n` +
      `*PERSETUJUAN (ACC) DESAIN & SPK*\n` +
      `━━━━━━━━━━━━━━━━━━━━\n\n` +
      `Halo selamat siang Kak *${data.customerName}* 👋,\n\n` +
      `Visual Mockup Desain & Lembar SPK resmi untuk pesanan Anda telah selesai dirancang oleh Tim Desainer ${co.brandName}:\n\n` +
      `📦 *DATA PESANAN*\n` +
      `• *No. SPK*       : ${data.orderNumber}\n` +
      `• *Produk*        : ${product}\n` +
      `• *Kuantitas*     : ${totalQty} Pcs\n\n` +
      `⚠️ *PENTING - WAJIB DI-ACC SEBELUM PRODUKSI:*\n` +
      `Sesuai standar operasional (SOP) Workshop ${co.brandName}, proses produksi fisik (pengadaan bahan kain, pemotongan pola / cutting, dan cetak sablon/bordir) *BARU DAPAT DIMULAI* setelah Anda memeriksa dan menyetujui (ACC) lembar desain ini.\n\n` +
      `Hal ini sangat penting untuk memastikan hasil jadi pakaian 100% presisi sesuai spesifikasi yang disepakati.\n\n` +
      `👉 *MOHON SEGERA KLIK LINK DI BAWAH INI UNTUK ACC:*\n` +
      `${data.trackingUrl}\n\n` +
      `_(Melalui tautan di atas, Anda dapat memeriksa visual mockup resolusi tinggi, mengunduh SPK format PDF A4, menekan tombol ACC Resmi, atau menuliskan catatan jika ada detail yang perlu direvisi)._\n\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `Mohon kesediaannya untuk segera melakukan konfirmasi agar pesanan Anda dapat langsung kami jadwalkan ke meja potong kain tepat waktu 😊🙏\n\n` +
      `Salam hormat,\n` +
      `*${co.legalName}*`;
  },

  // 4. Update Milestone Produksi
  productionStageUpdate: (data: WhatsAppNotificationPayload & { stageName: string; stageNote?: string }) => {
    const co = getActiveCompanyWaProfile();
    return `Halo Kak *${data.customerName}*! ⚙️\n\nKabar terbaru dari workshop *${co.brandName}* untuk pesanan *${data.orderNumber}*:\n\n📍 *Status Terkini*: ${data.stageName}\n${data.stageNote ? `Catatan: ${data.stageNote}\n` : ''}\nLihat progres pengerjaan selengkapnya di:\n🔗 ${data.trackingUrl}\n\nKami terus memastikan hasil jahitan dan sablon/bordir terbaik untuk Anda! 👕✨`;
  },

  // 5. Pesanan Selesai & Invoice Pelunasan Siap
  readyToShip: (data: WhatsAppNotificationPayload & { remainingAmount: number }) => {
    const co = getActiveCompanyWaProfile();
    return `Halo Kak *${data.customerName}*! 📦✨\n\nKabar gembira! Pesanan *${data.orderNumber}* telah selesai melewati tahap Quality Control (QC) dan pengemasan rapi.\n\nSisa tagihan pelunasan: *${formatRupiah(data.remainingAmount)}*.\nSilakan lakukan pelunasan agar paket dapat segera kami kirimkan.\n\n🏦 *REKENING RESMI PEMBAYARAN*:\n*BANK ${co.bankName.toUpperCase()}*: ${co.accountNumber}\n*A.N*: ${co.accountHolder}\n\nUnduh invoice pelunasan & cek foto hasil jadi di:\n🔗 ${data.trackingUrl}\n\nKonfirmasi bukti transfer ke WA: ${co.displayWa}\nTerima kasih! 🙌`;
  },

  // 6. Pesanan Sedang Dikirim
  orderShipped: (data: WhatsAppNotificationPayload & { courier: string; trackingNumber: string }) => {
    const co = getActiveCompanyWaProfile();
    return `Halo Kak *${data.customerName}*! 🚚💨\n\nPesanan *${data.orderNumber}* telah diserahkan kepada kurir pengiriman:\n\n📦 *Ekspedisi*: ${data.courier}\n🔖 *No. Resi*: ${data.trackingNumber}\n\nLacak status pengiriman dan pesanan Kakak di:\n🔗 ${data.trackingUrl}\n\nTerima kasih banyak telah memesan di *${co.brandName}*. Ditunggu pesanan berikutnya! 🌟`;
  },
};

/**
 * Kontak Resmi Customer Service & Admin (Dinamis sesuai Pengaturan Perusahaan)
 */
export function getCsContacts() {
  const co = getActiveCompanyWaProfile();
  return {
    admin1: {
      id: 'admin1',
      name: `Admin 1 ${co.brandName}`,
      phone: co.displayWa,
      cleanPhone: co.cleanWa,
      role: `Admin Resmi ${co.brandName}`,
      badge: `Admin Resmi ${co.brandName}`,
    },
    admin2: {
      id: 'admin2',
      name: `Admin 2 ${co.brandName}`,
      phone: co.displayWa,
      cleanPhone: co.cleanWa,
      role: `Admin Resmi ${co.brandName}`,
      badge: `Admin Resmi ${co.brandName}`,
    },
  };
}

export const CS_CONTACTS = {
  admin1: {
    id: 'admin1',
    name: 'Admin 1 CV ANDHARA GROUP',
    phone: '0812-2000-0001',
    cleanPhone: '628122000001',
    role: 'Admin Resmi CV ANDHARA GROUP',
    badge: 'Admin Resmi CV ANDHARA GROUP',
  },
  admin2: {
    id: 'admin2',
    name: 'Admin 2 CV ANDHARA GROUP',
    phone: '0812-2000-0001',
    cleanPhone: '628122000001',
    role: 'Admin Resmi CV ANDHARA GROUP',
    badge: 'Admin Resmi CV ANDHARA GROUP',
  },
};

export interface CustomerInquiryPayload {
  inquiryCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  organization?: string;
  orderSource?: string;
  productType: string;
  fabricType: string;
  fabricColor?: string;
  sleeveType?: string;
  cuttingOption?: string;
  buttonOption?: string;
  collarOption?: string;
  pocketOption?: string;
  accessories?: string[];
  totalQty: number;
  sizesSummary?: string;
  hasRoster?: boolean;
  rosterCount?: number;
  designSummary?: string;
  hasMockupFile?: boolean;
  shippingCourier?: string;
  destinationRegion?: string;
  destinationAddress?: string;
  estimatedWeightKg?: number;
  deadline?: string;
  notes?: string;
}

/**
 * Format Pesan WhatsApp Pengajuan Rencana Pemesanan dari Konsumen
 */
export function buildCustomerInquiryWhatsAppMessage(data: CustomerInquiryPayload): string {
  const co = getActiveCompanyWaProfile();
  const parts: string[] = [];

  parts.push(`Halo Admin ${co.brandName}! 👋`);
  parts.push(`Saya telah mengisi *Formulir Rencana Pemesanan & Penawaran Desain* di website:`);
  parts.push(``);
  parts.push(`📋 *KODE REF*: ${data.inquiryCode}`);
  parts.push(`👤 *Nama Pemesan*: ${data.customerName}`);
  if (data.organization && data.organization !== '-') {
    parts.push(`🏢 *Instansi / Brand*: ${data.organization}`);
  }
  parts.push(`📱 *No. WhatsApp*: ${data.customerPhone}`);
  if (data.customerEmail) {
    parts.push(`📧 *Email / Gmail*: ${data.customerEmail}`);
  }
  if (data.orderSource) {
    parts.push(`🌐 *Sumber Info*: ${data.orderSource}`);
  }
  parts.push(``);
  parts.push(`👕 *SPESIFIKASI PAKAIAN*:`);
  parts.push(`• Jenis Produk: *${data.productType}*`);
  parts.push(`• Pilihan Bahan: *${data.fabricType}*`);
  if (data.fabricColor) {
    parts.push(`• Warna Bahan: ${data.fabricColor}`);
  }
  if (data.sleeveType) {
    parts.push(`• Model Lengan: ${data.sleeveType === 'LONG' ? 'Tangan Panjang' : 'Tangan Pendek'}`);
  }
  if (data.cuttingOption && data.cuttingOption !== 'Standar') {
    parts.push(`• Pola Potongan: ${data.cuttingOption}`);
  }
  if (data.collarOption && data.collarOption !== 'Standar' && data.collarOption !== 'Kerah Rib Standar') {
    parts.push(`• Model Kerah: ${data.collarOption}`);
  }
  if (data.buttonOption && data.buttonOption !== 'Tanpa Kancing') {
    parts.push(`• Kancing: ${data.buttonOption}`);
  }
  if (data.pocketOption && data.pocketOption !== 'Tanpa Saku') {
    parts.push(`• Saku: ${data.pocketOption}`);
  }
  if (data.accessories && data.accessories.length > 0) {
    parts.push(`• Aksesoris: ${data.accessories.join(', ')}`);
  }
  parts.push(``);
  parts.push(`📦 *JUMLAH & UKURAN*:`);
  parts.push(`• Estimasi Total: *${data.totalQty} Pcs*`);
  if (data.sizesSummary) {
    parts.push(`• Rincian Ukuran: ${data.sizesSummary}`);
  }
  if (data.hasRoster && data.rosterCount) {
    parts.push(`• Roster Anggota: Terlampir data untuk ${data.rosterCount} orang`);
  }
  parts.push(``);
  parts.push(`🎨 *KEBUTUHAN SABLON / BORDIR*:`);
  if (data.designSummary) {
    parts.push(data.designSummary);
  } else {
    parts.push(`• Desain custom sesuai konfirmasi`);
  }
  if (data.hasMockupFile) {
    parts.push(`• File Mockup/Logo: _(Saya lampirkan di chat ini)_`);
  }
  parts.push(``);
  parts.push(`🚚 *PENGIRIMAN*:`);
  parts.push(`• Ekspedisi Pilihan: ${data.shippingCourier || 'J&T Express'}`);
  if (data.destinationRegion) {
    parts.push(`• Wilayah Tujuan: ${data.destinationRegion.replace(/_/g, ' ')}`);
  }
  if (data.destinationAddress) {
    parts.push(`• Alamat: ${data.destinationAddress}`);
  }
  if (data.estimatedWeightKg) {
    parts.push(`• Estimasi Berat Paket: ±${data.estimatedWeightKg} Kg`);
  }
  if (data.deadline) {
    parts.push(`\n📅 *Target Deadline*: ${data.deadline}`);
  }
  if (data.notes) {
    parts.push(`📝 *Catatan Khusus*: ${data.notes}`);
  }
  parts.push(``);
  parts.push(`Mohon dibantu review file desainnya ya min, serta info penawaran harga terbaik dan estimasi waktu produksinya. Terima kasih! 🙏✨`);

  return parts.join('\n');
}

/**
 * Generate Direct WhatsApp Click-to-Chat URL
 */
export function createWhatsAppDirectLink(phone: string, message: string): string {
  // Normalisasi nomor telepon: 08123... -> 628123...
  let cleanPhone = phone.replace(/\D/g, '');
  if (cleanPhone.startsWith('0')) {
    cleanPhone = '62' + cleanPhone.slice(1);
  }
  const encodedText = encodeURIComponent(message);
  return `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodedText}`;
}

