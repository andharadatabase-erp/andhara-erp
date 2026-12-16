/**
 * Dataset statis + utilitas untuk generator data dummy ARMEY ERP.
 */

export const TODAY = '2026-12-15';
export const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const pad = (n) => String(n).padStart(2, '0');

export function fmtDate(dt) {
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

export function addDays(dateStr, days) {
  const dt = new Date(`${dateStr}T00:00:00+07:00`);
  dt.setDate(dt.getDate() + days);
  return fmtDate(dt);
}

export function daysAgo(n) {
  return addDays(TODAY, -n);
}

export function diffDays(a, b) {
  return Math.round((new Date(`${b}T00:00:00+07:00`) - new Date(`${a}T00:00:00+07:00`)) / 86400000);
}

export function fmtStamp(dateStr, hh, mm) {
  const dt = new Date(`${dateStr}T00:00:00+07:00`);
  return `${dt.getDate()} ${MONTHS_ID[dt.getMonth()]} ${dt.getFullYear()}, ${pad(hh)}:${pad(mm)} WIB`;
}

export function isoAt(dateStr, hh = 9, mm = 0, ss = 0) {
  return new Date(`${dateStr}T${pad(hh)}:${pad(mm)}:${pad(ss)}+07:00`).toISOString();
}

export function formatPhone(idx) {
  return `08${String(1234567890 + idx * 137911).padStart(10, '0')}`;
}

// --- Random deterministik (LCG) agar hasil konsisten tiap kali dijalankan ---
let _seed = 20261215;
export function rnd() {
  _seed = (_seed * 1664525 + 1013904223) >>> 0;
  return _seed / 4294967296;
}
export const randInt = (min, max) => min + Math.floor(rnd() * (max - min + 1));
export const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
export const chance = (p) => rnd() < p;
export const roundTo = (v, step = 1000) => Math.round(v / step) * step;

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const pickMany = (arr, n) => shuffle(arr).slice(0, n);

// --------------------------------------------------------------------------
// Katalog konsumen & institusi (dummy realistis area Cirebon / Jawa Barat)
// --------------------------------------------------------------------------
export const CUSTOMERS = [
  { pic: 'Rizky Ramadhan', org: 'OSIS SMA Negeri 1 Cirebon', category: 'SEKOLAH', city: 'Kota Cirebon' },
  { pic: 'Nadia Puspita', org: 'SMK PGRI 2 Cirebon', category: 'SEKOLAH', city: 'Kota Cirebon' },
  { pic: 'Ahmad Fauzi', org: 'MAN 2 Kota Cirebon', category: 'SEKOLAH', city: 'Kota Cirebon' },
  { pic: 'Sri Wahyuni', org: 'SMP Negeri 5 Cirebon', category: 'SEKOLAH', city: 'Kota Cirebon' },
  { pic: 'Dewi Lestari', org: 'SD Islam Al Azhar 32 Cirebon', category: 'SEKOLAH', city: 'Kota Cirebon' },
  { pic: 'Bagas Prasetyo', org: 'BEM Universitas Muhammadiyah Cirebon', category: 'KAMPUS', city: 'Kab. Cirebon' },
  { pic: 'Intan Permata', org: 'HIMA Ekonomi IAIN Syekh Nurjati', category: 'KAMPUS', city: 'Kota Cirebon' },
  { pic: 'Yoga Pratama', org: 'UKM Futsal Universitas Swadaya Gunung Jati', category: 'KAMPUS', city: 'Kota Cirebon' },
  { pic: 'Mei Sari', org: 'BEM FEB Universitas Kuningan', category: 'KAMPUS', city: 'Kuningan' },
  { pic: 'Hendra Gunawan', org: 'Poltekkes Kemenkes Tasikmalaya', category: 'KAMPUS', city: 'Tasikmalaya' },
  { pic: 'Fajar Nugroho', org: 'Universitas Wiralodra Indramayu', category: 'KAMPUS', city: 'Indramayu' },
  { pic: 'Sinta Amelia', org: 'Universitas Pancasakti Tegal', category: 'KAMPUS', city: 'Tegal' },
  { pic: 'Agus Setiawan', org: 'PT Sinar Jaya Abadi Sentosa', category: 'CORPORATE', city: 'Kota Cirebon' },
  { pic: 'Rina Marlina', org: 'PT Perkebunan Nusantara VIII', category: 'CORPORATE', city: 'Bandung' },
  { pic: 'Budi Hartono', org: 'Bank BJB Cabang Cirebon', category: 'CORPORATE', city: 'Kota Cirebon' },
  { pic: 'dr. Ratna Sari', org: 'RSUD Arjawinangun', category: 'CORPORATE', city: 'Kab. Cirebon' },
  { pic: 'Dedi Kurniawan', org: 'Dinas Perhubungan Kota Cirebon', category: 'CORPORATE', city: 'Kota Cirebon' },
  { pic: 'Wawan Hermawan', org: 'PT Tirta Investama Cirebon', category: 'CORPORATE', city: 'Kab. Cirebon' },
  { pic: 'Sugianto', org: 'Koperasi Karyawan Pupuk Kujang', category: 'CORPORATE', city: 'Cikampek' },
  { pic: 'Yusuf Maulana', org: 'PT KAI Daop 3 Cirebon', category: 'CORPORATE', city: 'Kota Cirebon' },
  { pic: 'Eko Prasetyo', org: 'PT Cirebon Electric Power', category: 'CORPORATE', city: 'Kab. Cirebon' },
  { pic: 'Taufik Hidayat', org: 'PT Indofood CBP Cabang Cirebon', category: 'CORPORATE', city: 'Kota Cirebon' },
  { pic: 'Rendi Saputra', org: 'Komunitas Gowes Cirebon Bersepeda', category: 'KOMUNITAS', city: 'Kota Cirebon' },
  { pic: 'Asep Saepudin', org: 'Komunitas Motor CB Cirebon', category: 'KOMUNITAS', city: 'Kab. Cirebon' },
  { pic: 'Lina Marliana', org: 'Karang Taruna Kecamatan Kedawung', category: 'KOMUNITAS', city: 'Kab. Cirebon' },
  { pic: 'Ustadz Fahmi', org: 'Yayasan Darul Hikmah Plumbon', category: 'KOMUNITAS', city: 'Kab. Cirebon' },
  { pic: 'Gilang Ramadhan', org: 'Komunitas Lari Babakan Running Club', category: 'KOMUNITAS', city: 'Kota Cirebon' },
  { pic: 'Rizka Ayu', org: 'Aliansi Jurnalis Independen Cirebon', category: 'KOMUNITAS', city: 'Kota Cirebon' },
  { pic: 'Dian Saputra', org: 'Paguyuban Seni Tari Sekar Arum', category: 'KOMUNITAS', city: 'Kab. Cirebon' },
  { pic: 'Hj. Nurhayati', org: 'Majelis Taklim Al Barokah', category: 'KOMUNITAS', city: 'Kab. Cirebon' },
  { pic: 'Fikri Maulana', org: 'Cafe Kopi Senja Cirebon', category: 'UMUM', city: 'Kota Cirebon' },
  { pic: 'Anisa Rahma', org: 'Butik Anisa Fashion', category: 'UMUM', city: 'Kota Cirebon' },
  { pic: 'Jerry Tanu', org: 'Toko Olahraga Sportivo', category: 'UMUM', city: 'Tegal' },
  { pic: 'Maya Anggraini', org: 'Salon & Spa Ayu Lestari', category: 'UMUM', city: 'Kota Cirebon' },
  { pic: 'Bambang Sutrisno', org: 'Bengkel Motor Jaya Abadi', category: 'UMUM', city: 'Kab. Cirebon' },
  { pic: 'Kusnadi', org: 'PT Mitra Karya Logistik', category: 'CORPORATE', city: 'Bekasi' },
  { pic: 'Silvia Dewi', org: 'Klinik Pratama Sehat Bersama', category: 'UMUM', city: 'Kab. Cirebon' },
  { pic: 'Ari Wibowo', org: 'SMAN 1 Sumber Kabupaten Cirebon', category: 'SEKOLAH', city: 'Kab. Cirebon' },
  { pic: 'Nur Aisyah', org: 'MAN 1 Brebes', category: 'SEKOLAH', city: 'Brebes' },
  { pic: 'Galih Permana', org: 'Pramuka Kwarcab Kota Cirebon', category: 'KOMUNITAS', city: 'Kota Cirebon' },
];

// --------------------------------------------------------------------------
// Katalog produk konveksi ARMEY
// --------------------------------------------------------------------------
export const PRODUCTS = [
  { name: 'Kaos Polo Lacoste', fabric: 'Lacoste Cotton Pique 24s', price: 118000, app: 'Bordir Komputer Dada Kiri', cutting: 'Reguler', button: 'Kancing Polo' },
  { name: 'Kemeja PDH', fabric: 'Drill American 100% Cotton', price: 185000, app: 'Bordir Komputer Dada & Lengan', cutting: 'Reguler', button: 'Kancing Kemeja' },
  { name: 'Kemeja PDL', fabric: 'Taslan Anti Air', price: 195000, app: 'Bordir Komputer Dada Kiri', cutting: 'Reguler', button: 'Kancing Kemeja' },
  { name: 'Jaket Almamater', fabric: 'Drill American 30s', price: 265000, app: 'Bordir Komputer Full Dada Belakang', cutting: 'Reguler', button: 'Kancing Jaket' },
  { name: 'Jas Almamater', fabric: 'Drill American Premium', price: 285000, app: 'Bordir Komputer Dada Kiri', cutting: 'Reguler', button: 'Kancing Jas' },
  { name: 'Kaos Combed 30s', fabric: 'Cotton Combed 30s', price: 68000, app: 'Sablon DTF Full Colour', cutting: 'Reguler', button: '-' },
  { name: 'Kaos Combed 24s', fabric: 'Cotton Combed 24s', price: 74000, app: 'Sablon Plastisol', cutting: 'Reguler', button: '-' },
  { name: 'Kaos Jersey Dryfit', fabric: 'Dryfit Milano Premium', price: 95000, app: 'Print Pres Sublim Full Printing', cutting: 'Reguler', button: '-' },
  { name: 'Jaket Varsity', fabric: 'Fleece Cotton 280gsm', price: 245000, app: 'Bordir Komputer + Sablon', cutting: 'Reguler', button: 'Kancing Jepret' },
  { name: 'Hoodie Fleece', fabric: 'Fleece Cotton 320gsm', price: 215000, app: 'Sablon DTF Dada Belakang', cutting: 'Reguler', button: '-' },
  { name: 'Rompi Instansi', fabric: 'Drill American', price: 155000, app: 'Bordir Komputer Nama & Logo', cutting: 'Reguler', button: 'Kancing Jepret' },
  { name: 'Kaos Angkatan', fabric: 'Cotton Combed 24s', price: 82000, app: 'Sablon Plastisol 3 Warna', cutting: 'Reguler', button: '-' },
  { name: 'Seragam Sekolah', fabric: 'Cotton Twill', price: 135000, app: 'Bordir Komputer Badge Sekolah', cutting: 'Reguler', button: 'Kancing Kemeja' },
  { name: 'Kemeja Batik Formal', fabric: 'Batik Cap Primisima', price: 210000, app: 'Tanpa Aplikasi', cutting: 'Reguler', button: 'Kancing Kemeja' },
];

export const COLORS = ['Navy Dongker', 'Hitam Solid', 'Putih Broken', 'Maroon', 'Abu Misty', 'Biru Tosca', 'Hijau Botol', 'Cream Ivory', 'Merah Coksu', 'Olive Army'];
export const SLEEVE = ['SHORT', 'LONG'];
export const SUPPLIERS = ['Toko Kain Majalaya Jaya', 'CV Tekstil Cigondewah', 'Toko Benang Sinar Mas', 'PT Aksesoris Garment Nusantara', 'Toko Kain Pasar Baru Bandung', 'CV Sumber Kain Plered', 'Toko Kancing 88 Cirebon'];
export const COURIERS = ['J&T Express', 'JNE', 'J&T Cargo', 'SiCepat', 'Lalamove', 'Travel', 'Ambil ke Kantor'];

export const STAGE_ORDER = [
  'WAITING_DP',
  'WAITING_DESIGN',
  'WAITING_APPROVAL',
  'WAITING_PURCHASING',
  'CUTTING',
  'APPLICATION',
  'SEWING',
  'QC_PACKING',
  'WAITING_FINAL_PAYMENT',
  'WAITING_SHIPPING',
  'COMPLETED',
];

export const STAGE_LABEL = {
  WAITING_DP: 'Menunggu DP',
  WAITING_DESIGN: 'Desain & Mockup',
  WAITING_APPROVAL: 'Menunggu ACC Desain',
  WAITING_PURCHASING: 'Belanja Bahan',
  CUTTING: 'Cutting Kain',
  APPLICATION: 'Sablon / Bordir',
  SEWING: 'Penjahitan',
  QC_PACKING: 'QC & Packing',
  WAITING_FINAL_PAYMENT: 'Menunggu Pelunasan',
  WAITING_SHIPPING: 'Pengiriman',
  COMPLETED: 'Selesai',
};

export const STAGE_PLAN = [
  ...Array(6).fill('WAITING_DP'),
  ...Array(5).fill('WAITING_DESIGN'),
  ...Array(5).fill('WAITING_APPROVAL'),
  ...Array(6).fill('WAITING_PURCHASING'),
  ...Array(6).fill('CUTTING'),
  ...Array(6).fill('APPLICATION'),
  ...Array(6).fill('SEWING'),
  ...Array(5).fill('QC_PACKING'),
  ...Array(5).fill('WAITING_FINAL_PAYMENT'),
  ...Array(4).fill('WAITING_SHIPPING'),
  ...Array(12).fill('COMPLETED'),
];

export const CATALOG_IMAGES = [
  '/images/catalog/knv-001.png',
  '/images/catalog/knv-006.png',
  '/images/catalog/knv-012.png',
  '/images/catalog/knv-028.png',
  '/images/catalog/knv-034.png',
  '/images/catalog/knv-035.png',
  '/images/catalog/knv-037.png',
  '/images/catalog/knv-039.png',
];

export const INCOME_CATEGORIES = {
  DP_AWAL: 'Penerimaan Uang Muka (DP Order)',
  DP_LANJUTAN: 'Penerimaan Tambahan DP (DP Ke-2)',
  PELUNASAN: 'Pelunasan Pesanan Konveksi',
  RETAIL: 'Penjualan Retail / Ready Stock',
  LAIN: 'Pendapatan Lain-lain',
};

export const EXPENSE_CATEGORIES = {
  KAIN: 'Bahan Baku Kain & Rib Utama',
  AKSESORIS: 'Aksesoris, Kancing, Resleting & Benang',
  CUTTING: 'Upah Cutting',
  JAHIT: 'Upah Jahit',
  FINISHING: 'Upah Finishing',
  SABLON: 'Maklon Cetak Sablon DTF & Plastisol',
  BORDIR: 'Maklon Bordir Komputer',
  CETAK: 'Biaya Cetak Percetakan',
  BORONGAN: 'Upah Borongan Potong & Jahit',
  GAJI: 'Gaji Staf Kantor & Manajemen',
  SEWA: 'Beban Sewa Kantor & Workshop',
  LISTRIK: 'Listrik Workshop 3 Phase & Internet',
  TRANSPORT: 'Bensin, Transport & Ekspedisi Kargo',
  MESIN: 'Pemeliharaan & Servis Mesin Pabrik',
  PACKING: 'Perlengkapan Packing, Lakban & ATK',
  KONSUMSI: 'Biaya Konsumsi & Lembur Workshop',
  ADMIN: 'Biaya Administrasi Bank & Payment Gateway',
  LAIN: 'Pengeluaran Lainnya',
};

export const SIZE_LIST = ['S', 'M', 'L', 'XL', 'XXL', '3XL'];
export const SIZE_SURCHARGE = { S: 0, M: 0, L: 0, XL: 5000, XXL: 10000, '3XL': 15000 };
