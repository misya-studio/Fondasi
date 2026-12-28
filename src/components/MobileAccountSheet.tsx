import { useEffect, useState } from 'react';
import {
  Crown,
  ExternalLink,
  Home,
  Languages,
  LogIn,
  LogOut,
  MailWarning,
  Smartphone,
  Sparkles,
  User as UserIcon,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { UserProgress } from '../types/math';
import { getSubscriptionBadge } from '../utils/access';
import { getAvatarColorMeta, getChildInitials } from '../utils/children';
import {
  getAvailableArabicVoices,
  getAvailableIndonesianVoices,
  getPreferredArVoiceURI,
  getPreferredIdVoiceURI,
  getVoiceStyle,
  setPreferredArVoiceURI,
  setPreferredIdVoiceURI,
  setVoiceStyle,
  speakIndonesian,
  VoiceStyle,
} from '../utils/sound';
import { ConnectionRefreshButton } from './ConnectionRefreshButton';
import { PWAInstallButton } from './PWAInstallButton';

interface MobileAccountSheetProps {
  progress: UserProgress;
  onClose: () => void;
  onToggleSound: () => void;
  onToggleVoice: () => void;
  onOpenAuth: () => void;
  onOpenDevices: () => void;
  onOpenChildren: () => void;
  onOpenPaywall: () => void;
  onOpenLanding: () => void;
  onOpenLegal: (mode: 'privacy' | 'terms') => void;
  englishUrl?: string | null;
}

export function MobileAccountSheet({
  progress,
  onClose,
  onToggleSound,
  onToggleVoice,
  onOpenAuth,
  onOpenDevices,
  onOpenChildren,
  onOpenPaywall,
  onOpenLanding,
  onOpenLegal,
  englishUrl,
}: MobileAccountSheetProps) {
  const {
    user,
    profile,
    isAdmin,
    hasFull,
    emailVerified,
    activeDevices,
    activeChild,
    childrenProfiles,
    logout,
    resendVerificationEmail,
    refreshVerificationStatus,
  } = useAuth();
  const [verifyMsg, setVerifyMsg] = useState('');
  const [voiceStyle, setVoiceStyleState] = useState<VoiceStyle>(() => getVoiceStyle());
  const [idVoices, setIdVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [arVoices, setArVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedIdVoice, setSelectedIdVoice] = useState<string>(() => getPreferredIdVoiceURI());
  const [selectedArVoice, setSelectedArVoice] = useState<string>(() => getPreferredArVoiceURI());

  useEffect(() => {
    const syncVoices = () => {
      setIdVoices(getAvailableIndonesianVoices());
      setArVoices(getAvailableArabicVoices());
    };
    syncVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', syncVoices);
      return () => window.speechSynthesis.removeEventListener?.('voiceschanged', syncVoices);
    }
    return undefined;
  }, []);

  const badge = getSubscriptionBadge(profile, isAdmin);
  const maxDevices = profile?.maxDevices ?? 4;
  const dailyPct = Math.min(100, Math.round((progress.dailyXp / progress.dailyGoal) * 100));

  const badgeToneClass =
    badge.tone === 'admin'
      ? 'bg-indigo-100 text-indigo-800 border-indigo-200'
      : badge.tone === 'lifetime'
      ? 'bg-amber-100 text-amber-800 border-amber-300'
      : badge.tone === 'active'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
      : badge.tone === 'revoked'
      ? 'bg-rose-100 text-rose-700 border-rose-200'
      : 'bg-slate-100 text-slate-700 border-slate-200';

  const handleResend = async () => {
    try {
      await resendVerificationEmail();
      setVerifyMsg('Email verifikasi dikirim ulang.');
    } catch {
      setVerifyMsg('Tunggu sebentar sebelum mengirim ulang.');
    }
  };

  const handleCheckVerify = async () => {
    const ok = await refreshVerificationStatus();
    setVerifyMsg(ok ? 'Email berhasil diverifikasi!' : 'Belum terverifikasi. Cek email dulu.');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border-t-2 sm:border-2 border-slate-200 rounded-t-3xl sm:rounded-3xl p-5 w-full sm:max-w-md max-h-[88vh] overflow-y-auto space-y-4 animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display font-bold text-lg text-slate-900">
            Akun &amp; Pengaturan
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Account Summary */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          {user ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-sky-100 border border-sky-200 flex items-center justify-center text-sky-700 shrink-0 overflow-hidden">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt=""
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <UserIcon className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm text-slate-900 truncate">
                      {profile?.displayName || user.displayName || 'Pengguna'}
                    </div>
                    <div className="text-xs text-slate-500 truncate">{user.email}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    logout();
                  }}
                  aria-label="Keluar"
                  className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-bold whitespace-nowrap ${badgeToneClass}`}
                >
                  {badge.tone === 'lifetime' && (
                    <Crown className="w-3 h-3 inline mr-1 -mt-0.5" />
                  )}
                  {badge.label}
                </span>
                {emailVerified && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenDevices();
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-sky-700 cursor-pointer tabular-nums"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    {activeDevices.length}/{maxDevices} perangkat
                  </button>
                )}
              </div>

              {emailVerified && activeChild && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenChildren();
                  }}
                  className="w-full p-2.5 rounded-xl bg-white hover:bg-sky-50 border border-slate-200 flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center font-display font-bold text-xs shrink-0 ${
                        getAvatarColorMeta(activeChild.avatarColor).bg
                      } ${getAvatarColorMeta(activeChild.avatarColor).text}`}
                    >
                      {getChildInitials(activeChild.nickname)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold text-slate-400">
                        Belajar sebagai
                      </div>
                      <div className="font-display font-bold text-xs text-slate-900 truncate">
                        {activeChild.nickname}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-sky-700 shrink-0">
                    <Users className="w-3.5 h-3.5" />
                    {childrenProfiles.length > 1 ? 'Ganti' : '+ Anak'}
                  </span>
                </button>
              )}

              {!emailVerified && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2 text-[11px] text-amber-900">
                  <div className="flex items-start gap-1.5 font-semibold">
                    <MailWarning className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-700" />
                    <span>Verifikasi email untuk sinkronisasi cloud &amp; 4 perangkat.</span>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={handleCheckVerify}
                      className="flex-1 py-1.5 rounded-lg bg-amber-200 font-bold text-amber-950 cursor-pointer"
                    >
                      Cek Status
                    </button>
                    <button
                      type="button"
                      onClick={handleResend}
                      className="flex-1 py-1.5 rounded-lg bg-white border border-amber-300 font-bold text-amber-900 cursor-pointer"
                    >
                      Kirim Ulang
                    </button>
                  </div>
                  {verifyMsg && <div className="font-medium text-amber-800">{verifyMsg}</div>}
                </div>
              )}

              {!hasFull && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPaywall();
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 border-b-4 border-amber-600 text-amber-950 font-display font-bold text-xs flex items-center justify-center gap-1.5 btn-tactile cursor-pointer"
                >
                  <Crown className="w-4 h-4" />
                  Buka Akses Penuh
                </button>
              )}
            </>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-bold text-sm text-slate-900">Mode Coba Gratis</span>
                <span className="text-[11px] font-semibold text-slate-500">Belum masuk</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Masuk dengan akun Google untuk menyimpan progres anak dan membuka semua jilid.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white font-display font-bold text-sm flex items-center justify-center gap-1.5 btn-tactile cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Masuk / Daftar
              </button>
            </div>
          )}
        </div>

        {/* Daily Goal Compact Progress */}
        <div className="space-y-1.5 px-1">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700">
            <span>Target Harian</span>
            <span className="tabular-nums text-slate-500">
              {progress.dailyXp} / {progress.dailyGoal} XP
            </span>
          </div>
          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${dailyPct}%`,
                backgroundColor: dailyPct >= 100 ? '#16A34A' : '#EAB308',
              }}
            />
          </div>
        </div>

        {/* Sound & Voice Controls + PWA Install */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={onToggleSound}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-sm font-semibold text-slate-700 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {progress.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
              Efek Suara
            </span>
            <span
              className={`text-xs font-bold ${
                progress.soundEnabled ? 'text-emerald-700' : 'text-slate-400'
              }`}
            >
              {progress.soundEnabled ? 'Aktif' : 'Mati'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleVoice}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-sm font-semibold text-slate-700 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Sparkles
                className={`w-4 h-4 ${progress.voiceEnabled ? 'text-sky-600' : 'text-slate-400'}`}
              />
              Bacakan Soal (ID)
            </span>
            <span
              className={`text-xs font-bold ${
                progress.voiceEnabled ? 'text-sky-700' : 'text-slate-400'
              }`}
            >
              {progress.voiceEnabled ? 'Aktif' : 'Mati'}
            </span>
          </button>

          {progress.voiceEnabled && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700">Gaya Suara Anak</span>
                <button
                  type="button"
                  onClick={() => speakIndonesian('Halo, yuk belajar membaca bersama!', true, 0.86)}
                  className="text-[11px] font-bold text-sky-700 hover:text-sky-900 cursor-pointer"
                >
                  Tes Suara
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'ceria', label: 'Ceria' },
                    { id: 'lembut', label: 'Lembut' },
                    { id: 'normal', label: 'Normal' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setVoiceStyle(opt.id);
                      setVoiceStyleState(opt.id);
                      speakIndonesian('Halo, yuk belajar membaca!', true, 0.86);
                    }}
                    className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      voiceStyle === opt.id
                        ? 'bg-sky-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {idVoices.length > 1 && (
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-500">Suara Bahasa Indonesia</span>
                  <select
                    value={selectedIdVoice}
                    onChange={(e) => {
                      setPreferredIdVoiceURI(e.target.value);
                      setSelectedIdVoice(e.target.value);
                      speakIndonesian('Halo, suara sudah diganti!', true, 0.86);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700"
                  >
                    <option value="">Otomatis (Paling Ramah Anak)</option>
                    {idVoices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {arVoices.length > 1 && (
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-500">Suara Bahasa Arab (Iqro)</span>
                  <select
                    value={selectedArVoice}
                    onChange={(e) => {
                      setPreferredArVoiceURI(e.target.value);
                      setSelectedArVoice(e.target.value);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700"
                  >
                    <option value="">Otomatis (Bahasa Arab)</option>
                    {arVoices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}

          <ConnectionRefreshButton variant="sidebar" />
          <PWAInstallButton variant="row" />

          {englishUrl && (
            <a
              href={englishUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-sm font-semibold text-indigo-800"
            >
              <span className="flex items-center gap-2">
                <Languages className="w-4 h-4 text-indigo-600" />
                Rintik Lab Bahasa Inggris
              </span>
              <ExternalLink className="w-3.5 h-3.5 text-indigo-700" />
            </a>
          )}
        </div>

        {/* Footer Links */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenLanding();
            }}
            className="inline-flex items-center gap-1 font-semibold hover:text-sky-700 cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            Halaman Depan
          </button>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLegal('privacy');
              }}
              className="hover:text-slate-800 cursor-pointer"
            >
              Privasi
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLegal('terms');
              }}
              className="hover:text-slate-800 cursor-pointer"
            >
              Syarat
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
