/**
 * Builder operasional: stok gudang, pengeluaran kas, presensi, permintaan HRD,
 * dan lantai produksi (meja kerja, alokasi SPK, upah borongan).
 */
import {
  TODAY,
  addDays,
  fmtDate,
  isoAt,
  randInt,
  pick,
  chance,
  roundTo,
  shuffle,
  pickMany,
  SUPPLIERS,
  EXPENSE_CATEGORIES,
  CATALOG_IMAGES,
} from './dataset.mjs';

// ---------------------------------------------------------------------------
// STOK GUDANG / INVENTORY
// ---------------------------------------------------------------------------
const FABRIC_ITEMS = [
  ['Cotton Combed 30s', 'Kg', 118000], ['Cotton Combed 24s', 'Kg', 122000],
  ['Cotton Combed 20s', 'Kg', 128000], ['Lacoste Cotton Pique', 'Kg', 145000],
  ['Drill American', 'Kg', 96000], ['Taslan Anti Air', 'Kg', 88000],
  ['Fleece Cotton 280gsm', 'Kg', 132000], ['Dryfit Milano', 'Kg', 78000],
  ['Baby Terry', 'Kg', 105000], ['Cotton Twill', 'Kg', 99000],
  ['Rib Combed 2x2', 'Kg', 92000], ['Jacquard Knit', 'Kg', 112000],
  ['Linen Premium', 'Kg', 158000], ['Oxford Cotton', 'Kg', 104000],
  ['Batik Cap Primisima', 'Meter', 65000], ['Puring Satin', 'Meter', 18000],
];
const ACCESSORY_ITEMS = [
  ['Benang Jahit Polyester', 'Cones', 28000], ['Benang Obras Nylon', 'Cones', 32000],
  ['Kancing Polo 18L', 'Gross', 85000], ['Kancing Kemeja 16L', 'Gross', 62000],
  ['Kancing Jepret Metal', 'Gross', 95000], ['Resleting YKK 50cm', 'Pcs', 8500],
  ['Resleting YKK 20cm', 'Pcs', 4500], ['Rib Kerah Polo', 'Kg', 88000],
  ['Label Woven ARMEY', 'Pack', 125000], ['Hangtag Custom', 'Pack', 95000],
  ['Lakban Bening 2 inch', 'Pack', 22000], ['Plastik Packing 30x40', 'Pack', 48000],
  ['Kantong Plastik Zipper', 'Pack', 55000], ['Kertas Pola Coklat', 'Rol', 75000],
  ['Kapur Jahit Warna', 'Pack', 18000], ['Mata Ayam Jepret', 'Pack', 35000],
  ['Tinta Sablon Plastisol', 'Kg', 210000], ['Tinta DTF Pigment', 'Pack', 185000],
  ['Kertas Sublim 90gsm', 'Rol', 235000], ['Viselin Lem', 'Meter', 12000],
];
const COLOR_NAMES = ['Navy', 'Hitam', 'Putih', 'Maroon', 'Abu Misty', 'Biru Tosca', 'Hijau Botol', 'Cream'];

