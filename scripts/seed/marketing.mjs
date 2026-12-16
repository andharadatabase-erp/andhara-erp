/**
 * Builder data marketing, kemitraan, konten, aset, utang vendor & radar lapangan.
 */
import {
  TODAY,
  addDays,
  isoAt,
  randInt,
  pick,
  chance,
  roundTo,
  shuffle,
  CUSTOMERS,
  formatPhone,
  CATALOG_IMAGES,
} from './dataset.mjs';

// ---------------------------------------------------------------------------
// DATABASE KONSUMEN (manual)
// ---------------------------------------------------------------------------
export function buildCustomers() {
  return CUSTOMERS.map((c, i) => ({
    id: `cust-${String(i + 1).padStart(3, '0')}`,
    name: c.pic,
    phone: formatPhone(i),
    organization: c.org,
    category: c.category,
    address: `Jl. ${pick(['Siliwangi', 'Kuningan', 'Pemuda', 'Ahmad Yani', 'Tuparev', 'Gunung Jati', 'Ciremai Raya'])} No. ${randInt(1, 200)}, ${c.city}`,
    email: `${c.pic.toLowerCase().replace(/[^a-z]/g, '')}@${c.category === 'CORPORATE' ? 'company.co.id' : c.category === 'KAMPUS' ? 'ac.id' : 'gmail.com'}`,
    notes: pick([
      'Klien repeat order, prioritas penawaran sampel gratis.',
      'Suka komunikasi via WhatsApp, respon cepat pagi hari.',
      'Butuh invoice resmi & faktur pajak perusahaan.',
      'Pernah order 3 kali dalam setahun, potensi kontrak tahunan.',
      'Minta pengiriman selalu via J&T Cargo.',
    ]),
    createdAt: isoAt(addDays(TODAY, -randInt(20, 320)), 9, 30),
    salesPerson: pick(['Sandi Pamungkas S.I.Kom', 'Rapi Adriansyah, S.Sos', 'Tim Marketing & Sales']),
  }));
}

// ---------------------------------------------------------------------------
// PENDAFTARAN RESELLER & MEMBER
// ---------------------------------------------------------------------------
const RESELLER_SEED = [
  ['Aditya Nugraha', 'Kang Apparel Cirebon'], ['Yuni Kartika', 'Yuni Konveksi Store'],
  ['Rizal Fadhil', 'Fadhil Print & Wear'], ['Sinta Wulandari', 'Sinta Fashion Hijab'],
  ['Bayu Prakoso', 'Bayu Sport Apparel'], ['Mega Puspita', 'Mega Campus Merch'],
  ['Ilham Maulana', 'Ilham Sablon Studio'], ['Nisa Fauziah', 'Nisa Merchandise'],
  ['Reza Aditya', 'Reza Custom Wear'], ['Dewi Anggraeni', 'Dewi Boutique Kampus'],
  ['Rangga Saputra', 'Rangga Apparel ID'], ['Fitri Handayani', 'Fitri Grosir Kaos'],
  ['Arif Setiawan', 'Arif Digital Print'], ['Laila Rahmawati', 'Laila Merch Store'],
];

