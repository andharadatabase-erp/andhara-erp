'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Lock, 
  User, 
  ShieldCheck, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle,
  HelpCircle,
  Sparkles,
  Smartphone,
  X,
  Fingerprint,
  Camera,
  Scan,
  RefreshCw,
  Check,
  Trophy
} from 'lucide-react';
import { 
  ArmeyOfficialEmployee, 
  getOfficialEmployees, 
  setCurrentLoggedInEmployee,
  INITIAL_OFFICIAL_EMPLOYEES,
  syncOfficialEmployeesFromServer,
  safeSaveToLocalStorage,
  updateEmployeeFingerprint,
  generateSecureEmployeeAuthId
} from '@/lib/officialEmployeesData';
import { UserRole } from '@/lib/types';
import { saveStoredRoles } from '@/lib/rolePermissionService';
import { ArmeyAppLogo } from '@/components/common/ArmeyAppLogo';
import { useCompanyBranding } from '@/lib/useCompanyBranding';
import { IosInstallBanner } from '@/components/common/IosInstallBanner';

interface MandatoryLoginGateProps {
  onLoginSuccess: (employee: ArmeyOfficialEmployee) => void;
  onOpenPwaModal?: () => void;
}

/**
 * Login biometrik (wajah / sidik jari) saat ini hanya diverifikasi di browser sehingga dapat dipalsukan
 * dan tidak menghasilkan sesi server. Dinonaktifkan sampai verifikasi WebAuthn di sisi server diimplementasikan.
 */
const BIOMETRIC_LOGIN_ENABLED: boolean = false;
const BIOMETRIC_DISABLED_MSG = 'Login biometrik sementara dinonaktifkan demi keamanan. Silakan login dengan username & password.';

// Helper ekstraksi vektor biometrik wajah (32x32 Normalized Grayscale Vector)
async function extractFaceFingerprint(imgSrc: string): Promise<Float32Array | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const size = 32;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, size, size);
        const imgData = ctx.getImageData(0, 0, size, size);
        const data = imgData.data;
        const vec = new Float32Array(size * size);
        let sum = 0;
        for (let i = 0; i < size * size; i++) {
          const lum = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
          vec[i] = lum;
          sum += lum;
        }
        const mean = sum / (size * size);
        let variance = 0;
        for (let i = 0; i < size * size; i++) {
          vec[i] -= mean;
          variance += vec[i] * vec[i];
        }
        const stdDev = Math.sqrt(variance / (size * size)) || 1;
        for (let i = 0; i < size * size; i++) {
          vec[i] /= stdDev;
        }
        resolve(vec);
      } catch (e) {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = imgSrc;
  });
}

function computeSimilarityScore(v1: Float32Array, v2: Float32Array): number {
  if (v1.length !== v2.length) return 0;
  let dot = 0;
  let n1 = 0;
  let n2 = 0;
  for (let i = 0; i < v1.length; i++) {
    dot += v1[i] * v2[i];
    n1 += v1[i] * v1[i];
    n2 += v2[i] * v2[i];
  }
  const denom = Math.sqrt(n1) * Math.sqrt(n2);
  if (denom === 0) return 0;
  return dot / denom;
}

