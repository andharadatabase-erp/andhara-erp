/**
 * ============================================================================
 *  ARMEY CUSTOM ERP — GENERATOR DATA DUMMY LENGKAP
 * ============================================================================
 *  Mengisi seluruh koleksi database persisten (.data/armey_erp_database.json)
 *  dengan data dummy realistis agar semua halaman UI terlihat penuh.
 *
 *  Jalankan:  node scripts/seed-dummy-data.mjs
 *
 *  Data master yang DIPERTAHANKAN (tidak ditimpa):
 *   officialEmployees, employees, roles, systemSettings, hppConfigs,
 *   whatsappGatewayConfig, instagramConfig, marketingLeads, passwordRequests,
 *   catalog*, masterDataArchitecture
 * ============================================================================
 */

import fs from 'node:fs';
import path from 'node:path';

import { buildOrders } from './seed/orders.mjs';
import {
  buildInventory,
  buildExpenses,
  buildAttendances,
  buildHrRequests,
  buildProductionFloor,
} from './seed/ops.mjs';
import {
  buildCustomers,
  buildResellerApplications,
  buildMemberApplications,
  buildPriceProposals,
  buildContentPlanner,
  buildSponsorship,
  buildChatAndHt,
  buildFixedAssets,
  buildVendorPayables,
  buildFieldLocations,
} from './seed/marketing.mjs';

const ROOT = process.cwd();
const DB_FILE = path.join(ROOT, '.data', 'armey_erp_database.json');
const BACKUP_DIR = path.join(ROOT, '.data', 'backups');

if (!fs.existsSync(DB_FILE)) {
  console.error('File database tidak ditemukan:', DB_FILE);
  process.exit(1);
}

// --- 0. Backup database lama ---
fs.mkdirSync(BACKUP_DIR, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupFile = path.join(BACKUP_DIR, `armey_erp_database_backup_${stamp}.json`);
fs.copyFileSync(DB_FILE, backupFile);
console.log('Backup database lama ->', path.relative(ROOT, backupFile));

const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
const officials = Array.isArray(db.officialEmployees) && db.officialEmployees.length
  ? db.officialEmployees
  : db.employees || [];

// --- 1. Bangun seluruh data ---
const { orders, paymentTransactions } = buildOrders(officials);
const inventory = buildInventory(orders);
const { expenses, incomes } = buildExpenses(orders);
const attendances = buildAttendances(officials);
const { overtimeRequests, reimburseRequests, kasbonRequests } = buildHrRequests(officials, orders);
const { workstations, allocations, boronganWorkRecords } = buildProductionFloor(officials, orders);
const customers = buildCustomers();
const resellerApplications = buildResellerApplications();
const memberApplications = buildMemberApplications();
const resellerPriceProposals = buildPriceProposals(resellerApplications);
const contentPlannerItems = buildContentPlanner();
const sponsorshipProposals = buildSponsorship();
const { chatMessages, htTransmissions, presence } = buildChatAndHt(officials);
const fixedAssets = buildFixedAssets();
const vendorPayables = buildVendorPayables();
const fieldLocations = buildFieldLocations(officials);

// --- 2. Susun state database baru ---
const nextDb = {
  ...db,
  version: Date.now(),

  // Transaksi: pemasukan pembayaran pesanan + penjualan retail + pengeluaran
  transactions: [...paymentTransactions, ...incomes, ...expenses],

  orders,
  inventory,
  attendances,
  overtimeRequests,
  reimburseRequests,
  kasbonRequests,

  customers,
  resellerApplications,
  memberApplications,
  resellerPriceProposals,

  contentPlannerItems,
  sponsorshipProposals,
  chatMessages,
  htTransmissions,
  presence,
  fieldLocations,

  fixedAssets,
  vendorPayables,

  productionWorkstations: workstations,
  productionJobAllocations: allocations,
  boronganWorkRecords,

  // Bersihkan daftar item terhapus agar semua data muncul
  deletedOrderIds: [],
  deletedTransactionIds: [],
  deletedWorkstationIds: [],
  deletedAllocationIds: [],
  deletedBoronganIds: [],
  passwordRequests: [],
};

fs.writeFileSync(DB_FILE, JSON.stringify(nextDb, null, 2), 'utf-8');

// --- 3. Ringkasan ---
const totalIncome = nextDb.transactions.filter((t) => t.type === 'INCOME').reduce((s, t) => s + Number(t.amount || 0), 0);
const totalExpense = nextDb.transactions.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + Number(t.amount || 0), 0);
const rupiah = (n) => 'Rp ' + n.toLocaleString('id-ID');

const rows = [
  ['orders', orders.length],
  ['transactions', nextDb.transactions.length],
  ['inventory', inventory.length],
  ['customers', customers.length],
  ['attendances', attendances.length],
  ['overtimeRequests', overtimeRequests.length],
  ['reimburseRequests', reimburseRequests.length],
  ['kasbonRequests', kasbonRequests.length],
  ['resellerApplications', resellerApplications.length],
  ['memberApplications', memberApplications.length],
  ['resellerPriceProposals', resellerPriceProposals.length],
  ['contentPlannerItems', contentPlannerItems.length],
  ['sponsorshipProposals', sponsorshipProposals.length],
  ['chatMessages', chatMessages.length],
  ['htTransmissions', htTransmissions.length],
  ['fixedAssets', fixedAssets.length],
  ['vendorPayables', vendorPayables.length],
  ['productionWorkstations', workstations.length],
  ['productionJobAllocations', allocations.length],
  ['boronganWorkRecords', boronganWorkRecords.length],
  ['fieldLocations', fieldLocations.length],
];

console.log('\nData dummy berhasil ditulis ke', path.relative(ROOT, DB_FILE));
console.log('----------------------------------------------------------');
rows.forEach(([k, v]) => console.log(`  ${k.padEnd(26)} : ${v}`));
console.log('----------------------------------------------------------');
console.log(`  Total pemasukan            : ${rupiah(totalIncome)}`);
console.log(`  Total pengeluaran          : ${rupiah(totalExpense)}`);
console.log(`  Arus kas bersih            : ${rupiah(totalIncome - totalExpense)}`);
console.log('----------------------------------------------------------');
console.log('Catatan: restart dev server agar cache memori getDb() ter-refresh.\n');
