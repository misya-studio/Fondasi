import {
  Crown,
  Flame,
  Heart,
  Lightbulb,
  LogIn,
  LogOut,
  MailWarning,
  Smartphone,
  Sparkles,
  Star,
  Target,
  User as UserIcon,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { TRACK_THEMES } from '../data/curriculum';
import { NavTab, UserProgress } from '../types/math';
import { getSubscriptionBadge } from '../utils/access';
import { getAvatarColorMeta, getChildInitials } from '../utils/children';
import { PWAInstallButton } from './PWAInstallButton';

interface RightPanelProps {
  progress: UserProgress;
  activeTab: NavTab;
  onToggleSound: () => void;
  onToggleVoice: () => void;
  onRefillHearts: () => void;
  onOpenAuth: () => void;
  onOpenDevices: () => void;
  onOpenPaywall: () => void;
  onOpenChildren: () => void;
  onOpenLegal: (mode: 'privacy' | 'terms') => void;
}

export function RightPanel({
  progress,
  activeTab,
  onToggleSound,
  onToggleVoice,
  onRefillHearts,
  onOpenAuth,
  onOpenDevices,
  onOpenPaywall,
  onOpenChildren,
  onOpenLegal,
}: RightPanelProps) {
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

  const theme = TRACK_THEMES[progress.activeTrack];
  const dailyPct = Math.min(100, Math.round((progress.dailyXp / progress.dailyGoal) * 100));
  const needsRefill = progress.hearts < progress.maxHearts;
  const isReading = activeTab === 'reading';
  const isIqro = activeTab === 'iqro';
  const badge = getSubscriptionBadge(profile, isAdmin);
  const maxDevices = profile?.maxDevices ?? 4;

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
      setVerifyMsg('Email verifikasi dikirim ulang. Periksa kotak masuk/spam.');
    } catch {
      setVerifyMsg('Tunggu sebentar sebelum mengirim ulang.');
    }
  };

  const handleCheckVerify = async () => {
    const ok = await refreshVerificationStatus();
    setVerifyMsg(ok ? 'Email berhasil diverifikasi!' : 'Belum terverifikasi. Klik tautan di email dulu.');
  };

  return (
    <aside className="space-y-4">
      {/* Account / Subscription / Devices Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        {user ? (
          <>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 shrink-0 overflow-hidden">
                  {user.photoURL ? (
                    <img src={user.photoURL} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <UserIcon className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-display font-bold text-sm text-slate-900 truncate">
                    {profile?.displayName || user.displayName || 'Pengguna'}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                title="Keluar"
                aria-label="Keluar"
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold whitespace-nowrap ${badgeToneClass}`}>
                {badge.tone === 'lifetime' && <Crown className="w-3 h-3 inline mr-1 -mt-0.5" />}
                {badge.label}
              </span>
              {emailVerified && (
                <button
                  type="button"
                  onClick={onOpenDevices}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-sky-700 cursor-pointer whitespace-nowrap tabular-nums"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  {activeDevices.length}/{maxDevices} perangkat
                </button>
              )}
            </div>

            {/* Active Child Switcher */}
            {emailVerified && activeChild && (
              <button
                type="button"
                onClick={onOpenChildren}
                className="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-300 flex items-center justify-between gap-2 transition-colors cursor-pointer text-left"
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
                    <div className="text-[10px] font-semibold text-slate-500">
                      Belajar sebagai
                    </div>
                    <div className="font-display font-bold text-xs text-slate-900 truncate">
                      {activeChild.nickname}
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 shrink-0 whitespace-nowrap">
                  <Users className="w-3.5 h-3.5" />
                  {childrenProfiles.length > 1 ? 'Ganti' : '+ Anak'}
                </span>
              </button>
            )}

            {!emailVerified && (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2 text-[11px] text-amber-900">
                <div className="flex items-start gap-1.5 font-semibold">
                  <MailWarning className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-700" />
                  <span>Verifikasi email untuk mengaktifkan sinkronisasi cloud &amp; 4 perangkat.</span>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={handleCheckVerify}
                    className="flex-1 py-1 px-2 rounded-lg bg-amber-200 hover:bg-amber-300 font-bold text-amber-950 cursor-pointer"
                  >
                    Cek Status
                  </button>
                  <button
                    type="button"
                    onClick={handleResend}
                    className="flex-1 py-1 px-2 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 font-bold text-amber-900 cursor-pointer"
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
                onClick={onOpenPaywall}
                className="w-full py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 border-b-4 border-amber-600 text-amber-950 font-display font-bold text-xs flex items-center justify-center gap-1.5 btn-tactile cursor-pointer"
              >
                <Crown className="w-3.5 h-3.5" />
                Buka Akses Penuh
              </button>
            )}
          </>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display font-bold text-sm text-slate-900">Akun Belajar</span>
              <span className="px-2 py-0.5 rounded-lg bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-600">
                Mode Coba
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Masuk untuk menyimpan progres ke cloud dan membuka akses penuh hingga 4 perangkat.
            </p>
            <button
              type="button"
              onClick={onOpenAuth}
              className="w-full py-2.5 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white font-display font-bold text-xs flex items-center justify-center gap-1.5 btn-tactile cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              Masuk / Daftar
            </button>
          </div>
        )}
      </div>

      {/* Compact Stats Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-3 gap-2 text-center">
        <div>
          <div className="flex items-center justify-center gap-1 text-orange-500">
            <Flame className="w-5 h-5 fill-orange-500" />
            <span className="font-display font-bold text-lg tabular-nums">{progress.streak}</span>
          </div>
          <div className="text-[11px] font-semibold text-slate-500">Beruntun</div>
        </div>
        <div>
          <div className="flex items-center justify-center gap-1 text-amber-500">
            <Star className="w-5 h-5 fill-amber-400" />
            <span className="font-display font-bold text-lg tabular-nums">{progress.xp}</span>
          </div>
          <div className="text-[11px] font-semibold text-slate-500">Total XP</div>
        </div>
        <div>
          <div className="flex items-center justify-center gap-1 text-rose-500">
            <Heart className="w-5 h-5 fill-rose-500" />
            <span className="font-display font-bold text-lg tabular-nums">{progress.hearts}</span>
          </div>
          <div className="text-[11px] font-semibold text-slate-500">Nyawa</div>
        </div>
      </div>

      {/* Target Harian */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-sky-600" />
            <h3 className="font-display font-bold text-base text-slate-900">Target Harian</h3>
          </div>
          <span className="text-xs font-bold text-slate-500 tabular-nums">
            {progress.dailyXp} / {progress.dailyGoal} XP
          </span>
        </div>
        <div className="h-3.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${dailyPct}%`,
              backgroundColor: dailyPct >= 100 ? '#16A34A' : '#EAB308',
            }}
          />
        </div>
        <p className="text-xs text-slate-500 font-medium">
          {dailyPct >= 100
            ? 'Hebat! Target belajarmu hari ini sudah tercapai.'
            : `Kumpulkan ${progress.dailyGoal - progress.dailyXp} XP lagi untuk target hari ini.`}
        </p>
      </div>

      {/* Refill Hearts CTA when low */}
      {needsRefill && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 fill-rose-500 text-rose-500" />
            <h3 className="font-display font-bold text-base text-rose-900">Isi Ulang Nyawa</h3>
          </div>
          <p className="text-xs text-rose-800 leading-relaxed">
            Mainkan latihan ringan sebentar untuk mengembalikan nyawa menjadi penuh ({progress.maxHearts}).
          </p>
          <button
            type="button"
            onClick={onRefillHearts}
            className="w-full py-2.5 px-4 rounded-xl bg-rose-500 hover:bg-rose-400 border-b-4 border-rose-700 text-white font-display font-bold text-sm btn-tactile cursor-pointer"
          >
            Latihan Isi Nyawa
          </button>
        </div>
      )}

      {/* Pengaturan Suara */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <h3 className="font-display font-bold text-base text-slate-900">Suara &amp; Bacakan</h3>
        <div className="space-y-2">
          <button
            type="button"
            onClick={onToggleSound}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-sm font-semibold text-slate-700 cursor-pointer transition-colors"
          >
            <span className="flex items-center gap-2">
              {progress.soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
              Efek Suara
            </span>
            <span className={`text-xs font-bold ${progress.soundEnabled ? 'text-emerald-700' : 'text-slate-400'}`}>
              {progress.soundEnabled ? 'Aktif' : 'Mati'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleVoice}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-sm font-semibold text-slate-700 cursor-pointer transition-colors"
          >
            <span className="flex items-center gap-2">
              <Sparkles className={`w-4 h-4 ${progress.voiceEnabled ? 'text-sky-600' : 'text-slate-400'}`} />
              Bacakan Soal (ID)
            </span>
            <span className={`text-xs font-bold ${progress.voiceEnabled ? 'text-sky-700' : 'text-slate-400'}`}>
              {progress.voiceEnabled ? 'Aktif' : 'Mati'}
            </span>
          </button>

          <PWAInstallButton variant="row" />
        </div>
      </div>

      {/* Tips Orang Tua */}
      <div
        className={`${
          isIqro
            ? 'bg-emerald-50 border-emerald-200'
            : isReading
            ? 'bg-teal-50 border-teal-200'
            : `${theme.bgSoft} ${theme.borderSoft}`
        } border rounded-2xl p-5 space-y-2`}
      >
        <div className="flex items-center gap-2">
          <Lightbulb
            className={`w-4 h-4 ${
              isIqro ? 'text-emerald-700' : isReading ? 'text-teal-700' : theme.textClass
            }`}
          />
          <h3
            className={`font-display font-bold text-sm ${
              isIqro ? 'text-emerald-700' : isReading ? 'text-teal-700' : theme.textClass
            }`}
          >
            {isIqro
              ? 'Tips Orang Tua · Iqro'
              : isReading
              ? 'Tips Orang Tua · Membaca'
              : `Tips Orang Tua · ${theme.label}`}
          </h3>
        </div>
        <p className="text-xs text-slate-700 leading-relaxed">
          {isIqro
            ? 'Biasakan anak membaca langsung pendek-tegas sejak Iqro 1 tanpa mengeja nama huruf. Gunakan tombol suara atau dampingi pelafalan makhraj di rumah secara santai.'
            : isReading
            ? 'Ajak anak melewati Jilid 1 sampai Jilid 8 secara santai: mulai vokal & b/m/p, huruf cermin b/d/m/n, A–Z lengkap, KVK, ng/ny penuh, diftong, klaster & imbuhan, hingga cerita pendek.'
            : theme.parentTip}
        </p>
      </div>

      <div className="flex items-center justify-center gap-3 text-[11px] text-slate-400">
        <button
          type="button"
          onClick={() => onOpenLegal('privacy')}
          className="hover:text-slate-600 hover:underline cursor-pointer"
        >
          Kebijakan Privasi
        </button>
        <span>·</span>
        <button
          type="button"
          onClick={() => onOpenLegal('terms')}
          className="hover:text-slate-600 hover:underline cursor-pointer"
        >
          Syarat &amp; Ketentuan
        </button>
      </div>
    </aside>
  );
}