export function buildInventory(orders) {
  const materialOrders = orders.filter((o) =>
    ['WAITING_PURCHASING', 'CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING', 'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING', 'COMPLETED'].includes(o.productionStatus)
  );
  const inventory = [];
  const createdBase = 60;

  const pushItem = (name, unit, unitCost, category, purchaseType, idx) => {
    const totalPurchasedQty = category === 'Kain' ? randInt(15, 120) : randInt(4, 40);
    const usedRatio = chance(0.18) ? 1 : chance(0.3) ? randInt(60, 90) / 100 : randInt(5, 60) / 100;
    const usedQty = Math.min(totalPurchasedQty, Math.floor(totalPurchasedQty * usedRatio));
    const remainingQty = Math.max(0, totalPurchasedQty - usedQty);
    const minStock = category === 'Kain' ? randInt(5, 20) : randInt(2, 10);
    const linkedOrder = chance(0.28) && materialOrders.length ? pick(materialOrders) : null;
    inventory.push({
      id: `stock-${String(idx + 1).padStart(4, '0')}`,
      sku: `ARM-${category === 'Kain' ? 'KAI' : 'AKS'}-${String(idx + 1).padStart(3, '0')}`,
      barcode: `899${String(1000000 + idx * 731).padStart(10, '0')}`,
      name,
      category,
      unit,
      colorName: pick(COLOR_NAMES),
      colorCode: `${pick(['Reaktif', 'Disperse', '24B', '726GT'])}-${randInt(1, 99)}`,
      purchaseType,
      totalPurchasedQty,
      usedQty,
      remainingQty,
      stockQty: remainingQty,
      minStock,
      unitCost,
      totalCost: unitCost * totalPurchasedQty,
      supplierName: pick(SUPPLIERS),
      spkNumber: linkedOrder ? linkedOrder.spkNumber : '',
      orderId: linkedOrder ? linkedOrder.id : undefined,
      notes: remainingQty === 0 ? 'Stok habis, segera lakukan pembelian ulang.' : remainingQty <= minStock ? 'Stok menipis, masuk daftar restock purchasing.' : 'Kondisi stok aman.',
      isReal: true,
      createdAt: isoAt(addDays(TODAY, -randInt(createdBase, createdBase + 40)), 9, 0),
      updatedAt: isoAt(addDays(TODAY, -randInt(1, 10)), 15, 30),
    });
  };

  FABRIC_ITEMS.forEach(([name, unit, cost], i) => pushItem(name, unit, cost, 'Kain', 'ROLAN', i));
  ACCESSORY_ITEMS.forEach(([name, unit, cost], i) => {
    const category = /Benang/.test(name) ? 'Benang' : /Kancing/.test(name) ? 'Kancing' : /Resleting/.test(name) ? 'Resleting' : /Rib/.test(name) ? 'Rib' : /Packing|Plastik|Lakban|Hangtag/.test(name) ? 'Packaging' : 'Aksesoris';
    pushItem(name, unit, cost, category, pick(['ECERAN', 'PACK', 'LUSIN', 'GROSS']), FABRIC_ITEMS.length + i);
  });

  return inventory;
}

