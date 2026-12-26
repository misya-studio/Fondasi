import { useState } from 'react';
import { Check, Copy, Crown, MessageCircle, Minus, Plus, X } from 'lucide-react';
import {
  ADMIN_WHATSAPP_DISPLAY,
  BILLING_CYCLE_LABELS,
  BillingCycle,
  buildOrderMessage,
  buildWhatsAppOrderUrl,
  EXTRA_CHILD_PRICE,
  formatRupiah,
  getAllInOneSavingsPercent,
  getPackageById,
  PACKAGE_CATALOG,
  PackageId,
} from '../data/packages';

interface PackageOrderModalProps {
  initialPackageId: PackageId;
  initialCycle: BillingCycle;
  userEmail?: string | null;
  onClose: () => void;
  onOpenAuth?: () => void;
}

export function PackageOrderModal({
  initialPackageId,
  initialCycle,
  userEmail,
  onClose,
  onOpenAuth,
}: PackageOrderModalProps) {
  const [selectedPackageId, setSelectedPackageId] = useState<PackageId>(initialPackageId);
  const [cycle, setCycle] = useState<BillingCycle>(initialCycle);
  const [extraChildren, setExtraChildren] = useState(0);
  const [copied, setCopied] = useState(false);

  const pkg = getPackageById(selectedPackageId);
  const basePrice = pkg.prices[cycle];
  const extraPrice = extraChildren * EXTRA_CHILD_PRICE;
  const totalPrice = basePrice + extraPrice;
  const cycleInfo = BILLING_CYCLE_LABELS[cycle];
  const allInOneSavings = getAllInOneSavingsPercent(cycle);

  const orderMessage = buildOrderMessage({
    packageItem: pkg,
    cycle,
    email: userEmail,
    extraChildren,
  });

  const whatsappHref = buildWhatsAppOrderUrl(orderMessage);

  const handleCopyOrder = async () => {
    try {
      await navigator.clipboard.writeText(orderMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-modal-title"
        className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 max-w-lg w-full max-h-[92vh] overflow-y-auto space-y-5 animate-pop-in"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="order-modal-title"
              className="font-display font-bold text-xl sm:text-2xl text-slate-900"
            >
              Cara Beli {pkg.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Pilih paket dan durasi, lalu kirim ringkasan pesanan ke admin untuk aktivasi.
            </p>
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

        {/* Package Switcher */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-600">Pilih Paket</div>
          <div className="grid grid-cols-2 gap-2">
            {PACKAGE_CATALOG.map((item) => {
              const active = item.id === selectedPackageId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedPackageId(item.id)}
                  className={`px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-sky-500 bg-sky-50 text-sky-900'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display font-bold text-xs sm:text-sm truncate">
                      {item.id === 'all' ? 'All-in-One' : item.shortTitle}
                    </span>
                    {item.id === 'all' && (
                      <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    )}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 tabular-nums mt-0.5">
                    {formatRupiah(item.prices[cycle])}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cycle Switcher */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">Pilih Durasi</span>
            {selectedPackageId === 'all' && (
              <span className="text-[11px] font-semibold text-emerald-700">
                Hemat {allInOneSavings}% vs beli satuan
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
            {(['monthly', 'yearly', 'lifetime'] as BillingCycle[]).map((c) => {
              const active = cycle === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCycle(c)}
                  className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white text-sky-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {BILLING_CYCLE_LABELS[c].label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Extra Child Slot */}
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-800">Tambah Slot Anak (Opsional)</div>
            <div className="text-[11px] text-slate-500">
              1 anak sudah termasuk gratis · +{formatRupiah(EXTRA_CHILD_PRICE)}/anak
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Kurangi slot anak tambahan"
              disabled={extraChildren <= 0}
              onClick={() => setExtraChildren((n) => Math.max(0, n - 1))}
              className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 cursor-pointer disabled:opacity-40"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-5 text-center font-display font-bold text-sm tabular-nums text-slate-900">
              {extraChildren}
            </span>
            <button
              type="button"
              aria-label="Tambah slot anak tambahan"
              disabled={extraChildren >= 4}
              onClick={() => setExtraChildren((n) => Math.min(4, n + 1))}
              className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 cursor-pointer disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Total Summary */}
        <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-sky-800">
              {pkg.title} · {cycleInfo.label}
              {extraChildren > 0 ? ` + ${extraChildren} anak` : ''}
            </div>
            <div className="text-[11px] text-sky-700/80 mt-0.5">{cycleInfo.note}</div>
          </div>
          <div className="text-right shrink-0">
            <div className="font-display font-bold text-2xl text-slate-900 tabular-nums">
              {formatRupiah(totalPrice)}
            </div>
            <div className="text-[11px] text-slate-500">estimasi harga</div>
          </div>
        </div>

        {/* 3-Step Purchase Flow */}
        <ol className="space-y-2 text-xs text-slate-600 border-t border-slate-100 pt-4">
          <li className="flex items-start gap-2.5">
            <span className="font-display font-bold text-sky-700 tabular-nums shrink-0">01</span>
            <span>
              {userEmail ? (
                <>
                  Email akun Anda <strong className="text-slate-800">{userEmail}</strong> sudah
                  siap dicantumkan di format pesanan.
                </>
              ) : (
                <>
                  Masuk atau daftar akun dulu dengan email aktif agar paket bisa langsung
                  diaktifkan ke akun Anda.
                </>
              )}
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="font-display font-bold text-sky-700 tabular-nums shrink-0">02</span>
            <span>
              Ketuk <strong>Pesan via WhatsApp</strong> untuk langsung menghubungi admin (
              <strong className="text-slate-800">{ADMIN_WHATSAPP_DISPLAY}</strong>) dengan pesan
              pesanan yang sudah terisi otomatis.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="font-display font-bold text-sky-700 tabular-nums shrink-0">03</span>
            <span>
              Setelah konfirmasi, admin langsung mengaktifkan paket pada email Anda dan seluruh
              materi otomatis terbuka di semua perangkat.
            </span>
          </li>
        </ol>

        {/* Live WhatsApp Template Preview */}
        <div className="rounded-2xl bg-emerald-50/60 border border-emerald-200 p-3.5 space-y-1.5">
          <div className="text-[11px] font-bold text-emerald-800">
            Pratinjau pesan WhatsApp otomatis:
          </div>
          <pre className="whitespace-pre-wrap font-sans text-[11px] leading-relaxed text-slate-700">
            {orderMessage}
          </pre>
        </div>

        {/* Actions */}
        <div className="space-y-2.5 pt-1">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 border-b-4 border-emerald-800 text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 btn-tactile"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Pesan via WhatsApp ({ADMIN_WHATSAPP_DISPLAY})</span>
          </a>

          <div className={`grid gap-2.5 ${!userEmail && onOpenAuth ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <button
              type="button"
              onClick={handleCopyOrder}
              className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-display font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  Pesanan Tersalin
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Salin Format Pesanan
                </>
              )}
            </button>
            {!userEmail && onOpenAuth && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="py-2.5 px-4 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 font-display font-bold text-xs cursor-pointer"
              >
                Masuk / Daftar Email
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
