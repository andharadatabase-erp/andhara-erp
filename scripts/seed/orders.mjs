/**
 * Builder pesanan (SPK), pembayaran bertahap, dan transaksi pemasukan.
 */
import {
  CUSTOMERS,
  PRODUCTS,
  COLORS,
  SLEEVE,
  COURIERS,
  STAGE_ORDER,
  STAGE_LABEL,
  STAGE_PLAN,
  CATALOG_IMAGES,
  SIZE_SURCHARGE,
  INCOME_CATEGORIES,
  TODAY,
  addDays,
  fmtStamp,
  isoAt,
  diffDays,
  formatPhone,
  randInt,
  pick,
  chance,
  pickMany,
  roundTo,
} from './dataset.mjs';

const SUFFIX = ['NKTE', 'ARMY', 'CRBN', 'JABR', 'WRKS', 'KONV', 'TRND', 'PRMA', 'GLNG', 'SRGR'];

export const STAGE_NOTICE = {
  WAITING_DP: 'Menunggu pembayaran DP 50% dari konsumen sebelum desain dimulai.',
  WAITING_DESIGN: 'Tim Desain sedang menyiapkan mockup & layout sablon/bordir.',
  WAITING_APPROVAL: 'Mockup desain telah dikirim ke konsumen, menunggu ACC revisi.',
  WAITING_PURCHASING: '✅ SPK & Desain telah di-ACC resmi. Pesanan masuk antrean Tim Purchasing & Bahan.',
  CUTTING: '✂️ Bahan kain siap dihamparkan dan dipotong di Meja Cutting Workshop.',
  APPLICATION: '🎨 Proses cetak grafis sablon / bordir pakaian sedang dikerjakan.',
  SEWING: '🧵 Pengerjaan jahit rakit potongan pakaian sedang berlangsung.',
  QC_PACKING: '🔍 Quality control & packaging akhir produk.',
  WAITING_FINAL_PAYMENT: 'Pesanan selesai produksi, menunggu pelunasan sisa tagihan sebelum dikirim.',
  WAITING_SHIPPING: '✅ Lunas. Paket siap diserahkan ke ekspedisi & input nomor resi.',
  COMPLETED: '🎉 Pesanan telah selesai, diterima konsumen, dan masuk arsip produksi.',
};

function buildSizes(totalQty) {
  const chosen = pickMany(['S', 'M', 'L', 'XL', 'XXL', '3XL'], randInt(3, 5));
  const weights = chosen.map(() => randInt(1, 10));
  const sumW = weights.reduce((a, b) => a + b, 0);
  let remaining = totalQty;
  const out = [];
  chosen.forEach((size, idx) => {
    const q =
      idx === chosen.length - 1
        ? remaining
        : Math.max(1, Math.floor((totalQty * weights[idx]) / sumW));
    if (q <= 0) return;
    remaining -= q;
    out.push({ size, qty: q, surcharge: SIZE_SURCHARGE[size] || 0 });
  });
  if (remaining > 0 && out.length > 0) out[out.length - 1].qty += remaining;
  return out;
}

function qtyForProduct(product) {
  if (/Almamater|Jas /.test(product.name)) return pick([150, 220, 300, 480, 620, 900, 1200, 2331]);
  if (/PDH|PDL|Rompi|Seragam/.test(product.name)) return randInt(24, 160);
  return randInt(36, 420);
}

function orderAgeDays(stage) {
  switch (stage) {
    case 'COMPLETED':
      return randInt(24, 128);
    case 'WAITING_SHIPPING':
      return randInt(3, 9);
    case 'WAITING_FINAL_PAYMENT':
      return randInt(8, 20);
    case 'QC_PACKING':
      return randInt(6, 14);
    case 'SEWING':
      return randInt(5, 12);
    case 'APPLICATION':
      return randInt(4, 11);
    case 'CUTTING':
      return randInt(4, 10);
    case 'WAITING_PURCHASING':
      return randInt(3, 9);
    case 'WAITING_APPROVAL':
      return randInt(2, 8);
    case 'WAITING_DESIGN':
      return randInt(1, 6);
    default:
      return randInt(0, 21);
  }
}