export function buildResellerApplications() {
  return RESELLER_SEED.map(([name, store], i) => {
    const status = i % 7 === 0 ? 'PENDING' : i % 11 === 0 ? 'REJECTED' : 'APPROVED';
    const tier = pick(['BRONZE', 'SILVER', 'GOLD', 'PLATINUM']);
    return {
      id: `rsl-${String(i + 1).padStart(3, '0')}`,
      fullName: name,
      phone: formatPhone(i + 10),
      instagram: `@${store.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      email: `${name.toLowerCase().replace(/[^a-z]/g, '')}@gmail.com`,
      address: `Jl. ${pick(['Ciremai', 'Sukmajaya', 'Kartini', 'HOS Cokroaminoto', 'Perjuangan'])} No. ${randInt(1, 150)}, ${pick(['Kota Cirebon', 'Kab. Cirebon', 'Kuningan', 'Indramayu', 'Tegal'])}`,
      ktpNumber: `3274${String(randInt(1000000000000, 9999999999999))}`,
      salesExperience: pick(['3 tahun jualan merch kampus & komunitas', '2 tahun reseller kaos online shop', 'Pengalaman reseller hijab & seragam sekolah', 'Baru mulai, tapi punya jaringan OSIS antar sekolah']),
      reason: pick([
        'Ingin menambah katalog produk apparel custom berkualitas untuk pelanggan saya.',
        'Banyak permintaan kaos angkatan dari jaringan kampus, butuh partner produksi.',
        'Sudah sering titip order ke ARMEY, ingin jadi reseller resmi.',
        'Butuh supplier konveksi bergaransi untuk proyek sekolah.',
      ]),
      salesOption: pick(['KOMISI', 'HARGA_LEPAS', 'KEDUANYA']),
      status,
      username: status === 'APPROVED' ? store.toLowerCase().replace(/[^a-z0-9]/g, '') : undefined,
      password: status === 'APPROVED' ? 'reseller2026' : undefined,
      storeName: store,
      tier: status === 'APPROVED' ? tier : undefined,
      interviewNotes: status === 'APPROVED' ? 'Verifikasi identitas & portofolio penjualan valid. Aktif.' : status === 'REJECTED' ? 'Data KTP tidak terbaca, tidak direspon saat verifikasi.' : undefined,
      bankName: pick(['BCA', 'MANDIRI', 'BRI', 'BNI']),
      bankAccountNumber: String(randInt(1000000000, 9999999999)),
      bankAccountHolder: name,
      appliedAt: isoAt(addDays(TODAY, -randInt(5, 140)), 10, 0),
      approvedAt: status === 'APPROVED' ? isoAt(addDays(TODAY, -randInt(1, 100)), 14, 0) : undefined,
      identityType: pick(['KTP', 'KTP', 'KTM']),
      identityNumber: `3274${randInt(100000000000, 999999999999)}`,
      institutionName: store,
      applicantCategory: pick(['MAHASISWA', 'PELAJAR', 'KOMUNITAS', 'BISNIS', 'UMUM']),
      targetMarket: pick(['Kampus & BEM', 'Sekolah & OSIS', 'Komunitas motor & gowes', 'Perusahaan & instansi', 'Reseller online marketplace']),
      commissionRate: pick([3, 5, 7, 10]),
    };
  });
}

const MEMBER_SEED = [
  ['Hafiz Alfarizi', 'BEM Universitas Muhammadiyah Cirebon'], ['Nabila Syifa', 'OSIS SMA Negeri 1 Cirebon'],
  ['Farhan Ramadhan', 'Komunitas Gowes Cirebon'], ['Ayu Wardani', 'HIMA IAIN Syekh Nurjati'],
  ['Dimas Anggara', 'UKM Futsal UGJ'], ['Rani Oktaviani', 'SMK PGRI 2 Cirebon'],
  ['Zaki Mubarak', 'MAN 2 Kota Cirebon'], ['Kartika Sari', 'Karang Taruna Kedawung'],
  ['Fauzan Akbar', 'Himpunan Mahasiswa Teknik Unswagati'], ['Melati Kusuma', 'Komunitas Lari Babakan'],
];

export function buildMemberApplications() {
  return MEMBER_SEED.map(([name, org], i) => {
    const status = i % 6 === 0 ? 'PENDING' : i % 9 === 0 ? 'REJECTED' : 'APPROVED';
    return {
      id: `mbr-${String(i + 1).padStart(3, '0')}`,
      fullName: name,
      phone: formatPhone(i + 30),
      hasOrderedBefore: pick(['Sudah, 1 kali order', 'Sudah, 3 kali order', 'Belum pernah order', 'Sudah, 2 kali order']),
      orderValueHistory: pick(['Rp 4.500.000', 'Rp 12.750.000', 'Rp 0', 'Rp 8.200.000', 'Rp 21.300.000']),
      email: `${name.toLowerCase().replace(/[^a-z]/g, '')}@gmail.com`,
      organization: org,
      reason: pick([
        'Ingin dapat harga khusus member untuk kegiatan organisasi rutin.',
        'Sering order kaos kegiatan, ingin poin loyalitas.',
        'Butuh prioritas antrean produksi saat event mendesak.',
        'Ingin akses katalog bahan & harga resmi member.',
      ]),
      status,
      username: status === 'APPROVED' ? name.toLowerCase().replace(/[^a-z]/g, '') : undefined,
      password: status === 'APPROVED' ? 'member2026' : undefined,
      memberCardNumber: status === 'APPROVED' ? `ARM-MBR-${2026}${String(100 + i)}` : undefined,
      appliedAt: isoAt(addDays(TODAY, -randInt(4, 120)), 11, 0),
      approvedAt: status === 'APPROVED' ? isoAt(addDays(TODAY, -randInt(1, 90)), 15, 0) : undefined,
    };
  });
}

// ---------------------------------------------------------------------------
// PENGAJUAN HARGA RESELLER
// ---------------------------------------------------------------------------
export function buildPriceProposals(resellerApps) {
  const approved = resellerApps.filter((r) => r.status === 'APPROVED');
  const products = [
    ['Kemeja PDH', 'Drill American', 'Bordir Komputer', 'KAMPUS_SEKOLAH'],
    ['Kaos Polo Lacoste', 'Lacoste Pique', 'Bordir Dada', 'PERUSAHAAN'],
    ['Jaket Almamater', 'Drill Premium', 'Bordir Full', 'KAMPUS_SEKOLAH'],
    ['Kaos Combed 30s', 'Cotton Combed 30s', 'Sablon DTF', 'EVENT'],
    ['Rompi Instansi', 'Drill American', 'Bordir Nama', 'INSTANSI_PEMERINTAH'],
    ['Jersey Dryfit', 'Dryfit Milano', 'Full Printing', 'KOMUNITAS'],
    ['Kemeja Batik', 'Batik Primisima', 'Tanpa Aplikasi', 'INSTANSI_PEMERINTAH'],
    ['Hoodie Fleece', 'Fleece 320gsm', 'Sablon DTF', 'KOMUNITAS'],
  ];
  return Array.from({ length: 12 }, (_, i) => {
    const r = approved[i % approved.length] || { id: 'rsl-001', fullName: 'Aditya Nugraha', storeName: 'Kang Apparel Cirebon', phone: formatPhone(10) };
    const [productName, fabricName, applicationName, projectCategory] = products[i % products.length];
    const cost = randInt(65000, 210000);
    const target = Math.max(45000, roundTo(cost * 0.86, 1000));
    const status = i % 5 === 0 ? 'PENDING' : i % 7 === 0 ? 'REJECTED' : i % 3 === 0 ? 'COUNTER_OFFER' : 'APPROVED';
    return {
      id: `PROP-2026${String(12).padStart(2, '0')}-${String(i + 1).padStart(3, '0')}`,
      resellerId: r.id,
      resellerName: r.fullName,
      resellerStoreName: r.storeName,
      resellerPhone: r.phone,
      productName,
      fabricName,
      sleeveType: chance(0.5) ? 'SHORT' : 'LONG',
      applicationName,
      qty: randInt(36, 480),
      clientTargetBudgetPerPcs: target,
      currentResellerCostPerPcs: cost,
      projectCategory,
      clientName: pick(['BEM Universitas Kuningan', 'PT Sinar Mas Cirebon', 'Dinas Pendidikan Kota Cirebon', 'Komunitas Trail Ciremai', 'OSIS SMAN 1 Sumber']),
      notes: pick([
        'Klien minta bahan setara drill tapi budget terbatas, mohon rekomendasi bahan alternatif.',
        'Target harga di bawah modal, butuh efisiensi proses produksi.',
        'Proyek mendesak 3 minggu, butuh kepastian slot produksi.',
        'Kualitas bordir harus rapi, ini pesanan instansi pemerintah.',
      ]),
      status,
      adminOfferPricePerPcs: status === 'APPROVED' || status === 'COUNTER_OFFER' ? roundTo(target * 1.06, 1000) : undefined,
      adminNotes: status === 'REJECTED' ? 'Harga di bawah HPP minimum, tidak dapat disetujui.' : status === 'COUNTER_OFFER' ? 'Ditawarkan bahan Drill Economis agar harga bisa masuk.' : 'Disetujui, slot produksi tersedia.',
      createdAt: isoAt(addDays(TODAY, -randInt(2, 40)), 9, 45),
      updatedAt: isoAt(addDays(TODAY, -randInt(0, 2)), 16, 10),
    };
  });
}

// ---------------------------------------------------------------------------
// CONTENT PLANNER & STUDIO
// ---------------------------------------------------------------------------
const CONTENT_SEED = [
  ['Behind The Scenes: Produksi 2.331 Pcs Jas Almamater Kampus', 'reels', 'behind_the_scenes', 'tayang'],
  ['Bongkar Bedanya Combed 30s vs 24s Sebelum Order Kaos', 'tiktok', 'edukasi_kain', 'tayang'],
  ['Testimoni Klien: Kaos Angkatan OSIS Sampai Sebelum Wisuda', 'reels', 'testimoni_unboxing', 'tayang'],
  ['Proses Bordir Komputer 8 Head Full Colour', 'shorts', 'behind_the_scenes', 'tayang'],
  ['Promo Desember: Diskon 10% Order di Atas 100 Pcs', 'instagram_feed', 'promo_diskon', 'tayang'],
  ['5 Kesalahan Fatal Desain Kaos Angkatan', 'tiktok', 'tips_desain', 'tayang'],
  ['Review Bahan Taslan PDL Anti Air untuk Instansi', 'reels', 'edukasi_kain', 'editing'],
  ['Unboxing Paket Jaket Almamater ke Kalimantan', 'tiktok', 'testimoni_unboxing', 'shooting'],
  ['Cara Hitung Kebutuhan Kain Per Pcs Kaos', 'instagram_feed', 'edukasi_kain', 'terjadwal'],
  ['Promo Bundling Seragam Sekolah + Bordir Badge', 'story', 'promo_diskon', 'scripting'],
  ['Spotlight Meja Cutting: Presisi Pola Rollan', 'reels', 'behind_the_scenes', 'ide'],
  ['Tips Memilih Warna Sablon Agar Tidak Pudar', 'shorts', 'tips_desain', 'editing'],
  ['Testimoni Reseller: Omzet Naik 3x Setelah Gabung ARMEY', 'tiktok', 'testimoni_unboxing', 'tayang'],
  ['Edukasi: Kenapa Drill American Lebih Adem untuk PDH', 'reels', 'edukasi_kain', 'terjadwal'],
  ['Persiapan Workshop Menghadapi Musim Wisuda', 'story', 'behind_the_scenes', 'shooting'],
  ['Tips Ukuran Jersey agar Tidak Terlalu Ketat', 'instagram_feed', 'tips_desain', 'scripting'],
  ['Promo Akhir Tahun untuk Komunitas & Kampus', 'tiktok', 'promo_diskon', 'ide'],
  ['Behind The Scenes: Quality Control Sebelum Packing', 'reels', 'behind_the_scenes', 'terjadwal'],
  ['Unboxing Sample PDH Dinas Perhubungan', 'tiktok', 'testimoni_unboxing', 'editing'],
  ['Rekomendasi Bahan Hoodie untuk Musim Hujan', 'shorts', 'edukasi_kain', 'tayang'],
];

export function buildContentPlanner() {
  const creators = ['Siti Lizami', 'Mufti Ali Alqorni', 'Content Creator', 'Tim Content Armey'];
  return CONTENT_SEED.map(([title, platform, pillar, status], i) => {
    const isPublished = status === 'tayang';
    const views = isPublished ? randInt(4200, 186000) : 0;
    return {
      id: `cnt-ig-${String(i + 1).padStart(3, '0')}`,
      title,
      platform,
      pillar,
      hook: pick([
        'Jangan order kaos angkatan sebelum tahu 3 hal ini!',
        'Ternyata begini proses bordir komputer 8 head...',
        'Klien kami kaget lihat hasil jahitannya, kok bisa serapi ini?',
        'Budget terbatas tapi mau kualitas premium? Ini solusinya.',
        'Cek dulu bahannya sebelum bayar DP, jangan sampai nyesel.',
      ]),
      conceptScript: 'Buka dengan shot detail kain, lanjut behind the scenes proses produksi, tutup dengan CTA konsultasi gratis via WhatsApp.',
      scheduledDate: addDays(TODAY, isPublished ? -randInt(1, 60) : randInt(1, 26)),
      status,
      contentUrl: isPublished ? `https://www.instagram.com/reel/armeycustom_${1000 + i}` : '',
      creatorName: creators[i % creators.length],
      targetAudience: pick(['Panitia Event, Mahasiswa & Komunitas', 'Instansi Pemerintah & Perusahaan', 'Reseller & Toko Online', 'OSIS & Guru Sekolah']),
      hashtags: '#konveksicirebon #armeycustom #kaosangkatan #jaketalmamater #sablonbandung',
      callToAction: 'Konsultasi & minta sampel kain gratis, klik link di bio atau WhatsApp admin!',
      soundTrend: pick(['Trending Sound Aesthetic Vol. 12', 'Original Audio Armey Workshop', 'Sound Viral Money - DJ Remix']),
      instagramMediaId: isPublished ? `1789${randInt(100000000, 999999999)}` : undefined,
      lastSyncedAt: isPublished ? isoAt(addDays(TODAY, -randInt(0, 2)), 6, 0) : undefined,
      metrics: isPublished ? {
        views,
        likes: Math.round(views * (0.05 + Math.random() * 0.08)),
        comments: Math.round(views * 0.004),
        shares: Math.round(views * 0.011),
        saves: Math.round(views * 0.02),
        leadsWa: randInt(4, 62),
      } : undefined,
      ownerRating: isPublished ? randInt(3, 5) : undefined,
      ownerNotes: isPublished ? pick(['Engagement bagus, lanjutkan format BTS.', 'Perlu perbaiki hook 3 detik pertama.', 'Leads WA tinggi, pertahankan CTA.']) : undefined,
      evaluatedAt: isPublished ? isoAt(addDays(TODAY, -randInt(0, 10)), 17, 0) : undefined,
      createdAt: isoAt(addDays(TODAY, -randInt(5, 70)), 10, 0),
    };
  });
}

