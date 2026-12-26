import { useState } from 'react';
import { Check, Copy, Crown, Lock, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ALL_IN_ONE_PACKAGE, formatRupiah } from '../data/packages';
import { PackageOrderModal } from './PackageOrderModal';

interface PaywallModalProps {
  lockedTitle?: string;
  onClose: () => void;
  onOpenAuth: () => void;
}

export function PaywallModal({ lockedTitle, onClose, onOpenAuth }: PaywallModalProps) {
  const { user, profile } = useAuth();
  const [copied, setCopied] = useState(false);
  const [showOrderModal, setShowOrderModal] = useState(false);

  const handleCopyEmail = async () => {
    if (!user?.email) return;
    try {
      await navigator.clipboard.writeText(user.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  if (showOrderModal) {
    return (
      <PackageOrderModal
        initialPackageId="all"
        initialCycle="yearly"
        userEmail={user?.email}
        onClose={() => {
          setShowOrderModal(false);
          onClose();
        }}
        onOpenAuth={onOpenAuth}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 max-w-md w-full space-y-5 animate-pop-in">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-100 border-2 border-amber-300 flex items-center justify-center text-amber-700 shrink-0">
              {user ? <Crown className="w-6 h-6" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="font-display font-bold text-xl text-slate-900">
                Buka Akses Penuh
              </h2>
              {lockedTitle && (
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                  Materi: {lockedTitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 space-y-2.5 text-sm text-slate-700">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display font-bold text-sky-900">Paket All-in-One</span>
            <span className="text-xs font-bold text-sky-700 tabular-nums">
              mulai {formatRupiah(ALL_IN_ONE_PACKAGE.prices.monthly)}/bln
            </span>
          </div>
          <ul className="space-y-1.5 text-xs sm:text-sm">
            {[
              'Matematika TK A, TK B, SD 1 (36 unit · 180 kartu)',
              'Belajar Membaca Jilid 1 sampai Jilid 8 (96 kartu)',
              'Belajar Iqro 1 sampai Iqro 6 + Papan Hijaiyah (72 kartu)',
              'Tersedia juga pilihan paket satuan (Matematika / Membaca / Iqro)',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {user ? (
          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="text-[11px] font-bold text-slate-500">
                Email akun aktif untuk aktivasi paket:
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm text-slate-900 truncate">
                  {user.email}
                </span>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Salin
                    </>
                  )}
                </button>
              </div>
              {profile?.subscriptionStatus === 'revoked' && (
                <p className="text-xs font-semibold text-rose-600 pt-1">
                  Status akun saat ini dinonaktifkan. Hubungi admin untuk info lebih lanjut.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowOrderModal(true)}
              className="w-full py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white font-display font-bold text-sm btn-tactile cursor-pointer"
            >
              Pilih Paket &amp; Lihat Cara Beli
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
            >
              Lanjut Coba Gratis
            </button>
          </div>
        ) : (
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => setShowOrderModal(true)}
              className="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm cursor-pointer"
            >
              Cara Beli
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAuth();
              }}
              className="flex-1 py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white font-display font-bold text-sm btn-tactile cursor-pointer"
            >
              Masuk / Daftar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