function buildDesignPlacements() {
  const appType = pick(['Bordir Komputer', 'Sablon DTF', 'Sablon Plastisol', 'Print Pres Sublim']);
  const chestLeft = {
    enabled: true,
    type: appType,
    description: 'Logo instansi dada kiri, tinggi 8 cm, 3 warna',
    fileName: 'logo-dada-kiri.png',
  };
  const back = chance(0.75)
    ? {
        enabled: true,
        type: appType,
        description: 'Tulisan nama angkatan belakang, tinggi 12 cm',
        fileName: 'desain-belakang.png',
      }
    : undefined;
  const sleeveRight = chance(0.45)
    ? { enabled: true, type: appType, description: 'Logo lengan kanan 6 cm', fileName: 'logo-lengan.png' }
    : undefined;
  return { chestLeft, back, sleeveRight };
}

function buildMemberRoster(customer, qty) {
  const rows = Math.min(24, Math.max(8, Math.round(qty / 12)));
  const firstNames = ['Ahmad', 'Muhammad', 'Rizky', 'Dimas', 'Bagas', 'Fajar', 'Naufal', 'Ilham', 'Aditya', 'Reza', 'Salsabila', 'Nadia', 'Intan', 'Ayu', 'Dinda', 'Putri', 'Rina', 'Lestari'];
  const lastNames = ['Pratama', 'Ramadhan', 'Saputra', 'Nugroho', 'Fauzi', 'Hidayat', 'Permana', 'Wijaya', 'Anggraini', 'Maharani', 'Lestari', 'Safitri'];
  return Array.from({ length: rows }, (_, i) => ({
    no: i + 1,
    nama: `${firstNames[i % firstNames.length]} ${lastNames[i % lastNames.length]}`,
    ukuran: pick(['S', 'M', 'L', 'XL', 'XXL']),
    jabatan: pick(['Anggota', 'Ketua Divisi', 'Sekretaris', 'Bendahara', 'Koordinator']),
    nim: `${2023 + (i % 3)}${String(1000 + i)}`,
    gender: chance(0.55) ? 'L' : 'P',
    sleeveLength: 'Pendek',
    catatan: i === 0 ? 'Ukuran khusus (postur tinggi)' : '',
  }));
}