// ---------------------------------------------------------------------------
// PROPOSAL SPONSORSHIP
// ---------------------------------------------------------------------------
export function buildSponsorship() {
  const seeds = [
    ['Raka Pratama', 'BEM Universitas Muhammadiyah Cirebon', 'Musyawarah Besar BEM UMC 2026', '500 - 800 Orang'],
    ['Dinda Ayu', 'OSIS SMA Negeri 1 Cirebon', 'Pentas Seni & Class Meeting 2026', '900 - 1.200 Orang'],
    ['Fikri Haikal', 'Komunitas Gowes Cirebon Bersepeda', 'Cirebon Fun Bike Fest 2026', '1.000 - 1.500 Orang'],
    ['Nadia Safira', 'HIMA IAIN Syekh Nurjati', 'Seminar Nasional Ekonomi Syariah', '250 - 400 Orang'],
    ['Yoga Saputra', 'UKM Futsal UGJ', 'Turnamen Futsal Antar Kampus Se-Jabar', '600 - 900 Orang'],
    ['Aulia Rahma', 'Karang Taruna Kedawung', 'Festival Budaya & UMKM Desa', '400 - 700 Orang'],
    ['Bagas Wibowo', 'Komunitas Lari Babakan', 'Babakan Half Marathon 2026', '1.200 - 2.000 Orang'],
    ['Citra Lestari', 'Yayasan Darul Hikmah', 'Wisuda Tahfidz & Haflah Akhirussanah', '700 - 1.000 Orang'],
    ['Reza Maulana', 'Aliansi Jurnalis Independen Cirebon', 'Diskusi Publik & Anugerah Jurnalistik', '150 - 300 Orang'],
    ['Sinta Dewi', 'MAN 2 Kota Cirebon', 'Pekan Olahraga & Seni Madrasah', '800 - 1.100 Orang'],
    ['Ilham Fauzi', 'PT Sinar Jaya Abadi', 'Family Gathering & CSR Karyawan', '300 - 500 Orang'],
    ['Melati Putri', 'Paguyuban Seni Tari Sekar Arum', 'Festival Tari Tradisional Cirebon', '350 - 600 Orang'],
  ];
  const statuses = ['PENDING', 'REVIEWING', 'APPROVED', 'REJECTED', 'CONVERTED'];
  return seeds.map(([pic, institution, event, audience], i) => {
    const status = i < 4 ? statuses[i] : statuses[(i + 2) % statuses.length];
    return {
      id: `spo-${String(i + 1).padStart(3, '0')}`,
      createdAt: isoAt(addDays(TODAY, -randInt(1, 60)), 10, 15),
      picName: pic,
      picWhatsapp: formatPhone(i + 50),
      institution,
      eventName: event,
      eventDateLocation: `${addDays(TODAY, randInt(10, 90))} • ${pick(['Gedung Kesenian Cirebon', 'Aula Kampus UMC', 'Lapangan Bima Cirebon', 'Alun-Alun Kejaksan', 'GOR Bima Cirebon'])}`,
      estimatedAudience: audience,
      sponsorshipType: pick(['Jersey Panitia + Backdrop', 'Kaos Event + Booth Produk', 'Merchandise Lanyard & Totebag', 'Official Apparel Partner']),
      planPanitia: pick(['Ya, 40 - 100 Pcs (Kaos / PDH / Polo)', 'Ya, 100 - 300 Pcs (Kaos Event)', 'Belum, masih negosiasi internal']),
      planMerchandise: pick(['Ya, 100 - 300 Pcs (Lanyard / Totebag)', 'Ya, 200 - 500 Pcs (Pouch & Topi)', 'Tidak ada merchandise']),
      proposalLink: 'https://drive.google.com/file/d/1armey-sponsorship-dummy/view',
      benefitNotes: pick(['Logo ARMEY di backdrop utama & jersey panitia', 'Booth expo + logo media partner', 'Logo di 500 kaos peserta + reel kolaborasi']),
      status,
      meetingType: status === 'PENDING' ? 'TBD' : pick(['OFFLINE', 'ONLINE']),
      meetingDate: status === 'PENDING' ? undefined : addDays(TODAY, randInt(1, 14)),
      approvalNotes: status === 'APPROVED' || status === 'CONVERTED' ? 'Disetujui dengan skema barter produksi 120 pcs kaos event.' : undefined,
      rejectionReason: status === 'REJECTED' ? 'Nilai benefit tidak sebanding dengan nilai produksi yang diminta.' : undefined,
      handledBy: status === 'PENDING' ? undefined : pick(['Sandi Pamungkas S.I.Kom', 'Rapi Adriansyah, S.Sos']),
      handledAt: status === 'PENDING' ? undefined : isoAt(addDays(TODAY, -randInt(0, 5)), 14, 0),
    };
  });
}

