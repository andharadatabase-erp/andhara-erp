'use client';

import React, { useState } from 'react';
import { Pencil, RotateCcw, Check, X } from 'lucide-react';
import {
  useOfficialSigners,
  saveFinanceSignerOverride,
  resetFinanceSignerOverride,
  getFinanceSignerOverride,
  resolveRoleFinanceEmployee,
} from '@/lib/officialSignatures';
import { useCompanyBranding } from '@/lib/useCompanyBranding';

interface FinanceSignatureBlockProps {
  variant?: 'invoice' | 'report' | 'payslip' | 'attendance';
  allowEdit?: boolean;
  useHrdPosition?: boolean;
  className?: string;
}

export const FinanceSignatureBlock: React.FC<FinanceSignatureBlockProps> = ({
  variant = 'invoice',
  allowEdit = true,
  useHrdPosition = false,
  className = '',
}) => {
  const branding = useCompanyBranding();
  const signers = useOfficialSigners();
  const [isEditing, setIsEditing] = useState(false);

  const activeName = signers.FINANCE.name;
  const activePosition = useHrdPosition ? signers.HRD.position : signers.FINANCE.position;

  const [draftName, setDraftName] = useState(activeName);
  const [draftPosition, setDraftPosition] = useState(activePosition);

  const hasCustomOverride = Boolean(getFinanceSignerOverride()?.name || getFinanceSignerOverride()?.position);
  const roleEmp = resolveRoleFinanceEmployee();

  const handleOpenEdit = () => {
    setDraftName(activeName);
    setDraftPosition(activePosition);
    setIsEditing(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveFinanceSignerOverride({
      name: draftName.trim() || roleEmp?.fullName || 'Finance',
      position: draftPosition.trim() || roleEmp?.position || 'Staff Finance & Accounting',
    });
    setIsEditing(false);
  };

  const handleResetToRole = () => {
    resetFinanceSignerOverride();
    setIsEditing(false);
  };

  const renderEditTrigger = () => {
    if (!allowEdit) return null;
    return (
      <div className="mt-1.5 flex items-center justify-center gap-1.5 print:hidden">
        <button
          type="button"
          onClick={handleOpenEdit}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-300 text-[10px] font-bold text-slate-600 hover:text-indigo-700 transition-colors cursor-pointer"
          title="Ubah nama/jabatan penandatangan Finance atau sesuaikan otomatis dengan karyawan role Keuangan"
        >
          <Pencil className="h-2.5 w-2.5" />
          <span>Edit Nama Finance</span>
        </button>
      </div>
    );
  };

  const renderInlineEditor = () => {
    if (!isEditing) return null;
    return (
      <form
        onSubmit={handleSave}
        className="mt-2 p-2.5 rounded-xl border border-indigo-200 bg-indigo-50/80 text-left space-y-2 max-w-[250px] mx-auto shadow-sm print:hidden"
      >
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black text-indigo-950 uppercase">Atur Penandatangan Finance</span>
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
          >
            <X className="h-3 w-3" />
          </button>
        </div>

        <div>
          <label className="block text-[9px] font-bold text-slate-600 mb-0.5">Nama Penandatangan</label>
          <input
            type="text"
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            placeholder={roleEmp?.fullName || 'Nama staf keuangan'}
            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[9px] font-bold text-slate-600 mb-0.5">Jabatan</label>
          <input
            type="text"
            value={draftPosition}
            onChange={(e) => setDraftPosition(e.target.value)}
            placeholder={roleEmp?.position || 'Staff Finance'}
            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 pt-0.5">
          <button
            type="submit"
            className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-2 py-1 text-[10px] font-bold text-white cursor-pointer"
          >
            <Check className="h-3 w-3" />
            <span>Simpan</span>
          </button>
          {(hasCustomOverride || roleEmp) && (
            <button
              type="button"
              onClick={handleResetToRole}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700 cursor-pointer"
              title={`Gunakan nama karyawan role Keuangan (${roleEmp?.fullName || 'otomatis'})`}
            >
              <RotateCcw className="h-2.5 w-2.5" />
              <span>Role</span>
            </button>
          )}
        </div>

        {roleEmp && (
          <p className="text-[9px] text-indigo-800 leading-tight">
            Role Keuangan aktif: <b>{roleEmp.fullName}</b> ({roleEmp.position})
          </p>
        )}
      </form>
    );
  };

  if (variant === 'invoice') {
    return (
      <div className={className}>
        <div className="relative h-20 flex items-center justify-center my-1">
          <div className="absolute top-2 left-1/2 -translate-x-1/2 pointer-events-none opacity-90 rotate-[-8deg] select-none">
            <div className="border-3 border-indigo-700 rounded-2xl px-4 py-1.5 text-indigo-800 bg-white/75 backdrop-blur-2xs shadow-xs text-center">
              <span className="text-[9px] font-black tracking-widest block uppercase">{branding.legalName}</span>
              <span className="text-xs font-black text-rose-700 tracking-wider block">VERIFIED OFFICIAL INVOICE</span>
              <span className="text-[8px] font-bold text-indigo-900 block font-mono">FINANCE &amp; BILLING DIVISION</span>
            </div>
          </div>
        </div>
        <p className="font-black text-slate-900 underline text-sm">{activeName}</p>
        <p className="text-[10px] text-slate-500 mt-0.5">{activePosition}</p>
        <p className="text-[9px] text-slate-400">{branding.legalName}</p>
        {renderEditTrigger()}
        {renderInlineEditor()}
      </div>
    );
  }

  if (variant === 'payslip') {
    return (
      <div className={className}>
        <p className="font-black text-slate-950 underline text-sm">{activeName}</p>
        <p className="text-[10px] text-slate-600 mt-0.5">{activePosition}</p>
        <p className="text-[9px] text-slate-400">{branding.legalName}</p>
        {renderEditTrigger()}
        {renderInlineEditor()}
      </div>
    );
  }

  return (
    <div className={className}>
      <p className="font-black text-slate-900 underline">{activeName}</p>
      <span className="text-[11px] text-slate-500 font-medium block">{activePosition}</span>
      <span className="text-[10px] text-slate-400 block">{signers.FINANCE.division}</span>
      {renderEditTrigger()}
      {renderInlineEditor()}
    </div>
  );
};