// ---------------------------------------------------------------------------
// PENGELUARAN KAS
// ---------------------------------------------------------------------------
export function buildExpenses(orders) {
  const expenses = [];
  let seq = 0;
  const push = (date, category, amount, description, extra = {}) => {
    seq += 1;
    let safeDate = date;
    while (safeDate > TODAY) safeDate = addDays(safeDate, -7);
    expenses.push({
      id: `tx-exp-${TODAY.replace(/-/g, '')}-${String(seq).padStart(4, '0')}`,
      date: safeDate,
      type: 'EXPENSE',
      category,
      amount: Math.max(1000, roundTo(amount, 500)),
      description,
      bankAccount: pick(['BCA', 'MANDIRI', 'PETTY_CASH']),
      operatorRole: pick(['purchasing', 'admin', 'produksi']),
      operatorName: pick(['Faisal Akbar (Purchasing)', 'Dinda Andani, SE (Admin & Keuangan)', 'Muhammad Lutfhi Fauzan (Kepala Produksi)']),
      createdAt: isoAt(date, randInt(8, 16), randInt(0, 59)),
      ...extra,
    });
  };

  const producedOrders = orders.filter((o) =>
    ['WAITING_PURCHASING', 'CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING', 'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING', 'COMPLETED'].includes(o.productionStatus)
  );

  producedOrders.forEach((o) => {
    const baseDate = o.orderDate || TODAY;
    const qty = o.totalQty || 50;
    const fabricCost = roundTo((o.totalPrice || 0) * (0.28 + Math.random() * 0.06), 1000);
    push(addDays(baseDate, randInt(1, 3)), EXPENSE_CATEGORIES.KAIN, fabricCost,
      `Belanja Bahan SPK ${o.spkNumber} (${o.fabricType}) di ${pick(SUPPLIERS)}`,
      { orderId: o.id, spkNumber: o.spkNumber });
    push(addDays(baseDate, randInt(2, 4)), EXPENSE_CATEGORIES.AKSESORIS, roundTo(qty * randInt(1200, 2600), 500),
      `Pembelian aksesoris, kancing & benang SPK ${o.spkNumber}`,
      { orderId: o.id, spkNumber: o.spkNumber });
    if (o.totalPrice > 1500000) {
      push(addDays(baseDate, randInt(2, 5)), EXPENSE_CATEGORIES.CETAK, roundTo(qty * randInt(400, 900), 500),
        `Cetak pola & gelaran kertas SPK ${o.spkNumber}`,
        { orderId: o.id, spkNumber: o.spkNumber });
    }
  });

  const stageIdxMap = {
    WAITING_PURCHASING: 3, CUTTING: 4, APPLICATION: 5, SEWING: 6, QC_PACKING: 7,
    WAITING_FINAL_PAYMENT: 8, WAITING_SHIPPING: 9, COMPLETED: 10,
  };

  orders.forEach((o) => {
    const idx = stageIdxMap[o.productionStatus];
    if (idx === undefined) return;
    const baseDate = o.orderDate || TODAY;
    const qty = o.totalQty || 50;
    if (idx >= 4) push(addDays(baseDate, randInt(3, 6)), EXPENSE_CATEGORIES.CUTTING, qty * randInt(1200, 2000), `Upah cutting & pola SPK ${o.spkNumber} (${qty} pcs)`, { orderId: o.id, spkNumber: o.spkNumber });
    if (idx >= 5) push(addDays(baseDate, randInt(4, 8)), /Bordir/i.test(o.applicationType || '') ? EXPENSE_CATEGORIES.BORDIR : EXPENSE_CATEGORIES.SABLON, qty * randInt(2500, 4500), `Ongkos ${/Bordir/i.test(o.applicationType || '') ? 'bordir komputer' : 'sablon'} SPK ${o.spkNumber}`, { orderId: o.id, spkNumber: o.spkNumber });
    if (idx >= 6) push(addDays(baseDate, randInt(7, 12)), EXPENSE_CATEGORIES.JAHIT, qty * randInt(4500, 7000), `Upah jahit borongan SPK ${o.spkNumber} (${qty} pcs)`, { orderId: o.id, spkNumber: o.spkNumber });
    if (idx >= 7) push(addDays(baseDate, randInt(9, 14)), EXPENSE_CATEGORIES.FINISHING, qty * randInt(1500, 2800), `Upah finishing, QC & packing SPK ${o.spkNumber}`, { orderId: o.id, spkNumber: o.spkNumber });
    if (idx >= 9) push(addDays(baseDate, randInt(12, 18)), EXPENSE_CATEGORIES.TRANSPORT, randInt(35000, 320000), `Ongkir ekspedisi SPK ${o.spkNumber} (${o.courier || 'J&T Express'})`, { orderId: o.id, spkNumber: o.spkNumber });
  });

  // Beban operasional rutin bulanan Juli - Desember 2026
  const monthly = [
    [EXPENSE_CATEGORIES.GAJI, 18500000, 'Gaji staf kantor, manajemen & admin keuangan'],
    [EXPENSE_CATEGORIES.SEWA, 6500000, 'Sewa workshop produksi & kantor pemasaran'],
    [EXPENSE_CATEGORIES.LISTRIK, 1850000, 'Token listrik 3 phase workshop + internet IndiHome'],
    [EXPENSE_CATEGORIES.TRANSPORT, 950000, 'Bensin operasional, kurir internal & tol kargo'],
    [EXPENSE_CATEGORIES.MESIN, 1250000, 'Servis rutin mesin jahit, cutting & mesin bordir'],
    [EXPENSE_CATEGORIES.PACKING, 480000, 'Lakban, plastik packing & ATK kantor'],
    [EXPENSE_CATEGORIES.KONSUMSI, 780000, 'Konsumsi lembur tim produksi & rapat mingguan'],
    [EXPENSE_CATEGORIES.ADMIN, 215000, 'Biaya administrasi bank & payment gateway QRIS'],
    [EXPENSE_CATEGORIES.LAIN, 620000, 'Perawatan kebersihan workshop, air & keamanan'],
  ];
  [6, 7, 8, 9, 10, 11].forEach((m) => {
    const monthStart = `2026-${String(m).padStart(2, '0')}-05`;
    monthly.forEach(([category, amount, desc], idx) => {
      push(addDays(monthStart, idx), category, amount * (0.9 + Math.random() * 0.2), `${desc} periode ${['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][m - 1]} 2026`);
    });
  });

  // Penjualan retail / pendapatan lain
  const incomes = [];
  for (let i = 0; i < 9; i++) {
    const date = i === 0 ? TODAY : addDays(TODAY, -randInt(2, 110));
    incomes.push({
      id: `tx-inc-retail-${String(i + 1).padStart(3, '0')}`,
      date,
      type: 'INCOME',
      category: 'Penjualan Retail / Ready Stock',
      amount: roundTo(randInt(450000, 3250000), 1000),
      description: `Penjualan retail kaos & polo ready stock (${randInt(4, 28)} pcs) - ${pick(['Walk-in Workshop', 'Instagram DM', 'WhatsApp Order', 'Marketplace'])}`,
      bankAccount: pick(['BCA', 'MANDIRI', 'PETTY_CASH']),
      operatorRole: 'admin',
      operatorName: 'Dinda Andani, SE (Admin & Keuangan)',
      createdAt: isoAt(date, 11, 20),
    });
  }

  return { expenses, incomes };
}