export function buildOrders(officials) {
  const orders = [];
  const paymentTransactions = [];

  const salesEmps = officials.filter((e) => /marketing|sales/i.test(`${e.division} ${e.position || ''}`));

  STAGE_PLAN.forEach((stage, i) => {
    const stageIdx = STAGE_ORDER.indexOf(stage);
    const customer = CUSTOMERS[i % CUSTOMERS.length];
    const primary = PRODUCTS[i % PRODUCTS.length];
    // Pastikan ada pesanan masuk "Hari Ini" agar widget dashboard terisi.
    const age = stage === 'WAITING_DP' && i < 3 ? 0 : orderAgeDays(stage);
    const orderDate = addDays(TODAY, -age);
    const OVERDUE_INDEXES = [23, 30, 41, 47];
    const isOverdueOrder = OVERDUE_INDEXES.includes(i);
    const deadline = isOverdueOrder
      ? addDays(TODAY, -randInt(1, 4))
      : addDays(orderDate, randInt(14, 25));
    const orderId = `ord-${1797000000000 + i * 9137}`;
    const ym = orderDate.slice(0, 4) + orderDate.slice(5, 7);
    const spkNumber = `SPK-${ym}-${String(i + 1).padStart(3, '0')}-${SUFFIX[i % SUFFIX.length]}`;
    const quotationNumber = `QTO-${ym}-${String(i + 1).padStart(3, '0')}-${SUFFIX[(i + 3) % SUFFIX.length]}`;

    const specs = [{ product: primary, qty: qtyForProduct(primary) }];
    if (chance(0.25)) {
      const secondary = PRODUCTS[(i + 5) % PRODUCTS.length];
      specs.push({ product: secondary, qty: randInt(18, 60) });
    }

    const items = specs.map((spec, idx) => {
      const sizes = buildSizes(spec.qty);
      const total = sizes.reduce((s, z) => s + z.qty * (spec.product.price + (z.surcharge || 0)), 0);
      return {
        id: `item-${orderId}-${idx + 1}`,
        productType: spec.product.name,
        fabricType: spec.product.fabric,
        fabricColor: pick(COLORS),
        sleeveType: /Kaos|Polo|Jersey|Hoodie/i.test(spec.product.name) ? 'SHORT' : pick(SLEEVE),
        applicationType: spec.product.app,
        quantity: spec.qty,
        totalQty: spec.qty,
        unitPrice: spec.product.price,
        basePricePerPcs: spec.product.price,
        moqSurchargePerPcs: 0,
        totalPrice: total,
        subtotal: total,
        sizes,
        cuttingType: spec.product.cutting,
        buttonType: spec.product.button,
        accessories: chance(0.5) ? ['Label Woven', 'Hangtag'] : [],
        designPlacements: buildDesignPlacements(),
      };
    });

    const totalQty = items.reduce((s, it) => s + it.totalQty, 0);
    const totalPrice = items.reduce((s, it) => s + it.totalPrice, 0);

    // ---------------- Pembayaran bertahap ----------------
    const payments = [];
    if (stageIdx >= 1) {
      const dpType = chance(0.5) ? 0.5 : 0.6;
      const dp1 = roundTo(totalPrice * dpType, 1000);
      const dpDate = addDays(orderDate, 1);
      payments.push({
        id: `tx-dp-${orderId}-1`,
        type: 'DP_AWAL',
        title: `DP Awal ${Math.round(dpType * 100)}%`,
        amount: dp1,
        date: dpDate,
        method: pick(['BCA', 'MANDIRI', 'QRIS']),
        operatorName: 'Dinda Andani, SE (Admin & Keuangan)',
        notes: 'Transfer DP awal via mobile banking, bukti valid.',
        createdAt: isoAt(dpDate, 10, 15),
      });

      if (stageIdx >= 5 && stageIdx <= 8 && chance(0.35)) {
        const dp2 = roundTo(totalPrice * 0.2, 1000);
        const dp2Raw = addDays(orderDate, randInt(5, 8));
        const dp2Date = dp2Raw > TODAY ? TODAY : dp2Raw;
        payments.push({
          id: `tx-dp2-${orderId}-2`,
          type: 'DP_LANJUTAN',
          title: 'DP Kedua 20%',
          amount: dp2,
          date: dp2Date,
          method: pick(['BCA', 'MANDIRI']),
          operatorName: 'Dinda Andani, SE (Admin & Keuangan)',
          notes: 'Tambahan DP untuk pembelian bahan tambahan.',
          createdAt: isoAt(dp2Date, 13, 40),
        });
      }

      if (stageIdx >= 9) {
        const paid = payments.reduce((s, p) => s + p.amount, 0);
        const rest = Math.max(0, totalPrice - paid);
        const pelDate = addDays(orderDate, Math.max(2, age - randInt(1, 3)));
        payments.push({
          id: `tx-pel-${orderId}-3`,
          type: 'PELUNASAN',
          title: 'Pelunasan Sisa Tagihan',
          amount: rest,
          date: pelDate,
          method: pick(['BCA', 'MANDIRI', 'QRIS']),
          operatorName: 'Dinda Andani, SE (Admin & Keuangan)',
          notes: 'Pelunasan diverifikasi dari mutasi rekening perusahaan.',
          createdAt: isoAt(pelDate, 14, 5),
        });
      }
    }

    const dpPaid = payments.reduce((s, p) => s + p.amount, 0);
    const hasPelunasan = payments.some((p) => p.type === 'PELUNASAN');
    const paymentStatus = hasPelunasan ? 'PAID' : dpPaid > 0 ? 'DP_PAID' : 'UNPAID';
    const remainingAmount = hasPelunasan ? 0 : Math.max(0, totalPrice - dpPaid);

    // ---------------- Linimasa tahapan & foto bukti ----------------
    const spacing = stageIdx > 0 ? Math.max(1, Math.floor(age / stageIdx)) : 1;
    const stageTimestamps = {};
    for (let k = 0; k <= stageIdx; k++) {
      const stDate = addDays(orderDate, Math.min(k * spacing, Math.max(0, age)));
      stageTimestamps[STAGE_ORDER[k]] = fmtStamp(stDate, 8 + (k % 9), (k * 7 + 5) % 60);
    }

    const progressPhotos = [];
    for (let k = 4; k <= stageIdx; k++) {
      const stDate = addDays(orderDate, Math.min(k * spacing, Math.max(0, age)));
      const photoUrl = CATALOG_IMAGES[(i + k) % CATALOG_IMAGES.length];
      progressPhotos.push({
        id: `ph-${orderId}-${k}`,
        stage: STAGE_ORDER[k],
        stageLabel: STAGE_LABEL[STAGE_ORDER[k]],
        stageName: STAGE_LABEL[STAGE_ORDER[k]],
        photoUrl,
        url: photoUrl,
        caption: `Dokumentasi ${STAGE_LABEL[STAGE_ORDER[k]]} SPK ${spkNumber}`,
        timestamp: isoAt(stDate, 11, (k * 11) % 60),
        operatorName: pick(officials.filter((e) => ['produksi', 'jahit', 'finishing', 'potong', 'sablon'].includes(e.division))).fullName,
        uploadedBy: 'Kepala Produksi',
      });
    }

    const mockupUrl = CATALOG_IMAGES[i % CATALOG_IMAGES.length];
    const designStatus =
      stageIdx <= 1 ? 'DRAFT' : stage === 'WAITING_APPROVAL' ? 'WAITING_APPROVAL' : 'APPROVED';
    const spkApprovalStatus = stageIdx >= 3 ? 'APPROVED' : stage === 'WAITING_APPROVAL' ? 'PENDING' : undefined;

    const isShipped = stageIdx >= 9;
    const courier = isShipped ? pick(COURIERS) : undefined;
    const trackingNumber = isShipped ? `${pick(['JP', 'JNE', 'SC', 'JC'])}${randInt(1000000000, 9999999999)}` : undefined;

    const order = {
      id: orderId,
      spkNumber,
      quotationNumber,
      customerName: customer.pic,
      customerPhone: formatPhone(i),
      customerEmail: `${customer.pic.toLowerCase().replace(/[^a-z]/g, '')}.${i}@gmail.com`,
      organization: customer.org,
      productType: items.map((it) => it.productType).join(' + '),
      fabricType: items[0].fabricType,
      fabricColor: items[0].fabricColor,
      sleeveType: items[0].sleeveType,
      applicationType: items[0].applicationType,
      sizes: items[0].sizes,
      totalQty,
      basePricePerPcs: items[0].basePricePerPcs,
      moqSurchargePerPcs: 0,
      totalPrice,
      dpAmount: dpPaid,
      remainingAmount,
      paymentStatus,
      payments,
      productionStatus: stage,
      designStatus,
      mockupUrl,
      deadline,
      courier,
      trackingNumber,
      shippingTrackingNumber: trackingNumber,
      notes: chance(0.4) ? pick([
        'Mohon packing rapi per ukuran, diberi label nama penerima.',
        'Konsumen minta tambahan kantong dalam pada semua item.',
        'Warna kain jangan belang, mohon cek lot kain saat potong.',
        'Pengiriman dijadwalkan setelah pelunasan diterima.',
      ]) : undefined,
      currentDepartmentNotice: STAGE_NOTICE[stage],
      progressPhotos,
      productionPhotos: progressPhotos,
      orderDate,
      salesPerson: salesEmps.length
        ? `${pick(salesEmps).fullName} (Marketing)`
        : 'Tim Marketing & Sales',
      accessories: items[0].accessories,
      cuttingType: items[0].cuttingType,
      buttonType: items[0].buttonType,
      orderSource: pick(['WhatsApp', 'Instagram', 'Canvassing Marketing', 'Website', 'Walk-in Workshop']),
      designReferenceType: 'FIXED_DESIGN',
      shippingPaymentMethod: pick(['NON_COD', 'NON_COD', 'COD', 'FREE_SHIPPING']),
      shippingCourier: courier,
      destinationRegion: customer.city,
      destinationAddress: `${customer.org}, Jl. ${pick(['Siliwangi', 'Kuningan', 'Pemuda', 'Ahmad Yani', 'Tuparev', 'Gunung Jati'])} No. ${randInt(1, 180)}, ${customer.city}, Jawa Barat`,
      customerAddress: `${customer.org}, ${customer.city}, Jawa Barat`,
      estimatedWeightKg: Math.max(1, Math.round(totalQty * 0.28)),
      shippingCost: isShipped ? roundTo(randInt(35000, 320000), 1000) : 0,
      designPlacements: items[0].designPlacements,
      memberRoster: chance(0.5) ? buildMemberRoster(customer, totalQty) : undefined,
      stageTimestamps,
      spkApprovalStatus,
      spkApprovedAt: spkApprovalStatus === 'APPROVED' ? isoAt(addDays(orderDate, 2), 9, 30) : undefined,
      spkApprovedBy: spkApprovalStatus === 'APPROVED' ? customer.pic : undefined,
      items,
      productionPriority: chance(0.2) ? 'URGENT' : chance(0.35) ? 'HIGH' : 'NORMAL',
      isHold: false,
      executionOrder: i + 1,
      productionDelay: isOverdueOrder
        ? {
            id: `delay-${orderId}`,
            hasDelay: true,
            department: STAGE_LABEL[stage],
            reasonCategory: pick(['Keterlambatan bahan', 'Antrean mesin bordir', 'Revisi desain klien', 'Kekurangan tenaga jahit']),
            originalDeadline: addDays(deadline, -3),
            revisedDeadline: deadline,
            notes: 'Produksi melewati target awal, koordinasi ulang dengan klien via WhatsApp.',
            reportedAt: isoAt(addDays(TODAY, -1), 10, 0),
            stage,
            issueCategory: 'PRODUCTION_DELAY',
            description: 'Antrean produksi padat menjelang akhir tahun, prioritas disesuaikan.',
            impactDays: randInt(2, 6),
            reportedBy: 'Muhammad Lutfhi Fauzan (Kepala Produksi)',
            resolutionStatus: 'OPEN',
          }
        : undefined,
      purchasedMaterialsSummary: stageIdx >= 4 ? `${items[0].fabricType} ${Math.round(totalQty * 0.35)} kg, benang & aksesoris lengkap` : undefined,
      cuttingUsageSummary: stageIdx >= 5 ? `Pemakaian kain ${Math.round(totalQty * 0.33)} kg, sisa roll dikembalikan ke gudang` : undefined,
    };

    orders.push(order);

    // ---------------- Transaksi pemasukan dari tiap pembayaran ----------------
    payments.forEach((p) => {
      const category =
        p.type === 'PELUNASAN'
          ? INCOME_CATEGORIES.PELUNASAN
          : p.type === 'DP_LANJUTAN'
            ? INCOME_CATEGORIES.DP_LANJUTAN
            : INCOME_CATEGORIES.DP_AWAL;
      paymentTransactions.push({
        id: p.id,
        date: p.date,
        type: 'INCOME',
        category,
        amount: p.amount,
        description: `${category}: ${spkNumber} - ${customer.pic} (${customer.org})`,
        bankAccount: p.method === 'MANDIRI' ? 'MANDIRI' : p.method === 'QRIS' ? 'BCA' : 'BCA',
        orderId,
        spkNumber,
        operatorRole: 'admin',
        operatorName: 'Dinda Andani, SE (Admin & Keuangan)',
        createdAt: p.createdAt,
      });
    });
  });

  return { orders, paymentTransactions };
}
