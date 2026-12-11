'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  MessageSquare, 
  Send, 
  X, 
  Users, 
  Hash, 
  Sparkles, 
  Paperclip, 
  Maximize2, 
  Minimize2, 
  CheckCheck,
  ChevronDown,
  AtSign,
  Layers,
  Smile,
  Volume2,
  VolumeX,
  Bell,
  Camera,
  Image as ImageIcon,
  Video as VideoIcon,
  Mic,
  MicOff,
  Square,
  Play,
  Pause,
  Trash2,
  Heart,
  ThumbsUp,
  Flame,
  Download
} from 'lucide-react';
import { syncEngine } from '@/lib/syncEngine';
import { UserRole } from '@/lib/types';
import { MockOrder } from '@/lib/mockData';
import { getOfficialEmployees, INITIAL_OFFICIAL_EMPLOYEES } from '@/lib/officialEmployeesData';

export interface DepartmentChatMessage {
  id: string;
  channel: 'all' | 'production' | 'marketing_design' | 'finance_hrd';
  senderRole: UserRole;
  senderName: string;
  clientSenderId?: string;
  text: string;
  spkMention?: string;
  timestamp: string;
  mediaType?: 'image' | 'video' | 'audio';
  mediaUrl?: string;
  mediaName?: string;
  reactions?: Record<string, string[]>;
  createdAt?: number;
}

interface InterDepartmentChatDrawerProps {
  currentRole: UserRole;
  userName?: string;
  orders?: MockOrder[];
}

const CHANNELS = [
  { id: 'all', name: 'semua-divisi', label: '📢 Semua Divisi', desc: 'Pengumuman & koordinasi umum se-workshop' },
  { id: 'production', name: 'produksi-workshop', label: '⚙️ Produksi', desc: 'Meja Potong, Sablon, Bordir, Jahit & QC' },
  { id: 'marketing_design', name: 'marketing-desain', label: '🎨 Marketing & Desain', desc: 'Mockup, revisi konsumen & ACC SPK' },
  { id: 'finance_hrd', name: 'keuangan-hrd', label: '💼 Keuangan & HRD', desc: 'Kasbon, slip gaji, lembur & absensi' },
] as const;

type ChannelId = typeof CHANNELS[number]['id'];

const ROLE_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  owner: { bg: 'bg-amber-100 text-amber-900 border-amber-300', text: 'text-amber-800', label: 'Owner / Bos' },
  desain: { bg: 'bg-purple-100 text-purple-900 border-purple-300', text: 'text-purple-800', label: 'Desain Grafis' },
  marketing: { bg: 'bg-rose-100 text-rose-900 border-rose-300', text: 'text-rose-800', label: 'Marketing' },
  admin: { bg: 'bg-indigo-100 text-indigo-900 border-indigo-300', text: 'text-indigo-800', label: 'Admin Keuangan' },
  purchasing: { bg: 'bg-teal-100 text-teal-900 border-teal-300', text: 'text-teal-800', label: 'Purchasing & Shipping' },
  produksi: { bg: 'bg-orange-100 text-orange-900 border-orange-300', text: 'text-orange-800', label: 'Kepala Workshop' },
  potong: { bg: 'bg-blue-100 text-blue-900 border-blue-300', text: 'text-blue-800', label: 'Meja Potong' },
  sablon: { bg: 'bg-cyan-100 text-cyan-900 border-cyan-300', text: 'text-cyan-800', label: 'Sablon DTF' },
  bordir: { bg: 'bg-violet-100 text-violet-900 border-violet-300', text: 'text-violet-800', label: 'Bordir Komputer' },
  jahit: { bg: 'bg-teal-100 text-teal-900 border-teal-300', text: 'text-teal-800', label: 'Meja Jahit' },
  shipping: { bg: 'bg-teal-100 text-teal-900 border-teal-300', text: 'text-teal-800', label: 'Purchasing & Shipping' },
};

export type SoundStyle = 'chime' | 'pop' | 'radio';

// Shared Web AudioContext instance
let globalChatAudioCtx: AudioContext | null = null;

export function getSharedChatAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioContextClass) return null;
  try {
    if (!globalChatAudioCtx || globalChatAudioCtx.state === 'closed') {
      globalChatAudioCtx = new AudioContextClass();
    }
    if (globalChatAudioCtx.state === 'suspended') {
      globalChatAudioCtx.resume().catch(() => {});
    }
    return globalChatAudioCtx;
  } catch {
    return null;
  }
}

// Format Waktu Chat Terkini / Sesuai Zona Waktu Lokal (WIB)
export function formatChatTime(timestamp?: string, createdAt?: number): string {
  if (createdAt && typeof createdAt === 'number' && !isNaN(createdAt)) {
    return new Date(createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':');
  }
  if (timestamp) {
    // Jika timestamp string valid seperti "HH:mm" atau ISO
    if (timestamp.includes('T') || timestamp.includes('-')) {
      const parsed = Date.parse(timestamp);
      if (!isNaN(parsed)) {
        return new Date(parsed).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':');
      }
    }
    return timestamp;
  }
  return new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':');
}

// Client Session ID untuk membedakan perangkat pengirim vs penerima secara akurat
export function getClientSessionId(): string {
  if (typeof window === 'undefined') return 'server';
  try {
    let id = sessionStorage.getItem('armey_chat_session_id');
    if (!id) {
      id = 'cli_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8);
      sessionStorage.setItem('armey_chat_session_id', id);
    }
    return id;
  } catch {
    return 'cli_' + Math.random().toString(36).substring(2, 8);
  }
}

