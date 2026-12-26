import { useState } from 'react';
import { CheckCircle2, Loader2, LogOut, MailCheck, RefreshCw, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface VerifyEmailModalProps {
  onClose?: () => void;
  onVerified?: () => void;
}

export function VerifyEmailModal({ onClose, onVerified }: VerifyEmailModalProps) {
  const { user, resendVerificationEmail, refreshVerificationStatus, logout } = useAuth();
  const [busy, setBusy] = useState<'check' | 'resend' | 'logout' | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleCheck = async () => {
    setBusy('check');
    setNotice(null);
    try {
      const ok = await refreshVerificationStatus();
      if (ok) {
        onVerified?.();
      } else {
        setNotice({
          type: 'err',
          text: 'Email belum terverifikasi. Silakan klik tautan verifikasi di kotak masuk atau folder spam Anda.',
        });
      }
    } catch {
      setNotice({
        type: 'err',
        text: 'Belum dapat memeriksa status verifikasi. Coba lagi sebentar.',
      });
    } finally {
      setBusy(null);
    }
  };

  const handleResend = async () => {
    setBusy('resend');
    setNotice(null);
    try {
      await resendVerificationEmail();
      setNotice({
        type: 'ok',
        text: 'Tautan verifikasi baru telah dikirim ke email Anda.',
      });
    } catch {
      setNotice({
        type: 'err',
        text: 'Terlalu sering meminta email. Tunggu sebentar lalu coba lagi.',
      });
    } finally {
      setBusy(null);
    }
  };

  const handleLogout = async () => {
    setBusy('logout');
    try {
      await logout();
      onClose?.();
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 max-w-md w-full space-y-4 animate-pop-in">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
              <MailCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display font-bold text-xl text-slate-900">
                Verifikasi Email Anda
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[230px]">
                {user?.email || 'Alamat email terdaftar'}
              </p>
            </div>
          </div>
          {onClose && (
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

        <p className="text-sm text-slate-600 leading-relaxed">
          Untuk mulai mencoba gratis di <strong>Rintik Lab</strong>, silakan buka kotak masuk (atau folder spam) email Anda lalu klik tautan verifikasi yang kami kirimkan.
        </p>

        {notice && (
          <div
            className={`p-3 rounded-xl border text-xs font-semibold flex items-start gap-2 ${
              notice.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {notice.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
            <span>{notice.text}</span>
          </div>
        )}

        <div className="space-y-2 pt-1">
          <button
            type="button"
            disabled={busy !== null}
            onClick={handleCheck}
            className="w-full py-3 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white font-display font-bold text-sm flex items-center justify-center gap-2 btn-tactile cursor-pointer disabled:opacity-60"
          >
            {busy === 'check' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            Saya Sudah Verifikasi — Masuk
          </button>

          <button
            type="button"
            disabled={busy !== null}
            onClick={handleResend}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {busy === 'resend' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Kirim Ulang Email Verifikasi
          </button>

          <button
            type="button"
            disabled={busy !== null}
            onClick={handleLogout}
            className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-rose-600 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <LogOut className="w-3.5 h-3.5" />
            Ganti Akun / Keluar
          </button>
        </div>
      </div>
    </div>
  );
}