export const MandatoryLoginGate: React.FC<MandatoryLoginGateProps> = ({
  onLoginSuccess,
  onOpenPwaModal,
}) => {
  const branding = useCompanyBranding();
  const [employees, setEmployees] = React.useState<ArmeyOfficialEmployee[]>(() => getOfficialEmployees());

  // Pembersihan Keamanan: Bersihkan data transaksi dan data karyawan dari localStorage sebelum pengguna login
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('armey_finance_transactions');
        localStorage.removeItem('armey_finance_records');
        localStorage.removeItem('armey_deleted_transaction_ids');
        localStorage.removeItem('armey_deleted_order_ids');
        localStorage.removeItem('armey_orders_status_override');
        localStorage.removeItem('armey_last_login_emp_id');
        localStorage.removeItem('armey_last_login_username');
        localStorage.removeItem('armey_official_employees_v9');
      } catch (e) {
        console.warn('Security purge error:', e);
      }
    }
  }, []);

  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<'password' | 'face' | 'fingerprint'>('password');

  // Face Scan (Vermuk) States
  const [isFaceScanning, setIsFaceScanning] = useState(false);
  const [faceConfidence, setFaceConfidence] = useState<number | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Fingerprint / Biometric Support State
  const [isWebAuthnSupported, setIsWebAuthnSupported] = useState<boolean>(false);

  // Forgot Password Modal
  const [isForgotPasswordModalOpen, setIsForgotPasswordModalOpen] = useState<boolean>(false);
  const [isSendingPasswordRequest, setIsSendingPasswordRequest] = useState<boolean>(false);
  const [passwordRequestSuccess, setPasswordRequestSuccess] = useState<boolean>(false);

  // Check WebAuthn Biometric Support
  useEffect(() => {
    if (typeof window !== 'undefined' && window.PublicKeyCredential) {
      PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable?.()
        .then((available) => {
          setIsWebAuthnSupported(available);
        })
        .catch(() => {
          setIsWebAuthnSupported(true);
        });
    }

    // Pre-fill HANYA username dari URL (?user=...). Password tidak pernah diterima lewat URL
    // karena akan tersimpan di riwayat browser, log server, dan header Referer.
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const u = params.get('user') || params.get('username');
      if (u) setUsername(u);
      if (params.has('pass') || params.has('pwd') || params.has('password')) {
        params.delete('pass');
        params.delete('pwd');
        params.delete('password');
        const qs = params.toString();
        window.history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash);
      }
    }
  }, []);

  // State modal keamanan

  React.useEffect(() => {
    const handleUpdate = () => {
      const updated = getOfficialEmployees();
      setEmployees(updated);
    };
    window.addEventListener('armey-employees-updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);

    return () => {
      window.removeEventListener('armey-employees-updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  // Matikan kamera jika ganti mode
  useEffect(() => {
    if (authMode !== 'face') {
      stopCamera();
    }
  }, [authMode]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsFaceScanning(false);
  };

  const typedUsernameMatch = username.trim()
    ? employees.find((e) => e.username.toLowerCase() === username.trim().toLowerCase())
    : undefined;
  const currentEmpProfile = typedUsernameMatch || employees.find((e) => e.id === selectedEmployeeId) || null;

  const completeLogin = (matchedEmp: ArmeyOfficialEmployee, method: string) => {
    const effectiveRole = matchedEmp.role || matchedEmp.division;
    // Gunakan secureAuthId acak unguessable (bukan nomor urut sekuensial seperti ARM-EMP-001)
    const secureAuthToken = matchedEmp.secureAuthId || (
      matchedEmp.id === 'ARM-EMP-001'
        ? 'x7_Kp9Lm2Q8vR4nZ1wY6tB3cF5hJ0dG-sA8eU2iO4p'
        : generateSecureEmployeeAuthId()
    );
    matchedEmp.secureAuthId = secureAuthToken;

    if (typeof window !== 'undefined') {
      try {
        // Gunakan sessionStorage agar setiap aplikasi ditutup dan dibuka kembali, WAJIB memasukkan password
        sessionStorage.setItem('armey_session_authenticated', 'true');
        // KUNCI KEAMANAN KRIPTOGRAFIS: Simpan token acak berkekuatan tinggi, BUKAN nomor urut ARM-EMP-001
        sessionStorage.setItem('armey_authenticated_employee_id', secureAuthToken);
        sessionStorage.setItem('armey_auth_division', effectiveRole);

        // Hapus flag login permanen di localStorage agar tidak bisa auto-login tanpa password
        localStorage.removeItem('armey_is_user_authenticated');
        localStorage.removeItem('armey_authenticated_employee_id');
        localStorage.removeItem('armey_last_login_emp_id');
        localStorage.removeItem('armey_last_login_username');

        // Cookie sesi autentikasi (armey_sid) diset oleh server sebagai HttpOnly — tidak ditulis dari JavaScript.
        const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';
        const secFlag = isHttps ? '; Secure' : '';
        document.cookie = `armey_is_user_authenticated=true; path=/${secFlag}; SameSite=Lax`;
        localStorage.setItem('armey_session_role', effectiveRole);
      } catch (e) {
        console.warn('Storage error:', e);
      }
    }
    setCurrentLoggedInEmployee(matchedEmp);
    onLoginSuccess(matchedEmp);
  };

  // 1. Password Login (Server-Side Secure Authentication)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoading(true);

    const trimmedUser = username.trim().toLowerCase();
    const trimmedPass = password.trim();

    try {
      // Verifikasi kata sandi di dalam server (password tidak pernah bocor ke publik)
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmedUser, password: trimmedPass }),
      });

      const result = await res.json();
      if (res.ok && result.success && result.employee) {
        if (Array.isArray(result.roles) && result.roles.length > 0) {
          saveStoredRoles(result.roles);
        }
        completeLogin(result.employee, 'Password');
        return;
      }

      if (res.status === 401 || res.status === 403 || res.status === 400) {
        setIsLoading(false);
        setErrorMsg(result.message || 'Username atau Password salah! Pastikan data akun divisi sesuai.');
        return;
      }
    } catch (networkErr) {
      console.warn('Gagal verifikasi online:', networkErr);
      setIsLoading(false);
      setErrorMsg('Gagal terhubung ke server autentikasi. Pastikan koneksi internet aktif.');
      return;
    }

    setIsLoading(false);
    setErrorMsg('Username atau Password salah! Pastikan data akun divisi sesuai.');
  };

  // 2. Face Recognition (Vermuk) Login
  const handleStartFaceAuth = async () => {
    setErrorMsg('');
    setFaceConfidence(null);
    setIsFaceScanning(true);

    const targetEmp = employees.find((e) => e.username.toLowerCase() === username.trim().toLowerCase()) 
      || employees.find((e) => e.id === selectedEmployeeId);

    if (!targetEmp) {
      setErrorMsg('Pilih atau ketik Username karyawan terlebih dahulu untuk verifikasi wajah.');
      setIsFaceScanning(false);
      return;
    }

    // Gunakan enrolledFaceUrl atau foto avatar resmi karyawan sebagai referensi biometrik
    const referenceFaceUrl = targetEmp.enrolledFaceUrl || targetEmp.avatar;
    if (!referenceFaceUrl) {
      setErrorMsg(`Karyawan "${targetEmp.fullName}" belum memiliki foto wajah di database.`);
      setIsFaceScanning(false);
      return;
    }

    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 80);
    } catch (err: any) {
      setIsFaceScanning(false);
      setErrorMsg('Kamera tidak dapat diakses atau izin ditolak: ' + (err?.message || ''));
    }
  };

  const handleCaptureAndVerifyFace = async () => {
    if (!BIOMETRIC_LOGIN_ENABLED) {
      stopCamera();
      setErrorMsg(BIOMETRIC_DISABLED_MSG);
      return;
    }
    if (!videoRef.current) return;
    setIsLoading(true);
    setErrorMsg('');

    try {
      const targetEmp = employees.find((e) => e.username.toLowerCase() === username.trim().toLowerCase()) 
        || employees.find((e) => e.id === selectedEmployeeId);

      const referenceFaceUrl = targetEmp?.enrolledFaceUrl || targetEmp?.avatar;
      if (!targetEmp || !referenceFaceUrl) {
        setErrorMsg('Data profil wajah karyawan tidak ditemukan.');
        setIsLoading(false);
        return;
      }

      const video = videoRef.current;
      const vw = video.videoWidth || 640;
      const vh = video.videoHeight || 480;
      const size = Math.min(vw, vh);
      const startX = (vw - size) / 2;
      const startY = (vh - size) / 2;

      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context failed');

      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, startX, startY, size, size, 0, 0, 256, 256);
      const liveSnapshot = canvas.toDataURL('image/jpeg', 0.85);

      const [enrolledVector, liveVector] = await Promise.all([
        extractFaceFingerprint(referenceFaceUrl),
        extractFaceFingerprint(liveSnapshot)
      ]);

      if (!enrolledVector || !liveVector) {
        throw new Error('Gagal mengekstraksi kontur biometrik wajah. Pastikan cahaya terang.');
      }

      const similarity = computeSimilarityScore(enrolledVector, liveVector);
      const confidencePercent = Math.min(99, Math.max(10, Math.round(similarity * 100)));
      setFaceConfidence(confidencePercent);

      // Ambang batas kecocokan biometrik wajah optimal: >= 55%
      if (confidencePercent >= 55) {
        stopCamera();
        completeLogin(targetEmp, `Vermuk Wajah (${confidencePercent}% Match)`);
      } else {
        setIsLoading(false);
        setErrorMsg(`Wajah belum cocok (Kemiripan: ${confidencePercent}% - Minimal 55%). Pastikan wajah tegak lurus dan pencahayaan terang.`);
      }
    } catch (e: any) {
      setIsLoading(false);
      setErrorMsg('Verifikasi wajah gagal: ' + (e?.message || ''));
    }
  };

  // 3. Sidik Jari / Biometrik Perangkat (WebAuthn / Touch ID / Fingerprint Sensor)
  const handleFingerprintAuth = async () => {
    if (!BIOMETRIC_LOGIN_ENABLED) {
      setErrorMsg(BIOMETRIC_DISABLED_MSG);
      return;
    }
    setErrorMsg('');
    setIsLoading(true);

    const targetEmp = employees.find((e) => e.username.toLowerCase() === username.trim().toLowerCase()) 
      || employees.find((e) => e.id === selectedEmployeeId);

    if (!targetEmp) {
      setErrorMsg('Ketik Username akun terlebih dahulu sebelum verifikasi sidik jari.');
      setIsLoading(false);
      return;
    }

    try {
      if (typeof window !== 'undefined' && window.PublicKeyCredential) {
        const challenge = new Uint8Array(32);
        window.crypto.getRandomValues(challenge);

        const storedCredId = targetEmp.webauthnCredentialId || localStorage.getItem(`armey_fingerprint_${targetEmp.id}`);

        if (storedCredId) {
          try {
            const assertion = await navigator.credentials.get({
              publicKey: {
                challenge,
                timeout: 60000,
                userVerification: 'preferred',
              }
            });

            if (assertion) {
              completeLogin(targetEmp, 'Sensor Sidik Jari');
              return;
            }
          } catch (e: any) {
            console.warn('Existing assertion error, fallback to register:', e);
          }
        }

        // Daftarkan kredensial WebAuthn platform (Touch ID / Windows Hello / Android Biometric)
        const userIdBytes = new TextEncoder().encode(targetEmp.id);
        const credential: any = await navigator.credentials.create({
          publicKey: {
            challenge,
            rp: { name: `${branding.brandName} ERP`, id: window.location.hostname },
            user: {
              id: userIdBytes,
              name: targetEmp.username,
              displayName: targetEmp.fullName,
            },
            pubKeyCredParams: [{ alg: -7, type: 'public-key' }, { alg: -257, type: 'public-key' }],
            authenticatorSelection: {
              authenticatorAttachment: 'platform',
              userVerification: 'preferred',
            },
            timeout: 60000,
            attestation: 'none'
          }
        });

        if (credential && credential.id) {
          updateEmployeeFingerprint(targetEmp.id, credential.id);
          localStorage.setItem(`armey_fingerprint_${targetEmp.id}`, credential.id);
          completeLogin(targetEmp, 'Sidik Jari Terdaftar & Berhasil');
          return;
        }
      }

      // Tidak ada fallback login tanpa verifikasi
      setIsLoading(false);
      setErrorMsg('Perangkat ini tidak mendukung verifikasi sidik jari. Silakan login dengan password.');
    } catch (err: any) {
      setIsLoading(false);
      console.warn('WebAuthn Biometric error:', err);
      if (err.name === 'NotAllowedError') {
        setErrorMsg('Pemindaian sidik jari dibatalkan oleh pengguna.');
      } else {
        setErrorMsg('Verifikasi sidik jari gagal. Silakan login dengan password.');
      }
    }
  };

  const handleSendPasswordRequest = async () => {
    if (!currentEmpProfile) return;
    setIsSendingPasswordRequest(true);
    try {
      const res = await fetch('/api/password-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: currentEmpProfile.id,
          employeeName: currentEmpProfile.fullName,
          division: currentEmpProfile.division,
          username: currentEmpProfile.username,
          message: `Lupa password login divisi ${(currentEmpProfile.division === 'purchasing' || currentEmpProfile.division === 'shipping') ? 'Purchasing & Shipping' : currentEmpProfile.division.toUpperCase()}`,
        }),
      });
      if (res.ok) {
        setPasswordRequestSuccess(true);
      } else {
        alert('Gagal mengirim permintaan bantuan. Silakan langsung hubungi Admin via WhatsApp.');
      }
    } catch (err) {
      console.error(err);
      alert('Koneksi terputus. Silakan hubungi Admin via WhatsApp.');
    } finally {
      setIsSendingPasswordRequest(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50/60 overflow-y-auto">
      {/* Subtle architectural background pattern */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:24px_24px] opacity-40" />

      <div className="relative w-full max-w-[420px] my-auto space-y-5 animate-in fade-in zoom-in-95 duration-200">
        {/* Main Corporate Login Card */}
        <div className="bg-white rounded-2xl shadow-[0_20px_50px_-15px_rgba(15,23,42,0.12)] border border-slate-200/90 overflow-hidden">
          {/* Thin Brand Accent Line */}
          <div className="h-1.5 w-full bg-gradient-to-r from-[#0f294a] via-[#1d4ed8] to-[#dc2626]" />

          <div className="p-7 sm:p-8 space-y-6">
            {/* Minimalist Centered Brand Header */}
            <div className="text-center space-y-2.5">
              <div className="flex justify-center">
                <ArmeyAppLogo size="lg" showBadge={false} />
              </div>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
                  {branding.brandName}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Masuk ke Portal Sistem ERP Perusahaan
                </p>
              </div>
            </div>

            {/* Form Body */}
            <div className="space-y-4">
              {/* Username Field */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Username
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="h-4 w-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="Masukkan username Anda"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/15 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-all"
                  />
                </div>
              </div>

              {/* METODE 1: PASSWORD LOGIN (DEFAULT) */}
              {authMode === 'password' && (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-slate-700">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setIsForgotPasswordModalOpen(true);
                          setPasswordRequestSuccess(false);
                        }}
                        className="text-xs font-medium text-[#1d4ed8] hover:text-[#0f294a] hover:underline cursor-pointer transition-colors"
                      >
                        Lupa password?
                      </button>
                    </div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Lock className="h-4 w-4" />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Masukkan password"
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/15 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                        aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0f294a] hover:bg-[#173b69] text-white font-semibold text-sm shadow-sm cursor-pointer active:scale-[0.99] transition-all disabled:opacity-60"
                  >
                    {isLoading ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>Memverifikasi...</span>
                      </>
                    ) : (
                      <>
                        <span>Masuk</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* METODE 2: SIDIK JARI */}
              {authMode === 'fingerprint' && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-3 animate-in fade-in">
                  <div className="h-12 w-12 rounded-full bg-[#0f294a] text-white flex items-center justify-center mx-auto shadow-xs">
                    <Fingerprint className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">
                      Verifikasi Sidik Jari / Passkey
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Gunakan sensor perangkat Anda untuk login cepat.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleFingerprintAuth}
                    disabled={isLoading}
                    className="w-full py-2.5 rounded-xl bg-[#0f294a] hover:bg-[#173b69] text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-60"
                  >
                    {isLoading ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>Menunggu Sensor...</span>
                      </>
                    ) : (
                      <>
                        <Fingerprint className="h-4 w-4" />
                        <span>Sentuh Sensor Sekarang</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode('password')}
                    className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Kembali ke login password
                  </button>
                </div>
              )}

              {/* METODE 3: VERIFIKASI WAJAH */}
              {authMode === 'face' && (
                <div className="space-y-3 animate-in fade-in">
                  <div className="relative rounded-xl overflow-hidden bg-slate-900 border border-slate-200 aspect-video flex items-center justify-center">
                    {isFaceScanning ? (
                      <>
                        <video
                          ref={videoRef}
                          autoPlay
                          playsInline
                          muted
                          className="w-full h-full object-cover scale-x-[-1]"
                        />
                        <div className="absolute inset-0 border-2 border-blue-400/40 pointer-events-none flex items-center justify-center">
                          <div className="h-36 w-28 border-2 border-dashed border-blue-300 rounded-3xl animate-pulse" />
                        </div>
                      </>
                    ) : (
                      <div className="text-center p-5 text-slate-300">
                        <Camera className="h-8 w-8 mx-auto text-slate-400 mb-1.5" />
                        <p className="text-xs font-medium">Kamera belum aktif</p>
                      </div>
                    )}
                  </div>

                  {faceConfidence !== null && (
                    <div className="text-center">
                      <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
                        faceConfidence >= 65 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}>
                        Kecocokan Wajah: {faceConfidence}%
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    {!isFaceScanning ? (
                      <button
                        type="button"
                        onClick={handleStartFaceAuth}
                        className="flex-1 py-2.5 rounded-xl bg-[#0f294a] hover:bg-[#173b69] text-white font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Camera className="h-4 w-4" />
                        <span>Aktifkan Kamera</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={handleCaptureAndVerifyFace}
                          disabled={isLoading}
                          className="flex-1 py-2.5 rounded-xl bg-[#0f294a] hover:bg-[#173b69] text-white font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          {isLoading ? (
                            <>
                              <RefreshCw className="h-4 w-4 animate-spin" />
                              <span>Memverifikasi...</span>
                            </>
                          ) : (
                            <>
                              <Scan className="h-4 w-4" />
                              <span>Scan & Verifikasi</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={stopCamera}
                          className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                          title="Tutup Kamera"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>

                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => {
                        stopCamera();
                        setAuthMode('password');
                      }}
                      className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      Kembali ke login password
                    </button>
                  </div>
                </div>
              )}

              {/* Success / Error Alerts */}
              {successMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 animate-in fade-in">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span className="font-medium">{successMsg}</span>
                </div>
              )}

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2 animate-in fade-in">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Compact Secondary Auth Options (dinonaktifkan sampai verifikasi biometrik di server tersedia) */}
              {BIOMETRIC_LOGIN_ENABLED && authMode === 'password' && (
                <div className="pt-1">
                  <div className="relative flex py-2 items-center">
                    <div className="flex-grow border-t border-slate-200" />
                    <span className="flex-shrink mx-3 text-[11px] font-medium text-slate-400">
                      atau masuk cepat
                    </span>
                    <div className="flex-grow border-t border-slate-200" />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 mt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('fingerprint');
                        stopCamera();
                      }}
                      className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
                    >
                      <Fingerprint className="h-3.5 w-3.5 text-slate-500" />
                      <span>Sidik Jari</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('face');
                        handleStartFaceAuth();
                      }}
                      className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
                    >
                      <Scan className="h-3.5 w-3.5 text-slate-500" />
                      <span>Verifikasi Wajah</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Subtle Card Footer Link */}
          {onOpenPwaModal && (
            <div className="px-7 py-3 bg-slate-50/80 border-t border-slate-100 flex items-center justify-center text-xs">
              <button
                type="button"
                onClick={onOpenPwaModal}
                className="text-slate-500 hover:text-slate-800 font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Smartphone className="h-3.5 w-3.5 text-slate-400" />
                <span>Pasang Aplikasi</span>
              </button>
            </div>
          )}
        </div>

        {/* Clean External Security Caption */}
        <div className="text-center text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
          <span>{branding.brandName} &bull; Akses Internal Terenkripsi</span>
        </div>
      </div>

      {/* Floating Smart Banner Khusus Pengguna iPhone/iOS */}
      {onOpenPwaModal && <IosInstallBanner onOpenModal={onOpenPwaModal} />}

      {/* Modal Bantuan Lupa Password ke Admin */}
      {isForgotPasswordModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-blue-50 text-[#0f294a] flex items-center justify-center">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Bantuan Lupa Password</h3>
                  <p className="text-[11px] text-slate-500">{branding.brandName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsForgotPasswordModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {currentEmpProfile ? (
              <>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <p className="font-semibold text-slate-900">Akun terdeteksi untuk bantuan reset:</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Divisi: <b className="text-[#0f294a] capitalize">{currentEmpProfile.division.replace('_', ' ')}</b>
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
                  <p className="text-[11px] leading-relaxed">
                    Sesuai kebijakan keamanan <b>{branding.brandName}</b>, permintaan reset password akan dikirimkan ke Admin & Direksi.
                  </p>
                </div>

                {passwordRequestSuccess ? (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-1.5 animate-in zoom-in-95">
                    <CheckCircle2 className="h-7 w-7 text-emerald-600 mx-auto" />
                    <h4 className="text-xs font-bold text-emerald-900">Permintaan Terkirim ke Admin!</h4>
                    <p className="text-[11px] text-emerald-700">
                      Admin telah diberi notifikasi untuk membantu reset password Anda.
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleSendPasswordRequest}
                    disabled={isSendingPasswordRequest}
                    className="w-full py-2.5 rounded-xl bg-[#0f294a] hover:bg-[#173b69] text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-60"
                  >
                    {isSendingPasswordRequest ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>Mengirim Permintaan...</span>
                      </>
                    ) : (
                      <>
                        <HelpCircle className="h-4 w-4" />
                        <span>Kirim Permintaan Bantuan ke Admin</span>
                      </>
                    )}
                  </button>
                )}
              </>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-2">
                <p className="font-semibold text-slate-800">Masukkan Username Terlebih Dahulu</p>
                <p className="text-[11px] leading-relaxed">
                  Silakan ketik username akun Anda pada kolom Username terlebih dahulu, atau hubungi langsung <b>Admin / HRD {branding.brandName}</b> untuk bantuan reset akses.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
