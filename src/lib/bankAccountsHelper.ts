import { SystemSettingsConfig, DEFAULT_SYSTEM_SETTINGS, BankAccountConfig } from './systemSettings';

export interface DynamicFinanceAccount {
  key: string;
  bankName: string;
  name: string;
  accountNumber: string;
  holderName: string;
  branch?: string;
  isDefaultInvoice?: boolean;
  type: 'BANK' | 'CASH';
  badgeBg: string;
  badgeText: string;
  borderCol: string;
  pillBg: string;
  pillActiveBg: string;
  modalActiveClass: string;
}

const BANK_STYLE_PALETTE = [
  {
    badgeBg: 'bg-blue-100 text-blue-900 border-blue-200',
    badgeText: 'text-blue-700',
    borderCol: 'border-blue-200',
    pillBg: 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200',
    pillActiveBg: 'bg-blue-600 text-white',
    modalActiveClass: 'border-blue-600 bg-blue-50 text-blue-900 font-black ring-2 ring-blue-300',
  },
  {
    badgeBg: 'bg-amber-100 text-amber-900 border-amber-200',
    badgeText: 'text-amber-700',
    borderCol: 'border-amber-200',
    pillBg: 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200',
    pillActiveBg: 'bg-amber-600 text-white',
    modalActiveClass: 'border-amber-600 bg-amber-50 text-amber-900 font-black ring-2 ring-amber-300',
  },
  {
    badgeBg: 'bg-indigo-100 text-indigo-900 border-indigo-200',
    badgeText: 'text-indigo-700',
    borderCol: 'border-indigo-200',
    pillBg: 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200',
    pillActiveBg: 'bg-indigo-600 text-white',
    modalActiveClass: 'border-indigo-600 bg-indigo-50 text-indigo-900 font-black ring-2 ring-indigo-300',
  },
  {
    badgeBg: 'bg-cyan-100 text-cyan-900 border-cyan-200',
    badgeText: 'text-cyan-700',
    borderCol: 'border-cyan-200',
    pillBg: 'bg-cyan-50 text-cyan-700 hover:bg-cyan-100 border border-cyan-200',
    pillActiveBg: 'bg-cyan-600 text-white',
    modalActiveClass: 'border-cyan-600 bg-cyan-50 text-cyan-900 font-black ring-2 ring-cyan-300',
  },
];

const PETTY_CASH_STYLE = {
  badgeBg: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  badgeText: 'text-emerald-700',
  borderCol: 'border-emerald-200',
  pillBg: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200',
  pillActiveBg: 'bg-emerald-600 text-white',
  modalActiveClass: 'border-emerald-600 bg-emerald-50 text-emerald-900 font-black ring-2 ring-emerald-300',
};

/**
 * Membangun daftar akun kas & bank secara dinamis dari Pusat Pengaturan Sistem
 * (Tab Rekening Bank & Pembayaran) + Petty Cash Tunai Workshop.
 */
export function buildFinanceBankAccounts(settings?: SystemSettingsConfig): DynamicFinanceAccount[] {
  const legalName = settings?.company?.legalName || DEFAULT_SYSTEM_SETTINGS.company.legalName;
  const rawBanks: BankAccountConfig[] =
    Array.isArray(settings?.banks) && settings!.banks.length > 0
      ? settings!.banks.filter((b) => b.isActive !== false)
      : DEFAULT_SYSTEM_SETTINGS.banks;

  const banksToUse = rawBanks.length > 0 ? rawBanks : DEFAULT_SYSTEM_SETTINGS.banks;
  const usedKeys = new Set<string>();
  const accounts: DynamicFinanceAccount[] = [];

  banksToUse.forEach((bank, idx) => {
    const cleanName = (bank.bankName || 'BANK').trim().toUpperCase();
    let key = bank.id || `${cleanName}_${idx}`;
    if (cleanName === 'BCA' && !usedKeys.has('BCA')) {
      key = 'BCA';
    } else if (cleanName === 'MANDIRI' && !usedKeys.has('MANDIRI')) {
      key = 'MANDIRI';
    } else if (!usedKeys.has(cleanName)) {
      key = cleanName;
    }
    usedKeys.add(key);

    const style = BANK_STYLE_PALETTE[idx % BANK_STYLE_PALETTE.length];
    accounts.push({
      key,
      bankName: bank.bankName || cleanName,
      name: `KAS BANK ${cleanName}${bank.isDefaultInvoice ? ' (Rek. Utama)' : ''}`,
      accountNumber: bank.accountNumber || '-',
      holderName: bank.accountHolder || legalName,
      branch: bank.branch,
      isDefaultInvoice: bank.isDefaultInvoice,
      type: 'BANK',
      ...style,
    });
  });

  accounts.push({
    key: 'PETTY_CASH',
    bankName: 'PETTY CASH',
    name: 'PETTY CASH (Kas Kecil Tunai)',
    accountNumber: 'Brankas Kasir Workshop',
    holderName: legalName,
    type: 'CASH',
    ...PETTY_CASH_STYLE,
  });

  return accounts;
}

/**
 * Memetakan tx.bankAccount (termasuk data transaksi historis) ke key rekening aktif saat ini.
 */
export function resolveTransactionBankKey(
  rawAccountKey: string | undefined,
  accounts: DynamicFinanceAccount[]
): string {
  const bankAccounts = accounts.filter((a) => a.type === 'BANK');
  const fallbackKey = bankAccounts.find((a) => a.isDefaultInvoice)?.key || bankAccounts[0]?.key || accounts[0]?.key || 'PETTY_CASH';
  if (!rawAccountKey) return fallbackKey;

  const norm = rawAccountKey.trim().toUpperCase();
  const exact = accounts.find((a) => a.key.toUpperCase() === norm || a.bankName.toUpperCase() === norm);
  if (exact) return exact.key;

  return fallbackKey;
}
