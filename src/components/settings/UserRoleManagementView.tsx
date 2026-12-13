'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Users,
  Shield,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Edit2,
  Trash2,
  Check,
  X,
  Eye,
  EyeOff,
  Lock,
  KeyRound,
  CheckSquare,
  Square,
  ShieldCheck,
  UserCheck,
  UserX,
  MoreVertical,
  ChevronDown,
  Layers,
  LayoutDashboard,
  GitMerge,
  Video,
  Target,
  Handshake,
  Share2,
  Building2,
  Award,
  Tag,
  Shirt,
  Clock,
  Table,
  Calendar,
  Palette,
  Camera,
  Boxes,
  ShoppingBag,
  FileText,
  Truck,
  Calculator,
  QrCode,
  Scissors,
  Bot,
  DollarSign,
  Radio,
  Database,
  Settings,
  Receipt,
  Wallet,
  Scale,
  Sparkles,
  FileSpreadsheet,
  Compass,
  BellRing,
  ClipboardList,
  MessageSquare,
} from 'lucide-react';
import { ArmeyOfficialEmployee } from '@/lib/officialEmployeesData';
import {
  RolePermissionConfig,
  ERP_SIDEBAR_MENUS,
  ERP_SIDEBAR_MENU_CATEGORIES,
  ErpSidebarMenuItem,
  ErpMenuCategory,
  ALL_MENU_IDS,
  DEFAULT_ROLES,
  getStoredRoles,
  fetchRolesFromServer,
  saveRoleToServer,
  deleteRoleFromServer,
  normalizeRoleKey,
} from '@/lib/rolePermissionService';

interface UserRoleManagementViewProps {
  onBack?: () => void;
  currentRole?: string;
}

