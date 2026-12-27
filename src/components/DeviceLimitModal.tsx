import { useState } from 'react';
import { Crown, Laptop, Loader2, LogOut, MailWarning, Smartphone, Trash2, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getSubscriptionBadge } from '../utils/access';
import { formatDeviceTimestamp } from '../utils/device';

interface DeviceLimitModalProps {
  blocking?: boolean;
  onClose?: () => void;
  onOpenPaywall?: () => void;
}

export function DeviceLimitModal({
  blocking = false,
  onClose,
  onOpenPaywall,
}: DeviceLimitModalProps) {
  const {
    user,
    isAdmin,
    hasFull,
    emailVerified,
    activeDevices,
    currentDeviceId,
    profile,
    deviceBusy,
    removeDevice,
    logout,
    resendVerificationEmail,
    refreshVerificationStatus,
  } = useAuth();
  const [verifyMsg, setVerifyMsg] = useState('');

  const maxAllowed = profile?.maxDevices ?? 4;
  const badge = getSubscriptionBadge(profile, isAdmin);

  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/55 flex items-center justify-center p-4">
      <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 max-w-md w-full space-y-4 animate-pop-in max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display font-bold text-xl text-slate-900">
              {blocking ? 'Batas Perangkat Tercapai' : 'Akun & Perangkat Aktif'}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              {blocking
                ? `Akun ini sedang aktif di ${activeDevices.length} perangkat (maksimal ${maxAllowed}). Keluarkan salah satu perangkat lama di bawah agar perangkat ini bisa langsung masuk tanpa menghubungi admin.`
                : `Anda dapat memakai akun ini di maksimal ${maxAllowed} perangkat sekaligus.`}
            </p>
          </div>
          {!blocking && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {!blocking && user && (
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-display font-bold text-sm text-slate-900 truncate">
                  {profile?.displayName || user.displayName || 'Pengguna'}
                </div>
                <div className="text-xs text-slate-500 truncate">{user.email}</div>
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 whitespace-nowrap shrink-0">
                {badge.label}
              </span>
            </div>

            {!emailVerified && (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2 text-[11px] text-amber-900">
                <div className="flex items-start gap-1.5 font-semibold">
                  <MailWarning className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-700" />
                  <span>Verifikasi email untuk mengaktifkan sinkronisasi cloud &amp; 4 perangkat.</span>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await refreshVerificationStatus();
                      setVerifyMsg(ok ? 'Email berhasil diverifikasi!' : 'Belum terverifikasi.');
                    }}
                    className="flex-1 py-1 px-2 rounded-lg bg-amber-200 hover:bg-amber-300 font-bold text-amber-950 cursor-pointer"
                  >
                    Cek Status
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await resendVerificationEmail();
                        setVerifyMsg('Email verifikasi dikirim ulang.');
                      } catch {
                        setVerifyMsg('Tunggu sebentar sebelum kirim ulang.');
                      }
                    }}
                    className="flex-1 py-1 px-2 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 font-bold text-amber-900 cursor-pointer"
                  >
                    Kirim Ulang
                  </button>
                </div>
                {verifyMsg && <div className="font-medium text-amber-800">{verifyMsg}</div>}
              </div>
            )}

            {!hasFull && onOpenPaywall && (
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  onOpenPaywall();
                }}
                className="w-full py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 border-b-4 border-amber-600 text-amber-950 font-display font-bold text-xs flex items-center justify-center gap-1.5 btn-tactile cursor-pointer"
              >
                <Crown className="w-3.5 h-3.5" />
                Buka Akses Penuh
              </button>
            )}
          </div>
        )}

        <div className="space-y-2.5">
          {activeDevices.map((dev) => {
            const isThisDevice = dev.deviceId === currentDeviceId;
            const isMobile = /Android|iPhone|iPad/i.test(dev.label);
            const Icon = isMobile ? Smartphone : Laptop;
            return (
              <div
                key={dev.deviceId}
                className={`p-3.5 rounded-2xl border-2 flex items-center justify-between gap-3 ${
                  isThisDevice
                    ? 'bg-sky-50 border-sky-200'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm text-slate-900 truncate">
                      {dev.label}
                      {isThisDevice && (
                        <span className="ml-1.5 text-[11px] font-semibold text-sky-700">
                          (Ini)
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Aktif: {formatDeviceTimestamp(dev.lastActiveAt)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={deviceBusy}
                  onClick={() => removeDevice(dev.deviceId)}
                  className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-50"
                >
                  {deviceBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  Keluarkan
                </button>
              </div>
            );
          })}
          {activeDevices.length === 0 && (
            <div className="text-center text-xs text-slate-500 py-4">
              {emailVerified
                ? 'Belum ada perangkat terdaftar.'
                : 'Verifikasi email terlebih dahulu untuk mendaftarkan slot perangkat.'}
            </div>
          )}
        </div>

        <div className="flex gap-2.5 pt-1">
          {blocking ? (
            <button
              type="button"
              disabled={deviceBusy}
              onClick={logout}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Keluar dari Akun Ini
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={deviceBusy}
                onClick={async () => {
                  await logout();
                  onClose?.();
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-display font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Keluar
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white font-display font-bold text-sm btn-tactile cursor-pointer"
              >
                Selesai
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