// ---------------------------------------------------------------------------
// PRESENSI KARYAWAN
// ---------------------------------------------------------------------------
function workdayList(total) {
  const days = [];
  for (let off = 0; off < 45 && days.length < total; off++) {
    const d = new Date(`${TODAY}T00:00:00+07:00`);
    d.setDate(d.getDate() - off);
    if (d.getDay() !== 0) days.push(fmtDate(d));
  }
  return days;
}

function latePenaltyFor(minutes) {
  if (minutes <= 0) return 0;
  if (minutes <= 15) return 5000;
  if (minutes <= 30) return 10000;
  if (minutes <= 45) return 20000;
  return 35000;
}

export function buildAttendances(officials) {
  const emps = officials.filter((e) => e.status !== 'NONAKTIF' && e.id !== 'ARM-EMP-847215');
  const days = workdayList(20);
  const records = [];
  const baseLat = -6.9147;
  const baseLng = 107.6098;
  const pad = (n) => String(n).padStart(2, '0');

  days.forEach((date, dayIdx) => {
    emps.forEach((emp) => {
      const roll = Math.random();
      if (roll < 0.035) {
        records.push({
          id: `att-${date.replace(/-/g, '')}-${emp.id}-IZ`,
          employeeId: emp.id,
          employeeName: emp.fullName,
          role: emp.division,
          division: emp.division,
          type: 'IN',
          time: '08:00',
          date,
          coords: { lat: Number((baseLat + (Math.random() - 0.5) * 0.001).toFixed(6)), lng: Number((baseLng + (Math.random() - 0.5) * 0.001).toFixed(6)) },
          distanceMeters: randInt(10, 90),
          isLate: false,
          lateMinutes: 0,
          latePenalty: 0,
          status: 'IZIN',
          method: 'MANUAL_HRD',
          notes: pick(['Izin keperluan keluarga', 'Izin menghadiri acara sekolah anak', 'Izin urusan administrasi bank']),
        });
        return;
      }
      if (roll < 0.06) {
        records.push({
          id: `att-${date.replace(/-/g, '')}-${emp.id}-SK`,
          employeeId: emp.id,
          employeeName: emp.fullName,
          role: emp.division,
          division: emp.division,
          type: 'IN',
          time: '08:00',
          date,
          isLate: false,
          lateMinutes: 0,
          latePenalty: 0,
          status: 'SAKIT',
          method: 'MANUAL_HRD',
          notes: 'Surat keterangan sakit dari klinik mitra.',
        });
        return;
      }

      const isLate = Math.random() < 0.26;
      let inHour = 7;
      let inMinute = randInt(32, 59);
      if (isLate) {
        const late = randInt(1, 62);
        const total = 8 * 60 + late;
        inHour = Math.floor(total / 60);
        inMinute = total % 60;
      }
      const lateMinutes = isLate ? Math.max(1, inHour * 60 + inMinute - 480) : 0;
      records.push({
        id: `att-${date.replace(/-/g, '')}-${emp.id}-IN`,
        employeeId: emp.id,
        employeeName: emp.fullName,
        role: emp.division,
        division: emp.division,
        type: 'IN',
        time: `${pad(inHour)}:${pad(inMinute)}`,
        date,
        coords: { lat: Number((baseLat + (Math.random() - 0.5) * 0.0008).toFixed(6)), lng: Number((baseLng + (Math.random() - 0.5) * 0.0008).toFixed(6)) },
        distanceMeters: randInt(8, 140),
        isLate,
        lateMinutes,
        latePenalty: latePenaltyFor(lateMinutes),
        fineAmount: latePenaltyFor(lateMinutes),
        status: isLate ? 'TERLAMBAT' : 'HADIR',
        method: pick(['VERMUK_FACE_ID', 'VERMUK_FACE_ID', 'QR_SCAN']),
      });

      const isToday = dayIdx === 0;
      const isSaturday = new Date(`${date}T00:00:00+07:00`).getDay() === 6;
      if (isToday && new Date().getHours() < 16) return;
      const outHour = isSaturday ? randInt(13, 15) : 16;
      const outMinute = isSaturday ? randInt(0, 59) : randInt(45, 59);
      records.push({
        id: `att-${date.replace(/-/g, '')}-${emp.id}-OUT`,
        employeeId: emp.id,
        employeeName: emp.fullName,
        role: emp.division,
        division: emp.division,
        type: 'OUT',
        time: `${pad(outHour)}:${pad(outMinute)}`,
        date,
        coords: { lat: Number((baseLat + (Math.random() - 0.5) * 0.0008).toFixed(6)), lng: Number((baseLng + (Math.random() - 0.5) * 0.0008).toFixed(6)) },
        distanceMeters: randInt(8, 140),
        isLate: false,
        lateMinutes: 0,
        latePenalty: 0,
        status: 'HADIR',
        method: pick(['VERMUK_FACE_ID', 'QR_SCAN']),
      });
    });
  });

  return records;
}