export const UserRoleManagementView: React.FC<UserRoleManagementViewProps> = ({
  onBack,
  currentRole = 'owner',
}) => {
  // Tab State: 'users' (Semua Pengguna) atau 'roles' (All Role)
  const [activeTab, setActiveTab] = useState<'users' | 'roles'>('roles');

  // Search Queries
  const [searchQuery, setSearchQuery] = useState('');
  const [modalMenuSearch, setModalMenuSearch] = useState('');

  // Pagination State
  const [usersPage, setUsersPage] = useState(1);
  const [rolesPage, setRolesPage] = useState(1);
  const itemsPerPage = 8;

  // Data State: Employees & Roles
  const [employees, setEmployees] = useState<ArmeyOfficialEmployee[]>([]);
  const [roles, setRoles] = useState<RolePermissionConfig[]>(DEFAULT_ROLES);
  const [isLoading, setIsLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal State: Role Modal
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RolePermissionConfig | null>(null);
  const [roleNameInput, setRoleNameInput] = useState('');
  const [roleDescriptionInput, setRoleDescriptionInput] = useState('');
  const [rolePermissionsInput, setRolePermissionsInput] = useState<string[]>([]);

  // Modal State: View Role Permissions Detail
  const [viewingDetailRole, setViewingDetailRole] = useState<RolePermissionConfig | null>(null);

  // Modal State: User Modal
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ArmeyOfficialEmployee | null>(null);
  const [userFullName, setUserFullName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [userRole, setUserRole] = useState('admin');
  const [userStatus, setUserStatus] = useState<'AKTIF' | 'NONAKTIF'>('AKTIF');
  const [userUsername, setUserUsername] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [userPosition, setUserPosition] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Dropdown action popup tracking
  const [openActionDropdownId, setOpenActionDropdownId] = useState<string | null>(null);

  // =========================================================================
  // MEMUAT DATA EMPLOYEES & ROLES
  // =========================================================================
  const loadData = async () => {
    setIsLoading(true);
    try {
      const localRoles = getStoredRoles();
      setRoles(localRoles);

      const serverRoles = await fetchRolesFromServer();
      if (serverRoles && serverRoles.length > 0) {
        setRoles(serverRoles);
      }

      const empRes = await fetch('/api/employees', {
        headers: {
          'x-armey-client': 'armey-erp-web',
          'x-armey-auth-role': currentRole || 'owner',
        },
        cache: 'no-store',
      });

      if (empRes.ok) {
        const empJson = await empRes.json();
        if (empJson.success && Array.isArray(empJson.data)) {
          setEmployees(empJson.data);
        }
      }
    } catch (err) {
      console.warn('[UserRoleManagementView] Gagal memuat data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    const handleRolesUpdate = (e: any) => {
      if (e.detail && Array.isArray(e.detail)) {
        setRoles(e.detail);
      }
    };

    window.addEventListener('armey_roles_updated', handleRolesUpdate);
    return () => {
      window.removeEventListener('armey_roles_updated', handleRolesUpdate);
    };
  }, [currentRole]);

  useEffect(() => {
    if (actionMessage) {
      const timer = setTimeout(() => setActionMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [actionMessage]);

  // =========================================================================
  // FILTERING & PAGINATION: USERS
  // =========================================================================
  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (u) =>
        (u.fullName || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        (u.division || '').toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q)
    );
  }, [employees, searchQuery]);

  const totalUserPages = Math.max(1, Math.ceil(filteredUsers.length / itemsPerPage));
  const paginatedUsers = useMemo(() => {
    const start = (usersPage - 1) * itemsPerPage;
    return filteredUsers.slice(start, start + itemsPerPage);
  }, [filteredUsers, usersPage]);

  // =========================================================================
  // FILTERING & PAGINATION: ROLES
  // =========================================================================
  const filteredRoles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return roles;
    return roles.filter(
      (r) =>
        (r.name || '').toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q)
    );
  }, [roles, searchQuery]);

  const totalRolePages = Math.max(1, Math.ceil(filteredRoles.length / itemsPerPage));
  const paginatedRoles = useMemo(() => {
    const start = (rolesPage - 1) * itemsPerPage;
    return filteredRoles.slice(start, start + itemsPerPage);
  }, [filteredRoles, rolesPage]);

  // =========================================================================
  // HANDLERS: ROLE MANAGEMENT
  // =========================================================================
  const handleOpenAddRole = () => {
    setEditingRole(null);
    setRoleNameInput('');
    setRoleDescriptionInput('');
    setRolePermissionsInput(['dashboard', 'vision_mission']);
    setModalMenuSearch('');
    setIsRoleModalOpen(true);
  };

  const handleOpenEditRole = (role: RolePermissionConfig) => {
    setEditingRole(role);
    setRoleNameInput(role.name);
    setRoleDescriptionInput(role.description || '');
    setRolePermissionsInput([...role.permissions]);
    setModalMenuSearch('');
    setIsRoleModalOpen(true);
    setOpenActionDropdownId(null);
  };

  const handleToggleMenuPermission = (menuId: string) => {
    if (editingRole && normalizeRoleKey(editingRole.name) === 'owner') return;

    setRolePermissionsInput((prev) =>
      prev.includes(menuId) ? prev.filter((id) => id !== menuId) : [...prev, menuId]
    );
  };

  const handleToggleCategory = (category: ErpMenuCategory) => {
    if (editingRole && normalizeRoleKey(editingRole.name) === 'owner') return;

    const catItems = ERP_SIDEBAR_MENUS.filter((m) => m.category === category).map((m) => m.id);
    const allSelected = catItems.every((id) => rolePermissionsInput.includes(id));

    if (allSelected) {
      // Hapus seluruh item di kategori ini
      setRolePermissionsInput((prev) => prev.filter((id) => !catItems.includes(id)));
    } else {
      // Tambahkan seluruh item di kategori ini
      setRolePermissionsInput((prev) => Array.from(new Set([...prev, ...catItems])));
    }
  };

  const handleSelectAllMenus = () => {
    setRolePermissionsInput([...ALL_MENU_IDS]);
  };

  const handleDeselectAllMenus = () => {
    if (editingRole && normalizeRoleKey(editingRole.name) === 'owner') return;
    setRolePermissionsInput(['dashboard']);
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = roleNameInput.trim();
    if (!cleanName) {
      alert('Nama Role wajib diisi.');
      return;
    }

    const isOwner = normalizeRoleKey(cleanName) === 'owner';
    const roleId =
      editingRole?.id ||
      `role-${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now().toString().slice(-4)}`;

    const rolePayload: RolePermissionConfig = {
      id: roleId,
      name: cleanName,
      description: roleDescriptionInput.trim() || `Hak akses menu sidebar untuk peran ${cleanName}`,
      permissions: isOwner ? [...ALL_MENU_IDS] : rolePermissionsInput,
      isSystem: isOwner || editingRole?.isSystem || false,
      createdAt: editingRole?.createdAt || new Date().toISOString(),
    };

    const res = await saveRoleToServer(rolePayload);
    if (res.success) {
      setActionMessage({
        type: 'success',
        text: `Role "${cleanName}" berhasil disimpan dengan ${rolePayload.permissions.length} menu sidebar diizinkan!`,
      });
      setIsRoleModalOpen(false);
      setRoles(getStoredRoles());
    } else {
      setActionMessage({ type: 'error', text: res.message || 'Gagal menyimpan role.' });
    }
  };

  const handleDeleteRole = async (role: RolePermissionConfig) => {
    setOpenActionDropdownId(null);
    if (role.isSystem || normalizeRoleKey(role.name) === 'owner') {
      alert('Role sistem "Owner" tidak dapat dihapus demi keamanan hak akses master.');
      return;
    }

    if (
      !confirm(
        `Apakah Anda yakin ingin menghapus role "${role.name}"? Pengguna dengan role ini mungkin akan kehilangan hak akses yang sesuai.`
      )
    ) {
      return;
    }

    const res = await deleteRoleFromServer(role.id);
    if (res.success) {
      setActionMessage({ type: 'success', text: `Role "${role.name}" berhasil dihapus dari sistem.` });
      setRoles(getStoredRoles());
    } else {
      setActionMessage({ type: 'error', text: res.message || 'Gagal menghapus role.' });
    }
  };

  // =========================================================================
  // HANDLERS: USER MANAGEMENT
  // =========================================================================
  const handleOpenAddUser = () => {
    setEditingUser(null);
    setUserFullName('');
    setUserEmail('');
    setUserPhone('');
    setUserRole(roles[1]?.name || 'admin');
    setUserStatus('AKTIF');
    setUserUsername('');
    setUserPassword('');
    setUserPosition('');
    setShowPassword(false);
    setIsUserModalOpen(true);
  };

  const handleOpenEditUser = (user: ArmeyOfficialEmployee) => {
    setEditingUser(user);
    setUserFullName(user.fullName || '');
    setUserEmail(user.email || '');
    setUserPhone(user.phone || '');
    setUserRole((user.role || user.division || 'admin').toLowerCase());
    setUserStatus(user.status === 'NONAKTIF' ? 'NONAKTIF' : 'AKTIF');
    setUserUsername(user.username || '');
    setUserPassword(user.password || '');
    setUserPosition(user.position || '');
    setShowPassword(false);
    setIsUserModalOpen(true);
    setOpenActionDropdownId(null);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userFullName.trim()) {
      alert('Nama Lengkap wajib diisi.');
      return;
    }
    if (!userUsername.trim()) {
      alert('Username Login wajib diisi.');
      return;
    }
    if (!editingUser && !userPassword.trim()) {
      alert('Password Login wajib diisi untuk pengguna baru.');
      return;
    }

    const cleanUsername = userUsername.trim().toLowerCase();
    const cleanRole = userRole.trim().toLowerCase();

    const duplicate = employees.find(
      (emp) => emp.username.toLowerCase() === cleanUsername && (!editingUser || emp.id !== editingUser.id)
    );
    if (duplicate) {
      alert(`Username "${cleanUsername}" sudah digunakan oleh karyawan ${duplicate.fullName}. Harap gunakan username lain.`);
      return;
    }

    const empId = editingUser?.id || `ARM-EMP-${Math.floor(100000 + Math.random() * 900000)}`;

    const userPayload: ArmeyOfficialEmployee = {
      id: empId,
      fullName: userFullName.trim(),
      email: userEmail.trim(),
      phone: userPhone.trim(),
      division: editingUser?.division || (cleanRole as any),
      role: userRole,
      position: userPosition.trim() || `Staff ${userRole}`,
      status: userStatus,
      username: cleanUsername,
      ...(userPassword.trim()
        ? { password: userPassword.trim() }
        : (!editingUser ? { password: 'andhara2026password' } : {})),
      address: editingUser?.address || 'Cirebon',
      nik: editingUser?.nik || '3200000000000000',
      joinDate: editingUser?.joinDate || new Date().toISOString().split('T')[0],
      contractDuration: editingUser?.contractDuration || '1 Tahun (PKWT)',
      bankName: editingUser?.bankName || 'BCA',
      bankAccount: editingUser?.bankAccount || '-',
      bankHolder: editingUser?.bankHolder || userFullName.trim(),
      avatar: editingUser?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80',
      baseSalary: editingUser?.baseSalary || 2500000,
      mealAllowancePerDay: editingUser?.mealAllowancePerDay || 8500,
      enrolledFaceUrl: editingUser?.enrolledFaceUrl || '',
    };

    try {
      const res = await fetch('/api/employees', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-armey-client': 'armey-erp-web',
          'x-armey-auth-role': currentRole || 'owner',
        },
        body: JSON.stringify({ employee: userPayload }),
      });

      if (res.ok) {
        setActionMessage({
          type: 'success',
          text: `Pengguna "${userPayload.fullName}" berhasil ${editingUser ? 'diperbarui' : 'dibuat'} dengan role ${userPayload.role || userPayload.division}!`,
        });
        setIsUserModalOpen(false);
        loadData();
      } else {
        const errJson = await res.json();
        setActionMessage({ type: 'error', text: errJson.message || 'Gagal menyimpan pengguna ke database server.' });
      }
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err?.message || 'Terjadi kesalahan jaringan.' });
    }
  };

  const handleDeleteUser = async (user: ArmeyOfficialEmployee) => {
    setOpenActionDropdownId(null);
    if (user.division === 'owner') {
      alert('Akun Direktur Utama / Master Owner tidak dapat dihapus demi keamanan operasional ERP.');
      return;
    }

    if (
      !confirm(
        `Apakah Anda yakin ingin menghapus akun pengguna "${user.fullName}" (${user.username})? Tindakan ini tidak dapat dibatalkan.`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/employees?id=${encodeURIComponent(user.id)}`, {
        method: 'DELETE',
        headers: {
          'x-armey-client': 'armey-erp-web',
          'x-armey-auth-role': currentRole || 'owner',
        },
      });

      if (res.ok) {
        setActionMessage({ type: 'success', text: `Pengguna "${user.fullName}" berhasil dihapus dari sistem.` });
        loadData();
      } else {
        const errJson = await res.json();
        setActionMessage({ type: 'error', text: errJson.message || 'Gagal menghapus pengguna.' });
      }
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err?.message || 'Terjadi kesalahan jaringan.' });
    }
  };

  const handleToggleUserStatus = async (user: ArmeyOfficialEmployee) => {
    setOpenActionDropdownId(null);
    if (user.division === 'owner') {
      alert('Status akun Owner harus selalu AKTIF.');
      return;
    }

    const nextStatus = user.status === 'AKTIF' ? 'NONAKTIF' : 'AKTIF';
    try {
      const res = await fetch('/api/employees', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-armey-client': 'armey-erp-web',
          'x-armey-auth-role': currentRole || 'owner',
        },
        body: JSON.stringify({ id: user.id, status: nextStatus }),
      });

      if (res.ok) {
        setActionMessage({
          type: 'success',
          text: `Status akun "${user.fullName}" diubah menjadi ${nextStatus}.`,
        });
        loadData();
      }
    } catch (err) {
      console.warn('Gagal ubah status:', err);
    }
  };

  return (
    <div className="space-y-4">
      {/* ========================================================================= */}
      {/* NOTIFIKASI TOAST BANNER                                                   */}
      {/* ========================================================================= */}
      {actionMessage && (
        <div
          className={`p-3 rounded-2xl text-xs font-bold flex items-center justify-between gap-2 shadow-xs transition-all animate-in fade-in slide-in-from-top-2 ${
            actionMessage.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionMessage.type === 'success' ? (
              <Check className="h-4 w-4 text-emerald-600 shrink-0" />
            ) : (
              <X className="h-4 w-4 text-rose-600 shrink-0" />
            )}
            <span>{actionMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionMessage(null)}
            className="text-slate-400 hover:text-slate-600 cursor-pointer font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* HEADER NAVIGASI: TOMBOL KEMBALI & TABS USERS / ROLE                        */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-4 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Sisi Kiri: Tombol Kembali & Tab Navigasi */}
        <div className="flex flex-wrap items-center gap-2">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
              title="Kembali ke Menu Pengaturan Utama"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Kembali</span>
            </button>
          )}

          <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => {
                setActiveTab('users');
                setSearchQuery('');
              }}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'users'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Users ({employees.length})
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('roles');
                setSearchQuery('');
              }}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'roles'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Role & Hak Akses Menu ({roles.length})
            </button>
          </div>
        </div>

        {/* Sisi Kanan: Search Bar & Tombol Aksi Tambah */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder={activeTab === 'users' ? 'Cari nama, email, telp...' : 'Cari nama role...'}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setUsersPage(1);
                setRolesPage(1);
              }}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-300 font-medium focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          {activeTab === 'users' ? (
            <button
              type="button"
              onClick={handleOpenAddUser}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-95 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Buat Pengguna Baru</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleOpenAddRole}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-95 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add New Role</span>
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* KONTEN TAB 1: USERS (SEMUA PENGGUNA)                                      */}
      {/* ========================================================================= */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase text-[10px] tracking-wider font-bold">
                <tr>
                  <th className="p-3">Nama Lengkap</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Telp</th>
                  <th className="p-3">Role</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-center">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400 italic">
                      Memuat daftar pengguna...
                    </td>
                  </tr>
                ) : paginatedUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400 italic">
                      Tidak ada pengguna yang cocok dengan kriteria pencarian &quot;{searchQuery}&quot;.
                    </td>
                  </tr>
                ) : (
                  paginatedUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs shrink-0 uppercase">
                            {user.fullName?.charAt(0) || 'U'}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 block">{user.fullName}</span>
                            <span className="text-[10px] text-slate-400 font-mono">@{user.username}</span>
                          </div>
                        </div>
                      </td>

                      <td className="p-3 font-medium text-slate-600">
                        {user.email || <span className="text-slate-300 italic">-</span>}
                      </td>

                      <td className="p-3 font-mono text-slate-600">
                        {user.phone || <span className="text-slate-300 italic">-</span>}
                      </td>

                      <td className="p-3">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-800 border border-slate-200">
                          {user.role || user.division}
                        </span>
                      </td>

                      <td className="p-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            user.status === 'AKTIF'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              user.status === 'AKTIF' ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                          />
                          <span>{user.status === 'AKTIF' ? 'Active' : 'Inactive'}</span>
                        </span>
                      </td>

                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditUser(user)}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-indigo-50 hover:text-indigo-600 text-slate-500 transition-colors cursor-pointer"
                            title="Edit Kredensial & Role"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>

                          {user.division !== 'owner' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleToggleUserStatus(user)}
                                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                  user.status === 'AKTIF'
                                    ? 'border-slate-200 hover:bg-amber-50 hover:text-amber-600 text-slate-500'
                                    : 'border-slate-200 hover:bg-emerald-50 hover:text-emerald-600 text-slate-500'
                                }`}
                                title={user.status === 'AKTIF' ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
                              >
                                {user.status === 'AKTIF' ? (
                                  <UserX className="h-3.5 w-3.5" />
                                ) : (
                                  <UserCheck className="h-3.5 w-3.5" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteUser(user)}
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 hover:text-rose-600 text-slate-500 transition-colors cursor-pointer"
                                title="Hapus Pengguna"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Navigasi Pagination */}
          <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>
              Menampilkan {paginatedUsers.length} dari {filteredUsers.length} pengguna
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setUsersPage(1)}
                disabled={usersPage === 1}
                className="p-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                title="Halaman Pertama"
              >
                <ChevronsLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setUsersPage((p) => Math.max(1, p - 1))}
                disabled={usersPage === 1}
                className="p-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                title="Halaman Sebelumnya"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>

              <span className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold text-xs">
                {usersPage}
              </span>

              <button
                type="button"
                onClick={() => setUsersPage((p) => Math.min(totalUserPages, p + 1))}
                disabled={usersPage === totalUserPages}
                className="p-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                title="Halaman Berikutnya"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setUsersPage(totalUserPages)}
                disabled={usersPage === totalUserPages}
                className="p-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                title="Halaman Terakhir"
              >
                <ChevronsRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* KONTEN TAB 2: ROLE (ALL ROLE & HAK AKSES SELURUH MENU SIDEBAR)            */}
      {/* ========================================================================= */}
      {activeTab === 'roles' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase text-[10px] tracking-wider font-bold">
                <tr>
                  <th className="p-3 w-48">Role & Deskripsi</th>
                  <th className="p-3">Hak Akses Menu Sidebar ({ERP_SIDEBAR_MENUS.length} Menu)</th>
                  <th className="p-3 text-center w-36">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={3} className="p-8 text-center text-slate-400 italic">
                      Memuat daftar role...
                    </td>
                  </tr>
                ) : paginatedRoles.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="p-8 text-center text-slate-400 italic">
                      Tidak ada role yang cocok dengan pencarian &quot;{searchQuery}&quot;.
                    </td>
                  </tr>
                ) : (
                  paginatedRoles.map((role) => {
                    const isOwner = normalizeRoleKey(role.name) === 'owner';
                    const isDropdownOpen = openActionDropdownId === role.id;
                    const allowedCount = isOwner ? ERP_SIDEBAR_MENUS.length : role.permissions.length;

                    // Hitung menu yang aktif per kategori
                    const activeCategories = ERP_SIDEBAR_MENU_CATEGORIES.filter((cat) => {
                      if (isOwner) return true;
                      const catMenuIds = ERP_SIDEBAR_MENUS.filter((m) => m.category === cat).map((m) => m.id);
                      return catMenuIds.some((id) => role.permissions.includes(id));
                    });

                    return (
                      <tr key={role.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3 align-top">
                          <div className="space-y-1">
                            <span className="font-black text-slate-900 block text-xs flex items-center gap-1.5">
                              {role.name}
                              {isOwner && (
                                <span className="text-[9px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.2 rounded-full border border-amber-300">
                                  MASTER
                                </span>
                              )}
                            </span>
                            {role.description && (
                              <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed">
                                {role.description}
                              </p>
                            )}
                          </div>
                        </td>

                        <td className="p-3 align-top">
                          <div className="space-y-2">
                            {/* Ringkasan Jumlah Menu Diizinkan */}
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                  isOwner || allowedCount === ERP_SIDEBAR_MENUS.length
                                    ? 'bg-purple-100 text-purple-800 border border-purple-200'
                                    : allowedCount > 0
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                    : 'bg-slate-100 text-slate-600 border border-slate-200'
                                }`}
                              >
                                {isOwner ? `Semua ${ERP_SIDEBAR_MENUS.length} Menu Diizinkan (100%)` : `${allowedCount} dari ${ERP_SIDEBAR_MENUS.length} Menu Diizinkan`}
                              </span>

                              <button
                                type="button"
                                onClick={() => setViewingDetailRole(role)}
                                className="text-[10px] text-indigo-600 hover:text-indigo-800 font-bold underline cursor-pointer"
                              >
                                Lihat Rincian Menu
                              </button>
                            </div>

                            {/* Badge Kategori Menu Aktif */}
                            <div className="flex flex-wrap items-center gap-1.5">
                              {activeCategories.map((cat) => {
                                const catItemCount = ERP_SIDEBAR_MENUS.filter((m) => m.category === cat).length;
                                const activeInCat = isOwner
                                  ? catItemCount
                                  : ERP_SIDEBAR_MENUS.filter((m) => m.category === cat && role.permissions.includes(m.id)).length;

                                return (
                                  <span
                                    key={cat}
                                    className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-sky-50 text-sky-800 border border-sky-200/90 shadow-2xs flex items-center gap-1"
                                    title={`${activeInCat} dari ${catItemCount} menu di ${cat}`}
                                  >
                                    <span>{cat}</span>
                                    <span className="font-mono text-[9px] bg-sky-200/60 px-1 rounded-sm text-sky-900 font-bold">
                                      {activeInCat}
                                    </span>
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        </td>

                        <td className="p-3 align-top text-center relative">
                          <div className="inline-block relative text-left">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenActionDropdownId((prev) => (prev === role.id ? null : role.id))
                              }
                              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                            >
                              <span>Tindakan</span>
                              <ChevronDown className="h-3 w-3 text-slate-400" />
                            </button>

                            {isDropdownOpen && (
                              <div className="absolute right-0 mt-1 w-44 rounded-xl bg-white border border-slate-200 shadow-lg py-1 z-20 animate-in fade-in zoom-in-95">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditRole(role)}
                                  className="w-full text-left px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 flex items-center gap-2 cursor-pointer"
                                >
                                  <Edit2 className="h-3.5 w-3.5 text-indigo-600" />
                                  <span>Atur Hak Akses Menu</span>
                                </button>

                                {!role.isSystem && !isOwner && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteRole(role)}
                                    className="w-full text-left px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer border-t border-slate-100"
                                  >
                                    <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                                    <span>Hapus Role</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Navigasi Pagination */}
          <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>
              Menampilkan {paginatedRoles.length} dari {filteredRoles.length} role
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setRolesPage(1)}
                disabled={rolesPage === 1}
                className="p-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                title="Halaman Pertama"
              >
                <ChevronsLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setRolesPage((p) => Math.max(1, p - 1))}
                disabled={rolesPage === 1}
                className="p-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                title="Halaman Sebelumnya"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>

              <span className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold text-xs">
                {rolesPage}
              </span>

              <button
                type="button"
                onClick={() => setRolesPage((p) => Math.min(totalRolePages, p + 1))}
                disabled={rolesPage === totalRolePages}
                className="p-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                title="Halaman Berikutnya"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setRolesPage(totalRolePages)}
                disabled={rolesPage === totalRolePages}
                className="p-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                title="Halaman Terakhir"
              >
                <ChevronsRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL DIALOG: TAMBAH ROLE BARU / ATUR HAK AKSES SELURUH MENU SIDEBAR      */}
      {/* ========================================================================= */}
      {isRoleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  {editingRole ? `Atur Hak Akses Menu Sidebar: ${editingRole.name}` : 'Tambah Role Baru & Hak Akses Menu'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Centang menu-menu di bawah ini untuk menentukan apa saja yang muncul di bilah sisi kiri saat divisi ini login ke ERP.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRoleModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-200 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSaveRole} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
              {/* Data Identitas Role */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Nama Role <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Marketing, Supervisor Produksi, Kasir"
                    value={roleNameInput}
                    onChange={(e) => setRoleNameInput(e.target.value)}
                    disabled={editingRole ? normalizeRoleKey(editingRole.name) === 'owner' : false}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-bold text-slate-900 bg-white focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Keterangan / Fungsi Role
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Menangani penjualan, CRM dan follow-up pemesanan"
                    value={roleDescriptionInput}
                    onChange={(e) => setRoleDescriptionInput(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-medium bg-white focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Bilah Kontrol Hak Akses */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-800">
                    Pilihan Hak Akses Menu Sidebar
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono">
                    {editingRole && normalizeRoleKey(editingRole.name) === 'owner'
                      ? `${ERP_SIDEBAR_MENUS.length} (Semua Aktif)`
                      : `${rolePermissionsInput.length} / ${ERP_SIDEBAR_MENUS.length} Dipilih`}
                  </span>
                </div>

                {(!editingRole || normalizeRoleKey(editingRole.name) !== 'owner') && (
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                      <input
                        type="text"
                        placeholder="Saring nama menu..."
                        value={modalMenuSearch}
                        onChange={(e) => setModalMenuSearch(e.target.value)}
                        className="pl-8 pr-3 py-1 text-xs rounded-xl border border-slate-300 font-medium w-44 bg-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleSelectAllMenus}
                      className="px-3 py-1 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs border border-indigo-200 cursor-pointer"
                    >
                      Pilih Semua
                    </button>
                    <button
                      type="button"
                      onClick={handleDeselectAllMenus}
                      className="px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-300 cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                )}
              </div>

              {editingRole && normalizeRoleKey(editingRole.name) === 'owner' && (
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium leading-relaxed">
                  Role Owner adalah Super Administrator master sistem. Seluruh menu bilah sisi kiri diaktifkan otomatis dan tidak dapat dinonaktifkan demi integritas akses darurat perusahaan.
                </div>
              )}

              {/* Grid 8 Kategori Menu Sidebar */}
              <div className="space-y-4">
                {ERP_SIDEBAR_MENU_CATEGORIES.map((category) => {
                  const catItems = ERP_SIDEBAR_MENUS.filter(
                    (m) =>
                      m.category === category &&
                      (!modalMenuSearch.trim() ||
                        m.label.toLowerCase().includes(modalMenuSearch.trim().toLowerCase()) ||
                        m.id.toLowerCase().includes(modalMenuSearch.trim().toLowerCase()))
                  );

                  if (catItems.length === 0) return null;

                  const allCatItems = ERP_SIDEBAR_MENUS.filter((m) => m.category === category);
                  const selectedInCat = allCatItems.filter((m) => rolePermissionsInput.includes(m.id)).length;
                  const isCatAllSelected = selectedInCat === allCatItems.length;

                  return (
                    <div
                      key={category}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3"
                    >
                      {/* Category Header */}
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-black text-xs text-slate-900">{category}</span>
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-mono">
                            {selectedInCat} / {allCatItems.length}
                          </span>
                        </div>

                        {(!editingRole || normalizeRoleKey(editingRole.name) !== 'owner') && (
                          <button
                            type="button"
                            onClick={() => handleToggleCategory(category)}
                            className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                          >
                            {isCatAllSelected ? 'Batal Semua' : 'Pilih Semua Kategori Ini'}
                          </button>
                        )}
                      </div>

                      {/* Items Checklist Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                        {catItems.map((item) => {
                          const isChecked =
                            editingRole && normalizeRoleKey(editingRole.name) === 'owner'
                              ? true
                              : rolePermissionsInput.includes(item.id);

                          return (
                            <label
                              key={item.id}
                              className={`flex items-start gap-2.5 p-2 rounded-xl border text-xs cursor-pointer select-none transition-all ${
                                isChecked
                                  ? 'bg-indigo-50/70 border-indigo-200 text-indigo-950 font-bold'
                                  : 'bg-slate-50/50 border-slate-200/80 text-slate-700 hover:bg-slate-100/70 font-medium'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleMenuPermission(item.id)}
                                disabled={editingRole ? normalizeRoleKey(editingRole.name) === 'owner' : false}
                                className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                              />
                              <div className="min-w-0">
                                <span className="block leading-tight">{item.label}</span>
                                <span className="text-[9px] font-mono text-slate-400 block mt-0.5 font-normal">
                                  {item.id}
                                </span>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Modal Footer Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100 shrink-0">
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer active:scale-95"
                >
                  Simpan Hak Akses Role
                </button>
                <button
                  type="button"
                  onClick={() => setIsRoleModalOpen(false)}
                  className="px-5 py-2 rounded-xl bg-slate-500 hover:bg-slate-600 text-white font-bold text-xs shadow-xs transition-all cursor-pointer active:scale-95"
                >
                  Batalkan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL DIALOG: LIHAT RINCIAN MENU ROLE                                     */}
      {/* ========================================================================= */}
      {viewingDetailRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Daftar Menu Diizinkan: {viewingDetailRole.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Berikut adalah seluruh menu pada bilah sisi kiri yang dapat dilihat dan diakses oleh role ini.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingDetailRole(null)}
                className="p-1.5 rounded-xl hover:bg-slate-200 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {ERP_SIDEBAR_MENU_CATEGORIES.map((cat) => {
                const isOwner = normalizeRoleKey(viewingDetailRole.name) === 'owner';
                const itemsInCat = ERP_SIDEBAR_MENUS.filter(
                  (m) => m.category === cat && (isOwner || viewingDetailRole.permissions.includes(m.id))
                );

                if (itemsInCat.length === 0) return null;

                return (
                  <div key={cat} className="space-y-1.5">
                    <span className="text-xs font-black text-slate-800 uppercase tracking-wider block">
                      {cat} ({itemsInCat.length})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {itemsInCat.map((m) => (
                        <span
                          key={m.id}
                          className="px-2.5 py-1 rounded-xl text-xs font-medium bg-indigo-50 text-indigo-900 border border-indigo-200 flex items-center gap-1.5"
                        >
                          <Check className="h-3 w-3 text-indigo-600" />
                          <span>{m.label}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="px-6 py-3 border-t border-slate-100 flex items-center justify-end bg-slate-50/50 shrink-0">
              <button
                type="button"
                onClick={() => setViewingDetailRole(null)}
                className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL DIALOG: BUAT PENGGUNA BARU / EDIT PENGGUNA                          */}
      {/* ========================================================================= */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
              <h3 className="text-base font-black text-slate-900">
                {editingUser ? 'Edit Kredensial Pengguna' : 'Buat Pengguna Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setIsUserModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-200 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">
                  Nama Lengkap <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Hendra Gunawan"
                  value={userFullName}
                  onChange={(e) => setUserFullName(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-medium focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">Email</label>
                  <input
                    type="email"
                    placeholder="nama@armeycustom.com"
                    value={userEmail}
                    onChange={(e) => setUserEmail(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-medium focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">No. Telp / WhatsApp</label>
                  <input
                    type="tel"
                    placeholder="0812-xxxx-xxxx"
                    value={userPhone}
                    onChange={(e) => setUserPhone(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-medium focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Role Hak Akses <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={userRole}
                    onChange={(e) => setUserRole(e.target.value)}
                    disabled={editingUser ? editingUser.division === 'owner' : false}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-medium bg-white focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-100"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.name.toLowerCase()}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Status Akun <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={userStatus}
                    onChange={(e) => setUserStatus(e.target.value as any)}
                    disabled={editingUser ? editingUser.division === 'owner' : false}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-medium bg-white focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-100"
                  >
                    <option value="AKTIF">Active (Aktif Bekerja)</option>
                    <option value="NONAKTIF">Inactive (Nonaktif / Resign)</option>
                  </select>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <p className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5 text-indigo-600" />
                  Kredensial Login ERP (/api/auth/login)
                </p>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Username Login <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: hendra_armey"
                    value={userUsername}
                    onChange={(e) => setUserUsername(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-mono font-bold text-indigo-900 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 bg-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Password {editingUser ? '(Kosongkan jika tidak diubah)' : <span className="text-rose-500">*</span>}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder={editingUser ? '••••••••' : 'Buat kata sandi akun'}
                      value={userPassword}
                      onChange={(e) => setUserPassword(e.target.value)}
                      className="w-full px-3.5 py-2 pr-10 text-xs rounded-xl border border-slate-300 font-mono focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">Jabatan Resmi</label>
                <input
                  type="text"
                  placeholder="Contoh: Desain Grafis & Mockup, Staff Purchasing"
                  value={userPosition}
                  onChange={(e) => setUserPosition(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-medium focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 shrink-0">
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer active:scale-95"
                >
                  Simpan Pengguna
                </button>
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="px-5 py-2 rounded-xl bg-slate-500 hover:bg-slate-600 text-white font-bold text-xs shadow-xs transition-all cursor-pointer active:scale-95"
                >
                  Batalkan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