// Pemutar Suara Notifikasi Chat Workshop dengan 3 Pilihan Nada & Volume Adaptif
export function playChatNotificationSound(style: SoundStyle = 'chime', volumeLevel: number = 0.85): void {
  if (typeof window === 'undefined') return;
  try {
    const ctx = getSharedChatAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const vol = Math.max(0.1, Math.min(1.0, volumeLevel));

    if (style === 'pop') {
      // Modern Bubble Pop (WhatsApp / Telegram style)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.08);
      gain.gain.setValueAtTime(vol * 0.75, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (style === 'radio') {
      // Radio Workshop HT Chirp Alert
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(1450, now);
      gain1.gain.setValueAtTime(vol * 0.55, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.12);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(1020, now + 0.12);
      gain2.gain.setValueAtTime(vol * 0.65, now + 0.12);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.32);
    } else {
      // Default: Chime Workshop (Ding-Dong Jernih & Merdu dengan Harmonik Kuat)
      // Nada 1: E6 (1318.51 Hz) - Ding!
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(1318.51, now);
      gain1.gain.setValueAtTime(vol * 0.6, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.35);

      // Nada 2: A6 (1760.00 Hz) - Dong!
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1760.00, now + 0.12);
      gain2.gain.setValueAtTime(vol * 0.75, now + 0.12);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.65);
    }
  } catch (err) {
    console.warn('Gagal memutar suara notif chat:', err);
  }
}

export const ALL_DIVISIONS: { role: UserRole; label: string; department: string }[] = [
  { role: 'owner', label: 'Owner / Direksi', department: 'Manajemen' },
  { role: 'admin', label: 'Admin & Finance', department: 'Keuangan' },
  { role: 'marketing', label: 'Marketing & Sales', department: 'Komersial' },
  { role: 'desain', label: 'Desain Grafis', department: 'Kreatif' },
  { role: 'purchasing', label: 'Purchasing & Shipping', department: 'Logistik & Ekspedisi' },
  { role: 'produksi', label: 'Kepala Pabrik', department: 'Produksi' },
  { role: 'potong', label: 'Meja Potong / Cutting', department: 'Produksi' },
  { role: 'sablon', label: 'Sablon DTF', department: 'Produksi' },
  { role: 'bordir', label: 'Bordir Komputer', department: 'Produksi' },
  { role: 'jahit', label: 'Sewing / Jahit', department: 'Produksi' },
];

const POPULAR_EMOJIS = ['👍', '🔥', '⚡', '❤️', '👏', '😂', '🙏', '💯', '⚠️', '📦', '👕', '🧵', '✂️', '🎯', '✅', '🚀'];