// ---------------------------------------------------------------------------
// PERMINTAAN HRD: LEMBUR, REIMBURSE, KASBON
// ---------------------------------------------------------------------------
export function buildHrRequests(officials, orders) {
  const emps = officials.filter((e) => e.status !== 'NONAKTIF' && e.division !== 'owner');
  const spks = orders.map((o) => o.spkNumber);
  const divisions = emps.map((e) => e.division);

  const overtimeRequests = Array.from({ length: 16 }, (_, i) => {
    const emp = emps[i % emps.length];
    const date = addDays(TODAY, -randInt(0, 26));
    const totalHours = pick([1.5, 2, 2.5, 3, 4]);
    const ratePerHour = 25000;
    return {
      id: `ot-${String(i + 1).padStart(3, '0')}`,
      employeeId: emp.id,
      employeeName: emp.fullName,
      division: emp.division,
      date,
      startTime: pick(['16:30', '17:00', '17:30']),
      endTime: pick(['19:00', '19:30', '20:00', '21:00']),
      totalHours,
      ratePerHour,
      totalEstimatedPay: totalHours * ratePerHour,
      spkNumber: pick(spks),
      reason: pick([
        'Menyelesaikan setoran jahit sebelum deadline ekspedisi.',
        'Lembur packing & QC untuk pengiriman besok pagi.',
        'Menyusul target bordir komputer order kampus.',
        'Persiapan bahan cutting untuk antrean SPK besok.',
        'Upload desain & revisi mockup mendesak dari klien.',
      ]),
      status: i % 5 === 0 ? 'PENDING' : i % 7 === 0 ? 'REJECTED' : 'APPROVED',
      approvedBy: i % 5 === 0 ? undefined : 'Muhammad Lutfhi Fauzan (Kepala Produksi)',
    };
  });

  const reimburseRequests = Array.from({ length: 15 }, (_, i) => {
    const emp = emps[(i * 3) % emps.length];
    const date = addDays(TODAY, -randInt(1, 30));
    const category = pick(['BENSIN_TRANSPORT', 'ALAT_JARUM_BENANG', 'KONSUMSI_LEMBUR', 'PACKING_LAKBAN', 'LAINNYA']);
    const amountMap = { BENSIN_TRANSPORT: 85000, ALAT_JARUM_BENANG: 125000, KONSUMSI_LEMBUR: 96000, PACKING_LAKBAN: 74000, LAINNYA: 165000 };
    const descMap = {
      BENSIN_TRANSPORT: 'Bensin & tol antar bahan ke vendor bordir Cigondewah',
      ALAT_JARUM_BENANG: 'Beli jarum jahit, benang obras & kancing susulan',
      KONSUMSI_LEMBUR: 'Konsumsi lembur tim produksi (nasi bungkus 12 orang)',
      PACKING_LAKBAN: 'Lakban, bubble wrap & plastik packing ekspedisi',
      LAINNYA: 'Penggantian lampu LED area cutting & cairan pembersih mesin',
    };
    return {
      id: `rb-${String(i + 1).padStart(3, '0')}`,
      employeeId: emp.id,
      employeeName: emp.fullName,
      division: emp.division,
      date,
      category,
      amount: amountMap[category] + randInt(0, 40) * 1000,
      description: descMap[category],
      spkNumber: pick(spks),
      bankAccount: 'BCA 8840123456',
      status: i % 6 === 0 ? 'SUBMITTED' : i % 9 === 0 ? 'REJECTED' : i % 3 === 0 ? 'VERIFIED' : 'DISBURSED',
      disbursedDate: i % 3 === 0 ? undefined : addDays(date, 2),
    };
  });

  const kasbonRequests = Array.from({ length: 13 }, (_, i) => {
    const emp = emps[(i * 5) % emps.length];
    const date = addDays(TODAY, -randInt(2, 40));
    const amount = pick([500000, 750000, 1000000, 1250000, 1500000, 2000000]);
    const status = i % 7 === 0 ? 'PENDING_APPROVAL' : i % 9 === 0 ? 'REJECTED' : i % 4 === 0 ? 'PAID_OFF' : 'APPROVED';
    return {
      id: `ksb-${String(i + 1).padStart(3, '0')}`,
      employeeId: emp.id,
      employeeName: emp.fullName,
      division: emp.division,
      date,
      amount,
      reason: pick([
        'Kebutuhan biaya pendidikan anak masuk semester baru.',
        'Biaya pengobatan keluarga di rumah sakit.',
        'Perbaikan atap rumah yang bocor musim hujan.',
        'Kebutuhan mendesak kendaraan operasional ke workshop.',
        'Biaya hajatan keluarga besar.',
      ]),
      installmentType: pick(['1X_POTONG_BULAN_INI', '2X_CICILAN']),
      remainingBalance: status === 'PAID_OFF' ? 0 : status === 'REJECTED' ? amount : status === 'APPROVED' ? Math.round(amount / 2) : amount,
      bankAccount: 'MANDIRI 1300098765',
      status,
    };
  });

  return { overtimeRequests, reimburseRequests, kasbonRequests, divisions };
}