// ---------------------------------------------------------------------------
// CHAT ANTAR DIVISI & HT TRANSMISSION
// ---------------------------------------------------------------------------
export function buildChatAndHt(officials) {
  const people = [
    ['owner', 'Ardiansyah Saputra, S.E (Direktur Utama)'],
    ['admin', 'Dinda Andani, SE'],
    ['produksi', 'Muhammad Lutfhi Fauzan'],
    ['desain', 'Fariz Arsy'],
    ['purchasing', 'Faisal Akbar'],
    ['marketing', 'Sandi Pamungkas S.I.Kom'],
    ['content', 'Mufti Ali Alqorni'],
    ['jahit', 'Siti Rohmah'],
  ];
  const channels = ['all', 'production', 'marketing_design', 'finance_hrd'];
  const texts = [
    'Selamat pagi tim, antrean jahit hari ini prioritas SPK almamater UMC ya.',
    'Stok kain drill American tinggal 12 kg, mohon segera restock purchasing.',
    'Mockup desain PDH Dinas Perhubungan sudah saya kirim, mohon dicek klien.',
    'DP order kampus sudah masuk BCA, lanjut ke antrean desain.',
    'Hasil cutting SPK 014 sudah selesai, siap diserahkan ke meja sablon.',
    'Bordir komputer lengan kanan agak miring, tolong cek ulang settingan mesin.',
    'Pelunasan dari OSIS SMAN 1 sudah diverifikasi, paket boleh diserahkan ekspedisi.',
    'Resi J&T Cargo SPK 021 sudah diinput, klien minta diinfokan via WhatsApp.',
    'Reminder: setoran borongan sabtuan ditutup hari Sabtu jam 15.00.',
    'Konten BTS cutting hari ini sudah selesai shooting, lanjut editing malam.',
    'Meeting evaluasi produksi mingguan jadi jam 16.30 di ruang rapat workshop.',
    'Mohon update harga bahan taslan terbaru untuk penawaran PDL bulan depan.',
    'Klien minta tambahan 12 pcs kaos ukuran 3XL, masuk revisi SPK ya.',
    'Absensi tim finishing hari ini lengkap, produksi bisa lanjut QC akhir.',
    'Sampel bordir logo BEM sudah siap, silakan diambil marketing untuk dikirim.',
    'Laporan kas kecil minggu ini sudah saya rekap, selisih Rp 0. Aman.',
    'Pak Engkas izin cek mesin obras yang bunyi kasar, teknisi datang siang ini.',
    'Order retail ready stock 18 pcs sudah dibayar via QRIS, catat ke buku kas.',
    'Tim desain tolong siapkan alternatif warna maroon untuk revisi klien kampus.',
    'Target pengiriman minggu ini 8 SPK, mohon koordinasi packing tambahan.',
    'Sudah saya kirim invoice pelunasan ke email klien PT Sinar Jaya.',
    'Jadwal kunjungan canvassing besok: SMAN 1 Sumber dan MAN 1 Brebes.',
    'Kain fleece 320gsm datang 40 rol, gudang sudah update stok masuk.',
    'Hati-hati pemotongan bahan taslan, motif harus searah semua.',
    'Konfirmasi: SPK 033 sudah ACC desain oleh klien, lanjut purchasing.',
    'Tim marketing, ada 3 leads baru dari Instagram masuk ke WA blast.',
    'Rekap upah borongan periode 12 Desember sudah siap dicairkan owner.',
    'Kualitas sablon plastisol kaos angkatan sudah sesuai sampel, lanjut produksi.',
    'Ada kendala kecil di mesin bordir head 3, sudah dipanggil teknisi.',
    'Selamat siang, stok rib kerah warna navy habis, alternatif hitam?',
    'Packing SPK 040 selesai, menunggu pickup ekspedisi sore ini.',
    'Buku kas hari ini sudah balance, saldo BCA Rp 74.500.000.',
  ];
  const chatMessages = texts.map((text, i) => {
    const [role, name] = people[i % people.length];
    const created = Date.now() - (texts.length - i) * 47 * 60000;
    const dt = new Date(created);
    const timestamp = `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
    return {
      id: `msg-${created}-${i}`,
      channel: channels[i % channels.length],
      senderRole: role,
      senderName: name,
      text,
      spkMention: i % 5 === 0 ? `SPK-202612-${String((i % 20) + 1).padStart(3, '0')}-NKTE` : undefined,
      timestamp,
      reactions: i % 6 === 0 ? { '👍': [people[(i + 1) % people.length][1]], '🔥': [people[(i + 3) % people.length][1]] } : undefined,
      createdAt: created,
    };
  });

  const htTransmissions = Array.from({ length: 14 }, (_, i) => {
    const [role, name] = people[i % people.length];
    const created = Date.now() - (14 - i) * 93 * 60000;
    const dt = new Date(created);
    return {
      id: `ht-${created}-${i}`,
      senderRole: role,
      senderName: name,
      channelId: i % 3 === 0 ? 'all' : i % 3 === 1 ? 'production' : 'finance_hrd',
      channelName: i % 3 === 0 ? 'Saluran Umum' : i % 3 === 1 ? 'Produksi & Workshop' : 'Keuangan & HRD',
      timestamp: `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`,
      durationSeconds: randInt(4, 24),
      transcriptText: pick([
        'Pak, antrean jahit SPK almamater mohon didahulukan karena deadline minggu ini.',
        'Bu, pelunasan dari klien kampus sudah masuk, mohon dicek mutasi BCA.',
        'Tim, stok benang obras habis, tolong purchasing belikan hari ini.',
        'Mockup desain sudah saya revisi, mohon diteruskan ke klien ya.',
        'Hasil QC packing SPK 038 sudah lolos, siap diserahkan ekspedisi.',
        'Pak Engkas, cutting kain drill untuk SPK 041 sudah siap di meja.',
        'Rekap upah borongan sabtu ini tolong dikirim ke admin keuangan.',
        'Konten BTS sablon sudah tayang, engagement-nya bagus.',
      ]),
      createdAt: created,
    };
  });

  const presence = {};
  people.forEach(([role, name], i) => {
    presence[role] = {
      role,
      lastSeen: Date.now() - (i < 5 ? randInt(1, 12) : randInt(30, 300)) * 60000,
      employeeName: name,
      isOnline: i < 5,
    };
  });

  return { chatMessages, htTransmissions, presence };
}

// ---------------------------------------------------------------------------
// ASET TETAP & UTANG VENDOR
// ---------------------------------------------------------------------------
export function buildFixedAssets() {
  const seeds = [
    ['Mesin Jahit Juki DDL-8700', 'MESIN', 4800000, 60],
    ['Mesin Jahit Juki DDL-8100', 'MESIN', 3900000, 60],
    ['Mesin Obras Pegasus 4 Benang', 'MESIN', 8500000, 72],
    ['Mesin Potong Kain KM Cutting', 'MESIN', 6200000, 60],
    ['Mesin Bordir Komputer 8 Head', 'MESIN', 68500000, 96],
    ['Mesin Press Sublim 60x90', 'MESIN', 12500000, 60],
    ['Printer DTF A3+', 'ELEKTRONIK', 9800000, 36],
    ['Laptop Adm Keuangan Lenovo ThinkPad', 'ELEKTRONIK', 11500000, 36],
    ['Komputer Desain iMac Mini', 'ELEKTRONIK', 18500000, 48],
    ['Motor Operasional Honda Vario 160', 'KENDARAAN', 28500000, 60],
    ['Mobil Pickup L300 Operasional', 'KENDARAAN', 165000000, 96],
    ['AC Workshop 2 PK', 'ELEKTRONIK', 5400000, 48],
    ['Genset Silent 10 kVA', 'MESIN', 22500000, 84],
    ['Meja Cutting Besar 3x1.5m', 'PERALATAN', 4700000, 60],
  ];
  return seeds.map(([name, category, cost, life], i) => ({
    id: `fa-${String(i + 1).padStart(3, '0')}`,
    name,
    category,
    acquisitionDate: addDays(TODAY, -randInt(120, 1100)),
    acquisitionCost: cost,
    usefulLifeMonths: life,
    salvageValue: roundTo(cost * 0.08, 10000),
    notes: pick(['Kondisi baik, rutin diservis tiap 3 bulan.', 'Aset operasional utama workshop.', 'Pernah perbaikan ringan tahun lalu.', 'Baru dibeli untuk ekspansi produksi.']),
  }));
}

export function buildVendorPayables() {
  const vendors = [
    ['Toko Kain Majalaya Jaya', 'Bahan Baku Kain', 12500000],
    ['CV Tekstil Cigondewah', 'Bahan Baku Kain', 18750000],
    ['PT Aksesoris Garment Nusantara', 'Aksesoris & Kancing', 4250000],
    ['Toko Benang Sinar Mas', 'Benang & Rib', 3100000],
    ['CV Sumber Kain Plered', 'Bahan Baku Kain', 9600000],
    ['Percetakan Offset Cirebon Jaya', 'Cetak Percetakan', 2750000],
    ['Bengkel Mesin Jahit Sumber Teknik', 'Servis Mesin Pabrik', 1850000],
    ['Ekspedisi J&T Cargo Cirebon', 'Ongkos Kirim Kargo', 3400000],
    ['Toko Kancing 88 Cirebon', 'Kancing & Resleting', 1650000],
    ['PT Tinta Sablon Warna Prima', 'Tinta & Bahan Sablon', 5800000],
    ['Toko Plastik Kemas Mandiri', 'Packaging & Lakban', 1250000],
    ['PT Listrik Mandiri Sejahtera', 'Listrik Workshop', 2350000],
    ['Koperasi Karyawan ARMEY', 'Konsumsi & Lembur', 940000],
    ['PT Tekstil Nusantara Bandung', 'Bahan Baku Kain', 22400000],
  ];
  return vendors.map(([vendorName, category, base], i) => {
    const amount = base + randInt(0, 25) * 50000;
    const paidRatio = i % 4 === 0 ? 0 : i % 3 === 0 ? 0.45 : 1;
    const paidAmount = roundTo(amount * paidRatio, 1000);
    const status = paidAmount === 0 ? 'UNPAID' : paidAmount >= amount ? 'PAID' : 'PARTIAL';
    const date = addDays(TODAY, -randInt(3, 45));
    return {
      id: `vp-${String(i + 1).padStart(3, '0')}`,
      vendorName,
      category,
      invoiceNumber: `INV/${vendorName.split(' ').map((w) => w[0]).join('').slice(0, 3).toUpperCase()}/${addDays(date, 0).replace(/-/g, '').slice(2)}/${String(i + 1).padStart(3, '0')}`,
      date,
      dueDate: addDays(date, randInt(7, 30)),
      amount,
      paidAmount,
      status,
      notes: status === 'PAID' ? 'Lunas, bukti transfer tersimpan di arsip keuangan.' : status === 'PARTIAL' ? 'Dibayar sebagian, sisa menunggu termin berikutnya.' : 'Belum dibayar, masuk prioritas utang jatuh tempo.',
    };
  });
}

// ---------------------------------------------------------------------------
// RADAR LOKASI LAPANGAN
// ---------------------------------------------------------------------------
export function buildFieldLocations(officials) {
  const emps = officials.filter((e) => e.status !== 'NONAKTIF');
  const activities = [
    ['marketing', 'Kunjungan canvassing SMAN 1 Sumber', -6.902, 108.485],
    ['marketing', 'Kunjungan BEM Universitas Kuningan', -6.975, 108.483],
    ['purchasing', 'Belanja kain di Toko Majalaya', -7.029, 107.957],
    ['purchasing', 'Ambil aksesoris di Pasar Baru Bandung', -6.917, 107.604],
    ['admin', 'Setor tunai ke Bank BCA Cirebon', -6.706, 108.557],
    ['produksi', 'Antar sample ke klien PT Sinar Jaya', -6.741, 108.552],
    ['owner', 'Meeting klien instansi di Dinas Perhubungan', -6.732, 108.566],
    ['content', 'Shooting konten di Cafe Kopi Senja', -6.728, 108.548],
    ['marketing', 'Survei lokasi event Fun Bike Ciremai', -6.857, 108.487],
    ['produksi', 'Ambil bahan bordir di vendor Cigondewah', -6.943, 107.585],
    ['admin', 'Kunjungan bank untuk verifikasi pelunasan', -6.712, 108.561],
    ['marketing', 'Presentasi penawaran seragam MAN 1 Brebes', -6.872, 109.045],
  ];
  return activities.map(([division, label, lat, lng], i) => {
    const emp = emps.find((e) => e.division === division) || emps[i % emps.length];
    return {
      id: `loc-${emp.id}-${i}`,
      employeeId: emp.id,
      employeeName: emp.fullName,
      division: emp.division,
      position: emp.position,
      latitude: lat + (Math.random() - 0.5) * 0.004,
      longitude: lng + (Math.random() - 0.5) * 0.004,
      accuracy: randInt(15, 90),
      addressApprox: label,
      activityLabel: label,
      timestamp: isoAt(addDays(TODAY, -randInt(0, 5)), randInt(8, 16), randInt(0, 59)),
      updatedAt: Date.now() - randInt(1, 48) * 3600000,
      isInsideWorkshop: false,
      hasLivePing: i < 4,
    };
  });
}