export const InterDepartmentChatDrawer: React.FC<InterDepartmentChatDrawerProps> = ({
  currentRole,
  userName,
  orders = [],
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeChannel, setActiveChannel] = useState<ChannelId>('all');
  const [inputText, setInputText] = useState('');
  const [selectedSpk, setSelectedSpk] = useState<string>('');
  const [showSpkDropdown, setShowSpkDropdown] = useState(false);
  const [showPresenceModal, setShowPresenceModal] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [messages, setMessages] = useState<DepartmentChatMessage[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [soundStyle, setSoundStyle] = useState<SoundStyle>('chime');
  const [soundVolume, setSoundVolume] = useState<number>(0.85);
  const [showSoundSettings, setShowSoundSettings] = useState(false);
  const [isTestingSound, setIsTestingSound] = useState(false);
  const [toastNotification, setToastNotification] = useState<{
    id: string;
    senderName: string;
    senderRole: string;
    text: string;
    timestamp: string;
  } | null>(null);

  // Presence State (Aktif vs Tidak Aktif buka aplikasi)
  const [presenceMap, setPresenceMap] = useState<Record<string, { role: string; lastSeen: number; isOnline: boolean }>>({});

  // Media Attachment State (Gambar & Video)
  const [pendingMedia, setPendingMedia] = useState<{
    type: 'image' | 'video';
    url: string;
    name: string;
  } | null>(null);

  // Voice Note Recording State
  const [isRecordingVn, setIsRecordingVn] = useState(false);
  const [vnDuration, setVnDuration] = useState(0);
  const vnRecorderRef = useRef<MediaRecorder | null>(null);
  const vnChunksRef = useRef<Blob[]>([]);
  const vnTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Lightbox Modal Gambar Penuh
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const lastProcessedMsgIdRef = useRef<string | null>(null);
  const flashTitleRef = useRef<NodeJS.Timeout | null>(null);
  const originalTitleRef = useRef<string>('');

  const senderDisplayName = useMemo(() => {
    if (userName && userName.trim()) return userName.trim();
    try {
      const emps = getOfficialEmployees();
      const match = emps.find((e) => e.division === currentRole);
      if (match?.fullName) return match.fullName;
    } catch {}
    const initMatch = INITIAL_OFFICIAL_EMPLOYEES.find((e) => e.division === currentRole);
    if (initMatch?.fullName) return initMatch.fullName;
    switch (currentRole) {
      case 'owner': return 'Ardiansyah Saputra, S.E';
      case 'desain': return 'Fariz Arsy';
      case 'marketing': return 'Rapi Adriansyah, S.Sos';
      case 'admin': return 'Dinda Andani, SE';
      case 'purchasing': return 'Faisal Akbar';
      case 'produksi': return 'Muhammad Lutfhi Fauzan';
      case 'digital_marketing': return 'Sandi Pamungkas S.I.Kom';
      case 'content': return 'Siti Lizami';
      default: return `Staf ${currentRole.toUpperCase()}`;
    }
  }, [userName, currentRole]);

  // 1. AudioContext Auto-Unlock saat pertama kali user menyentuh/klik layar
  useEffect(() => {
    const unlock = () => {
      getSharedChatAudioContext();
    };
    const handleOpenChat = () => {
      setIsOpen(true);
      setUnreadCount(0);
    };
    window.addEventListener('click', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('armey_open_chat_drawer', handleOpenChat);
    window.addEventListener('armey_open_chat', handleOpenChat);
    return () => {
      window.removeEventListener('click', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('armey_open_chat_drawer', handleOpenChat);
      window.removeEventListener('armey_open_chat', handleOpenChat);
    };
  }, []);

  // 2. Baca preferensi suara dari localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const savedSound = localStorage.getItem('armey_chat_sound_enabled');
        if (savedSound !== null) setIsSoundEnabled(savedSound === 'true');
        const savedStyle = localStorage.getItem('armey_chat_sound_style') as SoundStyle;
        if (savedStyle && ['chime', 'pop', 'radio'].includes(savedStyle)) setSoundStyle(savedStyle);
        const savedVol = localStorage.getItem('armey_chat_sound_volume');
        if (savedVol) setSoundVolume(parseFloat(savedVol));
      } catch {}
    }
  }, []);

  // 3. Auto-dismiss Toast Notifikasi setelah 5 detik
  useEffect(() => {
    if (toastNotification) {
      const timer = setTimeout(() => {
        setToastNotification(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [toastNotification]);

  // 4. Flash Judul Tab Browser saat ada pesan masuk
  const flashDocumentTitle = (alertText: string) => {
    if (typeof document === 'undefined') return;
    if (!originalTitleRef.current) {
      originalTitleRef.current = document.title || 'ARMEY ERP - Sistem Konveksi';
    }
    if (flashTitleRef.current) clearInterval(flashTitleRef.current);

    let state = false;
    let count = 0;
    flashTitleRef.current = setInterval(() => {
      state = !state;
      document.title = state ? alertText : originalTitleRef.current;
      count++;
      if (count > 16) {
        if (flashTitleRef.current) clearInterval(flashTitleRef.current);
        document.title = originalTitleRef.current;
      }
    }, 1000);
  };

  // Reset judul tab saat user fokus kembali ke browser
  useEffect(() => {
    const onFocus = () => {
      if (flashTitleRef.current) {
        clearInterval(flashTitleRef.current);
        flashTitleRef.current = null;
        if (originalTitleRef.current) {
          document.title = originalTitleRef.current;
        }
      }
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  // Handler pengaturan suara
  const handleToggleSound = (enabled: boolean) => {
    setIsSoundEnabled(enabled);
    try {
      localStorage.setItem('armey_chat_sound_enabled', String(enabled));
    } catch {}
    if (enabled) {
      playChatNotificationSound(soundStyle, soundVolume);
    }
  };

  const handleSelectSoundStyle = (style: SoundStyle) => {
    setSoundStyle(style);
    try {
      localStorage.setItem('armey_chat_sound_style', style);
    } catch {}
    playChatNotificationSound(style, soundVolume);
  };

  const handleSelectVolume = (vol: number) => {
    setSoundVolume(vol);
    try {
      localStorage.setItem('armey_chat_sound_volume', String(vol));
    } catch {}
    playChatNotificationSound(soundStyle, vol);
  };

  const handleTestSound = (overrideStyle?: SoundStyle, overrideVol?: number) => {
    setIsTestingSound(true);
    playChatNotificationSound(overrideStyle || soundStyle, overrideVol || soundVolume);
    setTimeout(() => setIsTestingSound(false), 700);
  };

  // Gunakan refs untuk settings agar tidak merestart interval setiap render/state update
  const soundSettingsRef = useRef({ isSoundEnabled, soundStyle, soundVolume, isOpen, senderDisplayName, currentRole });
  useEffect(() => {
    soundSettingsRef.current = { isSoundEnabled, soundStyle, soundVolume, isOpen, senderDisplayName, currentRole };
  }, [isSoundEnabled, soundStyle, soundVolume, isOpen, senderDisplayName, currentRole]);

  // Polling Server Real-Time /api/chat & Heartbeat Presence
  useEffect(() => {
    let isMounted = true;
    let isSyncing = false;

    const syncChatAndPresence = async () => {
      if (isSyncing || !isMounted) return;
      // Jika tab browser sedang di-minimize/background, jangan spam request
      if (typeof document !== 'undefined' && document.hidden) return;

      isSyncing = true;
      try {
        const { currentRole: role, senderDisplayName: name, isSoundEnabled: sndEnabled, soundStyle: style, soundVolume: vol, isOpen: open } = soundSettingsRef.current;
        const queryParams = new URLSearchParams({
          channel: 'all',
          role: role,
          employeeName: name,
        });

        const res = await fetch(`/api/chat?${queryParams.toString()}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!data.success || !isMounted) return;

        if (Array.isArray(data.messages)) {
          setMessages(data.messages);

          // Cek pesan terbaru untuk audio notifikasi, toast banner & unread badge
          if (data.messages.length > 0) {
            const newest = data.messages[data.messages.length - 1];
            if (!lastProcessedMsgIdRef.current) {
              lastProcessedMsgIdRef.current = newest.id;
            } else if (newest.id !== lastProcessedMsgIdRef.current) {
              lastProcessedMsgIdRef.current = newest.id;

              // Identifikasi apakah pesan dikirim oleh perangkat/orang lain
              const myClientId = getClientSessionId();
              const isFromMe = (newest.clientSenderId && newest.clientSenderId === myClientId) ||
                               (!newest.clientSenderId && newest.senderName === name && newest.senderRole === role);

              if (!isFromMe) {
                // Bunyikan Suara Notifikasi Chat Tim Workshop
                if (sndEnabled) {
                  playChatNotificationSound(style, vol);
                }

                // Getar HP jika di perangkat mobile
                if (typeof navigator !== 'undefined' && navigator.vibrate) {
                  try { navigator.vibrate([150, 80, 150]); } catch {}
                }

                // Broadcast ke MobileNotificationCenter
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(new CustomEvent('armey_mobile_chat_notification', {
                    detail: {
                      senderName: newest.senderName,
                      senderRole: newest.senderRole,
                      text: newest.text || (newest.mediaType === 'image' ? '📷 Foto Terlampir' : newest.mediaType === 'video' ? '🎬 Video Terlampir' : '🎤 Pesan Suara'),
                    }
                  }));
                }

                // Tampilkan banner toast notifikasi mengambang
                setToastNotification({
                  id: newest.id,
                  senderName: newest.senderName,
                  senderRole: newest.senderRole,
                  text: newest.text || (newest.mediaType === 'image' ? '📷 Foto Terlampir' : newest.mediaType === 'video' ? '🎬 Video Terlampir' : '🎤 Pesan Suara'),
                  timestamp: formatChatTime(newest.timestamp, newest.createdAt),
                });

                // Kedipkan judul tab browser
                flashDocumentTitle(`(1) 💬 Pesan Baru: ${newest.senderName}`);

                if (!open) {
                  setUnreadCount((prev) => prev + 1);
                }
              }
            }
          }
        }

        if (data.presence) {
          setPresenceMap(data.presence);
        }
      } catch (err) {
        // Fallback network silent
      } finally {
        isSyncing = false;
      }
    };

    // Delay awal agar tidak berebut bandwidth saat initial page load
    const initialTimer = setTimeout(syncChatAndPresence, 800);
    // Terintegrasi ke Unified Sync Engine (Menggantikan setInterval 3 detik mandiri)
    const unregisterSync = syncEngine.registerTask('chat_and_presence', () => syncChatAndPresence(), isOpen ? 1 : 2);
    return () => {
      isMounted = false;
      clearTimeout(initialTimer);
      unregisterSync();
    };
  }, [isOpen]);

  // Auto-scroll ke bawah saat ganti channel atau ada pesan baru
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, activeChannel, isOpen]);

  // Handle Pilih Gambar
  const handleSelectImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      alert('Ukuran gambar maksimal 8MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setPendingMedia({
        type: 'image',
        url: reader.result as string,
        name: file.name,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Handle Pilih Video
  const handleSelectVideo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 20 * 1024 * 1024) {
      alert('Ukuran video maksimal 20MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setPendingMedia({
        type: 'video',
        url: reader.result as string,
        name: file.name,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Mulai Rekam Voice Note
  const startVnRecording = async () => {
    try {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        alert('Fitur perekam mikrofon tidak didukung di browser ini.');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      vnRecorderRef.current = recorder;
      vnChunksRef.current = [];
      setVnDuration(0);
      setIsRecordingVn(true);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) vnChunksRef.current.push(e.data);
      };

      vnTimerRef.current = setInterval(() => {
        setVnDuration((prev) => prev + 1);
      }, 1000);

      recorder.start(100);
    } catch (err) {
      console.warn('Mic error:', err);
      alert('Izin mikrofon diperlukan untuk merekam suara.');
    }
  };

  // Batal Rekam Voice Note
  const cancelVnRecording = () => {
    if (vnTimerRef.current) clearInterval(vnTimerRef.current);
    if (vnRecorderRef.current && vnRecorderRef.current.state !== 'inactive') {
      vnRecorderRef.current.stop();
      vnRecorderRef.current.stream.getTracks().forEach((t) => t.stop());
    }
    setIsRecordingVn(false);
    setVnDuration(0);
  };

  // Selesai & Kirim Voice Note
  const stopAndSendVn = () => {
    if (vnTimerRef.current) clearInterval(vnTimerRef.current);
    if (vnRecorderRef.current && vnRecorderRef.current.state !== 'inactive') {
      vnRecorderRef.current.stop();
      vnRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(vnChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const audioBase64 = reader.result as string;
          sendChatMessageInternal({
            text: '🎤 Pesan Suara / Voice Note',
            mediaType: 'audio',
            mediaUrl: audioBase64,
            mediaName: `VoiceNote_${vnDuration}s.webm`,
          });
        };
        reader.readAsDataURL(audioBlob);
        vnRecorderRef.current?.stream.getTracks().forEach((t) => t.stop());
      };
    }
    setIsRecordingVn(false);
    setVnDuration(0);
  };

  // Kirim Pesan Internal (API POST)
  const sendChatMessageInternal = async (payload: {
    text: string;
    mediaType?: 'image' | 'video' | 'audio';
    mediaUrl?: string;
    mediaName?: string;
  }) => {
    const now = Date.now();
    const timeStr = formatChatTime(undefined, now);
    const localId = `msg-${now}-${Math.random().toString(36).substring(2, 6)}`;
    const myClientId = getClientSessionId();

    const optimisticMsg: DepartmentChatMessage = {
      id: localId,
      channel: activeChannel,
      senderRole: currentRole,
      senderName: senderDisplayName,
      clientSenderId: myClientId,
      text: payload.text,
      spkMention: selectedSpk || undefined,
      timestamp: timeStr,
      mediaType: payload.mediaType,
      mediaUrl: payload.mediaUrl,
      mediaName: payload.mediaName,
      reactions: {},
      createdAt: now,
    };

    setMessages((prev) => [...prev, optimisticMsg]);
    setInputText('');
    setSelectedSpk('');
    setPendingMedia(null);
    setShowEmojiPicker(false);

    try {
      await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: activeChannel,
          senderRole: currentRole,
          senderName: senderDisplayName,
          clientSenderId: myClientId,
          text: payload.text,
          spkMention: selectedSpk || undefined,
          timestamp: timeStr,
          createdAt: now,
          mediaType: payload.mediaType,
          mediaUrl: payload.mediaUrl,
          mediaName: payload.mediaName,
        }),
      });
    } catch (err) {
      console.error('Gagal simpan pesan ke server:', err);
    }
  };

  // Handle Submit Form
  const handleSendMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() && !pendingMedia) return;

    sendChatMessageInternal({
      text: inputText.trim() || (pendingMedia?.type === 'image' ? '📷 Foto Terlampir' : '🎬 Video Terlampir'),
      mediaType: pendingMedia?.type,
      mediaUrl: pendingMedia?.url,
      mediaName: pendingMedia?.name,
    });
  };

  // Handle Reaksi Emoji
  const handleToggleReaction = async (messageId: string, emoji: string) => {
    try {
      await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reaction',
          messageId,
          emoji,
          senderName: senderDisplayName,
        }),
      });

      // Optimistic reaction
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== messageId) return m;
          const currentReactions = { ...(m.reactions || {}) };
          const users = currentReactions[emoji] || [];
          if (users.includes(senderDisplayName)) {
            currentReactions[emoji] = users.filter((u) => u !== senderDisplayName);
            if (currentReactions[emoji].length === 0) delete currentReactions[emoji];
          } else {
            currentReactions[emoji] = [...users, senderDisplayName];
          }
          return { ...m, reactions: currentReactions };
        })
      );
    } catch (err) {
      console.error('Gagal toggle reaksi:', err);
    }
  };

  const currentChannelMessages = messages.filter(
    (m) => m.channel === activeChannel || (activeChannel !== 'all' && m.channel === 'all')
  );

  const currentChannelInfo = CHANNELS.find((c) => c.id === activeChannel) || CHANNELS[0];
  const onlineCount = Object.values(presenceMap).filter((p) => p.isOnline).length;

  return (
    <>
      {/* Hidden File Inputs */}
      <input
        type="file"
        ref={imageInputRef}
        accept="image/*"
        onChange={handleSelectImage}
        className="hidden"
      />
      <input
        type="file"
        ref={videoInputRef}
        accept="video/*"
        onChange={handleSelectVideo}
        className="hidden"
      />

      {/* Lightbox Modal Gambar */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in select-none"
          onClick={() => setLightboxImage(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh]">
            <img
              src={lightboxImage}
              alt="Lampiran Penuh"
              className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl"
            />
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute -top-3 -right-3 h-8 w-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold hover:bg-rose-600 transition-colors cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Toast Notifikasi Pesan Baru Masuk (Muncul otomatis saat pesan baru tiba) */}
      {toastNotification && (
        <div className="fixed top-5 right-4 sm:right-6 z-50 max-w-sm w-[90vw] bg-slate-900/95 backdrop-blur-md text-white rounded-2xl shadow-2xl border border-amber-500/60 p-3.5 flex items-start gap-3 animate-in slide-in-from-top-3 duration-300">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-amber-500 to-rose-500 flex items-center justify-center shrink-0 shadow-sm mt-0.5">
            <Bell className="h-5 w-5 text-white animate-bounce" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-black text-amber-300 truncate">
                {toastNotification.senderName} ({toastNotification.senderRole.toUpperCase()})
              </span>
              <span className="text-[10px] text-slate-400 font-mono shrink-0">{toastNotification.timestamp}</span>
            </div>
            <p className="text-xs text-slate-200 truncate mt-0.5 font-medium">
              {toastNotification.text}
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(true);
                  setToastNotification(null);
                }}
                className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black transition-colors shadow-xs cursor-pointer"
              >
                Buka Chat 💬
              </button>
              <button
                type="button"
                onClick={() => setToastNotification(null)}
                className="px-2 py-1 text-[10px] text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Chat Launcher Button (Ditempatkan di Atas Mobile Bottom Nav agar tidak menutupi Resi & Menu) */}
      <div className="fixed bottom-16 sm:bottom-18 md:bottom-5 right-3 sm:right-5 z-40 print:hidden select-none">
        <button
          type="button"
          onClick={() => {
            setIsOpen(!isOpen);
            if (!isOpen) setUnreadCount(0);
          }}
          className="group relative flex items-center justify-center gap-1.5 sm:gap-2.5 px-3 py-2 sm:px-4 sm:py-2.5 md:h-14 md:w-14 md:p-0 md:gap-0 rounded-full bg-gradient-to-r from-armey-900 via-indigo-900 to-slate-900 hover:from-armey-800 hover:to-indigo-800 text-white font-bold text-xs shadow-xl border border-indigo-400/40 hover:scale-105 active:scale-95 transition-all cursor-pointer"
          aria-label={`Buka Chat Tim Workshop (${onlineCount} online)`}
          title="Buka Chat Real-time Antar Divisi"
        >
          <div className="relative">
            <MessageSquare className="h-4 w-4 md:h-5 md:w-5 text-amber-300" />
            <span className="absolute -top-1 -right-1 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
          </div>
          <span className="hidden sm:inline md:hidden">Chat Tim Workshop</span>
          <span className="inline-flex items-center gap-1 bg-white/20 px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] font-mono md:hidden">
            🟢 {onlineCount} <span className="hidden sm:inline">Online</span>
          </span>
          <span className="hidden sm:inline text-[11px] md:hidden" title={isSoundEnabled ? 'Suara Notifikasi Aktif' : 'Suara Notifikasi Senyap'}>
            {isSoundEnabled ? '🔔' : '🔕'}
          </span>

          {/* Tooltip Hover Khusus Desktop (FAB Bulat agar Tidak Menutupi Konten) */}
          <span className="pointer-events-none absolute right-full mr-3 top-1/2 -translate-y-1/2 hidden md:flex items-center whitespace-nowrap rounded-xl bg-slate-900/95 px-3 py-2 text-[11px] font-bold text-white shadow-xl border border-indigo-400/30 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
            Chat Tim Workshop
            <span className="ml-2 rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-mono text-emerald-300 border border-emerald-500/40">
              🟢 {onlineCount} Online
            </span>
          </span>

          {unreadCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-[10px] font-black text-white shadow-md animate-bounce">
              {unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* Floating Chat Drawer Window */}
      {isOpen && (
        <div className="fixed bottom-16 sm:bottom-20 right-2 sm:right-6 z-40 w-[calc(100vw-16px)] sm:w-[440px] h-[580px] max-h-[78vh] bg-white rounded-3xl shadow-2xl border border-slate-200/90 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200">
          {/* Header Chat Drawer */}
          <div className="bg-gradient-to-r from-armey-950 via-indigo-950 to-slate-950 text-white p-3.5 flex items-center justify-between shadow-xs shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-gradient-to-tr from-amber-500 to-indigo-600 flex items-center justify-center font-bold text-white shadow-xs">
                💬
              </div>
              <div>
                <h4 className="text-xs font-black text-white flex items-center gap-1.5 leading-none">
                  <span>Ruang Koordinasi Tim</span>
                  <span className="rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-bold px-1.5 py-0.2 border border-emerald-500/40">
                    Live Sync
                  </span>
                </h4>
                <p className="text-[10px] text-slate-300 font-medium mt-0.5">
                  Anda: <b className="text-amber-300">{senderDisplayName}</b> ({currentRole.toUpperCase()})
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Tombol Cek Divisi Aktif */}
              <button
                type="button"
                onClick={() => {
                  setShowPresenceModal(!showPresenceModal);
                  if (showSoundSettings) setShowSoundSettings(false);
                }}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer border ${
                  showPresenceModal ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
                }`}
                title="Lihat Tim yang Sedang Buka Aplikasi"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="hidden sm:inline">Status</span> Tim
              </button>

              {/* Tombol Pengaturan Suara Notifikasi */}
              <button
                type="button"
                onClick={() => {
                  setShowSoundSettings(!showSoundSettings);
                  if (showPresenceModal) setShowPresenceModal(false);
                }}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer border ${
                  showSoundSettings
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : isSoundEnabled
                      ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/40 hover:bg-emerald-900/80'
                      : 'bg-rose-950/70 text-rose-300 border-rose-500/40 hover:bg-rose-900/80'
                }`}
                title="Pengaturan Suara Notifikasi Chat Workshop"
              >
                {isSoundEnabled ? <Volume2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" /> : <VolumeX className="h-3.5 w-3.5 text-rose-400 shrink-0" />}
                <span>{isSoundEnabled ? 'Suara ON' : 'Mute'}</span>
              </button>

              {/* Tombol Quick Test Suara Langsung */}
              <button
                type="button"
                onClick={() => handleTestSound()}
                disabled={isTestingSound}
                className={`p-1.5 rounded-lg border text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                  isTestingSound 
                    ? 'bg-amber-500 text-slate-950 border-amber-400 scale-95' 
                    : 'bg-slate-800 text-amber-300 border-slate-700 hover:bg-slate-700 hover:text-amber-200'
                }`}
                title="Tes Suara Notifikasi Sekarang (Cek Speaker / Headset)"
              >
                <Bell className={`h-3.5 w-3.5 ${isTestingSound ? 'animate-bounce text-slate-950' : 'text-amber-300'}`} />
                <span className="hidden sm:inline">{isTestingSound ? 'Memutar...' : 'Tes'}</span>
              </button>

              {/* Tutup Chat */}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer ml-0.5"
                title="Tutup Chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Modal Sound Settings Dropdown */}
          {showSoundSettings && (
            <div className="bg-slate-900 border-b border-slate-800 text-white p-3.5 space-y-3 text-xs animate-in slide-in-from-top-2 shrink-0">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-amber-400 font-bold">🔔 Pengaturan Suara Notifikasi Chat Tim</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleSound(!isSoundEnabled)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase transition-all cursor-pointer ${
                    isSoundEnabled ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  {isSoundEnabled ? '✓ AKTIF' : '✕ SENYAP'}
                </button>
              </div>

              {/* Pilihan Gaya Nada Bunyi */}
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                  Pilihan Nada Bunyi:
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'chime', label: '🔔 Ding-Dong', desc: 'Harmonis Workshop' },
                    { id: 'pop', label: '💬 Pop Modern', desc: 'WhatsApp Style' },
                    { id: 'radio', label: '📻 Radio HT', desc: 'Chirp Garment' },
                  ].map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => handleSelectSoundStyle(st.id as SoundStyle)}
                      className={`p-2 rounded-xl text-left border transition-all cursor-pointer ${
                        soundStyle === st.id
                          ? 'bg-amber-400/20 border-amber-400 text-amber-200 shadow-sm'
                          : 'bg-slate-800/60 border-slate-700/80 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <div className="text-[11px] font-bold">{st.label}</div>
                      <div className="text-[9px] text-slate-400 truncate">{st.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Volume Slider / Preset */}
              <div>
                <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1.5">
                  <span className="font-bold uppercase tracking-wider">Tingkat Volume:</span>
                  <span className="font-mono text-amber-300 font-bold">{Math.round(soundVolume * 100)}%</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { val: 0.4, label: 'Lembut (40%)' },
                    { val: 0.75, label: 'Normal (75%)' },
                    { val: 1.0, label: 'Keras (100%)' },
                  ].map((vol) => (
                    <button
                      key={vol.val}
                      type="button"
                      onClick={() => handleSelectVolume(vol.val)}
                      className={`py-1 px-2 rounded-lg text-center text-[10px] font-bold border transition-all cursor-pointer ${
                        Math.abs(soundVolume - vol.val) < 0.1
                          ? 'bg-indigo-600 text-white border-indigo-400'
                          : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      {vol.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tombol Uji Bunyi Langsung */}
              <button
                type="button"
                onClick={() => handleTestSound()}
                disabled={isTestingSound}
                className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-md transition-all active:scale-98 cursor-pointer"
              >
                <Bell className={`h-4 w-4 ${isTestingSound ? 'animate-bounce' : ''}`} />
                <span>{isTestingSound ? '🎵 Memutar Bunyi Notifikasi...' : '🔊 Tes Bunyi Suara Sekarang (Cek Speaker)'}</span>
              </button>
            </div>
          )}

          {/* Modal Presence Dropdown */}
          {showPresenceModal && (
            <div className="bg-slate-900 border-b border-slate-800 text-white p-3 space-y-2 text-xs animate-in slide-in-from-top-2 shrink-0">
              <div className="flex items-center justify-between text-[11px] font-bold border-b border-slate-800 pb-1.5">
                <span className="text-amber-400">🟢 Monitoring Tim yang Sedang Aktif:</span>
                <span className="text-[10px] text-slate-400">{onlineCount} Aktif dari {ALL_DIVISIONS.length} Divisi</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-1">
                {ALL_DIVISIONS.map((div) => {
                  const entry = presenceMap[div.role];
                  const isOnline = Boolean(entry?.isOnline);

                  return (
                    <div
                      key={div.role}
                      className={`flex items-center justify-between px-2 py-1 rounded-lg text-[10px] border ${
                        isOnline
                          ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                          : 'bg-slate-800/40 border-slate-700/60 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 truncate">
                        <span className={`h-2 w-2 rounded-full shrink-0 ${
                          isOnline ? 'bg-emerald-400 animate-pulse ring-2 ring-emerald-500/40' : 'bg-slate-500'
                        }`} />
                        <span className="font-bold truncate">{div.label}</span>
                      </div>
                      <span className={`text-[9px] font-mono px-1 rounded ${
                        isOnline ? 'bg-emerald-500/20 text-emerald-300 font-bold' : 'text-slate-500'
                      }`}>
                        {isOnline ? 'Online' : 'Offline'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Channel Selector Tabs */}
          <div className="flex items-center gap-1 px-3 py-2 bg-slate-100/90 border-b border-slate-200 overflow-x-auto scrollbar-none shrink-0">
            {CHANNELS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => setActiveChannel(ch.id)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                  activeChannel === ch.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                {ch.label}
              </button>
            ))}
          </div>

          {/* Sub-header info channel aktif */}
          <div className="px-3.5 py-1.5 bg-slate-50 border-b border-slate-200/60 text-[10px] text-slate-500 flex items-center justify-between shrink-0">
            <span>{currentChannelInfo.desc}</span>
            <span className="font-mono text-[9px] font-bold text-indigo-700">#{currentChannelInfo.name}</span>
          </div>

          {/* Message List Area */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-gradient-to-b from-slate-50/50 to-white">
            {currentChannelMessages.length === 0 ? (
              <div className="text-center py-12 text-slate-400 space-y-1">
                <Hash className="h-8 w-8 mx-auto text-slate-300" />
                <p className="text-xs font-semibold">Belum ada obrolan di channel ini.</p>
                <p className="text-[10px]">Kirim pesan, foto, video, atau suara pertama untuk memulai!</p>
              </div>
            ) : (
              currentChannelMessages.map((msg) => {
                const isMe = msg.senderRole === currentRole;
                const roleStyle = ROLE_COLORS[msg.senderRole] || { bg: 'bg-slate-100 text-slate-800 border-slate-200', text: 'text-slate-700', label: msg.senderRole };

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className={`h-2 w-2 rounded-full shrink-0 ${
                        (presenceMap[msg.senderRole]?.isOnline || msg.senderRole === currentRole)
                          ? 'bg-emerald-500 ring-2 ring-emerald-500/20'
                          : 'bg-slate-300'
                      }`} title={(presenceMap[msg.senderRole]?.isOnline || msg.senderRole === currentRole) ? 'Online (Sedang Buka Aplikasi)' : 'Offline'} />
                      <span className="text-[10px] font-black text-slate-800">
                        {msg.senderName}
                      </span>
                      <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${roleStyle.bg}`}>
                        {roleStyle.label}
                      </span>
                      <span className="text-[9px] text-slate-400 font-mono">
                        {formatChatTime(msg.timestamp, msg.createdAt)}
                      </span>
                    </div>

                    <div
                      className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs shadow-2xs leading-relaxed ${
                        isMe
                          ? 'bg-indigo-600 text-white rounded-tr-none'
                          : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none'
                      }`}
                    >
                      {/* Tagging SPK jika dilampirkan */}
                      {msg.spkMention && (
                        <div
                          className={`mb-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black ${
                            isMe ? 'bg-indigo-800 text-amber-300' : 'bg-amber-100 text-amber-900 border border-amber-200'
                          }`}
                        >
                          <Paperclip className="h-2.5 w-2.5" />
                          <span>Rujukan: {msg.spkMention}</span>
                        </div>
                      )}

                      {/* LAMPIRAN GAMBAR */}
                      {msg.mediaType === 'image' && msg.mediaUrl && (
                        <div className="my-1.5">
                          <img
                            src={msg.mediaUrl}
                            alt={msg.mediaName || 'Foto Terlampir'}
                            onClick={() => setLightboxImage(msg.mediaUrl || null)}
                            className="max-h-52 w-full object-cover rounded-xl cursor-pointer hover:opacity-95 transition-opacity border border-white/20 shadow-xs"
                          />
                          <span className="text-[9px] text-slate-400 block mt-0.5 italic">
                            Klik untuk memperbesar
                          </span>
                        </div>
                      )}

                      {/* LAMPIRAN VIDEO */}
                      {msg.mediaType === 'video' && msg.mediaUrl && (
                        <div className="my-1.5">
                          <video
                            controls
                            src={msg.mediaUrl}
                            className="max-h-56 w-full rounded-xl bg-black shadow-xs"
                          />
                        </div>
                      )}

                      {/* LAMPIRAN SUARA (VOICE NOTE) */}
                      {msg.mediaType === 'audio' && msg.mediaUrl && (
                        <div className="my-1.5 p-2 rounded-xl bg-slate-900/10 border border-current/20 flex flex-col gap-1">
                          <div className="flex items-center gap-1.5 text-[10px] font-black">
                            <Mic className="h-3 w-3 text-rose-500 animate-pulse" />
                            <span>Pesan Suara Workshop</span>
                          </div>
                          <audio
                            controls
                            src={msg.mediaUrl}
                            className="w-full h-8"
                          />
                        </div>
                      )}

                      {/* TEKS PESAN */}
                      {msg.text && (
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                      )}

                      {/* REAKSI EMOJI */}
                      <div className="flex flex-wrap items-center gap-1 mt-1.5 pt-1 border-t border-current/15">
                        {msg.reactions && Object.entries(msg.reactions).map(([emoji, users]) => {
                          const hasReacted = users.includes(senderDisplayName);
                          return (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => handleToggleReaction(msg.id, emoji)}
                              className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold border transition-transform active:scale-90 cursor-pointer ${
                                hasReacted
                                  ? 'bg-amber-400 text-slate-950 border-amber-300 ring-1 ring-amber-300'
                                  : isMe ? 'bg-indigo-700/60 text-white border-indigo-500/50' : 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                              title={users.join(', ')}
                            >
                              <span>{emoji}</span>
                              <span>{users.length}</span>
                            </button>
                          );
                        })}

                        {/* Quick reaction button */}
                        <div className="relative group">
                          <button
                            type="button"
                            className="text-[10px] px-1 py-0.5 rounded text-current/60 hover:text-current hover:bg-current/10 cursor-pointer"
                            title="Beri Reaksi"
                          >
                            +😊
                          </button>
                          <div className="absolute bottom-6 left-0 hidden group-hover:flex items-center gap-0.5 bg-slate-900 text-white p-1 rounded-xl shadow-xl z-30">
                            {['👍', '❤️', '🔥', '😂', '👏'].map((em) => (
                              <button
                                key={em}
                                type="button"
                                onClick={() => handleToggleReaction(msg.id, em)}
                                className="p-1 hover:scale-125 transition-transform text-xs cursor-pointer"
                              >
                                {em}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Pending Media Preview (Sebelum Dikirim) */}
          {pendingMedia && (
            <div className="px-3 py-1.5 bg-indigo-50 border-t border-indigo-200 flex items-center justify-between text-xs text-indigo-900 shrink-0">
              <div className="flex items-center gap-2 truncate">
                {pendingMedia.type === 'image' ? (
                  <img src={pendingMedia.url} alt="Preview" className="h-9 w-9 rounded-lg object-cover border border-indigo-300" />
                ) : (
                  <div className="h-9 w-9 rounded-lg bg-indigo-950 text-white flex items-center justify-center font-bold">
                    🎬
                  </div>
                )}
                <div className="truncate">
                  <span className="font-bold block truncate max-w-[200px]">{pendingMedia.name}</span>
                  <span className="text-[10px] text-indigo-600 capitalize">Lampiran {pendingMedia.type}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingMedia(null)}
                className="p-1 text-rose-600 hover:text-rose-800 font-black cursor-pointer"
                title="Batalkan Lampiran"
              >
                ✕
              </button>
            </div>
          )}

          {/* Voice Note Recording Bar (Saat Sedang Rekam Suara) */}
          {isRecordingVn ? (
            <div className="p-3 bg-rose-50 border-t border-rose-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 text-rose-800 font-bold text-xs">
                <span className="h-3 w-3 rounded-full bg-rose-600 animate-ping" />
                <span>Merekam Pesan Suara...</span>
                <span className="font-mono text-sm font-black bg-rose-200 text-rose-950 px-2 py-0.5 rounded-lg">
                  {Math.floor(vnDuration / 60)}:{String(vnDuration % 60).padStart(2, '0')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cancelVnRecording}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                >
                  <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                  <span>Batal</span>
                </button>
                <button
                  type="button"
                  onClick={stopAndSendVn}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs transition-all cursor-pointer flex items-center gap-1"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Kirim Suara</span>
                </button>
              </div>
            </div>
          ) : (
            /* Form Input Pesan Lengkap */
            <div className="p-2.5 bg-white border-t border-slate-200 shrink-0 space-y-1.5">
              {/* SPK Mention Tag Selector */}
              {selectedSpk && (
                <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1 text-xs text-amber-900">
                  <span className="flex items-center gap-1 text-[11px] font-bold">
                    <Paperclip className="h-3 w-3 text-amber-600" />
                    <span>Melampirkan Rujukan: <b>{selectedSpk}</b></span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedSpk('')}
                    className="text-amber-700 hover:text-amber-950 font-black text-xs cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* Emoji Picker Popup */}
              {showEmojiPicker && (
                <div className="p-2 bg-slate-50 border border-slate-200 rounded-2xl flex flex-wrap gap-1 shadow-inner animate-in fade-in zoom-in-95">
                  {POPULAR_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setInputText((prev) => prev + emoji)}
                      className="h-7 w-7 rounded-lg hover:bg-white hover:shadow-xs flex items-center justify-center text-sm transition-transform active:scale-125 cursor-pointer"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}

              <form onSubmit={handleSendMessage} className="flex items-center gap-1.5">
                {/* 1. Tombol Emoji */}
                <button
                  type="button"
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                    showEmojiPicker ? 'bg-amber-100 border-amber-300 text-amber-900' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                  title="Sisipkan Emoji"
                >
                  <Smile className="h-4 w-4" />
                </button>

                {/* 2. Tombol Kirim Gambar / Foto */}
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="p-2 rounded-xl border bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-indigo-600 transition-colors cursor-pointer"
                  title="Kirim Foto / Gambar Mockup"
                >
                  <ImageIcon className="h-4 w-4" />
                </button>

                {/* 3. Tombol Kirim Video */}
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="p-2 rounded-xl border bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-purple-600 transition-colors cursor-pointer"
                  title="Kirim Video Workshop"
                >
                  <VideoIcon className="h-4 w-4" />
                </button>

                {/* 4. Tombol Lampirkan SPK */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowSpkDropdown(!showSpkDropdown)}
                    className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                      selectedSpk ? 'bg-amber-100 border-amber-300 text-amber-900' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                    title="Lampirkan No. SPK Rujukan"
                  >
                    <AtSign className="h-4 w-4" />
                  </button>

                  {showSpkDropdown && (
                    <div className="absolute bottom-11 left-0 z-50 w-52 rounded-xl bg-white border border-slate-200 shadow-xl p-1.5 space-y-1 max-h-48 overflow-y-auto">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider px-2 block">
                        Pilih SPK Rujukan:
                      </span>
                      {orders.slice(0, 8).map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => {
                            setSelectedSpk(`${o.spkNumber || o.id} (${o.customerName})`);
                            setShowSpkDropdown(false);
                          }}
                          className="w-full text-left p-1.5 rounded-lg hover:bg-indigo-50 text-xs font-semibold text-slate-800 flex items-center justify-between cursor-pointer"
                        >
                          <span className="truncate">{o.spkNumber || o.id}</span>
                          <span className="text-[9px] text-slate-400 truncate max-w-[80px]">{o.customerName}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* 5. Input Teks Pesan */}
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={`Kirim pesan ke #${currentChannelInfo.name}...`}
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium focus:border-indigo-600 focus:outline-none min-w-0"
                />

                {/* 6. Tombol Rekam Suara (Jika input teks kosong) ATAU Tombol Kirim (Jika ada teks/media) */}
                {!inputText.trim() && !pendingMedia ? (
                  <button
                    type="button"
                    onClick={startVnRecording}
                    className="p-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-transform active:scale-95 cursor-pointer shrink-0"
                    title="Tekan untuk Rekam Pesan Suara"
                  >
                    <Mic className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-transform active:scale-95 cursor-pointer shrink-0"
                    title="Kirim Pesan"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                )}
              </form>
            </div>
          )}
        </div>
      )}
    </>
  );
};