// ---------------------------------------------------------------------------
// LANTAI PRODUKSI: MEJA KERJA, ALOKASI SPK & UPAH BORONGAN
// ---------------------------------------------------------------------------
export function buildProductionFloor(officials, orders) {
  const boronganEmps = officials.filter((e) => e.salaryType === 'BORONGAN' && e.status !== 'NONAKTIF');
  const findEmp = (id) => officials.find((e) => e.id === id);

  const wsPlan = [
    { id: 'ws-engkas', emp: findEmp('ARM-EMP-892177'), name: 'Meja Jahit 1 (Pak Engkas)', specialty: 'Kepala Jahit & Meja Potong Utama', stage: 'JAHIT', cap: 25, theme: 'indigo' },
    { id: 'ws-cutting', emp: findEmp('ARM-EMP-892177'), name: 'Meja Potong / Cutting (Pak Engkas)', specialty: 'Potong Pola Rollan & Gelaran Kain', stage: 'CUTTING', cap: 100, theme: 'emerald' },
    { id: 'ws-engkas-pola', emp: findEmp('ARM-EMP-892177'), name: 'Meja Pola & Sample (Pak Engkas)', specialty: 'Pembuatan Pola Dasar & Sample Size', stage: 'POLA', cap: 60, theme: 'cyan' },
    { id: 'ws-khalih-jahit', emp: findEmp('ARM-EMP-451730'), name: 'Meja Jahit 2 (Khalih)', specialty: 'Jahit Rakit Kemeja & Jaket', stage: 'JAHIT', cap: 22, theme: 'blue' },
    { id: 'ws-siti-jahit', emp: findEmp('ADH-EMP-009'), name: 'Meja Jahit 3 (Siti Rohmah)', specialty: 'Jahit Kaos, Polo & Jersey', stage: 'JAHIT', cap: 30, theme: 'purple' },
    { id: 'ws-agus-finishing', emp: findEmp('ADH-EMP-010'), name: 'Meja Finishing & QC (Agus Triyono)', specialty: 'QC Akhir, Steaming & Packing', stage: 'FINISHING', cap: 120, theme: 'amber' },
    { id: 'ws-sablon-test', emp: findEmp('ADH-EMP-999'), name: 'Meja Sablon Manual (Operator Sablon)', specialty: 'Sablon Plastisol & DTF Manual', stage: 'SABLON', cap: 80, theme: 'rose' },
  ];

  const workstations = wsPlan
    .filter((w) => w.emp)
    .map((w) => ({
      id: w.id,
      name: w.name,
      operatorName: w.emp.fullName,
      operatorEmployeeId: w.emp.id,
      operatorPhone: w.emp.phone || w.emp.whatsapp || '081220001234',
      specialty: w.specialty,
      stageCategory: w.stage,
      dailyCapacityPcs: w.cap,
      colorTheme: w.theme,
      isCustom: !['ws-engkas', 'ws-cutting'].includes(w.id),
      updatedAt: Date.now() - randInt(1, 8) * 3600000,
    }));

  const stageMap = {
    CUTTING: 'CUTTING', APPLICATION: 'SABLON', SEWING: 'JAHIT', QC_PACKING: 'FINISHING', WAITING_PURCHASING: 'POLA',
  };
  const activeOrders = orders.filter((o) => stageMap[o.productionStatus]);
  const wageRates = { POLA: 2500, CUTTING: 1800, SABLON: 3500, BORDIR: 4000, JAHIT: 6000, FINISHING: 2200 };

  const lastSaturday = (() => {
    const d = new Date(`${TODAY}T00:00:00+07:00`);
    const diff = (d.getDay() + 1) % 7;
    d.setDate(d.getDate() - diff);
    return fmtDate(d);
  })();

  const allocations = [];
  const workersByStage = {
    POLA: ['ws-engkas-pola'],
    CUTTING: ['ws-cutting'],
    SABLON: ['ws-sablon-test'],
    JAHIT: ['ws-engkas', 'ws-khalih-jahit', 'ws-siti-jahit'],
    FINISHING: ['ws-agus-finishing'],
  };
  const wsById = new Map(workstations.map((w) => [w.id, w]));

  activeOrders.forEach((o, idx) => {
    const stage = stageMap[o.productionStatus];
    const wsId = pick(workersByStage[stage] || ['ws-engkas']);
    const ws = wsById.get(wsId);
    if (!ws) return;
    const queue = (idx % 4) + 1;
    const qty = o.totalQty || 50;
    const done = o.productionStatus === 'QC_PACKING' ? 'COMPLETED' : queue === 1 ? 'ACTIVE_ON_MACHINE' : 'QUEUED';
    const startDate = addDays(o.orderDate || TODAY, randInt(3, 8));
    allocations.push({
      id: `alloc-${o.id}-${stage.toLowerCase()}`,
      orderId: o.id,
      spkNumber: o.spkNumber,
      customerName: o.customerName,
      customerPhone: o.customerPhone,
      itemModel: o.productType,
      stage,
      stageLabel: stage,
      assignedWorkerName: ws.operatorName,
      assignedWorkerId: ws.operatorEmployeeId,
      workstationId: ws.id,
      queueOrder: queue,
      workStatus: done,
      qtyPcs: qty,
      totalOrderQty: qty,
      sizeBreakdown: (o.sizes || []).map((s) => `${s.size} ${s.qty}`).join(', '),
      mockupUrl: o.mockupUrl || CATALOG_IMAGES[idx % CATALOG_IMAGES.length],
      startDate,
      targetDeadline: o.deadline,
      wageRatePerPcs: wageRates[stage] || 2500,
      totalWage: qty * (wageRates[stage] || 2500),
      status: done === 'COMPLETED' ? 'COMPLETED' : 'IN_PROGRESS',
      notes: done === 'COMPLETED' ? 'Pekerjaan selesai & diserahkan ke divisi berikutnya.' : 'Sedang dikerjakan sesuai antrean meja.',
      createdAt: Date.now() - randInt(1, 12) * 86400000,
      completedAt: done === 'COMPLETED' ? addDays(startDate, randInt(1, 3)) : undefined,
      saturdayPeriodDate: lastSaturday,
      syncToPayroll: true,
      isPaidOut: o.productionStatus === 'COMPLETED' && chance(0.6),
      paidOutDate: o.productionStatus === 'COMPLETED' && chance(0.6) ? lastSaturday : undefined,
    });
  });

  const workTypeLabel = { POLA: 'Buat Pola & Sample', JAHIT: 'Jahit Rakit', CUTTING: 'Potong Kain', FINISHING: 'Finishing & Packing', SABLON_BORDIR: 'Sablon / Bordir' };
  const saturdays = [lastSaturday, addDays(lastSaturday, -7), addDays(lastSaturday, -14), addDays(lastSaturday, -21)];
  const boronganWorkRecords = [];

  if (boronganEmps.length > 0 && orders.length > 0) {
    for (let i = 0; i < 46; i++) {
      const emp = boronganEmps[i % boronganEmps.length];
      const workType = pick(['JAHIT', 'CUTTING', 'FINISHING', 'POLA', 'SABLON_BORDIR']);
      const sat = saturdays[i % saturdays.length];
      const workDate = addDays(sat, -randInt(1, 6));
      const order = pick(orders);
      const qty = randInt(18, 260);
      const ratePerPcs = wageRates[workType] || 2500;
      const isPaid = chance(0.55);
      boronganWorkRecords.push({
        id: `bw-${String(i + 1).padStart(4, '0')}`,
        employeeId: emp.id,
        employeeName: emp.fullName,
        workDate,
        saturdayPeriodDate: sat,
        spkNumber: order.spkNumber,
        customerName: order.customerName,
        itemModel: order.productType,
        workType,
        workTypeLabel: workTypeLabel[workType],
        qtyPcs: qty,
        ratePerPcs,
        totalWage: qty * ratePerPcs,
        sizeBreakdown: (order.sizes || []).slice(0, 3).map((s) => `${s.size} ${Math.max(2, Math.round(s.qty / 3))}`).join(', '),
        isPartialBatch: chance(0.2),
        batchNumber: chance(0.2) ? randInt(1, 2) : undefined,
        notes: pick(['Setoran sabtuan lengkap', 'Setoran tahap 1, sisa menyusul', 'Hasil rapi, lolos QC', 'Revisi jahitan bagian kerah']),
        isPaid,
        paidAt: isPaid ? addDays(sat, 0) : undefined,
        createdAt: new Date(`${workDate}T10:00:00+07:00`).getTime(),
        updatedAt: new Date(`${workDate}T17:00:00+07:00`).getTime(),
      });
    }
  }

  return { workstations, allocations, boronganWorkRecords, boronganEmps };
}
