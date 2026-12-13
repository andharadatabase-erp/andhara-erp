'use client';

import React, { useState, useEffect } from 'react';
import {
  Building2,
  Wallet,
  DollarSign,
  Clock,
  Users,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Save,
  RotateCcw,
  Plus,
  Trash2,
  Edit2,
  Sparkles,
  Lock,
  Check,
  X,
  KeyRound,
  Percent,
  Settings,
  Eye,
  EyeOff,
  Database,
  RefreshCw,
  FileDown,
  FileUp,
  AlertTriangle,
  UploadCloud,
  HardDrive,
  CheckCircle,
} from 'lucide-react';
import {
  SystemSettingsConfig,
  DEFAULT_SYSTEM_SETTINGS,
  getSystemSettingsClient,
  saveSystemSettingsClient,
  BankAccountConfig
} from '@/lib/systemSettings';
import { UserRole } from '@/lib/types';
import { hasMenuAccess } from '@/lib/rolePermissionService';
import { ArmeyOfficialEmployee } from '@/lib/officialEmployeesData';
import { UserRoleManagementView } from './UserRoleManagementView';

interface SystemSettingsSuiteProps {
  currentRole: UserRole;
}

export const SystemSettingsSuite: React.FC<SystemSettingsSuiteProps> = ({ currentRole }) => {
  // Hanya role owner, admin, atau role yang memiliki izin menu system_settings
  const isAuthorized = ['owner', 'admin'].includes(currentRole) || hasMenuAccess(currentRole, 'system_settings');

  const [activeTab, setActiveTab] = useState<'company' | 'banks' | 'finance' | 'hrd' | 'employees' | 'database'>('company');
  const [settings, setSettings] = useState<SystemSettingsConfig>(DEFAULT_SYSTEM_SETTINGS);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Database & Demo Management State
  interface DatabaseStats {
    ordersCount: number;
    transactionsCount: number;
    attendancesCount: number;
    allocationsCount: number;
    employeesCount: number;
    isDemoData: boolean;
    companyName: string;
  }
  const [dbStats, setDbStats] = useState<DatabaseStats | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [isResettingDb, setIsResettingDb] = useState(false);
  const [isRestoringDb, setIsRestoringDb] = useState(false);
  const [dbActionMessage, setDbActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetConfirmationInput, setResetConfirmationInput] = useState('');

  // Branding Image Upload State
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingStamp, setIsUploadingStamp] = useState(false);
  const logoInputRef = React.useRef<HTMLInputElement | null>(null);
  const stampInputRef = React.useRef<HTMLInputElement | null>(null);
  const backupFileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Bank Form State (Tambah / Edit Rekening)
  const [isAddBankModalOpen, setIsAddBankModalOpen] = useState(false);
  const [editingBankId, setEditingBankId] = useState<string | null>(null);
  const [newBankName, setNewBankName] = useState('BCA');
  const [newBankCustomName, setNewBankCustomName] = useState('');
  const [newBankNumber, setNewBankNumber] = useState('');
  const [newBankHolder, setNewBankHolder] = useState('CV ANDHARA GROUP');
  const [newBankBranch, setNewBankBranch] = useState('Cirebon');
  const [newBankIsDefault, setNewBankIsDefault] = useState(false);

  // Employee Management State
  const [employees, setEmployees] = useState<ArmeyOfficialEmployee[]>([]);
  const [isLoadingEmployees, setIsLoadingEmployees] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [editingEmployee, setEditingEmployee] = useState<ArmeyOfficialEmployee | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Load Settings from Server / Local
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const local = getSystemSettingsClient();
        setSettings(local);

        let role = (currentRole || 'owner').toLowerCase();
        let token = '';
        if (typeof window !== 'undefined') {
          token = sessionStorage.getItem('armey_authenticated_employee_id') || localStorage.getItem('armey_authenticated_employee_id') || '';
          const sessionRole = sessionStorage.getItem('armey_auth_division') || localStorage.getItem('armey_session_role');
          if (sessionRole) role = sessionRole.toLowerCase();
        }

        const res = await fetch('/api/settings?t=' + Date.now(), {
          cache: 'no-store',
          headers: {
            'x-armey-client': 'andhara-erp-web',
            'x-armey-auth-role': role,
            'x-armey-auth-token': token,
          }
        });
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data) {
            const loaded: SystemSettingsConfig = {
              ...DEFAULT_SYSTEM_SETTINGS,
              ...json.data,
              company: { ...DEFAULT_SYSTEM_SETTINGS.company, ...(json.data.company || {}) },
              banks: Array.isArray(json.data.banks) ? json.data.banks : DEFAULT_SYSTEM_SETTINGS.banks,
              finance: { ...DEFAULT_SYSTEM_SETTINGS.finance, ...(json.data.finance || {}) },
              hrd: { ...DEFAULT_SYSTEM_SETTINGS.hrd, ...(json.data.hrd || {}) },
            };
            setSettings(loaded);
            localStorage.setItem('armey_system_settings', JSON.stringify(loaded));
          }
        }
      } catch (err) {
        console.warn('Gagal memuat pengaturan dari server, menggunakan lokal:', err);
      }
    };

    loadSettings();
  }, []);

  // Load Employees for Tab 5
  useEffect(() => {
    if (activeTab === 'employees') {
      const fetchEmployees = async () => {
        setIsLoadingEmployees(true);
        try {
          const res = await fetch('/api/employees?t=' + Date.now(), {
            cache: 'no-store',
            headers: {
              'x-armey-client': 'armey-erp-web',
              'x-armey-auth-role': 'owner',
            }
          });
          if (res.ok) {
            const data = await res.json();
            if (data.success && Array.isArray(data.data)) {
              setEmployees(data.data);
            }
          }
        } catch (e) {
          console.warn('Gagal memuat data staf:', e);
        } finally {
          setIsLoadingEmployees(false);
        }
      };
      fetchEmployees();
    }
  }, [activeTab]);

  // Load Database Stats for Tab 6
  const fetchDatabaseStats = async () => {
    setIsLoadingStats(true);
    try {
      const res = await fetch('/api/settings/data-management', {
        cache: 'no-store',
        headers: {
          'x-armey-client': 'armey-erp-web',
          'x-armey-auth-role': currentRole || 'owner',
        }
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.stats) {
          setDbStats(json.stats);
        }
      }
    } catch (e) {
      console.warn('Gagal memuat statistik basis data:', e);
    } finally {
      setIsLoadingStats(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'database') {
      fetchDatabaseStats();
    }
  }, [activeTab]);

  // Handler Upload Gambar Branding (Logo / Stempel)
  const handleUploadBrandingImage = async (file: File, type: 'logo' | 'stamp') => {
    if (!file) return;
    if (type === 'logo') setIsUploadingLogo(true);
    else setIsUploadingStamp(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'branding');

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        throw new Error('Gagal mengunggah berkas ke server.');
      }
      const data = await res.json();
      if (data.url) {
        setSettings(prev => ({
          ...prev,
          company: {
            ...prev.company,
            [type === 'logo' ? 'logoUrl' : 'stampUrl']: data.url
          }
        }));
      } else {
        throw new Error(data.message || 'URL berkas tidak dikembalikan.');
      }
    } catch (err: any) {
      alert(err?.message || 'Terjadi kesalahan saat mengunggah gambar.');
    } finally {
      if (type === 'logo') setIsUploadingLogo(false);
      else setIsUploadingStamp(false);
    }
  };

  // Handler Bersihkan Transaksi (Clean Slate)
  const handleResetCleanSlate = async () => {
    if (resetConfirmationInput.trim() !== 'RESET-PRODUKSI') {
      alert('Teks konfirmasi salah. Harap ketik RESET-PRODUKSI persis.');
      return;
    }
    setIsResettingDb(true);
    setDbActionMessage(null);
    try {
      const res = await fetch('/api/settings/data-management', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-armey-client': 'armey-erp-web',
          'x-armey-auth-role': currentRole || 'owner',
        },
        body: JSON.stringify({
          action: 'RESET_CLEAN_SLATE',
          confirmationCode: resetConfirmationInput.trim()
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setDbActionMessage({ type: 'success', text: json.message || 'Basis data berhasil dibersihkan (Clean Slate)!' });
        if (json.stats) setDbStats(json.stats);
        setIsResetModalOpen(false);
        setResetConfirmationInput('');
      } else {
        setDbActionMessage({ type: 'error', text: json.error || json.message || 'Gagal mereset basis data.' });
      }
    } catch (e: any) {
      setDbActionMessage({ type: 'error', text: e?.message || 'Terjadi kesalahan jaringan saat mereset data.' });
    } finally {
      setIsResettingDb(false);
    }
  };

  // Handler Pulihkan Cadangan JSON
  const handleRestoreBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!confirm(`Apakah Anda yakin ingin memulihkan seluruh basis data dari berkas "${file.name}"? Seluruh data yang ada saat ini akan ditimpa dengan data cadangan ini.`)) {
      e.target.value = '';
      return;
    }

    setIsRestoringDb(true);
    setDbActionMessage(null);
    try {
      const text = await file.text();
      const res = await fetch('/api/settings/data-management', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-armey-client': 'armey-erp-web',
          'x-armey-auth-role': currentRole || 'owner',
        },
        body: JSON.stringify({
          action: 'RESTORE_BACKUP',
          jsonContent: text,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setDbActionMessage({ type: 'success', text: json.message || 'Basis data berhasil dipulihkan dari cadangan!' });
        if (json.stats) setDbStats(json.stats);
      } else {
        setDbActionMessage({ type: 'error', text: json.error || json.message || 'Gagal memulihkan cadangan.' });
      }
    } catch (err: any) {
      setDbActionMessage({ type: 'error', text: err?.message || 'Gagal membaca berkas cadangan.' });
    } finally {
      setIsRestoringDb(false);
      e.target.value = '';
    }
  };

  // Helper Terpusat: Terapkan dan simpan perubahan ke localStorage & Server Database
  const persistUpdatedSettings = async (nextSettings: SystemSettingsConfig) => {
    setSettings(nextSettings);
    setIsSaving(true);
    setErrorMessage(null);
    try {
      const ok = await saveSystemSettingsClient(nextSettings, currentRole.toUpperCase());
      if (ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3500);
      } else {
        setErrorMessage('Gagal menyimpan ke server database, data hanya tersimpan di cache browser.');
      }
    } catch (e: any) {
      setErrorMessage(e?.message || 'Terjadi kesalahan saat menyimpan pengaturan.');
    } finally {
      setIsSaving(false);
    }
  };

  // Handler Simpan Seluruh Pengaturan
  const handleSaveSettings = async () => {
    await persistUpdatedSettings(settings);
  };

  // Handler Reset ke Default
  const handleResetToDefault = () => {
    if (confirm('Apakah Anda yakin ingin mengembalikan seluruh pengaturan ke setelan default sistem?')) {
      persistUpdatedSettings(DEFAULT_SYSTEM_SETTINGS);
    }
  };

  const STANDARD_BANK_OPTIONS = ['BCA', 'MANDIRI', 'BRI', 'BNI', 'BSI', 'CIMB', 'PERMATA'];

  const handleOpenAddBankModal = () => {
    setEditingBankId(null);
    setNewBankName('BCA');
    setNewBankCustomName('');
    setNewBankNumber('');
    setNewBankHolder(settings.company.legalName || 'CV ANDHARA GROUP');
    setNewBankBranch(settings.company.city || 'Cirebon');
    setNewBankIsDefault(settings.banks.length === 0);
    setIsAddBankModalOpen(true);
  };

  const handleOpenEditBankModal = (bank: BankAccountConfig) => {
    setEditingBankId(bank.id);
    const upperBank = (bank.bankName || '').toUpperCase().trim();
    if (STANDARD_BANK_OPTIONS.includes(upperBank)) {
      setNewBankName(upperBank);
      setNewBankCustomName('');
    } else {
      setNewBankName('LAINNYA');
      setNewBankCustomName(bank.bankName || '');
    }
    setNewBankNumber(bank.accountNumber || '');
    setNewBankHolder(bank.accountHolder || settings.company.legalName || 'CV ANDHARA GROUP');
    setNewBankBranch(bank.branch || '');
    setNewBankIsDefault(Boolean(bank.isDefaultInvoice));
    setIsAddBankModalOpen(true);
  };

  // Handler Tambah / Edit Rekening Bank (Langsung Simpan Permanen ke Server)
  const handleAddBankAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedBankName = (newBankName === 'LAINNYA' ? newBankCustomName : newBankName).toUpperCase().trim();
    if (!resolvedBankName || !newBankNumber.trim()) return;

    let updatedBanks: BankAccountConfig[];
    if (editingBankId) {
      updatedBanks = settings.banks.map((b) => {
        if (b.id === editingBankId) {
          return {
            ...b,
            bankName: resolvedBankName,
            accountNumber: newBankNumber.trim(),
            accountHolder: newBankHolder.trim() || settings.company.legalName || 'CV ANDHARA GROUP',
            branch: newBankBranch.trim(),
            isDefaultInvoice: newBankIsDefault ? true : b.isDefaultInvoice,
          };
        }
        return newBankIsDefault ? { ...b, isDefaultInvoice: false } : b;
      });
    } else {
      const makeDefault = newBankIsDefault || settings.banks.length === 0;
      const newBank: BankAccountConfig = {
        id: `bank-${Date.now()}`,
        bankName: resolvedBankName,
        accountNumber: newBankNumber.trim(),
        accountHolder: newBankHolder.trim() || settings.company.legalName || 'CV ANDHARA GROUP',
        branch: newBankBranch.trim() || 'Cirebon',
        isActive: true,
        isDefaultInvoice: makeDefault,
      };
      updatedBanks = makeDefault
        ? [...settings.banks.map((b) => ({ ...b, isDefaultInvoice: false })), newBank]
        : [...settings.banks, newBank];
    }

    setIsAddBankModalOpen(false);
    setEditingBankId(null);
    setNewBankNumber('');
    setNewBankCustomName('');
    await persistUpdatedSettings({ ...settings, banks: updatedBanks });
  };

  // Handler Hapus Rekening Bank (Langsung Simpan Permanen ke Server)
  const handleDeleteBank = async (id: string) => {
    if (!confirm('Hapus rekening bank ini dari daftar sistem?')) return;
    const remaining = settings.banks.filter((b) => b.id !== id);
    if (remaining.length > 0 && !remaining.some((b) => b.isDefaultInvoice)) {
      remaining[0] = { ...remaining[0], isDefaultInvoice: true };
    }
    await persistUpdatedSettings({ ...settings, banks: remaining });
  };

  // Handler Set Rekening Utama Invoice (Langsung Simpan Permanen ke Server)
  const handleSetDefaultBank = async (id: string) => {
    const updatedBanks = settings.banks.map((b) => ({
      ...b,
      isDefaultInvoice: b.id === id,
    }));
    await persistUpdatedSettings({ ...settings, banks: updatedBanks });
  };

  // Rekening aktif yang dipakai di Live Preview Kop Surat (konsisten dengan Invoice, Tracking & WA)
  const activeBanks = settings.banks.filter((b) => b.isActive !== false);
  const primaryBank = activeBanks.find((b) => b.isDefaultInvoice) || activeBanks[0] || settings.banks[0];

  // Handler Simpan Perubahan Password / Status Karyawan
  const handleSaveEmployeeChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee) return;

    try {
      const updatePayload: any = {
        id: editingEmployee.id,
        status: editingEmployee.status,
        division: editingEmployee.division,
        position: editingEmployee.position,
      };

      if (newPasswordInput.trim()) {
        updatePayload.password = newPasswordInput.trim();
      }

      const res = await fetch('/api/employees', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-armey-client': 'armey-erp-web',
          'x-armey-auth-role': 'owner',
        },
        body: JSON.stringify(updatePayload),
      });

      if (res.ok) {
        setEmployees((prev) =>
          prev.map((emp) =>
            emp.id === editingEmployee.id
              ? {
                ...emp,
                status: editingEmployee.status,
                division: editingEmployee.division,
                position: editingEmployee.position,
                password: newPasswordInput.trim() ? newPasswordInput.trim() : emp.password,
              }
              : emp
          )
        );
        alert(`Perubahan akun "${editingEmployee.fullName}" berhasil disimpan.`);
        setEditingEmployee(null);
        setNewPasswordInput('');
      } else {
        alert('Gagal mengupdate akun staf.');
      }
    } catch (err) {
      console.warn('Gagal update karyawan:', err);
      alert('Terjadi kesalahan koneksi.');
    }
  };

  if (!isAuthorized) {
    return (
      <div className="rounded-3xl border border-rose-300 bg-rose-50/80 p-8 text-center space-y-4 max-w-xl mx-auto my-12 shadow-md">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-100 border border-rose-300 flex items-center justify-center text-rose-800 shadow-xs">
          <Lock className="h-7 w-7" />
        </div>
        <h3 className="text-base font-black text-rose-950">Akses Dibatasi Khusus Owner & Admin</h3>
        <p className="text-xs text-rose-800 leading-relaxed">
          Pusat Pengaturan Sistem memuat konfigurasi profil perusahaan, rekening bank, parameter keuangan, dan kredensial staf yang bersifat rahasia dan hanya boleh diakses oleh Direktur (Owner) dan Administrator.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header Pengaturan Sistem */}
      <div className="rounded-3xl border border-slate-200 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-7 shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-full bg-gradient-to-l from-indigo-500/10 via-purple-500/10 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <span className="p-2.5 bg-gradient-to-tr from-amber-400 to-amber-500 text-slate-950 rounded-2xl shadow-sm">
                <Settings className="h-6 w-6" />
              </span>
              <div>
                <h1 className="text-xl font-black tracking-tight text-white flex items-center gap-2">
                  <span>Pusat Pengaturan Sistem (General Settings)</span>
                  <span className="text-[10px] bg-amber-400 text-slate-950 font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                    Owner & Admin
                  </span>
                </h1>
                <p className="text-xs text-slate-300">
                  Konfigurasi satu pintu untuk identitas PT, logo, rekening bank resmi, parameter HPP, jam presensi, dan hak akses staf.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetToDefault}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center gap-1.5 border border-white/20 transition-all cursor-pointer active:scale-95"
              title="Reset seluruh setelan ke bawaan awal"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-300" />
              <span>Reset Default</span>
            </button>
            <button
              type="button"
              onClick={handleSaveSettings}
              disabled={isSaving}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs shadow-md shadow-emerald-500/20 flex items-center gap-2 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{isSaving ? 'Menyimpan...' : 'Simpan Semua Perubahan'}</span>
            </button>
          </div>
        </div>

        {/* Notifikasi Status Simpan */}
        {saveSuccess && (
          <div className="mt-4 p-3 rounded-2xl bg-emerald-500/20 border border-emerald-400 text-emerald-200 text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>Pengaturan sistem berhasil disimpan secara terpusat dan langsung aktif di seluruh invoice, kop surat, dan WhatsApp gateway!</span>
          </div>
        )}
        {errorMessage && (
          <div className="mt-4 p-3 rounded-2xl bg-rose-500/20 border border-rose-400 text-rose-200 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* Tabs Selector 5 Modul Pengaturan */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('company')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'company'
            ? 'bg-indigo-600 text-white shadow-sm font-black'
            : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
            }`}
        >
          <Building2 className="h-4 w-4" />
          <span>1. Profil & Identitas Perusahaan</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('banks')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'banks'
            ? 'bg-indigo-600 text-white shadow-sm font-black'
            : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
            }`}
        >
          <Wallet className="h-4 w-4" />
          <span>2. Rekening Bank & Pembayaran ({settings.banks.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('finance')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'finance'
            ? 'bg-indigo-600 text-white shadow-sm font-black'
            : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
            }`}
        >
          <DollarSign className="h-4 w-4" />
          <span>3. Parameter Keuangan & SPK</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('hrd')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'hrd'
            ? 'bg-indigo-600 text-white shadow-sm font-black'
            : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
            }`}
        >
          <Clock className="h-4 w-4" />
          <span>4. Kebijakan HRD, Presensi & Gaji</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('employees')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'employees'
            ? 'bg-indigo-600 text-white shadow-sm font-black'
            : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
            }`}
        >
          <Users className="h-4 w-4" />
          <span>5. Manajemen Pengguna & Hak Akses Role (RBAC)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('database')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'database'
            ? 'bg-slate-900 text-white shadow-sm font-black'
            : 'bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
            }`}
        >
          <Database className="h-4 w-4 text-indigo-500" />
          <span>6. Manajemen Basis Data & Cadangan</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: IDENTITAS & PROFIL PERUSAHAAN                                       */}
      {/* ========================================================================= */}
      {activeTab === 'company' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <Building2 className="h-4 w-4 text-indigo-600" />
                Informasi Legal & Operasional Perusahaan
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Data ini dicetak otomatis pada seluruh kop surat resmi, faktur invoice, surat jalan, dan laporan keuangan.
              </p>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Legal PT / Badan Usaha</label>
                  <input
                    type="text"
                    value={settings.company.legalName}
                    onChange={(e) => setSettings({ ...settings, company: { ...settings.company, legalName: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Brand / Merk Dagang</label>
                  <input
                    type="text"
                    value={settings.company.brandName}
                    onChange={(e) => setSettings({ ...settings, company: { ...settings.company, brandName: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Tagline / Deskripsi Usaha</label>
                <input
                  type="text"
                  value={settings.company.tagline}
                  onChange={(e) => setSettings({ ...settings, company: { ...settings.company, tagline: e.target.value } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium text-slate-800 focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Alamat Kantor / Workshop Lengkap</label>
                <textarea
                  rows={2}
                  value={settings.company.address}
                  onChange={(e) => setSettings({ ...settings, company: { ...settings.company, address: e.target.value } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium text-slate-800 focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kota / Kabupaten</label>
                  <input
                    type="text"
                    value={settings.company.city}
                    onChange={(e) => setSettings({ ...settings, company: { ...settings.company, city: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Provinsi</label>
                  <input
                    type="text"
                    value={settings.company.province}
                    onChange={(e) => setSettings({ ...settings, company: { ...settings.company, province: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kode Pos</label>
                  <input
                    type="text"
                    value={settings.company.postalCode}
                    onChange={(e) => setSettings({ ...settings, company: { ...settings.company, postalCode: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nomor Telepon / CS</label>
                  <input
                    type="text"
                    value={settings.company.phone}
                    onChange={(e) => setSettings({ ...settings, company: { ...settings.company, phone: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">WhatsApp Customer Service (Format 62xxx)</label>
                  <input
                    type="text"
                    value={settings.company.whatsapp}
                    onChange={(e) => setSettings({ ...settings, company: { ...settings.company, whatsapp: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-emerald-800"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl border border-emerald-200 bg-emerald-50/70">
                <div className="text-[11px] text-emerald-950">
                  <span className="font-bold block">Otomatisasi WhatsApp Gateway API (Fonnte / WAHA)</span>
                  <span className="text-emerald-800/90">Hubungkan Token Fonnte atau server WAHA untuk kirim notifikasi &amp; scan QR nomor WA Admin perusahaan.</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== 'undefined') {
                      window.dispatchEvent(new CustomEvent('armey_open_whatsapp_gateway'));
                    }
                  }}
                  className="shrink-0 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                >
                  Atur WA Gateway API →
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email Resmi</label>
                  <input
                    type="email"
                    value={settings.company.email}
                    onChange={(e) => setSettings({ ...settings, company: { ...settings.company, email: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Website URL</label>
                  <input
                    type="text"
                    value={settings.company.website}
                    onChange={(e) => setSettings({ ...settings, company: { ...settings.company, website: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                  />
                </div>
              </div>

              {/* Pengunggahan Logo & Stempel Basah Digital */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200">
                {/* Upload Logo Perusahaan */}
                <div className="bg-slate-50/70 p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="block font-bold text-slate-800 text-xs">
                      Logo Perusahaan Resmi
                    </label>
                    {settings.company.logoUrl && (
                      <button
                        type="button"
                        onClick={() => setSettings({ ...settings, company: { ...settings.company, logoUrl: '' } })}
                        className="text-[10px] text-rose-600 hover:text-rose-700 font-bold cursor-pointer"
                      >
                        Hapus Logo
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-xl border border-slate-300 bg-white flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
                      {settings.company.logoUrl ? (
                        <img
                          src={settings.company.logoUrl}
                          alt="Logo Preview"
                          className="w-full h-full object-contain p-1"
                        />
                      ) : (
                        <Building2 className="w-6 h-6 text-slate-300" />
                      )}
                    </div>
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <input
                        type="file"
                        ref={logoInputRef}
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUploadBrandingImage(file, 'logo');
                          e.target.value = '';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        disabled={isUploadingLogo}
                        className="w-full px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                      >
                        <UploadCloud className="w-3.5 h-3.5 shrink-0" />
                        <span>{isUploadingLogo ? 'Mengunggah...' : 'Pilih Berkas Logo'}</span>
                      </button>
                      <input
                        type="text"
                        placeholder="Atau masukkan link URL logo..."
                        value={settings.company.logoUrl || ''}
                        onChange={(e) => setSettings({ ...settings, company: { ...settings.company, logoUrl: e.target.value } })}
                        className="w-full px-2.5 py-1 rounded-lg border border-slate-300 font-mono text-[10px] bg-white"
                      />
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-tight">
                    Format disarankan: PNG transparan atau SVG resolusi tajam.
                  </p>
                </div>

                {/* Upload Stempel Basah Digital */}
                <div className="bg-slate-50/70 p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="block font-bold text-slate-800 text-xs">
                      Stempel Basah Digital
                    </label>
                    {settings.company.stampUrl && (
                      <button
                        type="button"
                        onClick={() => setSettings({ ...settings, company: { ...settings.company, stampUrl: '' } })}
                        className="text-[10px] text-rose-600 hover:text-rose-700 font-bold cursor-pointer"
                      >
                        Hapus Stempel
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-xl border border-slate-300 bg-white flex items-center justify-center overflow-hidden shrink-0 shadow-2xs relative">
                      {settings.company.stampUrl ? (
                        <img
                          src={settings.company.stampUrl}
                          alt="Stempel Preview"
                          className="w-full h-full object-contain p-1"
                        />
                      ) : (
                        <ShieldCheck className="w-6 h-6 text-slate-300" />
                      )}
                    </div>
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <input
                        type="file"
                        ref={stampInputRef}
                        accept="image/png,image/webp,image/svg+xml"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUploadBrandingImage(file, 'stamp');
                          e.target.value = '';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => stampInputRef.current?.click()}
                        disabled={isUploadingStamp}
                        className="w-full px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                      >
                        <UploadCloud className="w-3.5 h-3.5 shrink-0" />
                        <span>{isUploadingStamp ? 'Mengunggah...' : 'Pilih Berkas Stempel'}</span>
                      </button>
                      <input
                        type="text"
                        placeholder="Atau masukkan link URL stempel..."
                        value={settings.company.stampUrl || ''}
                        onChange={(e) => setSettings({ ...settings, company: { ...settings.company, stampUrl: e.target.value } })}
                        className="w-full px-2.5 py-1 rounded-lg border border-slate-300 font-mono text-[10px] bg-white"
                      />
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-tight">
                    Format disarankan: PNG transparan tanpa background putih agar menyatu dengan cetak A4.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Live Preview Kop Surat & Dokumen A4 */}
          <div className="rounded-3xl border border-slate-200 bg-slate-50/60 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-2 flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-amber-500" />
                Live Preview Kop Surat A4
              </span>
              <span className="text-[10px] bg-slate-200 text-slate-700 font-bold px-2 py-0.5 rounded-full">Otomatis</span>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3 text-slate-800">
              <div className="flex items-start justify-between border-b-2 border-slate-900 pb-3">
                <div className="space-y-0.5">
                  <h4 className="font-black text-sm text-slate-950 uppercase">{settings.company.legalName || 'NAMA PERUSAHAAN'}</h4>
                  <p className="text-[10px] font-bold text-indigo-700">{settings.company.brandName || 'Brand Dagang'}</p>
                  <p className="text-[9px] text-slate-500 leading-tight">
                    {settings.company.address}, {settings.company.city}, {settings.company.province} {settings.company.postalCode}
                  </p>
                  <p className="text-[9px] text-slate-500">
                    Telp: {settings.company.phone} &bull; WA: +{settings.company.whatsapp} &bull; Email: {settings.company.email}
                  </p>
                </div>
                {settings.company.logoUrl ? (
                  <img src={settings.company.logoUrl} alt="Logo" className="h-10 w-auto max-w-[120px] object-contain shrink-0" />
                ) : (
                  <div className="h-10 w-10 rounded-xl bg-slate-900 text-white font-black text-xs flex items-center justify-center shrink-0">
                    ARM
                  </div>
                )}
              </div>

              <div className="py-2 text-[10px] text-slate-400 text-center italic">
                (Isi Dokumen Invoice / Surat Jalan / Kwitansi Pelunasan)
              </div>

              <div className="border-t border-slate-200 pt-3 flex justify-between items-end text-[9px] text-slate-600 relative">
                <div>
                  <span className="font-semibold block text-slate-700">Rekening Resmi Pembayaran:</span>
                  {primaryBank ? (
                    <>
                      <span>{primaryBank.bankName || 'BCA'} {primaryBank.accountNumber || '-'}</span>
                      <span className="block text-[8px] text-slate-400">a/n {primaryBank.accountHolder || settings.company.legalName}</span>
                    </>
                  ) : (
                    <span className="block text-[8px] text-slate-400 italic">Belum ada rekening aktif</span>
                  )}
                </div>
                <div className="text-right relative pr-1">
                  <span className="block text-[8px] text-slate-400">{settings.company.city || 'Bandung'}</span>
                  <div className="relative mt-1 inline-block text-center">
                    {settings.company.stampUrl && (
                      <img
                        src={settings.company.stampUrl}
                        alt="Stempel Digital"
                        className="absolute -top-4 -left-4 h-12 w-12 object-contain opacity-85 pointer-events-none"
                      />
                    )}
                    <span className="block text-[8px] font-bold text-slate-700 uppercase mt-5 underline decoration-slate-400">
                      Bagian Keuangan & Kasir
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              Kop surat dan stempel di atas otomatis terpasang saat mencetak invoice, kwitansi, surat jalan, dan SPK kerja di seluruh divisi konveksi.
            </p>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: REKENING KAS & BANK RESMI                                          */}
      {/* ========================================================================= */}
      {activeTab === 'banks' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div>
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Wallet className="h-4 w-4 text-emerald-600" />
                Daftar Rekening Bank Resmi Pembayaran
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Rekening ini otomatis dicantumkan di lembar invoice dan pesan WhatsApp reminder penagihan piutang konsumen.
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenAddBankModal}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-95 shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Rekening Baru</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {settings.banks.map((bank) => (
              <div
                key={bank.id}
                className={`p-5 rounded-3xl border transition-all ${bank.isDefaultInvoice
                  ? 'bg-gradient-to-br from-indigo-50/90 via-white to-indigo-50/40 border-indigo-300 shadow-sm'
                  : 'bg-white border-slate-200 shadow-2xs'
                  }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-xl bg-slate-900 text-white font-black text-xs font-mono">
                      {bank.bankName}
                    </span>
                    {bank.isDefaultInvoice && (
                      <span className="text-[10px] bg-indigo-600 text-white font-black px-2 py-0.5 rounded-full">
                        Utama (Invoice)
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEditBankModal(bank)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                      title="Edit data rekening bank ini"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteBank(bank.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Hapus rekening ini"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-1">
                  <span className="text-xs text-slate-500 block">Nomor Rekening:</span>
                  <span className="text-base font-black font-mono tracking-wider text-slate-950 block">
                    {bank.accountNumber}
                  </span>
                  <span className="text-xs font-bold text-slate-700 block">
                    a.n. {bank.accountHolder}
                  </span>
                  {bank.branch && (
                    <span className="text-[10px] text-slate-400 block">Cabang: {bank.branch}</span>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  {!bank.isDefaultInvoice ? (
                    <button
                      type="button"
                      onClick={() => handleSetDefaultBank(bank.id)}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                    >
                      Jadikan Rekening Utama
                    </button>
                  ) : (
                    <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" />
                      Aktif di Invoice
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: PARAMETER KEUANGAN & SPK                                           */}
      {/* ========================================================================= */}
      {activeTab === 'finance' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4 max-w-3xl">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-indigo-600" />
              Kebijakan Keuangan, Penagihan & Margin SPK
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Aturan perhitungan otomatis saat tim marketing membuat pesanan baru atau menerbitkan invoice.
            </p>
          </div>

          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Default Uang Muka (DP) Pesanan (%)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={settings.finance.defaultDpPercent}
                    onChange={(e) => setSettings({ ...settings, finance: { ...settings.finance, defaultDpPercent: Number(e.target.value) } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold"
                  />
                  <Percent className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                </div>
                <span className="text-[10px] text-slate-500 mt-0.5 block">Standar industri konveksi: 50%</span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Batas Toleransi Jatuh Tempo Piutang (Hari)
                </label>
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={settings.finance.defaultCreditTermsDays}
                  onChange={(e) => setSettings({ ...settings, finance: { ...settings.finance, defaultCreditTermsDays: Number(e.target.value) } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">Jika melebihi hari ini, status AR Aging masuk &quot;Perhatian / Kritis&quot;</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Target Profit Margin HPP Sehat (%)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={5}
                    max={80}
                    value={settings.finance.targetProfitMarginPercent}
                    onChange={(e) => setSettings({ ...settings, finance: { ...settings.finance, targetProfitMarginPercent: Number(e.target.value) } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-emerald-800"
                  />
                  <Percent className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                </div>
                <span className="text-[10px] text-slate-500 mt-0.5 block">Batas margin aman konveksi (default: 20%)</span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Komisi Sales Marketing (%)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    max={20}
                    step={0.5}
                    value={settings.finance.marketingCommissionPercent}
                    onChange={(e) => setSettings({ ...settings, finance: { ...settings.finance, marketingCommissionPercent: Number(e.target.value) } })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-amber-800"
                  />
                  <Percent className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                </div>
                <span className="text-[10px] text-slate-500 mt-0.5 block">Persentase bonus closing untuk marketing internal</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Prefix Penomoran No. SPK Otomatis
                </label>
                <input
                  type="text"
                  value={settings.finance.spkNumberPrefix}
                  onChange={(e) => setSettings({ ...settings, finance: { ...settings.finance, spkNumberPrefix: e.target.value } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">Contoh hasil: SPK-202610-001</span>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Catatan Footer Default di Setiap Invoice
              </label>
              <textarea
                rows={2}
                value={settings.finance.invoiceFooterNote}
                onChange={(e) => setSettings({ ...settings, finance: { ...settings.finance, invoiceFooterNote: e.target.value } })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium"
              />
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: KEBIJAKAN HRD, PRESENSI & GAJI                                     */}
      {/* ========================================================================= */}
      {activeTab === 'hrd' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4 max-w-3xl">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <Clock className="h-4 w-4 text-purple-600" />
              Kebijakan Jam Kerja, Denda Absensi & Upah Lembur
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Parameter ini mengontrol perhitungan slip gaji, denda keterlambatan face ID, dan radius geofence absensi.
            </p>
          </div>

          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Jam Masuk Kerja Standar</label>
                <input
                  type="time"
                  value={settings.hrd.workStartTime}
                  onChange={(e) => setSettings({ ...settings, hrd: { ...settings.hrd, workStartTime: e.target.value } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-slate-900"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">Karyawan absen setelah jam ini dikenakan denda keterlambatan</span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Jam Pulang Kerja Standar</label>
                <input
                  type="time"
                  value={settings.hrd.workEndTime}
                  onChange={(e) => setSettings({ ...settings, hrd: { ...settings.hrd, workEndTime: e.target.value } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-slate-900"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">Lembur dihitung setelah jam pulang ini</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nominal Denda Keterlambatan Absen (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={settings.hrd.latePenaltyAmount}
                  onChange={(e) => setSettings({ ...settings, hrd: { ...settings.hrd, latePenaltyAmount: Number(e.target.value) } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-rose-700"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">Otomatis dipotong dari slip gaji bulanan staf</span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tarif Upah Lembur per Jam (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={2500}
                  value={settings.hrd.overtimeRatePerHour}
                  onChange={(e) => setSettings({ ...settings, hrd: { ...settings.hrd, overtimeRatePerHour: Number(e.target.value) } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-emerald-800"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">Standar default: Rp 15.000 / jam lembur</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Radius Geofence GPS Absen (Meter)
                </label>
                <input
                  type="number"
                  min={10}
                  max={500}
                  value={settings.hrd.attendanceGpsRadiusMeters}
                  onChange={(e) => setSettings({ ...settings, hrd: { ...settings.hrd, attendanceGpsRadiusMeters: Number(e.target.value) } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">Toleransi jarak dari titik bengkel (default 50m)</span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Titik Latitude Workshop</label>
                <input
                  type="number"
                  step={0.000001}
                  value={settings.hrd.officeLatitude}
                  onChange={(e) => setSettings({ ...settings, hrd: { ...settings.hrd, officeLatitude: Number(e.target.value) } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-[11px]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Titik Longitude Workshop</label>
                <input
                  type="number"
                  step={0.000001}
                  value={settings.hrd.officeLongitude}
                  onChange={(e) => setSettings({ ...settings, hrd: { ...settings.hrd, officeLongitude: Number(e.target.value) } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-[11px]"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: MANAJEMEN AKUN STAF & ROLE RBAC (USERS & ROLES)                    */}
      {/* ========================================================================= */}
      {activeTab === 'employees' && (
        <UserRoleManagementView currentRole={currentRole} />
      )}

      {/* ========================================================================= */}
      {/* TAB 6: DEMO & MANAJEMEN BASIS DATA                                        */}
      {/* ========================================================================= */}
      {activeTab === 'database' && (
        <div className="space-y-6">
          {/* Pesan Notifikasi Aksi Basis Data */}
          {dbActionMessage && (
            <div className={`p-4 rounded-2xl border text-xs font-bold flex items-center justify-between animate-fade-in ${dbActionMessage.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-400 text-emerald-800'
              : 'bg-rose-500/10 border-rose-400 text-rose-800'
              }`}>
              <div className="flex items-center gap-2">
                {dbActionMessage.type === 'success' ? (
                  <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                )}
                <span>{dbActionMessage.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setDbActionMessage(null)}
                className="text-slate-400 hover:text-slate-600 font-bold ml-4 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          )}

          {/* Banner Status & Statistik Basis Data */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-xl bg-slate-900 text-white">
                    <Database className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-black text-slate-900">
                      Pusat Manajemen Basis Data & Cadangan Sistem
                    </h3>
                    <p className="text-xs text-slate-500">
                      Pantau volume data sistem, cadangkan data fisik ke format JSON mandiri, atau bersihkan transaksi sebelum sistem diserahterimakan.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className={`px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 ${dbStats?.ordersCount === 0
                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                  : 'bg-indigo-100 text-indigo-900 border border-indigo-300'
                  }`}>
                  <span className={`w-2 h-2 rounded-full ${dbStats?.ordersCount === 0 ? 'bg-emerald-500' : 'bg-indigo-500'
                    }`} />
                  <span>
                    {dbStats?.ordersCount === 0
                      ? 'Mode Clean Slate (Siap Pakai)'
                      : 'Mode Operasional Aktif'}
                  </span>
                </span>

                <button
                  type="button"
                  onClick={fetchDatabaseStats}
                  disabled={isLoadingStats}
                  className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50 transition-colors"
                  title="Segarkan statistik data"
                >
                  <RefreshCw className={`h-4 w-4 ${isLoadingStats ? 'animate-spin text-indigo-600' : ''}`} />
                </button>
              </div>
            </div>

            {/* Statistik 5 Metrik Inti */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                <span className="block text-[11px] font-bold text-slate-500">Total SPK Pesanan</span>
                <span className="block text-xl font-black text-slate-900 mt-1">
                  {dbStats ? dbStats.ordersCount : '-'}
                </span>
                <span className="block text-[10px] text-slate-400 mt-0.5">Semua Tahapan</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                <span className="block text-[11px] font-bold text-slate-500">Transaksi Kas & Bank</span>
                <span className="block text-xl font-black text-slate-900 mt-1">
                  {dbStats ? dbStats.transactionsCount : '-'}
                </span>
                <span className="block text-[10px] text-slate-400 mt-0.5">Arus Kas Masuk/Keluar</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                <span className="block text-[11px] font-bold text-slate-500">Rekaman Absensi</span>
                <span className="block text-xl font-black text-slate-900 mt-1">
                  {dbStats ? dbStats.attendancesCount : '-'}
                </span>
                <span className="block text-[10px] text-slate-400 mt-0.5">Presensi Staf</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                <span className="block text-[11px] font-bold text-slate-500">Alokasi Meja Jahit</span>
                <span className="block text-xl font-black text-slate-900 mt-1">
                  {dbStats ? dbStats.allocationsCount : '-'}
                </span>
                <span className="block text-[10px] text-slate-400 mt-0.5">Jadwal Meja Kerja</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center col-span-2 sm:col-span-1">
                <span className="block text-[11px] font-bold text-slate-500">Akun Login Staf</span>
                <span className="block text-xl font-black text-indigo-700 mt-1">
                  {dbStats ? dbStats.employeesCount : '-'}
                </span>
                <span className="block text-[10px] text-emerald-600 font-bold mt-0.5">Terlindungi Permanen</span>
              </div>
            </div>
          </div>

          {/* 2 Modul Aksi: Clean Slate Reset & Backup/Restore */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* Kartu 2: Bersihkan Seluruh Transaksi (Clean Slate) */}
            <div className="rounded-3xl border border-rose-200 bg-gradient-to-b from-rose-50/70 to-white p-5 shadow-xs flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="p-2.5 rounded-2xl bg-rose-600 text-white shadow-xs">
                    <RotateCcw className="h-5 w-5" />
                  </span>
                  <span className="text-[10px] bg-rose-100 text-rose-800 font-black px-2.5 py-1 rounded-full uppercase">
                    Go-Live Bersih
                  </span>
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900">
                    Bersihkan Transaksi (Clean Slate)
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Hapus seluruh data SPK, transaksi keuangan, absensi, dan jadwal meja kerja agar sistem kembali bersih saat diserahkan ke pembeli baru untuk operasional nyata.
                  </p>
                </div>

                <div className="space-y-1.5 text-[11px] text-slate-700 bg-white/80 p-3 rounded-2xl border border-rose-100">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Profil Perusahaan & Logo Tetap Aman</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Rekening Bank & Parameter Tetap Aman</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Akun Login Staf & Sandi Tetap Aman</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-bold text-rose-800">
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                    <span>SPK & Riwayat Transaksi Dikosongkan</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setResetConfirmationInput('');
                  setIsResetModalOpen(true);
                }}
                className="w-full py-2.5 px-4 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs shadow-md shadow-rose-600/20 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
              >
                <Trash2 className="h-4 w-4" />
                <span>Bersihkan Seluruh Transaksi...</span>
              </button>
            </div>

            {/* Kartu 3: Cadangan & Pemulihan (Backup & Restore) */}
            <div className="rounded-3xl border border-slate-200 bg-gradient-to-b from-slate-50 to-white p-5 shadow-xs flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="p-2.5 rounded-2xl bg-slate-900 text-white shadow-xs">
                    <HardDrive className="h-5 w-5" />
                  </span>
                  <span className="text-[10px] bg-slate-200 text-slate-800 font-black px-2.5 py-1 rounded-full uppercase">
                    Keamanan Data
                  </span>
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900">
                    Cadangan & Pemulihan JSON
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Unduh cadangan fisik basis data ke format JSON mandiri atau pulihkan data kapan saja tanpa perlu bantuan tim teknis.
                  </p>
                </div>

                <div className="space-y-2 pt-1">
                  <a
                    href="/api/backup?token=ARMEY_OWNER_SECURE_KEY_2026"
                    download
                    className="w-full py-2.5 px-3.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-2xs"
                  >
                    <FileDown className="h-4 w-4 text-indigo-600" />
                    <span>Unduh File Cadangan JSON</span>
                  </a>

                  <input
                    type="file"
                    ref={backupFileInputRef}
                    accept=".json,application/json"
                    className="hidden"
                    onChange={handleRestoreBackupFile}
                  />

                  <button
                    type="button"
                    onClick={() => backupFileInputRef.current?.click()}
                    disabled={isRestoringDb}
                    className="w-full py-2.5 px-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-2xs disabled:opacity-50"
                  >
                    <FileUp className="h-4 w-4 text-emerald-400" />
                    <span>{isRestoringDb ? 'Memulihkan Basis Data...' : 'Pulihkan dari File JSON'}</span>
                  </button>
                </div>
              </div>

              <p className="text-[10px] text-slate-400 leading-tight">
                Sistem otomatis membuat arsip penyelamat setiap kali proses pemulihan dijalankan.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL KONFIRMASI BERSIHKAN TRANSAKSI (CLEAN SLATE)                        */}
      {/* ========================================================================= */}
      {isResetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-rose-300 shadow-2xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-rose-100 text-rose-700">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <h3 className="text-base font-black text-rose-950">
                  Konfirmasi Bersihkan Transaksi
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsResetModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700">
              <p className="leading-relaxed">
                Tindakan ini akan <b>menghapus seluruh transaksi, pesanan SPK, jadwal meja jahit, dan rekaman absensi</b>.
              </p>

              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                  Data yang Tetap Tersimpan Aman:
                </p>
                <ul className="list-disc pl-5 text-[11px] space-y-0.5 text-emerald-800">
                  <li>Nama PT, profil perusahaan, logo, dan stempel</li>
                  <li>Rekening bank resmi & parameter keuangan</li>
                  <li>Akun login Administrator & staf</li>
                </ul>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  Untuk melanjutkan, ketik persis: <span className="font-mono text-rose-700 font-black">RESET-PRODUKSI</span>
                </label>
                <input
                  type="text"
                  placeholder="Ketik RESET-PRODUKSI..."
                  value={resetConfirmationInput}
                  onChange={(e) => setResetConfirmationInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-sm tracking-wider uppercase text-rose-950 focus:ring-2 focus:ring-rose-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsResetModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleResetCleanSlate}
                disabled={resetConfirmationInput.trim() !== 'RESET-PRODUKSI' || isResettingDb}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs shadow-md shadow-rose-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                <Trash2 className="h-4 w-4" />
                <span>{isResettingDb ? 'Membersihkan...' : 'Eksekusi Clean Slate'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL TAMBAH / EDIT REKENING BANK                                         */}
      {/* ========================================================================= */}
      {isAddBankModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Wallet className="h-5 w-5 text-emerald-600" />
                {editingBankId ? 'Edit Rekening Bank Resmi' : 'Tambah Rekening Bank Resmi'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsAddBankModalOpen(false);
                  setEditingBankId(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddBankAccount} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Bank</label>
                <select
                  value={newBankName}
                  onChange={(e) => setNewBankName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-900"
                >
                  <option value="BCA">BCA (Bank Central Asia)</option>
                  <option value="MANDIRI">Bank Mandiri</option>
                  <option value="BRI">BRI (Bank Rakyat Indonesia)</option>
                  <option value="BNI">BNI (Bank Negara Indonesia)</option>
                  <option value="BSI">BSI (Bank Syariah Indonesia)</option>
                  <option value="CIMB">CIMB Niaga</option>
                  <option value="PERMATA">Bank Permata</option>
                  <option value="LAINNYA">LAINNYA (Ketik Nama Bank Sendiri)</option>
                </select>
                {newBankName === 'LAINNYA' && (
                  <input
                    type="text"
                    required
                    placeholder="Ketik nama bank (misal: SEA BANK / BANK JAGO / BPD)"
                    value={newBankCustomName}
                    onChange={(e) => setNewBankCustomName(e.target.value)}
                    className="mt-2 w-full px-3 py-2 rounded-xl border border-slate-300 font-bold uppercase text-slate-900"
                  />
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nomor Rekening</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: 8161177699"
                  value={newBankNumber}
                  onChange={(e) => setNewBankNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Atas Nama Pemilik Rekening</label>
                <input
                  type="text"
                  required
                  value={newBankHolder}
                  onChange={(e) => setNewBankHolder(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Kantor Cabang (Opsional)</label>
                <input
                  type="text"
                  placeholder="Contoh: KCU Cirebon"
                  value={newBankBranch}
                  onChange={(e) => setNewBankBranch(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={newBankIsDefault}
                  onChange={(e) => setNewBankIsDefault(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="font-bold text-slate-700">Jadikan Rekening Utama di Invoice</span>
              </label>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddBankModalOpen(false);
                    setEditingBankId(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer shadow-xs"
                >
                  {editingBankId ? 'Simpan Perubahan Rekening' : 'Tambahkan & Simpan Rekening'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL EDIT AKUN / RESET PASSWORD KARYAWAN                                 */}
      {/* ========================================================================= */}
      {editingEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-indigo-600" />
                Kelola Akun Staf: {editingEmployee.fullName}
              </h3>
              <button
                type="button"
                onClick={() => setEditingEmployee(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEmployeeChanges} className="space-y-3.5 text-xs">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Username Login:</span>
                  <span className="font-mono font-bold text-slate-900">{editingEmployee.username}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Jabatan:</span>
                  <span className="font-semibold text-slate-700">{editingEmployee.position}</span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Reset Password Baru (Kosongkan jika tidak ingin ganti)
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Masukkan password baru..."
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-slate-900 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Divisi / Hak Akses (Role)</label>
                <select
                  value={editingEmployee.division}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, division: e.target.value as UserRole })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-900 uppercase"
                >
                  <option value="owner">OWNER (Direktur Utama)</option>
                  <option value="admin">ADMIN (Administrator)</option>
                  <option value="desain">DESAIN (Studio Tim Desain)</option>
                  <option value="produksi">PRODUKSI (Workshop Konveksi)</option>
                  <option value="marketing">MARKETING (Sales & Closing)</option>
                  <option value="digital_marketing">DIGITAL MARKETING</option>
                  <option value="content">CONTENT CREATOR</option>
                  <option value="purchasing">PURCHASING (Gudang & Bahan)</option>
                  <option value="shipping">SHIPPING (Ekspedisi & Kirim)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Status Keaktifan Akun</label>
                <select
                  value={editingEmployee.status}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, status: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                >
                  <option value="AKTIF">🟢 AKTIF (Dapat Login ke ERP)</option>
                  <option value="CUTI">🟡 CUTI SEMENTARA</option>
                  <option value="NONAKTIF">🔴 NONAKTIF (Resign / Akses Dicabut)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingEmployee(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer shadow-xs"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
